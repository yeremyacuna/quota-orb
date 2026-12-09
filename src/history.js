'use strict';
const fs = require('node:fs');
const path = require('node:path');

function createHistoryStore(userData, retentionDays = 30) {
  const file = path.join(userData, 'history.json');
  let rows = [];
  try {
    const stored = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (Array.isArray(stored)) rows = stored;
  } catch {
    // Missing or corrupt history starts empty; settings and secrets are unaffected.
  }
  function clean(now = Date.now()) {
    const cutoff = now - retentionDays * 86400000;
    rows = rows.filter(
      (row) =>
        Number.isFinite(row.at) &&
        row.at >= cutoff &&
        row.at <= now &&
        typeof row.provider === 'string' &&
        Number.isFinite(row.weeklyRemaining) &&
        row.weeklyRemaining >= 0 &&
        row.weeklyRemaining <= 100,
    );
    rows.sort((a, b) => a.at - b.at);
  }
  function save() {
    fs.mkdirSync(userData, { recursive: true });
    const temporary = file + '.tmp';
    fs.writeFileSync(temporary, JSON.stringify(rows), { mode: 0o600 });
    fs.renameSync(temporary, file);
  }
  clean();
  return {
    add(provider, usage, now = Date.now()) {
      const weekly = usage?.weekly;
      const observedAt = usage?.updatedAt;
      if (
        usage?.stale ||
        weekly?.status !== 'ok' ||
        !Number.isFinite(weekly.remaining) ||
        !Number.isFinite(observedAt) ||
        observedAt > now ||
        !Number.isFinite(weekly.resetsAt) ||
        weekly.resetsAt * 1000 <= now
      )
        return;
      const recent = rows.filter((row) => row.provider === provider).at(-1);
      // Polling the same source observation must not manufacture history samples.
      if (recent && observedAt <= recent.at) return;
      rows.push({
        at: observedAt,
        provider,
        weeklyRemaining: weekly.remaining,
        weeklyResetsAt: weekly.resetsAt,
        shortRemaining:
          usage.fiveHour?.status === 'ok' ? usage.fiveHour.remaining : null,
      });
      clean(now);
      save();
    },
    list(provider, days = retentionDays) {
      clean();
      const cutoff = Date.now() - days * 86400000;
      return rows
        .filter((row) => row.provider === provider && row.at >= cutoff)
        .map((row) => ({ ...row }));
    },
    clear() {
      rows = [];
      save();
    },
    file,
  };
}
module.exports = { createHistoryStore };
