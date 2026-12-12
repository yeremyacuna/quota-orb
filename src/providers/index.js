'use strict';
const codex = require('./codex');
const claude = require('./claude');
const openrouter = require('./openrouter');
const antigravity = require('./antigravity');

const catalog = [
  codex,
  claude,
  antigravity,
  openrouter,
  {
    id: 'grok',
    name: 'Grok',
    availability: 'manual',
    hint: 'xAI documents team billing usage, not a personal weekly quota.',
  },
  {
    id: 'opencode',
    name: 'OpenCode',
    availability: 'manual',
    hint: 'OpenCode Go limits are visible in its console; no usage API is documented.',
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    availability: 'manual',
    hint: 'A balance API exists, but no maximum or reset window is returned.',
  },
  {
    id: 'mistral',
    name: 'Mistral',
    availability: 'manual',
    hint: 'The Admin API exposes organization consumption, not a personal quota window.',
  },
];
const byId = new Map(catalog.map((p) => [p.id, p]));

function listProviders()
{
  return catalog.map((provider) => (
  {
    id: provider.id,
    name: provider.name,
    availability: provider.availability,
    hint: provider.hint,
    requiresKey: !!provider.requiresKey,
    canConnect: typeof provider.getUsage === 'function',
    externalDomains: provider.externalDomains || [],
  }));
}
async function collectUsage(settings, context = {})
{
  const result = {};
  await Promise.all(
    settings.providers.map(async (
    {
      id,
      enabled
    }) =>
    {
      const provider = byId.get(id);
      if (!provider) return;
      if (!enabled)
      {
        result[id] = {
          id,
          name: provider.name,
          status: 'disabled'
        };
        return;
      }
      if (!provider.getUsage)
      {
        result[id] = {
          id,
          name: provider.name,
          status: provider.availability,
          hint: provider.hint,
        };
        return;
      }
      result[id] = await provider.getUsage(settings, context);
    }),
  );
  return result;
}
module.exports = {
  catalog,
  listProviders,
  collectUsage
};
