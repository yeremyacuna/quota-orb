'use strict';
const fs = require('node:fs');
const path = require('node:path');
const
{
  randomUUID
} = require('node:crypto');
const
{
  quotaObservation
} = require('./review-report');

// Quota gates the next review; it cannot predict or limit the cost of one review.
function workspaceObservation(snapshot, job)
{
  const provider = snapshot?.providers?.find((item) => item.id === job.provider);
  const metric = job.provider === 'codex' ? provider?.fiveHour : provider?.metric;
  if (
    !provider?.enabled ||
    provider.stale ||
    metric?.status !== 'ok' ||
    !Number.isFinite(metric.remaining) ||
    !Number.isFinite(provider.updatedAt) ||
    !Number.isFinite(metric.resetsAt)
  )
    return null;
  const official =
    job.provider === 'codex' ?
    provider.source === 'Codex account (official CLI)' :
    job.provider === 'antigravity' ?
    provider.source?.startsWith('Antigravity official CLI') :
    job.provider === 'claude';
  return official ?
    {
      remaining: metric.remaining,
      observedAt: provider.updatedAt,
      resetsAt: metric.resetsAt,
      window: metric.label || '5 h',
    } :
    null;
}

function canStart(snapshot, job, now)
{
  if (!job.workspace) return quotaReady(snapshot, job.minimum, now);
  if (!job.requireQuota) return true;
  const observation = workspaceObservation(snapshot, job);
  return !!(
    observation &&
    now >= observation.observedAt &&
    now - observation.observedAt <= 60000 &&
    observation.resetsAt * 1000 > now &&
    observation.remaining >= job.minimum
  );
}

function quotaReady(snapshot, minimum, now = Date.now())
{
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
  {
    execute,
    changed = () =>
    {},
    now = Date.now
  } = {},
)
{
  const file = path.join(directory, 'jobs.json');
  let jobs = [];
  let paused = true;
  let automatic = false;
  let requireObservationAfter = 0;
  let active = null;
  let controller = null;
  try
  {
    if (fs.statSync(file).size > 33554432) throw new Error('Queue file too large');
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
      .map((job) => (
      {
        ...job,
        approved: false,
        status: job.status === 'running' ? 'interrupted' : job.status,
      }));
  }
  catch
  {
    /* A new queue starts empty. Never resume paid work at startup. */
  }

  function state()
  {
    return {
      paused,
      automatic,
      active,
      jobs: structuredClone(jobs)
    };
  }

  function save()
  {
    fs.mkdirSync(directory,
    {
      recursive: true
    });
    fs.writeFileSync(file + '.tmp', JSON.stringify(jobs),
    {
      mode: 0o600
    });
    fs.renameSync(file + '.tmp', file);
    changed(state());
  }

  function add(input)
  {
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
      timeoutSeconds: Math.max(30, Math.min(600, Number(input.timeoutSeconds) || 120)),
      createdAt: now(),
      result: '',
      ...(input.workspace ?
      {
        workspace: true,
        provider: ['codex', 'antigravity', 'claude'].includes(input.provider) ?
          input.provider : 'codex',
        mode: ['ask', 'review', 'generate'].includes(input.mode) ?
          input.mode : 'ask',
        model: String(input.model || '').slice(0, 100),
        reasoningEffort: /^[a-z][a-z0-9_-]{0,31}$/.test(input.reasoningEffort || '') ? input
          .reasoningEffort : '',
        outputFormat: input.outputFormat === 'pdf' ? 'pdf' : 'text-files',
        language: input.language === 'es' ? 'es' : 'en',
        readFiles: !!input.readFiles,
        allowCreate: !!input.allowCreate,
        allowWeb: input.provider === 'codex' && input.allowWeb === true,
        allowImages: input.provider === 'codex' && input.mode === 'generate' && input
          .allowImages === true,
        requireQuota: input.requireQuota !== false,
        maximumDrop: Math.max(0, Math.min(20, Number(input.maximumDrop) || 0)),
        inputFiles: (input.inputFiles || []).slice(0, 30),
        context: (input.context || []).slice(-4),
        parentId: input.parentId || null,
      } :
      {}),
    };
    jobs.push(job);
    save();
    return state();
  }
  async function tick(snapshot)
  {
    const observation = quotaObservation(snapshot);
    let recorded = false;
    for (const previous of jobs)
    {
      const later = previous.workspace ?
        workspaceObservation(snapshot, previous) :
        observation;
      if (
        previous.awaitingAfter &&
        later &&
        now() >= later.observedAt &&
        now() - later.observedAt <= 60000 &&
        later.resetsAt * 1000 > now() &&
        later.observedAt > previous.finishedAt
      )
      {
        previous.quotaAfter = later;
        previous.awaitingAfter = false;
        recorded = true;
      }
    }
    if (recorded) save();
    if (active)
    {
      const current = jobs.find((item) => item.id === active);
      const observed = current?.workspace && workspaceObservation(snapshot, current);
      if (
        current?.maximumDrop > 0 &&
        current.quotaBefore &&
        observed &&
        observed.resetsAt === current.quotaBefore.resetsAt &&
        observed.observedAt > current.quotaBefore.observedAt &&
        current.quotaBefore.remaining - observed.remaining >= current.maximumDrop
      )
        controller?.abort('quota');
      return;
    }
    if (paused) return;
    const job = jobs.find(
      (item) => item.approved && ['queued', 'waiting'].includes(item.status),
    );
    if (!job) return;
    if (
      !canStart(snapshot, job, now()) ||
      (job.requireQuota !== false &&
        (job.workspace ?
          workspaceObservation(snapshot, job)?.observedAt :
          snapshot.providers.find((provider) => provider.id === 'codex')
          ?.updatedAt) <= requireObservationAfter)
    )
    {
      if (job.status !== 'waiting')
      {
        job.status = 'waiting';
        save();
      }
      return;
    }
    active = job.id;
    controller = new AbortController();
    job.status = 'running';
    job.startedAt = now();
    job.quotaBefore = job.workspace ? workspaceObservation(snapshot, job) : observation;
    save();
    try
    {
      const result = await execute(job, controller.signal);
      if (job.workspace && result && typeof result === 'object')
      {
        job.media = Array.isArray(result.media) ? result.media.slice(0, 30) : [];
        job.mediaWarnings = Array.isArray(result.mediaWarnings) ? result.mediaWarnings.slice(0,
          30) : [];
      }
      if (job.status === 'cancelled' && result?.partial)
        job.result = String(result.result || '').slice(0, 65536);
      if (job.status !== 'cancelled')
      {
        job.result = String(typeof result === 'object' ? result.result : result).slice(
          0,
          65536,
        );
        const truncated =
          String(typeof result === 'object' ? result.result : result).length > 65536;
        job.partial = !!result?.partial || truncated;
        job.stopReason = result?.stopReason || (truncated ? 'storage-limit' : null);
        job.status = job.partial ? 'partial' : 'completed';
      }
    }
    catch
    {
      if (job.status !== 'cancelled') job.status = 'failed';
      paused = true; // Failures require review; there is no paid automatic retry.
    }
    finally
    {
      job.finishedAt = now();
      job.awaitingAfter = true;
      active = null;
      controller = null;
      requireObservationAfter = now();
      if (!automatic) paused =
        true; // Automatic batches still require a new official observation.
      save();
    }
  }
  return {
    state,
    add,
    tick,
    approve(id)
    {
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
    approveBatch(ids)
    {
      if (active) return false;
      for (const job of jobs)
        job.approved =
        ids.includes(job.id) && ['queued', 'waiting'].includes(job.status);
      automatic = true;
      paused = false;
      save();
      return true;
    },
    pause()
    {
      paused = true;
      automatic = false;
      save();
      return state();
    },
    cancel(id)
    {
      const job = jobs.find((item) => item.id === id);
      if (job && ['queued', 'waiting', 'running'].includes(job.status))
      {
        job.status = 'cancelled';
        job.approved = false;
        if (active === id)
        {
          automatic = false;
          paused = true;
          controller?.abort();
        }
        save();
      }
      return state();
    },
    remove(id)
    {
      jobs = jobs.filter(
        (job) => job.id !== id || ['queued', 'waiting', 'running'].includes(job.status),
      );
      save();
      return state();
    },
    reorder(ids)
    {
      if (
        active ||
        !Array.isArray(ids) ||
        ids.length !== jobs.length ||
        new Set(ids).size !== jobs.length ||
        ids.some((id) => !jobs.some((job) => job.id === id))
      )
        return state();
      jobs = ids.map((id) => jobs.find((job) => job.id === id));
      save();
      return state();
    },
    dispose()
    {
      paused = true;
      controller?.abort();
    },
  };
}
module.exports = {
  createJobQueue,
  quotaReady,
  workspaceObservation,
  canStart
};
