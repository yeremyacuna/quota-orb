'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const
{
  createJobQueue,
  quotaReady
} = require("../../../src/jobs");
const
{
  validateSettings
} = require("../../../src/settings");
const
{
  exportPreferences,
  importPreferences
} = require("../../../src/preferences");
const
{
  createHistoryStore
} = require("../../../src/history");
const QuotaUsage = require("../../../src/ui/shared/usage-state");
const
{
  createUsageService
} = require("../../../src/server");

test('the shared snapshot records history when only a five-hour observation is available',
async () =>
  {
    let saved = 0;
    const now = Date.now();
    const service = createUsageService(
      {
        get: () =>
          validateSettings(
          {
            providers: [
            {
              id: 'codex',
              enabled: true
            }]
          }),
      },
      {
        add: () =>
        {
          saved++;
        },
        list: () => [],
      },
      {},
      async () => (
      {
        codex:
        {
          id: 'codex',
          status: 'ok',
          updatedAt: now,
          fiveHour:
          {
            status: 'ok',
            remaining: 50,
            resetsAt: now / 1000 + 600
          },
        },
      }),
    );
    await service.getAll();
    assert.equal(saved, 1);
  });

test(
  'overview and widget omit disabled and unauthenticated providers even with an older enabled snapshot',
  () =>
  {
    const snapshot = {
      providers: [
      {
        id: 'codex',
        enabled: true,
        status: 'ok',
        metric:
        {
          status: 'ok',
          remaining: 0
        },
      },
      {
        id: 'claude',
        enabled: true,
        status: 'noauth',
        metric:
        {
          status: 'nodata'
        },
      },
      {
        id: 'antigravity',
        enabled: true,
        status: 'ok',
        metric:
        {
          status: 'ok',
          remaining: 100
        },
      }, ],
    };
    const settings = {
      providers: [
      {
        id: 'codex',
        enabled: true
      },
      {
        id: 'claude',
        enabled: true
      },
      {
        id: 'antigravity',
        enabled: false
      }, ],
    };
    assert.deepEqual(
      QuotaUsage.visibleProviders(snapshot, settings).map(
        (provider) => provider.id,
      ),
      ['codex'],
    );
    settings.providers[2].enabled = true;
    assert.deepEqual(
      QuotaUsage.visibleProviders(snapshot, settings).map(
        (provider) => provider.id,
      ),
      ['codex', 'antigravity'],
    );
  });
const temporary = (t) =>
{
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'quota-workspace-'));
  t.after(() => fs.rmSync(folder,
  {
    recursive: true,
    force: true
  }));
  return folder;
};

function snapshot(now, changes = {})
{
  return {
    providers: [
    {
      id: 'codex',
      enabled: true,
      source: 'Codex account (official CLI)',
      updatedAt: now,
      stale: false,
      fiveHour:
      {
        status: 'ok',
        remaining: 60,
        resetsAt: now / 1000 + 600
      },
      ...changes,
    }, ],
  };
}
test('review gates reject local, stale, expired, future and missing observations', () =>
{
  const now = Date.now();
  assert.equal(quotaReady(snapshot(now), 30, now), true);
  for (const change of [
    {
      source: 'local'
    },
    {
      stale: true
    },
    {
      enabled: false
    },
    {
      updatedAt: now - 60001
    },
    {
      updatedAt: now + 1
    },
    {
      fiveHour:
      {
        status: 'ok',
        remaining: null,
        resetsAt: now / 1000 + 600
      }
    },
    {
      fiveHour:
      {
        status: 'ok',
        remaining: 100,
        resetsAt: now / 1000 - 1
      }
    }, ])
    assert.equal(quotaReady(snapshot(now, change), 30, now), false);
  assert.equal(quotaReady(snapshot(now), 70, now), false);
});
test('queue requires approval, serializes work, waits for quota and pauses after a review', async (
  t) =>
{
  const now = Date.now();
  let calls = 0;
  let finish;
  const queue = createJobQueue(temporary(t),
  {
    now: () => now,
    execute: async () =>
    {
      calls++;
      return new Promise((resolve) =>
      {
        finish = resolve;
      });
    },
  });
  queue.add(
  {
    folder: 'synthetic',
    prompt: 'review',
    minimum: 70
  });
  const first = queue.state().jobs[0].id;
  await queue.tick(snapshot(now));
  assert.equal(calls, 0);
  queue.approve(first);
  await queue.tick(snapshot(now));
  assert.equal(queue.state().jobs[0].status, 'waiting');
  const running = queue.tick(
    snapshot(now,
    {
      fiveHour:
      {
        status: 'ok',
        remaining: 80,
        resetsAt: now / 1000 + 600
      },
    }),
  );
  await queue.tick(snapshot(now));
  assert.equal(calls, 1);
  finish('synthetic result');
  await running;
  assert.equal(queue.state().jobs[0].result, 'synthetic result');
  assert.equal(queue.state().paused, true);
});
test('cancel aborts the owned job and restart never resumes an approval', async (t) =>
{
  const directory = temporary(t);
  const now = Date.now();
  const queue = createJobQueue(directory,
  {
    execute: (_job, signal) =>
      new Promise((resolve, reject) =>
        signal.addEventListener('abort', () => reject(new Error('cancelled'))),
      ),
  });
  queue.add(
  {
    folder: 'synthetic',
    prompt: 'review'
  });
  const id = queue.state().jobs[0].id;
  queue.approve(id);
  const running = queue.tick(snapshot(now));
  const restored = createJobQueue(directory);
  assert.equal(restored.state().paused, true);
  assert.equal(restored.state().jobs[0].status, 'interrupted');
  assert.equal(restored.state().jobs[0].approved, false);
  queue.cancel(id);
  await running;
  assert.equal(queue.state().jobs[0].status, 'cancelled');
});
test('preferences exclude accounts, paths, prompts, startup and renewal permissions', () =>
{
  const current = validateSettings(
  {
    providers: [
    {
      id: 'codex',
      enabled: true
    }],
    privacy:
    {
      claudeAutoRefresh: true
    },
    behavior:
    {
      launchAtLogin: true,
      shortcutsEnabled: true
    },
  });
  const exported = JSON.parse(
    exportPreferences(
    {
      ...current,
      apiKey: 'secret',
      jobs: [
      {
        prompt: 'private'
      }],
    }),
  );
  for (const text of [
      'secret',
      'private',
      'launchAtLogin',
      'claudeAutoRefresh',
      'shortcutsEnabled',
    ])
    assert.equal(JSON.stringify(exported).includes('"' + text + '"'), false);
  assert.equal(exported.preferences.providers, undefined);
  exported.preferences.providers = [
  {
    id: 'claude',
    enabled: true
  }];
  exported.preferences.privacy = {
    claudeAutoRefresh: false
  };
  exported.preferences.behavior.launchAtLogin = false;
  const imported = importPreferences(JSON.stringify(exported), current);
  assert.deepEqual(imported.providers, current.providers);
  assert.equal(imported.privacy.claudeAutoRefresh, true);
  assert.equal(imported.behavior.launchAtLogin, true);
  assert.equal(imported.behavior.shortcutsEnabled, true);
  assert.throws(() => importPreferences('x'.repeat(262145), current));
});
test('history accepts five-hour-only observations and retains independent reset cycles', (t) =>
{
  const now = Date.now();
  const history = createHistoryStore(temporary(t));
  history.add(
    'codex',
    {
      updatedAt: now,
      fiveHour:
      {
        status: 'ok',
        remaining: 45,
        resetsAt: now / 1000 + 600
      },
    },
    now,
  );
  const row = history.list('codex')[0];
  assert.equal(row.shortRemaining, 45);
  assert.equal(row.weeklyRemaining, null);
  assert.equal(row.shortResetsAt, now / 1000 + 600);
});
test('appearance profiles and notification rules are bounded and sanitized', () =>
{
  const value = validateSettings(
  {
    appAppearance:
    {
      background: 'url(unsafe)'
    },
    appearanceProfiles: Array.from(
    {
      length: 20
    }, () => (
    {
      name: 'x'.repeat(100),
      appearance:
      {
        widgetScale: 999
      },
      token: 'secret',
    })),
    behavior:
    {
      flyoutCloseSeconds: -1,
      notifications:
      {
        providers:
        {
          codex:
          {
            enabled: true,
            levels: [20, 20, -1, 200, 5]
          }
        },
      },
    },
  });
  assert.equal(value.appearanceProfiles.length, 8);
  assert.equal(value.appearanceProfiles[0].name.length, 40);
  assert.equal(value.appearanceProfiles[0].appearance.widgetScale, 2);
  assert.equal(value.appearanceProfiles[0].token, undefined);
  assert.equal(value.behavior.flyoutCloseSeconds, 1);
  assert.deepEqual(
    value.behavior.notifications.providers.codex.levels,
    [20, 5],
  );
});

test('automatic batches require a newer observation between tasks and exclude new jobs', async (
  t) =>
  {
    let now = Date.now();
    let calls = 0;
    const queue = createJobQueue(temporary(t),
    {
      now: () => now,
      execute: async () =>
      {
        calls++;
        return 'ok';
      },
    });
    queue.add(
    {
      folder: 'synthetic',
      prompt: 'first'
    });
    queue.add(
    {
      folder: 'synthetic',
      prompt: 'second'
    });
    queue.approveBatch(queue.state().jobs.map((job) => job.id));
    queue.add(
    {
      folder: 'synthetic',
      prompt: 'not approved'
    });
    await queue.tick(snapshot(now));
    await queue.tick(snapshot(now));
    assert.equal(calls, 1);
    now += 1000;
    await queue.tick(snapshot(now));
    now += 1000;
    await queue.tick(snapshot(now));
    assert.equal(calls, 2);
    assert.equal(queue.state().jobs[2].approved, false);
  });

test('review executor passes restrictive CLI flags and sends the prompt through stdin', async (t) =>
{
  const
  {
    EventEmitter
  } = require('node:events');
  const
  {
    PassThrough
  } = require('node:stream');
  const previous = process.env.QUOTA_ORB_CODEX_EXECUTABLE;
  process.env.QUOTA_ORB_CODEX_EXECUTABLE = 'synthetic-codex';
  t.after(() =>
  {
    if (previous === undefined) delete process.env.QUOTA_ORB_CODEX_EXECUTABLE;
    else process.env.QUOTA_ORB_CODEX_EXECUTABLE = previous;
  });
  const
  {
    executeReview
  } = require("../../../src/providers/codex");
  let prompt = '';
  const result = await executeReview(
    {
      folder: 'synthetic-target',
      prompt: 'Find bugs',
      timeoutSeconds: 10
    },
    new AbortController().signal,
    temporary(t),
    (executable, args, options) =>
    {
      assert.equal(executable, 'synthetic-codex');
      assert.ok(args.includes('--ignore-user-config'));
      assert.ok(args.includes('--ephemeral'));
      assert.equal(args[args.indexOf('--sandbox') + 1], 'read-only');
      assert.equal(options.shell, undefined);
      assert.equal(options.cwd, 'synthetic-target');
      const child = new EventEmitter();
      child.stdin = new PassThrough();
      child.stdout = new PassThrough();
      child.stderr = new PassThrough();
      child.stdin.on('data', (data) =>
      {
        prompt += data;
      });
      child.stdin.on('finish', () =>
      {
        fs.writeFileSync(
          args[args.indexOf('--output-last-message') + 1],
          'Synthetic findings',
        );
        child.emit('close', 0);
      });
      return child;
    },
  );
  assert.equal(result, 'Synthetic findings');
  assert.ok(prompt.includes('synthetic-target'));
  assert.ok(prompt.includes('Find bugs'));
});
