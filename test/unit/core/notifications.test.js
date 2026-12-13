'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const
{
  crossedLevels
} = require("../../../src/notifications");
test('notifications fire only when remaining quota crosses a threshold', () =>
{
  assert.deepEqual(crossedLevels(16, 14, [15, 5]), [15]);
  assert.deepEqual(crossedLevels(14, 12, [15, 5]), []);
  assert.deepEqual(crossedLevels(20, 4, [15, 5]), [15, 5]);
});

test('master notification switch overrides enabled per-provider rules', () =>
{
  const
  {
    alertsEnabled
  } = require("../../../src/notifications");
  assert.equal(alertsEnabled(
  {
    enabled: false,
    providers:
    {
      codex:
      {
        enabled: true
      }
    }
  }, 'codex'), false);
  assert.equal(alertsEnabled(
  {
    enabled: true,
    providers:
    {
      codex:
      {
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
