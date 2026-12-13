'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const
{
  validateSettings
} = require("../../../src/settings");

function loadLogos()
{
  const context = {
    window:
    {}
  };
  vm.runInNewContext(fs.readFileSync('src/ui/shared/logos.js', 'utf8'), context);
  return context.window.QuotaLogos;
}

test('logo variants are restricted per provider and preserve existing defaults', () =>
{
  const defaults = validateSettings(
  {});
  assert.equal(defaults.appearance.providerLogos.antigravity, 'gemini');
  const next = validateSettings(
  {
    appearance:
    {
      providerLogos:
      {
        claude: 'claudecode',
        antigravity: 'antigravity',
        codex: 'google'
      }
    }
  });
  assert.equal(next.appearance.providerLogos.claude, 'claudecode');
  assert.equal(next.appearance.providerLogos.antigravity, 'antigravity');
  assert.equal(next.appearance.providerLogos.codex, 'codex');
  assert.deepEqual(next.providers, defaults.providers);
  assert.deepEqual(next.providerMetrics, defaults.providerMetrics);
});

test('all surfaces use bundled variants and escape accessible labels', () =>
{
  const logos = loadLogos();
  const original = logos.svg('antigravity', 'Antigravity');
  logos.setVariants(
  {
    antigravity: 'antigravity',
    claude: 'claudecode'
  });
  assert.notEqual(logos.svg('antigravity', 'Antigravity'), original);
  assert.match(logos.svg('antigravity', 'Antigravity'), /m19\.94/);
  assert.notEqual(logos.svg('claude', 'Claude'), logos.svg('claude', 'Claude', 'claude'));
  assert.match(logos.svg('claude', '" onload="bad'), /&quot; onload=&quot;bad/);
  assert.doesNotMatch(logos.svg('claude', '" onload="bad'), /aria-label=""/);
  logos.setVariants(
  {
    antigravity: 'https://untrusted.test/icon.svg'
  });
  assert.equal(logos.svg('antigravity', 'Antigravity'), original);
  for (const id of ['claude', 'antigravity'])
  {
    for (const option of logos.options(id))
    {
      const drawing = logos.svg(id, option.label, option.id);
      assert.match(drawing, /viewBox="0 0 24 24"/);
      assert.doesNotMatch(drawing, /<script|<image|href=/);
    }
  }
});
