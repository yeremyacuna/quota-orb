'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const
{
  lastRateLimits,
  lastRateLimitEvent,
  weeklyFrom,
  getCodexUsage,
} = require("../../../src/providers/codex");

const line = (rl) =>
  JSON.stringify(
  {
    type: 'event_msg',
    payload:
    {
      type: 'token_count',
      rate_limits: rl
    },
  });
const NOW = 1_800_000_000_000;

test('lastRateLimits takes the LAST line and ignores junk', () =>
{
  const text = [
    line(
    {
      primary:
      {
        used_percent: 1
      }
    }),
    'not json "rate_limits"',
    line(
    {
      primary:
      {
        used_percent: 9
      }
    }),
    '{"x":1}',
  ].join('\n');
  assert.strictEqual(lastRateLimits(text).primary.used_percent, 9);
});

test('lastRateLimitEvent retains the event timestamp', () =>
{
  const timestamp = '2026-10-10T04:17:32.195Z';
  const text = JSON.stringify(
  {
    timestamp,
    payload:
    {
      rate_limits:
      {
        secondary:
        {
          used_percent: 14
        }
      }
    },
  });
  assert.strictEqual(
    lastRateLimitEvent(text).timestampMs,
    Date.parse(timestamp),
  );
});

test('weekly window is found by window_minutes, whichever slot holds it', () =>
{
  const rl = {
    primary:
    {
      used_percent: 30,
      window_minutes: 300,
      resets_at: NOW / 1000 + 100,
    },
    secondary:
    {
      used_percent: 25,
      window_minutes: 10080,
      resets_at: NOW / 1000 + 5 * 86400,
    },
  };
  assert.deepStrictEqual(weeklyFrom(rl, NOW),
  {
    status: 'ok',
    remaining: 75,
    resetsAt: NOW / 1000 + 5 * 86400,
  });
  const swapped = {
    primary: rl.secondary,
    secondary: rl.primary
  };
  assert.strictEqual(weeklyFrom(swapped, NOW).remaining, 75);
});

test('expired reset waits for a fresh observation', () =>
{
  const rl = {
    secondary:
    {
      used_percent: 99,
      window_minutes: 10080,
      resets_at: NOW / 1000 - 10,
    },
  };
  assert.deepStrictEqual(weeklyFrom(rl, NOW),
  {
    status: 'expired',
    remaining: null,
    resetsAt: NOW / 1000 - 10,
    hint: 'Waiting for a new Codex quota observation after reset.',
  });
});

test('no weekly window → noweekly', () =>
{
  assert.strictEqual(
    weeklyFrom(
    {
      primary:
      {
        used_percent: 1,
        window_minutes: 300
      }
    }, NOW)
    .status,
    'noweekly',
  );
});

test('getCodexUsage reads the newest session file under CODEX_HOME', (t) =>
{
  const root = path.join(__dirname, "../../..", '.local', 'tests');
  fs.mkdirSync(root,
  {
    recursive: true
  });
  const home = fs.mkdtempSync(path.join(root, 'codex-'));
  const previousHome = process.env.CODEX_HOME;
  t.after(() =>
  {
    if (previousHome === undefined) delete process.env.CODEX_HOME;
    else process.env.CODEX_HOME = previousHome;
    fs.rmSync(home,
    {
      recursive: true,
      force: true
    });
  });
  const dir = path.join(home, 'sessions', '2026', '10', '09');
  fs.mkdirSync(dir,
  {
    recursive: true
  });
  const future = Math.floor(Date.now() / 1000) + 3 * 86400;
  fs.writeFileSync(
    path.join(dir, 'a.jsonl'),
    line(
    {
      secondary:
      {
        used_percent: 37,
        window_minutes: 10080,
        resets_at: future
      },
    }) + '\n',
  );
  process.env.CODEX_HOME = home;
  const r = getCodexUsage();
  assert.strictEqual(r.status, 'ok');
  assert.strictEqual(r.remaining, 63);
  assert.strictEqual(r.weekly.remaining, 63);
  assert.equal(r.updatedAt, null);
  assert.equal(r.stale, true);
  delete process.env.CODEX_HOME;
});
