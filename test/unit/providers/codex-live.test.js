'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const
{
  EventEmitter
} = require('node:events');
const
{
  PassThrough,
  Writable
} = require('node:stream');
const
{
  normalizeLimits,
  readAccountLimits,
} = require("../../../src/providers/codex");
const now = Date.now();

function executableFixture(initialPath, spawnClient, runClient)
{
  const fs = require('node:fs');
  const path = require('node:path');
  const vm = require('node:vm');
  const file = path.join(__dirname, '../../../src/providers/codex.js');
  const localRequire = require('node:module').createRequire(file);
  let currentPath = initialPath;
  let lookups = 0;
  const context = {
    module:
    {
      exports:
      {}
    },
    Buffer,
    setTimeout,
    clearTimeout,
    process:
    {
      platform: 'win32',
      env:
      {}
    },
    require(id)
    {
      if (id === 'node:fs')
      {
        return {
          ...fs,
          existsSync: candidate => !!currentPath && candidate === currentPath
        };
      }
      if (id === 'node:child_process')
      {
        return {
          execFile(executable, args, options, done)
          {
            if (executable === 'powershell.exe')
            {
              lookups++;
              done(null, currentPath || '');
            }
            else done(new Error('Synthetic CLI not found'), '');
          },
          spawn: spawnClient || (() =>
          {
            throw new Error('Resolver tests must not start a real client');
          }),
        };
      }
      if (id === '../ai-runner' && runClient)
        return {
          ...localRequire(id),
          runTextClient: runClient
        };
      return localRequire(id);
    },
  };
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), context);
  return {
    resolve: () => context.module.exports.resolveExecutable(),
    replace: value =>
    {
      currentPath = value;
    },
    lookups: () => lookups,
    client: context.module.exports,
  };
}

test(
  'workspace model discovery paginates official metadata, filters hidden IDs and caches by runtime',
  async () =>
  {
    const methods = [];
    const spawnClient = () =>
    {
      const child = new EventEmitter();
      child.stdout = new PassThrough();
      child.kill = () =>
      {};
      child.stdin = new Writable(
      {
        write(chunk, _encoding, done)
        {
          const message = JSON.parse(chunk.toString());
          methods.push(message);
          if (message.id)
          {
            const result = message.id === 1 ?
            {} : message.params.cursor ?
            {
              data: [
              {
                model: 'model-second'
              }],
              nextCursor: null
            } :
            {
              data: [
              {
                model: 'model-first',
                isDefault: true,
                defaultReasoningEffort: 'medium',
                supportedReasoningEfforts: [
                {
                  reasoningEffort: 'low',
                  description: 'Fast'
                },
                {
                  reasoningEffort: 'medium',
                  description: 'Balanced'
                },
                {
                  reasoningEffort: 'high',
                  description: 'Deep'
                },
                {
                  reasoningEffort: 'bad"value'
                }]
              },
              {
                model: 'hidden',
                hidden: true
              },
              {
                model: 'bad id'
              }],
              nextCursor: 'page-two'
            };
            queueMicrotask(() => child.stdout.write(JSON.stringify(
            {
              id: message.id,
              result
            }) + '\n'));
          }
          done();
        },
      });
      return child;
    };
    const fixture = executableFixture('C:/official/codex.exe', spawnClient);
    assert.deepEqual(Array.from(await fixture.client.workspaceModels()), ['model-first',
      'model-second'
    ]);
    await fixture.client.workspaceModels();
    const catalog = await fixture.client.workspaceModelCatalog();
    assert.deepEqual(Array.from(catalog[0].reasoningEfforts, item => item.value), ['low',
      'medium', 'high'
    ]);
    assert.equal(catalog[0].defaultReasoningEffort, 'medium');
    assert.equal(catalog[0].isDefault, true);
    assert.equal(methods.filter(message => message.method === 'model/list').length, 2);
    assert.equal(methods.some(message => /turn|thread/.test(message.method)), false);
    fixture.replace('C:/official/new/codex.exe');
    await fixture.client.workspaceModels();
    assert.equal(methods.filter(message => message.method === 'model/list').length, 4);
  });

test(
  'workspace execution forwards model, reasoning and explicitly permitted tools without granting shell access',
  async () =>
  {
    const fs = require('node:fs');
    const directory = fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),
      'quota-model-'));
    let options;
    const fixture = executableFixture('C:/official/codex.exe', undefined, async value =>
    {
      options = value;
      return {
        result: 'Response',
        partial: false
      };
    });
    try
    {
      await fixture.client.executeWorkspace(
        {
          mode: 'generate',
          model: 'model-first',
          reasoningEffort: 'high',
          allowWeb: true,
          allowImages: true,
          timeoutSeconds: 130
        },
        'Explicit user message', new AbortController().signal, directory);
      assert.equal(options.args[options.args.indexOf('--model') + 1], 'model-first');
      assert.ok(options.args.includes('read-only'));
      assert.ok(options.args.includes('shell_tool'));
      assert.ok(options.args.includes('--ephemeral'));
      assert.ok(options.args.includes('model_reasoning_effort="high"'));
      assert.equal(options.args[0], '--search');
      assert.equal(options.args[options.args.indexOf('image_generation') - 1], '--enable');
      assert.equal(options.timeoutSeconds, 130);
    }
    finally
    {
      fs.rmdirSync(directory);
    }
  });

test('quota cancellation after receiving text retains that text during image collection',
  async () =>
  {
    const fs = require('node:fs');
    const path = require('node:path');
    const directory = fs.mkdtempSync(path.join(require('node:os').tmpdir(),
      'quota-media-cancel-'));
    const controller = new AbortController();
    const fixture = executableFixture('C:/official/codex.exe', undefined, async () =>
    {
      controller.abort('quota');
      return {
        result: JSON.stringify(
        {
          message: 'Received document',
          files: [],
          images: []
        }),
        partial: false
      };
    });
    try
    {
      const result = await fixture.client.executeWorkspace(
      {
        id: 'cancelled-task',
        mode: 'generate',
        allowImages: true,
        timeoutSeconds: 120
      }, 'Explicit request', controller.signal, directory);
      assert.equal(result.partial, true);
      assert.equal(result.stopReason, 'quota');
      assert.ok(result.result.includes('Received document'));
    }
    finally
    {
      fs.rmdirSync(directory);
    }
  });

test('Codex runtime is rediscovered after an official package update removes the cached path',
  async () =>
  {
    const fixture = executableFixture('C:/official/old/codex.exe');
    assert.equal(await fixture.resolve(), 'C:/official/old/codex.exe');
    assert.equal(await fixture.resolve(), 'C:/official/old/codex.exe');
    assert.equal(fixture.lookups(), 1, 'valid cached paths should avoid repeated discovery');
    fixture.replace('C:/official/new/codex.exe');
    const paths = await Promise.all([fixture.resolve(), fixture.resolve()]);
    assert.deepEqual(paths, ['C:/official/new/codex.exe', 'C:/official/new/codex.exe']);
    assert.equal(fixture.lookups(), 2, 'concurrent requests share renewed discovery');
  });

test('a missing Codex runtime is not cached permanently after it becomes available', async () =>
{
  const fixture = executableFixture(null);
  assert.equal(await fixture.resolve(), null);
  fixture.replace('C:/official/available/codex.exe');
  assert.equal(await fixture.resolve(), 'C:/official/available/codex.exe');
});
test('local source never starts an account process and official-only refuses fallback', async () =>
{
  const fs = require('node:fs');
  const path = require('node:path');
  const vm = require('node:vm');
  const file = path.join(__dirname, "../../../src/providers/codex.js");
  const localRequire = require('node:module').createRequire(file);
  let calls = 0;
  const context = {
    module:
    {
      exports:
      {}
    },
    Buffer,
    setTimeout,
    clearTimeout,
    process:
    {
      platform: 'win32',
      env:
      {
        CODEX_HOME: path.join(__dirname, 'fixtures/missing-codex-home')
      },
    },
    require(id)
    {
      if (id === 'node:child_process')
        return {
          execFile(file, args, options, done)
          {
            calls++;
            done(new Error('Synthetic missing CLI'), '');
          },
          spawn()
          {
            throw new Error(
              'No model or account process may start in this test',
            );
          },
        };
      return localRequire(id);
    },
  };
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), context);
  const provider = context.module.exports;
  const settings = {
    behavior:
    {
      staleMinutes: 30
    },
    sources:
    {
      codex: 'local'
    },
  };
  await provider.getUsage(settings);
  assert.equal(calls, 0);
  settings.sources.codex = 'live';
  const live = await provider.getUsage(settings);
  assert.equal(live.status, 'unavailable');
  assert.ok(calls > 0);
});
const payload = {
  rateLimitsByLimitId:
  {
    codex:
    {
      limitId: 'codex',
      primary:
      {
        usedPercent: 0,
        windowDurationMins: 300,
        resetsAt: now / 1000 + 3600,
      },
      secondary:
      {
        usedPercent: 20,
        windowDurationMins: 10080,
        resetsAt: now / 1000 + 86400,
      },
    },
  },
};

test('official account limits normalize 100/80 without interpreting credits as quota', () =>
{
  const value = normalizeLimits(payload, now, now);
  assert.equal(value.fiveHour.remaining, 100);
  assert.equal(value.weekly.remaining, 80);
  assert.equal(value.updatedAt, now);
  assert.equal(value.stale, false);
  assert.equal(
    normalizeLimits(
    {
      rateLimitsByLimitId:
      {
        other: payload.rateLimitsByLimitId.codex
      },
    }),
    null,
  );
  assert.equal(
    normalizeLimits(
    {
      rateLimits:
      {
        limitId: 'other',
        primary: payload.rateLimitsByLimitId.codex.primary,
      },
    }),
    null,
  );
});

test('official quota handshake only initializes and reads limits, never starts a turn', async () =>
{
  const methods = [];
  const fakeSpawn = () =>
  {
    const child = new EventEmitter();
    child.stdout = new PassThrough();
    child.kill = () =>
    {};
    child.stdin = new Writable(
    {
      write(chunk, _encoding, done)
      {
        const message = JSON.parse(chunk.toString());
        methods.push(message.method);
        if (message.id === 1)
          queueMicrotask(() =>
            child.stdout.write(JSON.stringify(
            {
              id: 1,
              result:
              {}
            }) + '\n'),
          );
        if (message.id === 2)
          queueMicrotask(() =>
            child.stdout.write(
              JSON.stringify(
              {
                id: 2,
                result: payload
              }) + '\n',
            ),
          );
        done();
      },
    });
    return child;
  };
  const result = await readAccountLimits('synthetic-codex', fakeSpawn, 1000);
  assert.equal(result.rateLimitsByLimitId.codex.secondary.usedPercent, 20);
  assert.deepEqual(methods, [
    'initialize',
    'initialized',
    'account/rateLimits/read',
  ]);
});

test('official quota failure has bounded timeout and sanitized errors', async () =>
{
  const fakeSpawn = () =>
  {
    const child = new EventEmitter();
    child.stdout = new PassThrough();
    child.stdin = new Writable(
    {
      write(_c, _e, done)
      {
        done();
      },
    });
    child.kill = () =>
    {};
    return child;
  };
  await assert.rejects(
    readAccountLimits('synthetic', fakeSpawn, 10),
    /timed out/,
  );
});
