'use strict';
const
{
  validateSettings
} = require('./settings');

// Only visual and notification preferences travel between computers.
// Accounts, startup permissions, folders and prompts stay on this computer.
const BEHAVIOR_KEYS = [
  'language',
  'refreshSeconds',
  'staleMinutes',
  'flyoutAutoDismiss',
  'flyoutCloseSeconds',
  'notifications',
];

function portable(settings)
{
  const valid = validateSettings(settings);
  return {
    appearance: valid.appearance,
    appAppearance: valid.appAppearance,
    appearanceProfiles: valid.appearanceProfiles,
    primaryMetric: valid.primaryMetric,
    providerMetrics: valid.providerMetrics,
    behavior: Object.fromEntries(
      BEHAVIOR_KEYS.map((key) => [key, valid.behavior[key]]),
    ),
  };
}

function exportPreferences(settings)
{
  return JSON.stringify(
    {
      format: 'quota-orb-preferences',
      version: 1,
      preferences: portable(settings),
    },
    null,
    2,
  );
}

function importPreferences(text, current)
{
  if (typeof text !== 'string' || Buffer.byteLength(text) > 262144)
    throw new Error('Invalid preferences file');
  const document = JSON.parse(text);
  if (
    document.format !== 'quota-orb-preferences' ||
    document.version !== 1 ||
    !document.preferences
  )
    throw new Error('Unsupported preferences file');
  const next = portable(document.preferences);
  return validateSettings(
  {
    ...current,
    ...next,
    behavior:
    {
      ...current.behavior,
      ...next.behavior
    },
  });
}
module.exports = {
  exportPreferences,
  importPreferences
};
