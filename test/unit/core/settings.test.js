// Goal: verify settings normalization, migration and persistence.
'use strict';

const test = require('node:test');  // test
const assert = require('node:assert/strict'); // checking

const fs = require('node:fs');  // files
const os = require('node:os');  // operating-system helpers
const path = require('node:path');  // filesystem paths

const
{
  validateSettings, // normalize and validate configuration
  migrateSettings, // adapt legacy configuration, then validate it
  createSettingsStore, // read and persist settings in a chosen folder
} = require("../../../src/settings");

// Test 1: normalize invalid values and reject unknown providers.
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

  // These properties belong to the normalized object returned by validateSettings.
  assert.equal(value.appearance.backgroundOpacity, 1); // Clamp to the maximum, not the default 0.3.
  assert.equal(value.behavior.refreshSeconds, 15); // Clamp to the minimum, not the default 30.
  assert.equal(value.behavior.language, 'en'); // Fall back to a supported language.
  assert.equal(value.appearance.providerColors.codex, '#34d399'); // Inherit the validated good color.
  assert.deepEqual(value.providers.map((p) => p.id),
    ['codex', 'antigravity'],
  );
});

// Test 2: preserve valid colors and replace an invalid provider color.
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

// Test 3: migrate the schema and reload settings saved in a temporary folder.
test('settings migrate and persist atomically', (contextTest) =>
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'quota-orb-settings-')); // Create a unique temporary folder for this test.

  contextTest.after(() => fs.rmSync(dir,  // Remove that temporary folder after the test.
  {
    recursive: true,
    force: true
  }));

  // migrateSettings returns current-schema data; schemaVersion is not the app version. 
  assert.equal(migrateSettings(
  {
    primaryMetric: 'weekly'
  }).schemaVersion, 4);

  const store = createSettingsStore(dir);  // Read settings or defaults; createSettingsStore does not create the folder here.

  store.set(
  {
    ...store.get(), // Spread current properties, then override primaryMetric below.
    primaryMetric: 'weekly'
  });

  assert.equal(createSettingsStore(dir).get().primaryMetric, 'weekly');
});

// Test 4: normalize legacy provider, source and main-metric choices. 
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

// Test 5: use opt-in defaults while preserving existing explicit preferences.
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

// Test 6: preserve active or explicitly added Claude entries during migration.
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

// Test 7: keep valid per-provider windows independent of the main metric.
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
