'use strict';

// No credentials or renewal requests leave this boundary. A probe only reads quota.
function createActivationGuard(
{
  catalog,
  readUsage,
  settingsStore,
  demo = false,
})
{
  const providers = new Map(catalog.map((provider) => [provider.id, provider]));
  const checks = new Map();
  const pending = new Map();
  const generations = new Map();
  let revision = 0;
  settingsStore.onChanged?.(() =>
  {
    revision++;
  });

  function supported(id)
  {
    return typeof providers.get(id)?.getUsage === 'function';
  }
  async function check(id)
  {
    if (!supported(id)) return {
      ready: false,
      reason: 'unsupported'
    };
    if (demo)
      return {
        ready: ['codex', 'antigravity'].includes(id),
        reason: 'demo'
      };
    if (pending.has(id)) return pending.get(id);
    const generation = generations.get(id) || 0;
    const request = (async () =>
    {
      try
      {
        const settings = settingsStore.get();
        settings.privacy.claudeAutoRefresh = false;
        const value = await readUsage(id, settings);
        const ready =
          value?.status === 'ok' &&
          !value.stale && [value.metric, value.weekly, value.fiveHour].some(
            (window) =>
            window?.status === 'ok' &&
            Number.isFinite(window.remaining) &&
            window.remaining >= 0 &&
            window.remaining <= 100 &&
            ((id === 'openrouter' && window.label === 'credits') ||
              (Number.isFinite(window.resetsAt) &&
                window.resetsAt * 1000 > Date.now())),
          );
        const result = {
          ready,
          reason: ready ? 'ready' : value?.status || 'unavailable',
        };
        if (generation !== (generations.get(id) || 0))
          return {
            ready: false,
            reason: 'unchecked'
          };
        checks.set(id, result);
        return result;
      }
      catch
      {
        const result = {
          ready: false,
          reason: 'unavailable'
        };
        if (generation === (generations.get(id) || 0)) checks.set(id, result);
        return result;
      }
    })().finally(() =>
    {
      if (pending.get(id) === request) pending.delete(id);
    });
    pending.set(id, request);
    return request;
  }

  function observe(snapshot)
  {
    for (const provider of snapshot.providers || [])
    {
      if (provider.status !== 'disabled')
        checks.set(provider.id,
        {
          ready: supported(provider.id) &&
            provider.status === 'ok' &&
            !provider.stale,
          reason: provider.status,
        });
    }
  }

  function state()
  {
    return catalog.map((provider) => (
    {
      id: provider.id,
      supported: supported(provider.id),
      ...(checks.get(provider.id) ||
      {
        ready: false,
        reason: supported(provider.id) ? 'unchecked' : 'unsupported',
      }),
    }));
  }
  async function sanitize(candidate)
  {
    const previous = settingsStore.get();
    const accepted = [];
    for (const provider of candidate.providers || [])
    {
      const existing = previous.providers.find((item) => item.id === provider.id);
      // Membership requires the same verified connection as activation, even when off.
      if (!existing && !(await check(provider.id)).ready) continue;
      accepted.push(provider);
      if (!provider.enabled) continue;
      if (!supported(provider.id))
      {
        provider.enabled = false;
        continue;
      }
      // Preserve tracking across temporary auth/network failures; views show the failure.
      if (existing?.enabled) continue;
      provider.enabled = (await check(provider.id)).ready;
    }
    candidate.providers = accepted;
    return candidate;
  }
  async function persist(candidate)
  {
    const request = ++revision;
    const safe = await sanitize(candidate);
    // A slow connection probe must not revive a toggle the user has since switched off.
    if (request !== revision) return settingsStore.get();
    return settingsStore.set(safe);
  }

  function invalidate(id)
  {
    generations.set(id, (generations.get(id) || 0) + 1);
    pending.delete(id);
    checks.set(id,
    {
      ready: false,
      reason: 'unchecked'
    });
    revision++;
  }
  return {
    supported,
    check,
    observe,
    state,
    sanitize,
    persist,
    invalidate
  };
}
module.exports = {
  createActivationGuard
};
