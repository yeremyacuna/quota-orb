'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { EventEmitter } = require('node:events');

const SCHEMA_VERSION = 2;
const DEFAULTS = Object.freeze({
  schemaVersion: SCHEMA_VERSION,
  providers: [
    { id: 'codex', enabled: false },
    { id: 'claude', enabled: false },
    { id: 'antigravity', enabled: false },
  ],
  primaryMetric: 'fiveHour',
  sources: { codex: 'live' },
  appearance: {
    theme: 'glass-dark',
    colors: { good: '#34d399', warning: '#fbbf24', critical: '#f87171' },
    providerColors: {
      codex: '#34d399',
      claude: '#D97757',
      openrouter: '#6366f1',
      grok: '#f5f5f5',
      opencode: '#60a5fa',
      antigravity: '#8ab4f8',
      deepseek: '#4d6bfe',
      mistral: '#ff7000',
    },
    providerLogoColors: {
      codex: '#ffffff',
      claude: '#D97757',
      openrouter: '#ffffff',
      grok: '#ffffff',
      opencode: '#ffffff',
      antigravity: '#8ab4f8',
      deepseek: '#4d6bfe',
      mistral: '#ff7000',
    },
    thresholds: { warning: 40, critical: 15 },
    backgroundOpacity: 0.3,
    radius: 14,
    borderVisible: true,
    borderColor: '#ffffff59',
    textShadow: 0.9,
    fontScale: 1,
    widgetScale: 1,
    orientation: 'horizontal',
  },
  behavior: {
    refreshSeconds: 30,
    staleMinutes: 30,
    alwaysOnTop: true,
    lockPosition: false,
    clickThrough: false,
    anchor: 'none',
    rememberPosition: true,
    launchAtLogin: false,
    checkUpdates: true,
    language: 'en',
    paused: false,
    notifications: { enabled: false, levels: [15, 5] },
  },
  privacy: { claudeAutoRefresh: false },
});

const clone = (value) => JSON.parse(JSON.stringify(value));
const num = (v, fallback, min, max) =>
  Number.isFinite(Number(v))
    ? Math.min(max, Math.max(min, Number(v)))
    : fallback;
const bool = (v, fallback) => (typeof v === 'boolean' ? v : fallback);
const color = (v, fallback) =>
  typeof v === 'string' && /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(v)
    ? v
    : fallback;

function validateSettings(input = {}) {
  const d = clone(DEFAULTS);
  const a = input.appearance || {},
    b = input.behavior || {};
  const knownIds = new Set([
    'codex',
    'claude',
    'grok',
    'openrouter',
    'opencode',
    'antigravity',
    'deepseek',
    'mistral',
  ]);
  const providers = Array.isArray(input.providers)
    ? input.providers
        .filter((p) => p && knownIds.has(p.id))
        .filter((p, i, all) => all.findIndex((q) => q.id === p.id) === i)
        .map((p) => ({ id: p.id, enabled: bool(p.enabled, false) }))
    : d.providers;
  for (const base of d.providers)
    if (!providers.some((p) => p.id === base.id)) providers.push(base);
  d.providers = providers;
  if (['live', 'local'].includes(input.sources?.codex)) {
    d.sources.codex = input.sources.codex;
  }
  d.primaryMetric = ['fiveHour', 'weekly'].includes(input.primaryMetric)
    ? input.primaryMetric
    : d.primaryMetric;
  d.appearance.theme = [
    'glass-dark',
    'light',
    'high-contrast',
    'minimal',
    'custom',
  ].includes(a.theme)
    ? a.theme
    : d.appearance.theme;
  d.appearance.colors.good = color(a.colors?.good, d.appearance.colors.good);
  d.appearance.colors.warning = color(
    a.colors?.warning,
    d.appearance.colors.warning,
  );
  d.appearance.colors.critical = color(
    a.colors?.critical,
    d.appearance.colors.critical,
  );
  for (const id of knownIds) {
    const fallback =
      id === 'codex'
        ? d.appearance.colors.good
        : d.appearance.providerColors[id];
    d.appearance.providerColors[id] = color(a.providerColors?.[id], fallback);
    d.appearance.providerLogoColors[id] = color(
      a.providerLogoColors?.[id],
      d.appearance.providerLogoColors[id],
    );
  }
  d.appearance.thresholds.warning = num(a.thresholds?.warning, 40, 1, 99);
  d.appearance.thresholds.critical = num(
    a.thresholds?.critical,
    15,
    0,
    d.appearance.thresholds.warning,
  );
  d.appearance.backgroundOpacity = num(a.backgroundOpacity, 0.3, 0, 1);
  d.appearance.radius = num(a.radius, 14, 0, 32);
  d.appearance.borderVisible = bool(a.borderVisible, true);
  d.appearance.borderColor = color(a.borderColor, d.appearance.borderColor);
  d.appearance.textShadow = num(a.textShadow, 0.9, 0, 1);
  d.appearance.fontScale = num(a.fontScale, 1, 0.75, 1.5);
  d.appearance.widgetScale = num(a.widgetScale, 1, 0.75, 2);
  d.appearance.orientation = ['horizontal', 'vertical'].includes(a.orientation)
    ? a.orientation
    : 'horizontal';
  d.behavior.refreshSeconds = num(b.refreshSeconds, 30, 15, 3600);
  d.behavior.staleMinutes = num(b.staleMinutes, 30, 1, 1440);
  d.behavior.alwaysOnTop = bool(b.alwaysOnTop, true);
  d.behavior.lockPosition = bool(b.lockPosition, false);
  d.behavior.clickThrough = bool(b.clickThrough, false);
  d.behavior.anchor = [
    'none',
    'top-left',
    'top-right',
    'bottom-left',
    'bottom-right',
  ].includes(b.anchor)
    ? b.anchor
    : 'none';
  d.behavior.rememberPosition = bool(b.rememberPosition, true);
  d.behavior.launchAtLogin = bool(b.launchAtLogin, false);
  d.behavior.checkUpdates = bool(b.checkUpdates, true);
  d.behavior.language = ['en', 'es'].includes(b.language) ? b.language : 'en';
  // Refresh is continuous; keep this legacy field false when loading older settings.
  d.behavior.paused = false;
  d.behavior.notifications.enabled = bool(b.notifications?.enabled, false);
  d.privacy.claudeAutoRefresh = bool(input.privacy?.claudeAutoRefresh, false);
  return d;
}

function migrateSettings(input) {
  if (!input || typeof input !== 'object') return clone(DEFAULTS);
  if (!input.schemaVersion) input = { ...input, schemaVersion: 1 };
  return validateSettings(input);
}

function createSettingsStore(userData) {
  const file = path.join(userData, 'settings.json');
  const events = new EventEmitter();
  let current;
  try {
    current = migrateSettings(JSON.parse(fs.readFileSync(file, 'utf8')));
  } catch {
    current = clone(DEFAULTS);
  }
  function persist(next) {
    current = validateSettings(next);
    fs.mkdirSync(userData, { recursive: true });
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(current, null, 2), { mode: 0o600 });
    fs.renameSync(tmp, file);
    events.emit('changed', clone(current));
    return clone(current);
  }
  return {
    get: () => clone(current),
    set: persist,
    reset: () => persist(DEFAULTS),
    onChanged: (fn) => events.on('changed', fn),
    file,
  };
}

module.exports = {
  SCHEMA_VERSION,
  DEFAULTS,
  validateSettings,
  migrateSettings,
  createSettingsStore,
};
