'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const
{
  launchMode
} = require("../../../src/launch");
test('normal launch opens dashboard and --hidden stays silent', () =>
{
  assert.equal(launchMode(['electron', '.']), 'dashboard');
  assert.equal(launchMode(['Quota Orb.exe', '--hidden']), 'hidden');
});
