// Goal: check how startup arguments select the launch mode.
'use strict';

const test = require('node:test');  // test
const assert = require('node:assert/strict'); // checking

const
{
  launchMode  // start mode
} = require("../../../src/launch");

// Test 1: verify normal and hidden startup modes.
// 1. Pass a startup argument array.
// 2. Select 'hidden' only for the exact flag '--hidden'; otherwise 'dashboard'.
// 3. Compare the returned mode with the expected value.
test('normal launch opens dashboard and --hidden stays silent', () =>
{
  assert.equal(launchMode(['electron']), 'dashboard');
  assert.equal(launchMode(['--hidden']), 'hidden');
});
