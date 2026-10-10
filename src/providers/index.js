'use strict';
const codex = require('./codex');
const claude = require('./claude');

const catalog = [codex, claude,
  { id: 'grok', name: 'Grok', availability: 'not-available', hint: 'No verified personal quota source is configured.' },
  { id: 'openrouter', name: 'OpenRouter', availability: 'manual', hint: 'Account credits are not equivalent to model rate-limit windows.' },
  { id: 'opencode', name: 'OpenCode', availability: 'not-available', hint: 'OpenCode routes other providers and has no universal quota.' },
  { id: 'gemini', name: 'Gemini', availability: 'manual', hint: 'Quota depends on the selected Google API or Cloud project.' },
  { id: 'deepseek', name: 'DeepSeek', availability: 'manual', hint: 'API balance is not a documented personal rate-limit window.' },
  { id: 'mistral', name: 'Mistral', availability: 'manual', hint: 'Workspace billing is not a documented local quota window.' },
];
const byId = new Map(catalog.map((p) => [p.id, p]));
function listProviders() { return catalog.map(({ getUsage, ...meta }) => ({ ...meta })); }
async function collectUsage(settings) {
  const result = {};
  await Promise.all(settings.providers.map(async ({ id, enabled }) => {
    const provider = byId.get(id);
    if (!provider) return;
    if (!enabled) { result[id] = { id, name: provider.name, status: 'disabled' }; return; }
    if (!provider.getUsage) { result[id] = { id, name: provider.name, status: provider.availability, hint: provider.hint }; return; }
    result[id] = await provider.getUsage(settings);
  }));
  return result;
}
module.exports = { catalog, listProviders, collectUsage };
