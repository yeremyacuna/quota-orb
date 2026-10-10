'use strict';
const fs = require('node:fs');
const path = require('node:path');

function createHistoryStore(userData, retentionDays = 30) {
  const file = path.join(userData, 'history.json');
  let rows = [];
  try { const value = JSON.parse(fs.readFileSync(file, 'utf8')); if (Array.isArray(value)) rows = value; } catch {}
  const clean = (now = Date.now()) => {
    const cutoff = now - retentionDays * 86400e3;
    rows = rows.filter((r) => Number.isFinite(r.at) && r.at >= cutoff && typeof r.provider === 'string' && Number.isFinite(r.weeklyRemaining));
  };
  const save = () => { fs.mkdirSync(userData, { recursive: true }); fs.writeFileSync(file, JSON.stringify(rows), { mode: 0o600 }); };
  clean();
  return {
    add(provider, usage, now = Date.now()) {
      if (usage?.weekly?.status !== 'ok') return;
      const recent = rows.at(-1);
      if (recent && recent.provider === provider && now - recent.at < 5 * 60000 && recent.weeklyRemaining === usage.weekly.remaining) return;
      rows.push({ at: now, provider, weeklyRemaining: usage.weekly.remaining, shortRemaining: usage.fiveHour?.status === 'ok' ? usage.fiveHour.remaining : null });
      clean(now); save();
    },
    list: (provider, days = retentionDays) => { clean(); const cutoff = Date.now() - days * 86400e3; return rows.filter((r) => r.provider === provider && r.at >= cutoff).map((r) => ({ ...r })); },
    clear: () => { rows = []; save(); },
    file,
  };
}
module.exports = { createHistoryStore };
