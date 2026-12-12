'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { quotaObservation } = require('./review-report');

// Quota gates the next review; it cannot predict or limit the cost of one review.
function quotaReady(snapshot, minimum, now = Date.now()) {
  const provider = snapshot?.providers?.find((item) => item.id === 'codex');
  const window = provider?.fiveHour;
  return !!(
    provider?.enabled &&
    !provider.stale &&
    provider.source === 'Codex account (official CLI)' &&
    Number.isFinite(provider.updatedAt) &&
    now >= provider.updatedAt &&
    now - provider.updatedAt <= 60000 &&
    window?.status === 'ok' &&
    Number.isFinite(window.remaining) &&
    window.remaining >= minimum &&
    window.remaining <= 100 &&
    Number.isFinite(window.resetsAt) &&
    window.resetsAt * 1000 > now
  );
}
function createJobQueue(
  directory,
  { execute, changed = () => {}, now = Date.now } = {},
) {
  const file = path.join(directory, 'jobs.json');
  let jobs = [];
  let paused = true;
  let automatic = false;
  let requireObservationAfter = 0;
  let active = null;
  let controller = null;
  try {
    if (fs.statSync(file).size > 5242880)
      throw new Error('Queue file too large');
    const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (Array.isArray(saved))
      jobs = saved
        .slice(0, 50)
        .filter(
          (job) =>
            job &&
            typeof job.id === 'string' &&
            typeof job.prompt === 'string' &&
            typeof job.folder === 'string',
        )
        .map((job) => ({
          ...job,
          approved: false,
          status: job.status === 'running' ? 'interrupted' : job.status,
        }));
  } catch {
    /* A new queue starts empty. Never resume paid work at startup. */
  }
  function state() {
    return { paused, automatic, active, jobs: structuredClone(jobs) };
  }
  function save() {
    fs.mkdirSync(directory, { recursive: true });
    fs.writeFileSync(file + '.tmp', JSON.stringify(jobs), { mode: 0o600 });
    fs.renameSync(file + '.tmp', file);
    changed(state());
  }
  function add(input) {
    if (
      jobs.length >= 50 ||
      typeof input?.prompt !== 'string' ||
      !input.prompt.trim() ||
      input.prompt.length > 12000 ||
      typeof input.folder !== 'string'
    )
      throw new Error('Invalid review');
    const job = {
      id: randomUUID(),
      title: String(input.title || 'Review').slice(0, 100),
      prompt: input.prompt.trim(),
      folder: input.folder,
      status: 'queued',
      approved: false,
      minimum: Math.max(15, Math.min(100, Number(input.minimum) || 30)),
      timeoutSeconds: Math.max(
        30,
        Math.min(600, Number(input.timeoutSeconds) || 120),
      ),
      createdAt: now(),
      result: '',
    };
    jobs.push(job);
    save();
    return state();
  }
  async function tick(snapshot) {
    const observation = quotaObservation(snapshot);
    let recorded = false;
    for (const previous of jobs) {
      if (previous.awaitingAfter && quotaReady(snapshot, 0, now()) &&
          observation.observedAt > previous.finishedAt) {
        previous.quotaAfter = observation;
        previous.awaitingAfter = false;
        recorded = true;
      }
    }
    if (recorded) save();
    if (paused || active) return;
    const job = jobs.find(
      (item) => item.approved && ['queued', 'waiting'].includes(item.status),
    );
    if (!job) return;
    if (
      !quotaReady(snapshot, job.minimum, now()) ||
      snapshot.providers.find((provider) => provider.id === 'codex')
        .updatedAt <= requireObservationAfter
    ) {
      if (job.status !== 'waiting') {
        job.status = 'waiting';
        save();
      }
      return;
    }
    active = job.id;
    controller = new AbortController();
    job.status = 'running';
    job.startedAt = now();
    job.quotaBefore = observation;
    save();
    try {
      const result = await execute(job, controller.signal);
      if (job.status !== 'cancelled') {
        job.result = String(result).slice(0, 65536);
        job.status = 'completed';
      }
    } catch {
      if (job.status !== 'cancelled') job.status = 'failed';
      paused = true; // Failures require review; there is no paid automatic retry.
    } finally {
      job.finishedAt = now();
      job.awaitingAfter = true;
      active = null;
      controller = null;
      requireObservationAfter = now();
      if (!automatic) paused = true; // Automatic batches still require a new official observation.
      save();
    }
  }
  return {
    state,
    add,
    tick,
    approve(id) {
      const job = jobs.find(
        (item) => item.id === id && ['queued', 'waiting'].includes(item.status),
      );
      if (!job || active) return false;
      for (const item of jobs) item.approved = false;
      job.approved = true;
      automatic = false;
      paused = false;
      save();
      return true;
    },
    approveBatch(ids) {
      if (active) return false;
      for (const job of jobs)
        job.approved =
          ids.includes(job.id) && ['queued', 'waiting'].includes(job.status);
      automatic = true;
      paused = false;
      save();
      return true;
    },
    pause() {
      paused = true;
      automatic = false;
      save();
      return state();
    },
    cancel(id) {
      const job = jobs.find((item) => item.id === id);
      if (job && ['queued', 'waiting', 'running'].includes(job.status)) {
        job.status = 'cancelled';
        job.approved = false;
        if (active === id) {
          automatic = false;
          paused = true;
          controller?.abort();
        }
        save();
      }
      return state();
    },
    remove(id) {
      jobs = jobs.filter(
        (job) =>
          job.id !== id ||
          ['queued', 'waiting', 'running'].includes(job.status),
      );
      save();
      return state();
    },
    dispose() {
      paused = true;
      controller?.abort();
    },
  };
}
module.exports = { createJobQueue, quotaReady };
