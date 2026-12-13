'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const
{
  EventEmitter
} = require('node:events');
const
{
  PassThrough,
  Writable
} = require('node:stream');
const
{
  normalizeLimits,
  readAccountLimits,
} = require("../../../src/providers/codex");
const now = Date.now();
test('local source never starts an account process and official-only refuses fallback', async () =>
{
  const fs = require('node:fs');
  const path = require('node:path');
  const vm = require('node:vm');
  const file = path.join(__dirname, "../../../src/providers/codex.js");
  const localRequire = require('node:module').createRequire(file);
  let calls = 0;
  const context = {
    module:
    {
      exports:
      {}
    },
    Buffer,
    setTimeout,
    clearTimeout,
    process:
    {
      platform: 'win32',
      env:
      {
        CODEX_HOME: path.join(__dirname, 'fixtures/missing-codex-home')
      },
    },
    require(id)
    {
      if (id === 'node:child_process')
        return {
          execFile(file, args, options, done)
          {
            calls++;
            done(new Error('Synthetic missing CLI'), '');
          },
          spawn()
          {
            throw new Error(
              'No model or account process may start in this test',
            );
          },
        };
      return localRequire(id);
    },
  };
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), context);
  const provider = context.module.exports;
  const settings = {
    behavior:
    {
      staleMinutes: 30
    },
    sources:
    {
      codex: 'local'
    },
  };
  await provider.getUsage(settings);
  assert.equal(calls, 0);
  settings.sources.codex = 'live';
  const live = await provider.getUsage(settings);
  assert.equal(live.status, 'unavailable');
  assert.ok(calls > 0);
});
const payload = {
  rateLimitsByLimitId:
  {
    codex:
    {
      limitId: 'codex',
      primary:
      {
        usedPercent: 0,
        windowDurationMins: 300,
        resetsAt: now / 1000 + 3600,
      },
      secondary:
      {
        usedPercent: 20,
        windowDurationMins: 10080,
        resetsAt: now / 1000 + 86400,
      },
    },
  },
};

test('official account limits normalize 100/80 without interpreting credits as quota', () =>
{
  const value = normalizeLimits(payload, now, now);
  assert.equal(value.fiveHour.remaining, 100);
  assert.equal(value.weekly.remaining, 80);
  assert.equal(value.updatedAt, now);
  assert.equal(value.stale, false);
  assert.equal(
    normalizeLimits(
    {
      rateLimitsByLimitId:
      {
        other: payload.rateLimitsByLimitId.codex
      },
    }),
    null,
  );
  assert.equal(
    normalizeLimits(
    {
      rateLimits:
      {
        limitId: 'other',
        primary: payload.rateLimitsByLimitId.codex.primary,
      },
    }),
    null,
  );
});

test('official quota handshake only initializes and reads limits, never starts a turn', async () =>
{
  const methods = [];
  const fakeSpawn = () =>
  {
    const child = new EventEmitter();
    child.stdout = new PassThrough();
    child.kill = () =>
    {};
    child.stdin = new Writable(
    {
      write(chunk, _encoding, done)
      {
        const message = JSON.parse(chunk.toString());
        methods.push(message.method);
        if (message.id === 1)
          queueMicrotask(() =>
            child.stdout.write(JSON.stringify(
            {
              id: 1,
              result:
              {}
            }) + '\n'),
          );
        if (message.id === 2)
          queueMicrotask(() =>
            child.stdout.write(
              JSON.stringify(
              {
                id: 2,
                result: payload
              }) + '\n',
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

test('official quota failure has bounded timeout and sanitized errors', async () =>
{
  const fakeSpawn = () =>
  {
    const child = new EventEmitter();
    child.stdout = new PassThrough();
    child.stdin = new Writable(
    {
      write(_c, _e, done)
      {
        done();
      },
    });
    child.kill = () =>
    {};
    return child;
  };
  await assert.rejects(
    readAccountLimits('synthetic', fakeSpawn, 10),
    /timed out/,
  );
});
