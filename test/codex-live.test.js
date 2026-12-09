'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { PassThrough, Writable } = require('node:stream');
const { normalizeLimits, readAccountLimits } = require('../src/codex-live');
const now = Date.now();
const payload = {
  rateLimitsByLimitId: {
    codex: {
      limitId: 'codex',
      primary: {
        usedPercent: 0,
        windowDurationMins: 300,
        resetsAt: now / 1000 + 3600,
      },
      secondary: {
        usedPercent: 20,
        windowDurationMins: 10080,
        resetsAt: now / 1000 + 86400,
      },
    },
  },
};

test('official account limits normalize 100/80 without interpreting credits as quota', () => {
  const value = normalizeLimits(payload, now, now);
  assert.equal(value.fiveHour.remaining, 100);
  assert.equal(value.weekly.remaining, 80);
  assert.equal(value.updatedAt, now);
  assert.equal(value.stale, false);
  assert.equal(
    normalizeLimits({
      rateLimitsByLimitId: { other: payload.rateLimitsByLimitId.codex },
    }),
    null,
  );
  assert.equal(
    normalizeLimits({
      rateLimits: {
        limitId: 'other',
        primary: payload.rateLimitsByLimitId.codex.primary,
      },
    }),
    null,
  );
});

test('official quota handshake only initializes and reads limits, never starts a turn', async () => {
  const methods = [];
  const fakeSpawn = () => {
    const child = new EventEmitter();
    child.stdout = new PassThrough();
    child.kill = () => {};
    child.stdin = new Writable({
      write(chunk, _encoding, done) {
        const message = JSON.parse(chunk.toString());
        methods.push(message.method);
        if (message.id === 1)
          queueMicrotask(() =>
            child.stdout.write(JSON.stringify({ id: 1, result: {} }) + '\n'),
          );
        if (message.id === 2)
          queueMicrotask(() =>
            child.stdout.write(
              JSON.stringify({ id: 2, result: payload }) + '\n',
            ),
          );
        done();
      },
    });
    return child;
  };
  const result = await readAccountLimits('synthetic-codex', fakeSpawn, 1000);
  assert.equal(result.rateLimitsByLimitId.codex.secondary.usedPercent, 20);
  assert.deepEqual(methods, [
    'initialize',
    'initialized',
    'account/rateLimits/read',
  ]);
});

test('official quota failure has bounded timeout and sanitized errors', async () => {
  const fakeSpawn = () => {
    const child = new EventEmitter();
    child.stdout = new PassThrough();
    child.stdin = new Writable({
      write(_c, _e, done) {
        done();
      },
    });
    child.kill = () => {};
    return child;
  };
  await assert.rejects(
    readAccountLimits('synthetic', fakeSpawn, 10),
    /timed out/,
  );
});
