'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const
{
  validateSettings
} = require("../../../src/settings");
const
{
  resetText
} = require("../../../src/ui/shared/usage-state");
test('detail seconds count down locally and do not fabricate a reset', () =>
{
  assert.equal(resetText(190, 'es', 100000, true), '1 min 30 s');
  assert.equal(resetText(190, 'es', 101000, true), '1 min 29 s');
  assert.equal(resetText(190, 'es', 190000, true), '-');
  assert.equal(resetText(null, 'es', 100000, true), '-');
});
test('custom animation settings are bounded and profile symbols survive validation', () =>
{
  const settings = validateSettings(
  {
    appearance:
    {
      orbEffect: 'custom',
      orbSpeed: 100,
      orbIntensity: -1,
      orbSymbol: 'dragon'
    },
    appearanceProfiles: [
    {
      name: 'Focus',
      symbol: 'bolt',
      appearance:
      {
        orbEffect: 'racing'
      }
    }]
  });
  assert.equal(settings.appearance.orbSpeed, 10);
  assert.equal(settings.appearance.orbIntensity, 0.2);
  assert.equal(settings.appearance.orbSymbol, 'dragon');
  assert.equal(settings.appearanceProfiles[0].symbol, 'bolt');
  assert.equal(settings.appearanceProfiles[0].appearance.orbEffect, 'racing');
  assert.equal(validateSettings(
  {
    appearance:
    {
      orbSymbol: 'url(x)',
      orbEffect: 'script'
    }
  }).appearance.orbSymbol, 'star');
});
