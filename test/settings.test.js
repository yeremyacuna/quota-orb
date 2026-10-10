'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { validateSettings, migrateSettings, createSettingsStore } = require('../src/settings');

test('settings validation clamps values and rejects unknown providers', () => {
  const value = validateSettings({ providers: [{ id: 'evil', enabled: true }, { id: 'codex', enabled: false }], appearance: { backgroundOpacity: 9 }, behavior: { refreshSeconds: 1, language: 'xx' } });
  assert.equal(value.appearance.backgroundOpacity, 1);
  assert.equal(value.behavior.refreshSeconds, 30);
  assert.equal(value.behavior.language, 'en');
  assert.deepEqual(value.providers.map((p) => p.id), ['codex', 'claude']);
});

test('settings migrate and persist atomically', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'quota-orb-settings-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.equal(migrateSettings({ primaryMetric: 'weekly' }).schemaVersion, 1);
  const store = createSettingsStore(dir);
  store.set({ ...store.get(), primaryMetric: 'weekly' });
  assert.equal(createSettingsStore(dir).get().primaryMetric, 'weekly');
});
