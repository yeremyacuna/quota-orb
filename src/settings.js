'use strict';
const fs = require('node:fs');
const path = require('node:path');
const
{
  EventEmitter
} = require('node:events');

const LOGO_VARIANTS = require('./logo-variants.json');

// Configuration schema version; this is independent of the application release.
const SCHEMA_VERSION = 4;
const DEFAULTS = Object.freeze(
{
  schemaVersion: SCHEMA_VERSION,
  providers: [
  {
    id: 'codex',
    enabled: false
  },
  {
    id: 'antigravity',
    enabled: false
  }, ],
  primaryMetric: 'fiveHour',
  sources:
  {
    codex: 'live'
  },
  providerMetrics:
  {},
  appAppearance:
  {
    theme: 'dark',
    background: '#0b1018',
    surface: '#111c2b',
    text: '#f8fafc',
    accent: '#34d399',
  },
  appearanceProfiles: [],
  appearance:
  {
    theme: 'glass-dark',
    providerLogos:
    {
      codex: 'codex',
      claude: 'claude',
      antigravity: 'gemini'
    },
    colors:
    {
      good: '#34d399',
      warning: '#fbbf24',
      critical: '#f87171'
    },
    providerColors:
    {
      codex: '#34d399',
      claude: '#D97757',
      openrouter: '#6366f1',
      grok: '#f5f5f5',
      opencode: '#60a5fa',
      antigravity: '#8ab4f8',
      deepseek: '#4d6bfe',
      mistral: '#ff7000',
    },
    providerLogoColors:
    {
      codex: '#ffffff',
      claude: '#D97757',
      openrouter: '#ffffff',
      grok: '#ffffff',
      opencode: '#ffffff',
      antigravity: '#8ab4f8',
      deepseek: '#4d6bfe',
      mistral: '#ff7000',
    },
    thresholds:
    {
      warning: 40,
      critical: 15
    },
    backgroundOpacity: 0.3,
    radius: 14,
    borderVisible: true,
    borderColor: '#ffffff59',
    textShadow: 0.9,
    fontScale: 1,
    widgetScale: 1,
    orientation: 'horizontal',
    ringDirection: 'clockwise',
    orbEffect: 'none',
    orbSpeed: 3,
    orbIntensity: 0.6,
    orbSymbol: 'star',
  },
  behavior:
  {
    flyoutAutoDismiss: true,
    flyoutCloseSeconds: 2,
    shortcutsEnabled: false,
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
    notifications:
    {
      enabled: false,
      levels: [15, 5]
    },
  },
  privacy:
  {
    claudeAutoRefresh: false
  },
});

const clone = (value) => JSON.parse(JSON.stringify(value));
const num = (v, fallback, min, max) =>
  Number.isFinite(Number(v)) ?
  Math.min(max, Math.max(min, Number(v))) :
  fallback;
const bool = (v, fallback) => (typeof v === 'boolean' ? v : fallback);
const color = (v, fallback) =>
  typeof v === 'string' && /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(v) ?
  v :
  fallback;

// Start with complete defaults and normalize the supported input fields.
function validateSettings(input = {})
{
  const d = clone(DEFAULTS);
  const appTheme = input.appAppearance || {};

  d.appAppearance.theme = ['dark', 'light', 'custom'].includes(appTheme.theme) ? appTheme.theme : 'dark';

  for (const key of ['background', 'surface', 'text', 'accent'])
    d.appAppearance[key] = color(appTheme[key], d.appAppearance[key]);
  if (Array.isArray(input.appearanceProfiles))
    d.appearanceProfiles = input.appearanceProfiles.slice(0, 8).filter((p) => p && typeof p.name === 'string').map((p) =>
    {
      const valid = validateSettings(
      {
        appearance: p.appearance,
        appAppearance: p.appAppearance,
      });
      return {
        name: p.name.slice(0, 40),
        symbol: ['circle', 'star', 'bolt', 'moon', 'ball', 'car', 'dragon'].includes(p.symbol) ? p
          .symbol : 'circle',
        appearance: valid.appearance,
        appAppearance: valid.appAppearance,
      };
    });
  const a = input.appearance ||
    {},
    b = input.behavior ||
    {};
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
  const providers = Array.isArray(input.providers) ?
    input.providers
    .filter((p) => p && knownIds.has(p.id))
    .filter((p, i, all) => all.findIndex((q) => q.id === p.id) === i)
    .map((p) => (
    {
      id: p.id,
      enabled: bool(p.enabled, false)
    })) :
    d.providers;
  for (const base of d.providers)
    if (!providers.some((p) => p.id === base.id)) providers.push(base);
  
  d.providers = providers;
  for (const id of knownIds)
  {
    const selected = input.providerMetrics?.[id];

    if (['fiveHour', 'weekly'].includes(selected))
      d.providerMetrics[id] = selected;
  }
  if (['live', 'local'].includes(input.sources?.codex))
  {
    d.sources.codex = input.sources.codex;
  }
  
  d.primaryMetric = ['fiveHour', 'weekly'].includes(input.primaryMetric) ?
    input.primaryMetric :
    d.primaryMetric;
    
  d.appearance.theme = [
      'glass-dark',
      'light',
      'high-contrast',
      'minimal',
      'custom',
    ].includes(a.theme) ?
    a.theme :
    d.appearance.theme;
  d.appearance.colors.good = color(a.colors?.good, d.appearance.colors.good);
  d.appearance.colors.warning = color(
    a.colors?.warning,
    d.appearance.colors.warning,
  );
  d.appearance.colors.critical = color(
    a.colors?.critical,
    d.appearance.colors.critical,
  );
  for (const id of knownIds)
  {
    const fallback =
      id === 'codex' ?
      d.appearance.colors.good :
      d.appearance.providerColors[id];
    
    // For id = 'codex', providerColors[id] is the same property as providerColors.codex.
    d.appearance.providerColors[id] = color(a.providerColors?.[id], fallback);
    
    d.appearance.providerLogoColors[id] = color(
      a.providerLogoColors?.[id],
      d.appearance.providerLogoColors[id],
    );
  }
  // Accept only a bundled variant belonging to this provider.
  for (const [id, variants] of Object.entries(LOGO_VARIANTS))
  {
    const requested = a.providerLogos?.[id];
    const choice = variants.find((item) => item.id === requested);
    d.appearance.providerLogos[id] = choice?.id || variants[0].id;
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
  d.appearance.orientation = ['horizontal', 'vertical'].includes(a.orientation) ?
    a.orientation :
    'horizontal';
  d.appearance.ringDirection = a.ringDirection === 'counterclockwise' ?
    'counterclockwise' :
    'clockwise';
  d.appearance.orbEffect = ['none', 'turbo', 'energy', 'orbit', 'football', 'dragon', 'anime',
      'racing', 'custom'
    ].includes(a.orbEffect) ?
    a.orbEffect :
    'none';
  d.appearance.orbSpeed = num(a.orbSpeed, 3, 1, 10);
  d.appearance.orbIntensity = num(a.orbIntensity, 0.6, 0.2, 1);
  d.appearance.orbSymbol = ['star', 'bolt', 'ball', 'car', 'dragon'].includes(a.orbSymbol) ? a
    .orbSymbol : 'star';
  d.behavior.flyoutAutoDismiss = bool(b.flyoutAutoDismiss, true);
  d.behavior.flyoutCloseSeconds = num(b.flyoutCloseSeconds, 2, 1, 30);
  d.behavior.shortcutsEnabled = bool(b.shortcutsEnabled, false);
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
    ].includes(b.anchor) ?
    b.anchor :
    'none';
  d.behavior.rememberPosition = bool(b.rememberPosition, true);
  d.behavior.launchAtLogin = bool(b.launchAtLogin, false);
  d.behavior.checkUpdates = bool(b.checkUpdates, true);
  d.behavior.language = ['en', 'es'].includes(b.language) ? b.language : 'en';
  // Refresh is continuous; keep this legacy field false when loading older settings.
  d.behavior.paused = false;
  d.behavior.notifications.enabled = bool(b.notifications?.enabled, false);
  const levels = (v) =>
    Array.isArray(v) ?
    [...new Set(v.filter((n) => Number.isFinite(n) && n > 0 && n < 100))]
    .slice(0, 5)
    .sort((a, b) => b - a) :
    [15, 5];
  d.behavior.notifications.levels = levels(b.notifications?.levels);
  d.behavior.notifications.providers = {};
  for (const id of knownIds)
  {
    const rule = b.notifications?.providers?.[id];
    if (rule && typeof rule.enabled === 'boolean')
      d.behavior.notifications.providers[id] = {
        enabled: rule.enabled,
        levels: levels(rule.levels),
      };
  }
  d.privacy.claudeAutoRefresh = bool(input.privacy?.claudeAutoRefresh, false);
  return d;
}

// Adapt legacy configuration and return validated current-schema data; do not write files.
function migrateSettings(input)
{
  if (!input || typeof input !== 'object') return clone(DEFAULTS);
  if (!input.schemaVersion) input = {
    ...input,
    schemaVersion: 1
  };
  // Older versions inserted Claude even when the user had never added it.
  // Keep active connections; an inactive legacy entry remains available in the catalog.
  if (input.schemaVersion < 4 && Array.isArray(input.providers))
    input = {
      ...input,
      providers: input.providers.filter(
        (provider) => provider.id !== 'claude' || provider.enabled,
      )
    };
  return validateSettings(input);
}

// Read settings.json or defaults; set/reset persist data and create the folder if needed.
function createSettingsStore(userData)
{
  const file = path.join(userData, 'settings.json');
  const events = new EventEmitter();
  let current;
  try
  {
    current = migrateSettings(JSON.parse(fs.readFileSync(file, 'utf8')));
  }
  catch
  {
    current = clone(DEFAULTS);
  }

  function persist(next)
  {
    current = validateSettings(next);
    fs.mkdirSync(userData,
    {
      recursive: true
    });
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(current, null, 2),
    {
      mode: 0o600
    });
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
