'use strict';
const clamp = (n) => Math.max(0, Math.min(100, n));

function consumedToday(history, current, now = Date.now()) {
  if (!current || current.status !== 'ok') return null;
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  const first = history.find((r) => r.at >= start.getTime() && Number.isFinite(r.weeklyRemaining));
  return first ? clamp(first.weeklyRemaining - current.remaining) : 0;
}
function dailyBudget(weekly, now = Date.now()) {
  if (!weekly || weekly.status !== 'ok' || !weekly.resetsAt) return null;
  const days = Math.max(1 / 24, (weekly.resetsAt * 1000 - now) / 86400e3);
  return clamp(weekly.remaining / days);
}
function selectMetric(usage, mode = 'fiveHour', history = [], now = Date.now()) {
  if (mode === 'weekly') return { ...usage.weekly, label: 'week', derived: false };
  if (mode === 'fiveHour' && usage.fiveHour?.status === 'ok') return { ...usage.fiveHour, label: '5 h', derived: false };
  if (mode === 'today') {
    const spent = consumedToday(history, usage.weekly, now);
    return spent == null ? { status: 'nodata', label: 'today', derived: true } : { status: 'ok', remaining: clamp(100 - spent), consumed: spent, resetsAt: new Date(now).setHours(24, 0, 0, 0) / 1000, label: 'today', derived: true };
  }
  if (mode === 'dailyBudget') {
    const budget = dailyBudget(usage.weekly, now);
    const spent = consumedToday(history, usage.weekly, now);
    if (budget == null || spent == null) return { status: 'nodata', label: 'budget', derived: true };
    return { status: 'ok', remaining: budget ? clamp(100 * (1 - spent / budget)) : 0, resetsAt: new Date(now).setHours(24, 0, 0, 0) / 1000, label: 'budget', derived: true, budget };
  }
  return { ...(usage.weekly || { status: 'nodata' }), label: 'week', derived: false };
}
function projectExhaustion(history) {
  const usable = history.filter((r) => Number.isFinite(r.at) && Number.isFinite(r.weeklyRemaining));
  if (usable.length < 2) return null;
  const first = usable[0], last = usable.at(-1), elapsed = last.at - first.at, spent = first.weeklyRemaining - last.weeklyRemaining;
  if (elapsed <= 0 || spent <= 0) return null;
  return last.at + (last.weeklyRemaining / spent) * elapsed;
}
module.exports = { consumedToday, dailyBudget, selectMetric, projectExhaustion };
