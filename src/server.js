'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const
{
  collectUsage,
  listProviders
} = require('./providers');
const
{
  selectMetric
} = require('./metrics');

const UI_DIR = path.join(__dirname, 'ui');
const CSP =
  "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; media-src 'none'; manifest-src 'none'";
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
};
const STATIC = new Map([
  ['/', 'widget/index.html'],
  ['/widget/', 'widget/index.html'],
  ['/widget/app.js', 'widget/app.js'],
  ['/widget/style.css', 'widget/style.css'],
  ['/dashboard/', 'dashboard/index.html'],
  ['/dashboard/app.js', 'dashboard/app.js'],
  ['/dashboard/workspace.js', 'dashboard/workspace.js'],
  ['/dashboard/ai-space.js', 'dashboard/ai-space.js'],
  ['/dashboard/ai-space.css', 'dashboard/ai-space.css'],
  ['/dashboard/style.css', 'dashboard/style.css'],
  ['/flyout/', 'flyout/index.html'],
  ['/flyout/app.js', 'flyout/app.js'],
  ['/flyout/style.css', 'flyout/style.css'],
  ['/shared/tokens.css', 'shared/tokens.css'],
  ['/shared/orb-effects.css', 'shared/orb-effects.css'],
  ['/shared/logos.js', 'shared/logos.js'],
  ['/shared/usage-state.js', 'shared/usage-state.js'],
]);
const ASSETS = new Map([
  ['/assets/app.png', path.join(__dirname, '..', 'assets', 'app.png')],
]);

function createUsageService(
  settingsStore,
  historyStore,
  providerContext = {},
  collector = collectUsage,
)
{
  let last = null;
  let pending = null;

  function quotaSettingsKey(settings)
  {
    return JSON.stringify(
    {
      providers: settings.providers,
      primaryMetric: settings.primaryMetric,
      providerMetrics: settings.providerMetrics,
      sources: settings.sources,
      privacy: settings.privacy,
      staleMinutes: settings.behavior.staleMinutes,
    });
  }
  async function collectSnapshot(
  {
    force = false
  } = {})
  {
    if (process.env.QUOTA_ORB_DEMO === '1')
    {
      const now = Date.now();
      const snapshot = {
        updatedAt: now,
        paused: false,
        primaryMetric: 'fiveHour',
        providers: [
        {
          id: 'codex',
          name: 'Codex',
          status: 'ok',
          enabled: true,
          updatedAt: now - 120000,
          stale: false,
          metric:
          {
            status: 'ok',
            remaining: 74,
            resetsAt: now / 1000 + 10800,
            label: '5 h',
          },
          fiveHour:
          {
            status: 'ok',
            remaining: 74,
            resetsAt: now / 1000 + 10800,
          },
          weekly:
          {
            status: 'ok',
            remaining: 86,
            resetsAt: now / 1000 + 518400,
          },
          history: [
          {
            at: now - 518400000,
            weeklyRemaining: 94
          },
          {
            at: now,
            weeklyRemaining: 86
          }, ],
          projectionAt: null,
        },
        {
          id: 'antigravity',
          name: 'Antigravity',
          status: 'ok',
          enabled: true,
          updatedAt: now - 300000,
          stale: false,
          metric:
          {
            status: 'ok',
            remaining: 62,
            resetsAt: now / 1000 + 7200,
            label: '5 h',
          },
          fiveHour:
          {
            status: 'ok',
            remaining: 62,
            resetsAt: now / 1000 + 7200,
          },
          weekly:
          {
            status: 'ok',
            remaining: 71,
            resetsAt: now / 1000 + 345600,
          },
          history: [
          {
            at: now - 518400000,
            weeklyRemaining: 89
          },
          {
            at: now,
            weeklyRemaining: 71
          }, ],
          projectionAt: null,
        }, ],
      };
      const demoSettings = settingsStore.get();
      for (const provider of snapshot.providers)
      {
        provider.enabled = demoSettings.providers.some(
          (item) => item.id === provider.id && item.enabled,
        );
        provider.source = 'Synthetic preview';
        if (provider.id === 'antigravity') provider.fiveHour = {
          status: 'nodata'
        };
        provider.metric = selectMetric(
          provider,
          demoSettings.providerMetrics?.[provider.id] || demoSettings.primaryMetric,
        );
      }
      return snapshot;
    }
    const settings = settingsStore.get();
    if (settings.behavior.paused && last && !force) return {
      ...last,
      paused: true
    };
    const selection = quotaSettingsKey(settings);
    const values = await collector(settings, providerContext);
    // A slow query must not restore a window/provider choice the user just changed.
    if (selection !== quotaSettingsKey(settingsStore.get()))
      return collectSnapshot(
      {
        force
      });
    const providers = [];
    for (const configured of settings.providers)
    {
      const value = values[configured.id];
      if (!value) continue;
      if ([value.weekly, value.fiveHour].some((window) => window?.status === 'ok'))
        historyStore.add(configured.id, value);
      const history = historyStore.list(configured.id, 30);
      const selectedMetric =
        settings.providerMetrics?.[configured.id] || settings.primaryMetric;
      providers.push(
      {
        ...value,
        enabled: configured.enabled,
        metric: value.metric ||
          (value.weekly || value.fiveHour ?
            selectMetric(value, selectedMetric, history) :
            {
              status: value.status,
              label: selectedMetric
            }),
        history: history
          .filter((row) => row.at >= Date.now() - 7 * 86400000)
          .filter(
            (row, index, recent) =>
            index === recent.length - 1 ||
            index % Math.max(1, Math.ceil(recent.length / 200)) === 0,
          ),
        projectionAt: null,
      });
    }
    last = {
      providers,
      updatedAt: Date.now(),
      paused: false,
      primaryMetric: settings.primaryMetric,
    };
    return last;
  }
  // Coalesce simultaneous timer, watcher, and button refreshes into one observation.
  function getAll(options = {})
  {
    if (pending) return pending;
    pending = collectSnapshot(options).finally(() =>
    {
      pending = null;
    });
    return pending;
  }
  return {
    getAll,
    last: () => last
  };
}

function startServer(
{
  port = 0,
  onUpdate,
  settingsStore,
  historyStore,
  providerContext,
} = {})
{
  if (!settingsStore || !historyStore)
  {
    const
    {
      createSettingsStore
    } = require('./settings');
    const
    {
      createHistoryStore
    } = require('./history');
    const fallback = path.join(__dirname, '..', '.local', 'server');
    settingsStore ||= createSettingsStore(fallback);
    historyStore ||= createHistoryStore(fallback);
  }
  const usage = createUsageService(settingsStore, historyStore, providerContext);
  const headers = {
    'Cache-Control': 'no-store',
    'Content-Security-Policy': CSP,
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
  };
  const server = http.createServer(async (req, res) =>
  {
    const host = (req.headers.host || '').split(':')[0];
    if (host !== '127.0.0.1' && host !== 'localhost')
    {
      res.writeHead(403);
      return res.end();
    }
    if (
      (req.headers.origin && req.headers.origin !== `http://${req.headers.host}`) ||
      req.headers['sec-fetch-site'] === 'cross-site'
    )
    {
      res.writeHead(403);
      return res.end();
    }
    const url = (req.url || '/').split('?')[0];
    if (req.method !== 'GET')
    {
      res.writeHead(405, headers);
      return res.end();
    }
    if (url === '/api/usage')
    {
      try
      {
        const data = usage.last() || (await usage.getAll());
        onUpdate?.(data);
        res.writeHead(200,
        {
          ...headers,
          'Content-Type': 'application/json'
        });
        return res.end(JSON.stringify(data));
      }
      catch
      {
        res.writeHead(500, headers);
        return res.end('{"error":"internal"}');
      }
    }
    if (url === '/api/providers')
    {
      res.writeHead(200,
      {
        ...headers,
        'Content-Type': 'application/json'
      });
      return res.end(JSON.stringify(listProviders()));
    }
    if (ASSETS.has(url))
    {
      try
      {
        res.writeHead(200,
        {
          ...headers,
          'Content-Type': 'image/png'
        });
        return res.end(fs.readFileSync(ASSETS.get(url)));
      }
      catch
      {
        res.writeHead(500, headers);
        return res.end();
      }
    }
    const relative = STATIC.get(url);
    if (!relative)
    {
      res.writeHead(404, headers);
      return res.end();
    }
    try
    {
      const file = path.join(UI_DIR, relative);
      res.writeHead(200,
      {
        ...headers,
        'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
      });
      res.end(fs.readFileSync(file));
    }
    catch
    {
      res.writeHead(500, headers);
      res.end();
    }
  });
  return new Promise((resolve, reject) =>
  {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () =>
      resolve(
      {
        server,
        port: server.address().port,
        usage
      }),
    );
  });
}
module.exports = {
  startServer,
  createUsageService
};
