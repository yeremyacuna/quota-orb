'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const
{
  createRequire
} = require('node:module');

// Generate in memory so this test never replaces the user's runtime asset.
test('generator and packaged helper reproduce provider drawings and variants', () =>
{
  let output;
  const generator = path.join(__dirname, "../../../tools/generate-provider-logos.js");
  const requireGenerator = createRequire(generator);
  vm.runInNewContext(fs.readFileSync(generator, 'utf8'),
  {
    __dirname: path.dirname(generator),
    require(id)
    {
      if (id === 'node:fs')
      {
        return {
          ...fs,
          writeFileSync: (_file, text) =>
          {
            output = text;
          }
        };
      }
      return requireGenerator(id);
    },
  });
  const generated = {
    window:
    {}
  };
  const runtime = {
    window:
    {}
  };
  vm.runInNewContext(output, generated);
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../../../src/ui/shared/logos.js"), 'utf8'),
    runtime);

  for (const id of ['codex', 'claude', 'antigravity', 'grok', 'openrouter', 'opencode',
      'deepseek', 'mistral'
    ])
  {
    const icon = generated.window.QuotaLogos.svg(id, id);
    assert.equal(icon, runtime.window.QuotaLogos.svg(id, id));
    assert.ok(icon.includes('<path'), id);
    for (const variant of generated.window.QuotaLogos.options(id))
    {
      assert.equal(generated.window.QuotaLogos.svg(id, id, variant.id), runtime.window
        .QuotaLogos.svg(id, id, variant.id));
    }
  }
});
