'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeUsage, readQuota } = require('../src/providers/antigravity');

function fixture(fraction = 0.8, reset = '2030-01-01T00:00:00Z') {
  return {
    status: 'SUCCESS',
    command: {
      name: '/usage',
      data: {
        groups: [
          {
            name: 'Claude Models',
            buckets: [
              { window: 'weekly', remaining_fraction: 0.1, reset_time: reset },
            ],
          },
          {
            name: 'Gemini Models',
            buckets: [
              {
                window: 'weekly',
                remaining_fraction: fraction,
                reset_time: reset,
              },
              { window: '5h', remaining_fraction: 1, reset_time: reset },
            ],
          },
        ],
      },
    },
  };
}

test('Antigravity selects Gemini windows and preserves real zero and 100', () => {
  const value = normalizeUsage(fixture(0), 123, 1000);
  assert.equal(value.weekly.remaining, 0);
  assert.equal(value.fiveHour.remaining, 100);
  assert.equal(value.updatedAt, 123);
  assert.equal(normalizeUsage(fixture(0.8), 123, 1000).weekly.remaining, 80);
});

test('Antigravity rejects missing, count-only, invalid and expired quotas', () => {
  assert.equal(normalizeUsage({}), null);
  for (const invalid of [null, undefined, '0.8', -1, 2]) {
    const payload = fixture();
    payload.command.data.groups[1].buckets[0].remaining_fraction = invalid;
    assert.equal(normalizeUsage(payload, 123, 1000).weekly.status, 'nodata');
  }
  const expired = normalizeUsage(fixture(0.8, '2000-01-01T00:00:00Z'));
  assert.equal(expired.weekly.status, 'expired');
  assert.equal(expired.weekly.remaining, null);
});

test('Antigravity only executes the usage subcommand and sanitizes errors', async () => {
  const value = await readQuota(
    '/official/agy',
    (file, args, options, done) => {
      assert.deepEqual(args, ['usage', '--json']);
      assert.equal(options.windowsHide, true);
      assert.equal(options.timeout, 20000);
      done(null, JSON.stringify(fixture()));
    },
  );
  assert.equal(value.status, 'SUCCESS');
  await assert.rejects(
    readQuota('/official/agy', (file, args, options, done) => {
      done(new Error('sensitive upstream error'), '', 'sensitive stderr');
    }),
    (error) => !error.message.includes('sensitive'),
  );
});
