'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const
{
  EventEmitter
} = require('node:events');
const
{
  watchCodexSessions
} = require("../../../src/providers/codex");

test('continuous session writes do not postpone quota refresh and shutdown cancels work', () =>
{
  let event;
  let callback;
  let scheduled = 0;
  let refreshed = 0;
  let cancelled = 0;
  const watcher = new EventEmitter();
  watcher.close = () =>
  {};
  const stop = watchCodexSessions(() => refreshed++,
  {
    watch: (_dir, _options, listener) =>
    {
      event = listener;
      return watcher;
    },
    schedule: (fn, delay) =>
    {
      callback = fn;
      scheduled++;
      assert.equal(delay, 750);
      return 1;
    },
    cancel: () => cancelled++,
    now: () => 10000,
  });
  event('change', 'ignored.txt');
  assert.equal(scheduled, 0);
  for (let i = 0; i < 50; i++) event('change', 'session.jsonl');
  assert.equal(scheduled, 1);
  callback();
  assert.equal(refreshed, 1);
  event('change', 'session.jsonl');
  assert.equal(scheduled, 2);
  stop();
  assert.equal(cancelled, 1);
});
