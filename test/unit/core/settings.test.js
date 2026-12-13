'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const
{
  validateSettings,
  migrateSettings,
  createSettingsStore,
} = require("../../../src/settings");

test('settings validation clamps values and rejects unknown providers', () =>
{
  const value = validateSettings(
  {
    providers: [
    {
      id: 'evil',
      enabled: true
    },
    {
      id: 'codex',
      enabled: false
    }, ],
    appearance:
    {
      backgroundOpacity: 9
    },
    behavior:
    {
      refreshSeconds: 1,
      language: 'xx'
    },
  });
  assert.equal(value.appearance.backgroundOpacity, 1);
  assert.equal(value.behavior.refreshSeconds, 15);
  assert.equal(value.behavior.language, 'en');
  assert.equal(value.appearance.providerColors.codex, '#34d399');
  assert.deepEqual(
    value.providers.map((p) => p.id),
    ['codex', 'antigravity'],
  );
});

test('provider colors are validated independently and preserve the legacy good color', () =>
{
  const value = validateSettings(
  {
    appearance:
    {
      colors:
      {
        good: '#123456'
      },
      providerColors:
      {
        claude: '#abcdef',
        codex: 'invalid'
      },
      providerLogoColors:
      {
        antigravity: '#112233'
      },
    },
  });
  assert.equal(value.appearance.providerColors.codex, '#123456');
  assert.equal(value.appearance.providerColors.claude, '#abcdef');
  assert.equal(value.appearance.providerLogoColors.antigravity, '#112233');
});

test('settings migrate and persist atomically', (t) =>
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'quota-orb-settings-'));
  t.after(() => fs.rmSync(dir,
  {
    recursive: true,
    force: true
  }));
  assert.equal(migrateSettings(
  {
    primaryMetric: 'weekly'
  }).schemaVersion, 4);
  const store = createSettingsStore(dir);
  store.set(
  {
    ...store.get(),
    primaryMetric: 'weekly'
  });
  assert.equal(createSettingsStore(dir).get().primaryMetric, 'weekly');
});

test('v2 removes duplicate Gemini, derived main metrics, and ambiguous source modes', () =>
{
  const value = validateSettings(
  {
    providers: [
    {
      id: 'gemini',
      enabled: true
    },
    {
      id: 'antigravity',
      enabled: true
    }, ],
    sources:
    {
      codex: 'auto'
    },
    primaryMetric: 'dailyBudget',
  });
  assert.equal(value.sources.codex, 'live');
  assert.equal(value.primaryMetric, 'fiveHour');
  assert.equal(
    value.providers.some((provider) => provider.id === 'gemini'),
    false,
  );
  assert.equal(
    value.providers.filter((provider) => provider.id === 'antigravity').length,
    1,
  );
});

test('fresh installs are opt-in; existing explicit provider preferences survive', () =>
{
  const fresh = validateSettings();
  assert.equal(
    fresh.providers.some((provider) => provider.enabled),
    false,
  );
  assert.equal(fresh.behavior.launchAtLogin, false);
  assert.equal(fresh.behavior.checkUpdates, true);
  const existing = migrateSettings(
  {
    providers: [
    {
      id: 'codex',
      enabled: true
    },
    {
      id: 'claude',
      enabled: false
    }, ],
    behavior:
    {
      launchAtLogin: true,
      checkUpdates: false
    },
  });
  assert.equal(existing.providers.find((p) => p.id === 'codex').enabled, true);
  assert.equal(
    existing.providers.some((p) => p.id === 'claude'),
    false,
  );
  assert.equal(existing.behavior.launchAtLogin, true);
  assert.equal(existing.behavior.checkUpdates, false);
});

test('legacy inactive Claude returns to the catalog; active and newly added entries survive', () =>
{
  const providers = [
  {
    id: 'claude',
    enabled: true
  }];
  assert.equal(migrateSettings(
  {
    schemaVersion: 2,
    providers
  }).providers[0].enabled, true);
  assert.equal(validateSettings().providers.some((p) => p.id === 'claude'), false);
  const added = validateSettings(
  {
    providers: [
    {
      id: 'claude',
      enabled: false
    }]
  });
  assert.equal(migrateSettings(added).providers.some((p) => p.id === 'claude'), true);
});

test(
  'per-provider window preferences are explicit, validated, and independent of the global metric',
  () =>
  {
    const settings = validateSettings(
    {
      primaryMetric: 'fiveHour',
      providerMetrics:
      {
        antigravity: 'weekly',
        codex: 'automatic',
        evil: 'weekly',
      },
    });
    assert.equal(settings.primaryMetric, 'fiveHour');
    assert.deepEqual(settings.providerMetrics,
    {
      antigravity: 'weekly'
    });
    assert.deepEqual(validateSettings().providerMetrics,
    {});
  });
