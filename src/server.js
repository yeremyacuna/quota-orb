'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { collectUsage, listProviders } = require('./providers');
const { selectMetric, projectExhaustion } = require('./metrics');

const UI_DIR = path.join(__dirname, 'ui');
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; media-src 'none'; manifest-src 'none'";
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };
const STATIC = new Map([
  ['/', 'widget/index.html'], ['/widget/', 'widget/index.html'], ['/widget/app.js', 'widget/app.js'], ['/widget/style.css', 'widget/style.css'],
  ['/dashboard/', 'dashboard/index.html'], ['/dashboard/app.js', 'dashboard/app.js'], ['/dashboard/style.css', 'dashboard/style.css'],
  ['/flyout/', 'flyout/index.html'], ['/flyout/app.js', 'flyout/app.js'], ['/flyout/style.css', 'flyout/style.css'],
  ['/shared/tokens.css', 'shared/tokens.css'], ['/shared/logos.js', 'shared/logos.js'],
]);
const ASSETS = new Map([['/assets/app.png', path.join(__dirname, '..', 'assets', 'app.png')]]);

function createUsageService(settingsStore, historyStore, providerContext = {}) {
  let last = null;
  async function getAll({ force = false } = {}) {
    if (process.env.QUOTA_ORB_DEMO === '1') {
      const now = Date.now();
      return { updatedAt: now, paused: false, primaryMetric: 'fiveHour', providers: [
        { id: 'codex', name: 'Codex', status: 'ok', enabled: true, updatedAt: now - 120000, stale: false, metric: { status: 'ok', remaining: 74, resetsAt: now / 1000 + 10800, label: '5 h' }, fiveHour: { status: 'ok', remaining: 74, resetsAt: now / 1000 + 10800 }, weekly: { status: 'ok', remaining: 86, resetsAt: now / 1000 + 518400 }, history: [{ at: now - 518400000, weeklyRemaining: 94 }, { at: now, weeklyRemaining: 86 }], projectionAt: now + 1036800000 },
        { id: 'claude', name: 'Claude', status: 'ok', enabled: true, updatedAt: now - 300000, stale: false, metric: { status: 'ok', remaining: 62, resetsAt: now / 1000 + 7200, label: '5 h' }, fiveHour: { status: 'ok', remaining: 62, resetsAt: now / 1000 + 7200 }, weekly: { status: 'ok', remaining: 71, resetsAt: now / 1000 + 345600 }, history: [{ at: now - 518400000, weeklyRemaining: 89 }, { at: now, weeklyRemaining: 71 }], projectionAt: now + 777600000 },
      ] };
    }
    const settings = settingsStore.get();
    if (settings.behavior.paused && last && !force) return { ...last, paused: true };
    const values = await collectUsage(settings, providerContext);
    const providers = [];
    for (const configured of settings.providers) {
      const value = values[configured.id];
      if (!value) continue;
      if (value.weekly?.status === 'ok') historyStore.add(configured.id, value);
      const history = historyStore.list(configured.id, 30);
      providers.push({
        ...value, enabled: configured.enabled,
        metric: value.metric || (value.weekly ? selectMetric(value, settings.primaryMetric, history) : { status: value.status, label: settings.primaryMetric }),
        history: history.filter((_, i) => i % Math.max(1, Math.floor(history.length / 28)) === 0).slice(-28),
        projectionAt: projectExhaustion(history),
      });
    }
    last = { providers, updatedAt: Date.now(), paused: false, primaryMetric: settings.primaryMetric };
    return last;
  }
  return { getAll, last: () => last };
}

function startServer({ port = 0, onUpdate, settingsStore, historyStore, providerContext } = {}) {
  if (!settingsStore || !historyStore) {
    const { createSettingsStore } = require('./settings');
    const { createHistoryStore } = require('./history');
    const fallback = path.join(__dirname, '..', '.local', 'server');
    settingsStore ||= createSettingsStore(fallback);
    historyStore ||= createHistoryStore(fallback);
  }
  const usage = createUsageService(settingsStore, historyStore, providerContext);
  const headers = {
    'Cache-Control': 'no-store', 'Content-Security-Policy': CSP,
    'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Resource-Policy': 'same-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY',
  };
  const server = http.createServer(async (req, res) => {
    const host = (req.headers.host || '').split(':')[0];
    if (host !== '127.0.0.1' && host !== 'localhost') { res.writeHead(403); return res.end(); }
    if ((req.headers.origin && req.headers.origin !== `http://${req.headers.host}`) || req.headers['sec-fetch-site'] === 'cross-site') { res.writeHead(403); return res.end(); }
    const url = (req.url || '/').split('?')[0];
    if (req.method !== 'GET') { res.writeHead(405, headers); return res.end(); }
    if (url === '/api/usage') {
      try { const data = await usage.getAll(); onUpdate?.(data); res.writeHead(200, { ...headers, 'Content-Type': 'application/json' }); return res.end(JSON.stringify(data)); }
      catch { res.writeHead(500, headers); return res.end('{"error":"internal"}'); }
    }
    if (url === '/api/providers') { res.writeHead(200, { ...headers, 'Content-Type': 'application/json' }); return res.end(JSON.stringify(listProviders())); }
    if (ASSETS.has(url)) { try { res.writeHead(200, { ...headers, 'Content-Type': 'image/png' }); return res.end(fs.readFileSync(ASSETS.get(url))); } catch { res.writeHead(500, headers); return res.end(); } }
    const relative = STATIC.get(url);
    if (!relative) { res.writeHead(404, headers); return res.end(); }
    try { const file = path.join(UI_DIR, relative); res.writeHead(200, { ...headers, 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' }); res.end(fs.readFileSync(file)); }
    catch { res.writeHead(500, headers); res.end(); }
  });
  return new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', () => resolve({ server, port: server.address().port, usage })); });
}
module.exports = { startServer, createUsageService };
