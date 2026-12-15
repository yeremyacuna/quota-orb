'use strict';

const DAY_MS = 86400000;  // miliseconds
const HOUR_MS = 3600000;  // miliseconds
const clamp = (value) => Math.max(0, Math.min(100, value));

function cycleRows(history, resetsAt, now)
{
  // Legacy history has no cycle identity and must not drive new estimates.
  return history
    .filter(
      (row) =>
      Number.isFinite(row.at) &&
      row.at <= now &&
      Number.isFinite(row.weeklyRemaining) &&
      row.weeklyRemaining >= 0 &&
      row.weeklyRemaining <= 100 &&
      Number.isFinite(resetsAt) &&
      row.weeklyResetsAt === resetsAt,
    )
    .sort((a, b) => a.at - b.at);
}

function consumedToday(history, current, now = Date.now())
{
  if (current?.status !== 'ok' || !Number.isFinite(current.remaining))
    return null;
  const midnight = new Date(now);
  midnight.setHours(0, 0, 0, 0);
  const rows = cycleRows(history, current.resetsAt, now).filter(
    (row) => row.at >= midnight.getTime(),
  );
  // This is consumption since the first sample today, not an official daily quota.
  if (rows.length < 2 || rows.at(-1).at - rows[0].at < 60000) return null;
  if (
    rows.some(
      (row, index) =>
      index > 0 && row.weeklyRemaining > rows[index - 1].weeklyRemaining,
    )
  )
    return null;
  const spent = rows[0].weeklyRemaining - current.remaining;
  return spent >= 0 ? clamp(spent) : null;
}

function dailyBudget(weekly, now = Date.now())
{
  if (
    weekly?.status !== 'ok' ||
    !Number.isFinite(weekly.remaining) ||
    !weekly.resetsAt ||
    weekly.resetsAt * 1000 <= now
  )
    return null;
  const daysRemaining = Math.max(
    1 / 24,
    (weekly.resetsAt * 1000 - now) / DAY_MS,
  );
  return clamp(weekly.remaining / daysRemaining);
}

function selectMetric(usage, mode = 'fiveHour', history = [], now = Date.now(),)
{
  if (mode === 'weekly')
    return {
      ...usage.weekly,
      label: 'week',
      derived: false
    };

  if (mode === 'fiveHour')
  {
    // Preserve the selected window even when it has expired; never silently switch to weekly.
    return {
      ...(usage.fiveHour ||
      {
        status: 'nodata'
      }),
      label: '5 h',
      derived: false,
    };
  }

  const spent = usage.stale ? null : consumedToday(history, usage.weekly, now);
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);

  if (mode === 'today')
  {
    
    if (spent == null)
      return {
        status: 'nodata',
        label: 'today (estimate)',
        derived: true
      };

    return {
      status: 'ok',
      remaining: clamp(100 - spent),
      consumed: spent,
      resetsAt: midnight.getTime() / 1000,
      label: 'today (estimate)',
      derived: true,
    };
  }

  if (mode === 'dailyBudget')
  {
    const budget = dailyBudget(usage.weekly, now);

    if (budget == null || spent == null)
      return {
        status: 'nodata',
        label: 'budget (estimate)',
        derived: true
      };
      
    return {
      status: 'ok',
      remaining: budget ? clamp(100 * (1 - spent / budget)) : 0,
      resetsAt: midnight.getTime() / 1000,
      label: 'budget (estimate)',
      derived: true,
      budget,
    };
  }

  return {
    ...(usage.weekly ||
    {
      status: 'nodata'
    }),
    label: 'week',
    derived: false,
  };
}

function projectExhaustion(history, now = Date.now(), staleMinutes = 30)
{
  const latest = history
    .filter((row) => Number.isFinite(row.at) && row.at <= now)
    .sort((a, b) => a.at - b.at)
    .at(-1);
  if (
    !latest ||
    latest.weeklyResetsAt * 1000 <= now ||
    now - latest.at > staleMinutes * 60000
  )
    return null;
  const rows = cycleRows(history, latest.weeklyResetsAt, now);
  if (rows.length < 3) return null;
  const first = rows[0];
  const last = rows.at(-1);
  const elapsed = last.at - first.at;
  const spent = first.weeklyRemaining - last.weeklyRemaining;
  if (elapsed < HOUR_MS || spent < 1) return null;
  if (
    rows.some(
      (row, index) =>
      index > 0 && row.weeklyRemaining > rows[index - 1].weeklyRemaining,
    )
  )
    return null;
  const projectedAt = last.at + (last.weeklyRemaining / spent) * elapsed;
  if (projectedAt <= now || projectedAt > latest.weeklyResetsAt * 1000)
    return null;
  return projectedAt;
}

module.exports = {
  consumedToday,
  dailyBudget,
  selectMetric,
  projectExhaustion,
};
