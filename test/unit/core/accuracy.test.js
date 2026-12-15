// Goal: preserve quota accuracy across observations, history, caches and window changes.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');

const fs = require('node:fs');
const path = require('node:path');

const
{
  createHistoryStore // Store source observations by provider.
} = require("../../../src/history");

const
{
  consumedToday, // Calculate consumption from compatible observations.
  projectExhaustion, // Estimate exhaustion only with sufficient valid history.
  selectMetric, // Select the requested quota metric.
} = require("../../../src/metrics");

const
{
  windowFrom, // Read a Codex quota window.
  getCodexUsage // Read synthetic local Codex events in this test.
} = require("../../../src/providers/codex");

const
{
  parseWeekly // Parse Claude weekly quota.
} = require("../../../src/providers/claude");

const
{
  createUsageService // Coordinate collection, history and metric selection.
} = require("../../../src/server");

const display = require("../../../src/ui/shared/usage-state");
const now = Date.now();
const reset = Math.floor((now + 86400000) / 1000);

// Build a history observation; use reset when no cycle is supplied.
const row = (at, remaining, cycle = reset) => (
{
  at,
  weeklyRemaining: remaining,
  weeklyResetsAt: cycle,
});

// Create an isolated fixture folder and register cleanup after the test.
function temporaryDirectory(t)
{
  // Resolve the fixture root inside the ignored .local/tests folder.
  const base = path.join(__dirname, "../../../.local/tests");

  // Create the fixture root if it does not exist.
  fs.mkdirSync(base,
  {
    recursive: true
  });

  // Create a unique accuracy-* folder inside the fixture root.
  const directory = fs.mkdtempSync(path.join(base, 'accuracy-'));

  // Remove this test folder after the test finishes.
  t.after(() => fs.rmSync(directory,
  {
    recursive: true,
    force: true
  }));

  return directory;
}

// Test 1: Keep expired windows unknown and retain the selected window.
test('expired windows never manufacture 100 percent or a future reset', () =>
{
  const result = windowFrom(
    {
      primary:
      {
        window_minutes: 300,
        used_percent: 80,
        resets_at: now / 1000 - 1,
      },
    },
    300,
    now,
  );

  assert.equal(result.status, 'expired');
  assert.equal(result.remaining, null);
  assert.ok(result.resetsAt * 1000 < now);
  assert.equal(
    parseWeekly(
      {
        seven_day:
        {
          utilization: 80,
          resets_at: now / 1000 - 1
        }
      },
      now,
    ).status,
    'expired',
  );
  assert.equal(
    selectMetric(
      {
        fiveHour: result,
        weekly:
        {
          status: 'ok',
          remaining: 97
        }
      },
      'fiveHour',
    ).label,
    '5 h',
  );
  assert.equal(selectMetric(
  {
    fiveHour: result
  }, 'fiveHour').remaining, null);
});

// Test 2: Display observed 0% and 100%; show a dash for missing values.
test('observed zero and 100 remain valid while missing numbers display a dash', () =>
{
  for (const remaining of [0, 100])
    assert.equal(
      display.percentage(
      {
        metric:
        {
          status: 'ok',
          remaining
        }
      }),
      remaining + '%',
    );

  for (const remaining of [null, undefined, NaN])
    assert.equal(
      display.percentage(
      {
        metric:
        {
          status: 'ok',
          remaining
        }
      }),
      '-',
    );

  assert.equal(display.resetText(now / 1000 - 1), '-');
});

// Test 3: Record source time once per provider and ignore stale observations.
test('history records source time once per provider, not poll time', (t) =>
{
  const store = createHistoryStore(temporaryDirectory(t));

  const observation = {
    updatedAt: now - 1000,
    weekly:
    {
      status: 'ok',
      remaining: 70,
      resetsAt: reset
    },
  };

  store.add('codex', observation, now);
  store.add('claude', observation, now);
  store.add('codex', observation, now + 1000);

  assert.equal(store.list('codex').length, 1);
  assert.equal(store.list('codex')[0].at, now - 1000);
  assert.equal(store.list('codex')[0].weeklyResetsAt, reset);

  store.add('codex',
  {
    ...observation,
    updatedAt: now,
    stale: true
  }, now);

  assert.equal(store.list('codex').length, 1);
});

// Test 4: Reject insufficient daily history and observations from different cycles.
test('missing, legacy, single-sample, and reset-mixed daily baselines are unavailable', () =>
{
  const current = {
    status: 'ok',
    remaining: 70,
    resetsAt: reset
  };

  assert.equal(consumedToday([], current, now), null);
  assert.equal(consumedToday([row(now - 1000, 75)], current, now), null);

  assert.equal(
    consumedToday(
      [
      {
        at: now - 600000,
        weeklyRemaining: 75
      }, row(now, 70)
      ],
      current,
      now,
    ),
    null,
  );

  assert.equal(
    consumedToday(
      [row(now - 600000, 75, reset - 100), row(now, 70)],
      current,
      now,
    ),
    null,
  );

  assert.equal(
    selectMetric(
    {
      weekly: current,
      stale: true
    }, 'today', [], now).status,
    'nodata',
  );
});

// Test 5: Require fresh, decreasing observations for exhaustion estimates.
test('projections require fresh, monotonic observations and remain inside the cycle', () =>
{
  const valid = [row(now - 7200000, 80), row(now - 3600000, 60), row(now, 40)];

  assert.ok(projectExhaustion(valid, now) > now);
  assert.ok(projectExhaustion(valid, now) < reset * 1000);
  assert.equal(projectExhaustion(valid.slice(1), now), null);
  assert.equal(projectExhaustion(valid, now + 3600000), null);

  assert.equal(
    projectExhaustion(
      [row(now - 7200000, 81), row(now - 3600000, 80.9), row(now, 80.8)],
      now,
    ),
    null,
  );

  assert.equal(
    projectExhaustion(
      [row(now - 7200000, 80), row(now - 3600000, 90), row(now, 40)],
      now,
    ),
    null,
  );
});

// Test 6: Share concurrent collection and exclude history older than seven days.
test('concurrent refreshes share an observation and the graph excludes older than seven days', async () =>
  {
    const settings = {
      providers: [
      {
        id: 'codex',
        enabled: true
      }],
      behavior:
      {
        staleMinutes: 30
      },
      primaryMetric: 'fiveHour',
    };

    let calls = 0;

    const collector = async () =>
    {
      calls++;
      await new Promise((resolve) => setTimeout(resolve, 10));
      return {
        codex:
        {
          id: 'codex',
          status: 'ok',
          weekly:
          {
            status: 'ok',
            remaining: 70,
            resetsAt: reset
          },
          fiveHour:
          {
            status: 'ok',
            remaining: 50,
            resetsAt: reset
          },
          updatedAt: now,
        },
      };
    };

    const history = {
      add()
      {
        // No-op stub: the service calls add(), but this test must not persist history.
      },
      list()
      {
        return [row(now - 8 * 86400000, 90), row(now, 70)];
      },
    };

    const service = createUsageService(
      {
        get: () => settings
      },
      history,
      {},
      collector,
    );

    const [first, second] = await Promise.all([
      service.getAll(),
      service.getAll(),
    ]);

    assert.equal(calls, 1);
    assert.strictEqual(first, second);
    assert.equal(first.providers[0].history.length, 1);
    assert.equal(first.providers[0].history[0].at, now);
  });

// Test 7: Accept a fresh five-hour observation without weekly data.
test('a fresh five-hour-only Codex event is not discarded for missing weekly quota', (t) =>
{
  const directory = temporaryDirectory(t);

  const previous = process.env.CODEX_HOME;
  process.env.CODEX_HOME = directory;

  t.after(() =>
  {
    if (previous === undefined) delete process.env.CODEX_HOME;
    else process.env.CODEX_HOME = previous;
  });

  const sessions = path.join(directory, 'sessions/2026/12/08');

  fs.mkdirSync(sessions,
  {
    recursive: true
  });

  fs.writeFileSync(
    path.join(sessions, 'fixture.jsonl'),

    JSON.stringify(
    {
      timestamp: new Date(now).toISOString(),
      payload:
      {
        rate_limits:
        {
          primary:
          {
            window_minutes: 300,
            used_percent: 31,
            resets_at: reset
          },
        },
      },
    }),

  );

  const result = getCodexUsage(now);
  assert.equal(result.fiveHour.remaining, 69);
  assert.equal(result.status, 'ok');
  assert.equal(result.stale, false);
});

// Test 8: Keep cache timestamps and never renew Claude when renewal is disabled.
test('Claude cache preserves observation time and opt-out never launches the CLI', async () =>
{
  const vm = require('node:vm');
  let clock = now;
  let requests = 0;
  let cliCalls = 0;
  const exports = {};

  const context = {
    module:
    {
      exports
    },

    __dirname: path.join(__dirname, "../../../src"),

    process:
    {
      platform: 'win32',
      env:
      {}
    },

    console:
    {
      warn()
      {}
    },

    Date: class extends Date
    {
      static now()
      {
        return clock;
      }
    },

    AbortSignal,
    fetch: async () =>
    {
      requests++;
      return {
        ok: true,
        status: 200,
        json: async () => (
        {
          seven_day:
          {
            utilization: 20,
            resets_at: (now + 60000) / 1000
          },
        }),
      };
    },

    require(id)
    {
      if (id === 'node:fs')
        return {
          readFileSync: () =>
            JSON.stringify(
            {
              claudeAiOauth:
              {
                accessToken: 'synthetic-test-value',
                expiresAt: now + 10000,
              },
            }),
        };
      if (id === 'node:child_process')
        return {
          execFile()
          {
            cliCalls++;
            throw Error('CLI must not run');
          },
        };
      if (id === '../lib/format') return require("../../../src/lib/format");
      return require(id);
    },
  };

  vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, "../../../src/providers/claude.js"), 'utf8'),
    context,
  );

  const first = await context.module.exports.getClaudeUsage(
  {
    autoRefresh: false,
  });

  clock += 1000;

  const cached = await context.module.exports.getClaudeUsage(
  {
    autoRefresh: false,
  });

  assert.equal(cached.updatedAt, first.updatedAt);
  assert.equal(requests, 1);
  assert.equal(cliCalls, 0);

  clock = now + 61000;

  const expired = await context.module.exports.getClaudeUsage(
  {
    autoRefresh: false,
  });

  assert.equal(expired.status, 'expired');
  assert.equal(expired.remaining, null);
});

// Test 9: Deduplicate alerts within each cycle and discard stale baselines.
test('alerts deduplicate thresholds within a cycle and do not reuse stale baselines', () =>
{
  const
  {
    createAlertTracker
  } = require("../../../src/notifications");

  const tracker = createAlertTracker();

  const provider = (remaining, resetsAt = reset, stale = false) => (
  {
    id: 'codex',
    stale,
    metric:
    {
      label: '5 h',
      status: 'ok',
      remaining,
      resetsAt
    },
  });

  assert.deepEqual(tracker.update(provider(20), true), []);
  assert.deepEqual(tracker.update(provider(4), true), [5]);
  tracker.update(provider(30), true);
  assert.deepEqual(tracker.update(provider(4), true), []);
  tracker.update(provider(20, reset + 100), true);
  assert.deepEqual(tracker.update(provider(14, reset + 100), true), [15]);
  tracker.update(provider(30, reset + 200), true);
  tracker.update(provider(15, reset + 200, true), true);
  assert.deepEqual(tracker.update(provider(4, reset + 200), true), []);
});

// Test 10: Reject older view responses and preserve explicit renewal preferences.
test('views reject older responses and renewal defaults preserve an explicit preference', () =>
{
  assert.equal(display.accepts(
  {
    updatedAt: 20
  },
  {
    updatedAt: 10
  }), false);

  assert.equal(display.accepts(
  {
    updatedAt: 20
  },
  {
    updatedAt: 21
  }), true);

  const
  {
    validateSettings
  } = require("../../../src/settings");

  assert.equal(validateSettings().privacy.claudeAutoRefresh, false);

  assert.equal(
    validateSettings(
    {
      privacy:
      {
        claudeAutoRefresh: true
      }
    }).privacy
    .claudeAutoRefresh,
    true,
  );
});

// Test 11: Apply per-provider window choices independently of the global metric.
test('a provider can explicitly select weekly quota while Codex retains five hours', async () =>
{
  const settings = {
    providers: [
    {
      id: 'codex',
      enabled: true
    },
    {
      id: 'antigravity',
      enabled: true
    }, ],
    primaryMetric: 'fiveHour',
    providerMetrics:
    {
      antigravity: 'weekly'
    },
    behavior:
    {
      staleMinutes: 30
    },
  };
  const collector = async () => (
  {
    codex:
    {
      id: 'codex',
      weekly:
      {
        status: 'ok',
        remaining: 56
      },
      fiveHour:
      {
        status: 'ok',
        remaining: 79
      },
    },
    antigravity:
    {
      id: 'antigravity',
      weekly:
      {
        status: 'ok',
        remaining: 98.25
      },
      fiveHour:
      {
        status: 'nodata'
      },
    },
  });
  const service = createUsageService(
    {
      get: () => settings
    },
    {
      add()
      {},
      list()
      {
        return [];
      },
    },
    {},
    collector,
  );
  const value = await service.getAll();
  assert.equal(value.providers[0].metric.label, '5 h');
  assert.equal(value.providers[0].metric.remaining, 79);
  assert.equal(value.providers[1].metric.label, 'week');
  assert.equal(value.providers[1].metric.remaining, 98.25);
});

// Test 12: Retry collection when settings change during an active query.
test('a settings change during a query cannot publish the obsolete window selection', async () =>
{
  const settings = {
    providers: [
    {
      id: 'antigravity',
      enabled: true
    }],

    primaryMetric: 'fiveHour',

    providerMetrics:
    {},

    behavior:
    {
      staleMinutes: 30
    },

  };

  let release, calls = 0;

  const gate = new Promise((resolve) =>
  {
    release = resolve;
  });

  const collector = async () =>
  {
    calls++;
    if (calls === 1)
      await gate;

    return {
      antigravity:
      {
        id: 'antigravity',
        weekly:
        {
          status: 'ok',
          remaining: 98
        },
        fiveHour:
        {
          status: 'nodata'
        },
      },
    };

  };

  const service = createUsageService(
    {
      get: () => settings
    },
    {
      add()
      {},
      list()
      {
        return [];
      },
    },
    {},
    collector,
  );

  const pending = service.getAll();
  settings.providerMetrics = {
    antigravity: 'weekly'
  };

  release();
  const value = await pending;
  assert.equal(calls, 2);
  assert.equal(value.providers[0].metric.label, 'week');
  assert.equal(value.providers[0].metric.remaining, 98);
});
