'use strict';
const fs = require('node:fs');
const path = require('node:path');

function createHistoryStore(userData, retentionDays = 30)
{
  const file = path.join(userData, 'history.json');
  let rows = [];
  try
  {
    const stored = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (Array.isArray(stored)) rows = stored;
  }
  catch
  {
    // Missing or corrupt history starts empty; settings and secrets are unaffected.
  }

  function clean(now = Date.now())
  {
    const cutoff = now - retentionDays * 86400000;
    rows = rows.filter(
      (row) =>
      Number.isFinite(row.at) &&
      row.at >= cutoff &&
      row.at <= now &&
      typeof row.provider === 'string' && [row.weeklyRemaining, row.shortRemaining].some(
        (value) => Number.isFinite(value) && value >= 0 && value <= 100,
      ),
    );
    rows.sort((a, b) => a.at - b.at);
  }

  function save()
  {
    fs.mkdirSync(userData,
    {
      recursive: true
    });
    const temporary = file + '.tmp';
    fs.writeFileSync(temporary, JSON.stringify(rows),
    {
      mode: 0o600
    });
    fs.renameSync(temporary, file);
  }
  clean();
  return {
    add(provider, usage, now = Date.now())
    {
      const observedAt = usage?.updatedAt;
      const valid = (window) =>
        window?.status === 'ok' &&
        Number.isFinite(window.remaining) &&
        window.remaining >= 0 &&
        window.remaining <= 100 &&
        Number.isFinite(window.resetsAt) &&
        window.resetsAt * 1000 > now;
      const weekly = valid(usage?.weekly) ? usage.weekly : null;
      const short = valid(usage?.fiveHour) ? usage.fiveHour : null;
      if (
        usage?.stale ||
        (!weekly && !short) ||
        !Number.isFinite(observedAt) ||
        observedAt > now
      )
        return;
      const recent = rows.filter((row) => row.provider === provider).at(-1);
      // Polling the same source observation must not manufacture history samples.
      if (recent && observedAt <= recent.at) return;
      rows.push(
      {
        at: observedAt,
        provider,
        weeklyRemaining: weekly?.remaining ?? null,
        weeklyResetsAt: weekly?.resetsAt ?? null,
        shortRemaining: short?.remaining ?? null,
        shortResetsAt: short?.resetsAt ?? null,
      });
      clean(now);
      save();
    },
    list(provider, days = retentionDays)
    {
      clean();
      const cutoff = Date.now() - days * 86400000;
      return rows
        .filter((row) => row.provider === provider && row.at >= cutoff)
        .map((row) => (
        {
          ...row
        }));
    },
    clear()
    {
      rows = [];
      save();
    },
    file,
  };
}
module.exports = {
  createHistoryStore
};
