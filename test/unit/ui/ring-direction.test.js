const test = require('node:test'),
  assert = require('node:assert/strict');
const
{
  validateSettings
} = require("../../../src/settings");
const
{
  ringTransform
} = require("../../../src/ui/shared/usage-state");
test('ring consumption defaults clockwise and the previous direction remains selectable', () =>
{
  assert.equal(validateSettings().appearance.ringDirection, 'clockwise');
  assert.equal(validateSettings(
  {
    appearance:
    {
      ringDirection: 'invalid'
    }
  }).appearance.ringDirection, 'clockwise');
  assert.equal(validateSettings(
  {
    appearance:
    {
      ringDirection: 'counterclockwise'
    }
  }).appearance.ringDirection, 'counterclockwise');
  assert.ok(ringTransform('clockwise').includes('scale(1 -1)'));
  assert.equal(ringTransform('counterclockwise'), 'rotate(-90 26 26)');
});
