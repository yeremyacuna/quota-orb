'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const
{
  createActivationGuard
} = require("../../../src/activation");

function fixture(
  reader,
  current = {
    providers: [],
    privacy:
    {
      claudeAutoRefresh: true
    }
  },
)
{
  return createActivationGuard(
  {
    catalog: [
    {
      id: 'codex',
      getUsage()
      {}
    },
    {
      id: 'claude',
      getUsage()
      {}
    },
    {
      id: 'openrouter',
      getUsage()
      {}
    },
    {
      id: 'grok'
    }, ],
    settingsStore:
    {
      get: () => structuredClone(current)
    },
    readUsage: reader,
  });
}

function usage()
{
  return {
    status: 'ok',
    stale: false,
    fiveHour:
    {
      status: 'ok',
      remaining: 0,
      resetsAt: Date.now() / 1000 + 600
    },
  };
}

test('unverified disabled additions are rejected; verified membership can be added while off',
async () =>
  {
    const missing = fixture(async () => (
    {
      status: 'noauth'
    }));
    const rejected = await missing.sanitize(
    {
      providers: [
      {
        id: 'claude',
        enabled: false
      }]
    });
    assert.deepEqual(rejected.providers, []);
    const connected = fixture(async () => usage());
    const accepted = await connected.sanitize(
    {
      providers: [
      {
        id: 'claude',
        enabled: false
      }]
    });
    assert.deepEqual(accepted.providers, [
    {
      id: 'claude',
      enabled: false
    }]);
  });
test('unsupported and unconfigured providers cannot be enabled through a settings write',
async () =>
  {
    let calls = 0;
    const guard = fixture(async () =>
    {
      calls++;
      return {
        status: 'noauth'
      };
    });
    const settings = await guard.sanitize(
    {
      providers: [
      {
        id: 'grok',
        enabled: true
      },
      {
        id: 'claude',
        enabled: true
      }, ],
    });
    assert.deepEqual(
      settings.providers.map((provider) => provider.enabled),
      [],
    );
    assert.equal(calls, 1);
    assert.equal(
      guard.state().find((provider) => provider.id === 'grok').supported,
      false,
    );
  });
test('activation probes never opt into Claude renewal and accept a genuine zero quota', async () =>
{
  const guard = fixture(async (_id, settings) =>
  {
    assert.equal(settings.privacy.claudeAutoRefresh, false);
    return usage();
  });
  const result = await guard.sanitize(
  {
    providers: [
    {
      id: 'claude',
      enabled: true
    }],
  });
  assert.equal(result.providers[0].enabled, true);
});
test('a lost credential preserves tracking but cannot report a ready connection', async () =>
{
  const guard = fixture(async () => (
  {
    status: 'noauth'
  }),
  {
    providers: [
    {
      id: 'claude',
      enabled: true
    }],
    privacy:
    {},
  });
  guard.observe(
  {
    providers: [
    {
      id: 'claude',
      status: 'noauth'
    }]
  });
  const result = await guard.sanitize(
  {
    providers: [
    {
      id: 'claude',
      enabled: true
    }],
  });
  assert.equal(result.providers[0].enabled, true);
  assert.equal(guard.state().find((p) => p.id === 'claude').ready, false);
});
test('temporary network loss preserves a previously configured tracking preference', async () =>
{
  const guard = fixture(
    async () =>
    {
      throw Error('network');
    },
    {
      providers: [
      {
        id: 'codex',
        enabled: true
      }],
      privacy:
      {}
    },
  );
  guard.observe(
  {
    providers: [
    {
      id: 'codex',
      status: 'error'
    }]
  });
  const result = await guard.sanitize(
  {
    providers: [
    {
      id: 'codex',
      enabled: true
    }],
  });
  assert.equal(result.providers[0].enabled, true);
  assert.equal(
    guard.state().find((provider) => provider.id === 'codex').ready,
    false,
  );
});

test('a slow activation probe cannot override a later switch-off', async () =>
{
  let resolveProbe;
  let current = {
    providers: [
    {
      id: 'codex',
      enabled: false
    }],
    privacy:
    {}
  };
  let changed = () =>
  {};
  const guard = createActivationGuard(
  {
    catalog: [
    {
      id: 'codex',
      getUsage()
      {}
    }],
    settingsStore:
    {
      get: () => structuredClone(current),
      set: (next) =>
      {
        current = structuredClone(next);
        changed();
        return structuredClone(current);
      },
      onChanged: (listener) =>
      {
        changed = listener;
      },
    },
    readUsage: () =>
      new Promise((resolve) =>
      {
        resolveProbe = resolve;
      }),
  });
  const oldRequest = guard.persist(
  {
    providers: [
    {
      id: 'codex',
      enabled: true
    }],
  });
  await guard.persist(
  {
    providers: [
    {
      id: 'codex',
      enabled: false
    }]
  });
  resolveProbe(usage());
  await oldRequest;
  assert.equal(current.providers[0].enabled, false);
});

test('replacing a key invalidates a pending old connection result', async () =>
{
  let resolveProbe;
  const guard = fixture(
    () =>
    new Promise((resolve) =>
    {
      resolveProbe = resolve;
    }),
  );
  const old = guard.check('openrouter');
  guard.invalidate('openrouter');
  resolveProbe(usage());
  assert.equal((await old).ready, false);
  assert.equal(
    guard.state().find((provider) => provider.id === 'openrouter').ready,
    false,
  );
});

test('a failed verification clears an earlier ready state', async () =>
{
  let fail = false;
  const guard = fixture(async () =>
  {
    if (fail) throw new Error('offline');
    return usage();
  });
  assert.equal((await guard.check('claude')).ready, true);
  fail = true;
  assert.equal((await guard.check('claude')).ready, false);
  assert.equal(guard.state().find((p) => p.id === 'claude').ready, false);
});
