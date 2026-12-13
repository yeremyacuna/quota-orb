'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const
{
  listProviders
} = require("../../../src/providers");

test('provider catalog has unique ids and explicit availability', () =>
{
  const list = listProviders();
  assert.equal(new Set(list.map((p) => p.id)).size, list.length);
  assert.equal(list.find((p) => p.id === 'codex').availability, 'supported');
  assert.equal(
    list.find((p) => p.id === 'claude').availability,
    'experimental',
  );
  for (const provider of list) assert.ok(provider.availability);
});
