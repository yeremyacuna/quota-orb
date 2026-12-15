// Goal: verify quota threshold crossings and notification permissions.
'use strict';

const test = require('node:test');  // test
const assert = require('node:assert/strict'); // checking

// Imports of /src/notifications
const
{
  crossedLevels, // crossed quota thresholds
  alertsEnabled // notification permission
} = require("../../../src/notifications");

// Test 1: return each threshold crossed from above to at or below its value.
test('notifications fire only when remaining quota crosses a threshold', () =>
{
  assert.deepEqual(crossedLevels(16, 14, [15, 5]), [15]);
  assert.deepEqual(crossedLevels(14, 12, [15, 5]), []);
  assert.deepEqual(crossedLevels(20, 4, [15, 5]), [15, 5]);
});

// Test 2: check the settings object, provider ID and optional support flag.
test('master notification switch overrides enabled per-provider rules', () =>
{
  assert.equal(alertsEnabled(
  {
    enabled: false,
      
    providers:
    {
      codex: {
        enabled: true
      }
    }
  },'codex'), false);
  
  assert.equal(alertsEnabled(
  {
    enabled: true,
    providers:
    {
      codex: {
        enabled: false
      }
    }
  }, 'codex'), false);

  assert.equal(alertsEnabled(
  {
    enabled: true,
    providers:
    {}
  }, 'codex'), true);

  assert.equal(alertsEnabled(  
  {
    enabled: true
  }, 'codex', false), false);
}); 