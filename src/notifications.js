'use strict';

function crossedLevels(previous, current, levels = [15, 5])
{
  if (!Number.isFinite(previous) || !Number.isFinite(current)) return [];

  return levels.filter((level) => 
    previous > level && current <= level)
    .sort((a, b) => b - a);
}
// Keep alert state separate for each provider, metric, and quota cycle.
function createAlertTracker()
{
  const states = new Map();
  return {
    update(provider, enabled, levels = [15, 5])
    {
      const metric = provider.metric;
      const key = [
        provider.id,
        metric?.label,
        metric?.resetsAt ?? 'no-reset',
      ].join(':');
      let state = states.get(key);
      if (!state)
      {
        state = {
          previous: null,
          sent: new Set()
        };
        states.set(key, state);
      }
      if (states.size > 100) states.delete(states.keys().next().value);
      if (
        !enabled ||
        provider.stale ||
        metric?.derived ||
        metric?.status !== 'ok' ||
        !Number.isFinite(metric.remaining)
      )
      {
        state.previous = null;
        return [];
      }
      const crossed = crossedLevels(
        state.previous,
        metric.remaining,
        levels,
      ).filter((level) => !state.sent.has(level));
      state.previous = metric.remaining;
      // Mark all crossed levels, but show only the most urgent notification.
      for (const level of crossed) state.sent.add(level);
      return crossed.slice(-1);
    },
  };
}

// The main switch always takes precedence over a provider-specific rule.
function alertsEnabled(settings, providerId, supported = true)
{
  return !!(supported && settings.enabled && settings.providers?.[providerId]?.enabled !== false);
}

module.exports = {
  crossedLevels,
  createAlertTracker,
  alertsEnabled
};
