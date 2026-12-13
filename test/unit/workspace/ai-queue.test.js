'use strict';
const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
const
{
  createJobQueue,
  canStart
} = require("../../../src/jobs");

function observation(now, remaining)
{
  return {
    providers: [
    {
      id: 'antigravity',
      enabled: true,
      stale: false,
      source: 'Antigravity official CLI - Gemini group',
      updatedAt: now,
      metric:
      {
        status: 'ok',
        remaining,
        resetsAt: 999999,
        label: 'week'
      },
    }, ],
  };
}
test('workspace quota gate uses the chosen provider and requires explicit opt-out', () =>
{
  const job = {
    workspace: true,
    provider: 'antigravity',
    requireQuota: true,
    minimum: 30,
  };
  assert.equal(canStart(observation(100000, 40), job, 100000), true);
  assert.equal(canStart(observation(100000, 20), job, 100000), false);
  assert.equal(canStart(
  {}, job, 100000), false);
  assert.equal(canStart(
  {},
  {
    ...job,
    requireQuota: false
  }, 100000), true);
});
test('observed quota stop preserves a partial answer and reorder does not run work', async (t) =>
{
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'quotaorb-ai-queue-'));
  t.after(() =>
  {
    assert.equal(path.dirname(directory), os.tmpdir());
    fs.rmSync(directory,
    {
      recursive: true,
      force: true
    });
  });
  let now = 100000,
    calls = 0;
  const queue = createJobQueue(directory,
  {
    now: () => now,
    execute: (_job, signal) =>
    {
      calls++;
      return new Promise((resolve) =>
        signal.addEventListener('abort', () =>
          resolve(
          {
            result: 'Received text',
            partial: true,
            stopReason: 'quota'
          }),
        ),
      );
    },
  });
  queue.add(
  {
    workspace: true,
    provider: 'antigravity',
    mode: 'ask',
    requireQuota: true,
    minimum: 30,
    maximumDrop: 2,
    prompt: 'Question',
    folder: '',
  });
  const first = queue.state().jobs[0];
  queue.approve(first.id);
  const running = queue.tick(observation(now, 50));
  now += 1000;
  await queue.tick(observation(now, 47));
  await running;
  assert.equal(queue.state().jobs[0].status, 'partial');
  assert.equal(queue.state().jobs[0].result, 'Received text');
  assert.equal(calls, 1);
  assert.equal(queue.state().paused, true);
  queue.add(
  {
    workspace: true,
    prompt: 'Next',
    folder: ''
  });
  const ids = queue
    .state()
    .jobs.map((job) => job.id)
    .reverse();
  queue.reorder(ids);
  assert.deepEqual(
    queue.state().jobs.map((job) => job.id),
    ids,
  );
  assert.equal(calls, 1);
});
