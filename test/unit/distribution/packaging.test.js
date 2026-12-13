'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const manifest = require("../../../package.json");
const lock = require("../../../package-lock.json");

test('package metadata and lockfile describe the same application', () =>
{
  assert.equal(lock.name, manifest.name);
  assert.equal(lock.version, manifest.version);
  assert.equal(lock.packages[''].version, manifest.version);
  assert.deepEqual(lock.packages[''].devDependencies, manifest.devDependencies);
  assert.deepEqual(lock.packages[''].dependencies ||
  {}, manifest.dependencies ||
  {});
});

test('registry dependency versions match their resolved tarballs', () =>
{
  // Bumping the app version must never rewrite dependency versions in the lockfile.
  for (const [packagePath, dependency] of Object.entries(lock.packages))
  {
    if (!dependency.resolved?.startsWith('https://registry.npmjs.org/')) continue;
    const url = new URL(dependency.resolved);
    if (url.hostname !== 'registry.npmjs.org') continue;

    const parts = url.pathname.split('/-/');
    const packageName = parts[0].split('/').at(-1);
    const filename = decodeURIComponent(parts[1]);
    const expected = packageName + '-' + dependency.version + '.tgz';
    assert.equal(filename, expected, packagePath + ' has inconsistent version metadata');
  }
});
