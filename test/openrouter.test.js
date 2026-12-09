'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const provider = require('../src/providers/openrouter');

test('OpenRouter requires an encrypted key and converts credits to remaining percent', async (t) => {
  assert.equal(
    (await provider.getUsage({}, { secrets: { get: () => null } })).status,
    'noauth',
  );
  const original = global.fetch;
  t.after(() => {
    global.fetch = original;
  });
  global.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({ data: { total_credits: 100, total_usage: 25 } }),
  });
  const value = await provider.getUsage(
    {},
    { secrets: { get: () => 'encrypted-at-rest-key' } },
  );
  assert.equal(value.status, 'ok');
  assert.equal(value.metric.remaining, 75);
  assert.equal(value.metric.label, 'credits');
});
