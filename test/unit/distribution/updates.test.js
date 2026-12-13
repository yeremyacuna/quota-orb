'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const
{
  createUpdater,
  compareVersions,
  releaseAsset,
  allowedDownloadUrl,
  API_URL,
} = require("../../../src/updates");
const bytes = Buffer.from('Synthetic installer fixture. Never executable.');
const checksum = crypto.createHash('sha256').update(bytes).digest('hex');
const filename = 'QuotaOrb-Setup-2.2.0-x64.exe';
const downloadUrl =
  'https://github.com/yeremyacuna/quota-orb/releases/download/v2.2.0/' +
  filename;

function release()
{
  return {
    tag_name: 'v2.2.0',
    draft: false,
    prerelease: false,
    assets: [
    {
      name: filename,
      size: bytes.length,
      browser_download_url: downloadUrl,
      digest: 'sha256:' + checksum,
    }, ],
  };
}

function fixture(t, change = {})
{
  const directory = fs.mkdtempSync(
    path.join(os.tmpdir(), 'quota-orb-update-test-'),
  );
  t.after(() => fs.rmSync(directory,
  {
    recursive: true,
    force: true
  }));
  const opened = [],
    requests = [];
  const options = {
    currentVersion: '2.1.0',
    directory,
    platform: 'test',
    openInstaller: async (file) =>
    {
      opened.push(file);
      return '';
    },
    fetchImpl: async (url) =>
    {
      requests.push(url);
      return url === API_URL ? Response.json(release()) : new Response(bytes);
    },
    ...change,
  };
  return {
    updater: createUpdater(options),
    directory,
    opened,
    requests
  };
}
test('stable versions compare numerically; wrong release origins and asset shapes are rejected',
  () =>
  {
    assert.equal(compareVersions('v2.10.0', '2.9.0'), 1);
    assert.equal(compareVersions('2.1.0', '2.1.0'), 0);
    assert.throws(() => compareVersions('2.1.0-beta', '2.1.0'));
    assert.equal(
      allowedDownloadUrl(
        'http://github.com/yeremyacuna/quota-orb/releases/download/v2/x.exe',
      ),
      false,
    );
    assert.equal(
      allowedDownloadUrl(
        'https://github.com/attacker/quota-orb/releases/download/v2/x.exe',
      ),
      false,
    );
    assert.equal(
      allowedDownloadUrl(
        'https://github.com.evil.test/yeremyacuna/quota-orb/releases/download/v2/x.exe',
      ),
      false,
    );
    assert.equal(releaseAsset(release()).sha256, checksum);
    for (const bad of [
      {
        ...release(),
        draft: true
      },
      {
        ...release(),
        prerelease: true
      },
      {
        ...release(),
        tag_name: '../../bad'
      }, ])
      assert.throws(() => releaseAsset(bad));
    const wrong = release();
    wrong.assets[0].browser_download_url = 'https://evil.test/file.exe';
    assert.throws(() => releaseAsset(wrong));
  });
test('a newer verified update downloads with progress and opens only after an explicit install',
  async (t) =>
  {
    const phases = [];
    const
    {
      updater,
      directory,
      opened
    } = fixture(t,
    {
      onChange: (s) => phases.push(s.phase),
    });
    assert.equal((await updater.check()).phase, 'available');
    assert.deepEqual(opened, []);
    assert.equal((await updater.download()).phase, 'downloaded');
    assert.deepEqual(fs.readFileSync(path.join(directory, filename)), bytes);
    assert.deepEqual(opened, []);
    assert.ok(phases.includes('downloading') && phases.includes('verifying'));
    assert.equal((await updater.install()).phase, 'installer-opened');
    assert.equal(opened.length, 1);
  });
test('checksum fallback accepts the release exact filename and refuses missing integrity data',
  async (t) =>
  {
    const payload = release();
    delete payload.assets[0].digest;
    const sumUrl = downloadUrl.slice(0, -filename.length) + 'SHA256SUMS.txt';
    payload.assets.push(
    {
      name: 'SHA256SUMS.txt',
      browser_download_url: sumUrl
    });
    const
    {
      updater
    } = fixture(t,
    {
      fetchImpl: async (url) =>
        url === API_URL ?
        Response.json(payload) : new Response(checksum + '  ' + filename + '\n'),
    });
    assert.equal((await updater.check()).phase, 'available');
    payload.assets.pop();
    assert.equal((await updater.check()).phase, 'error');
    assert.equal(updater.state().version, null);
  });
test('truncated, oversized and corrupt downloads never become installable', async (t) =>
{
  for (const content of [
      bytes.subarray(1),
      Buffer.concat([bytes, bytes]),
      Buffer.alloc(bytes.length),
    ])
  {
    const
    {
      updater,
      opened
    } = fixture(t,
    {
      fetchImpl: async (url) =>
        url === API_URL ? Response.json(release()) : new Response(content),
    });
    await updater.check();
    assert.equal((await updater.download()).phase, 'error');
    await updater.install();
    assert.deepEqual(opened, []);
  }
});
test('tampering after verification blocks the installer and retains Windows intervention errors',
  async (t) =>
  {
    const
    {
      updater,
      directory,
      opened
    } = fixture(t);
    await updater.check();
    await updater.download();
    fs.writeFileSync(path.join(directory, filename), Buffer.alloc(bytes.length));
    assert.equal((await updater.install()).error, 'install');
    assert.deepEqual(opened, []);
    const blocked = fixture(t,
    {
      openInstaller: async () => 'Windows blocked this operation',
    }).updater;
    await blocked.check();
    await blocked.download();
    assert.equal((await blocked.install()).phase, 'error');
  });
test('redirects to another origin and API failures are handled without installing', async (t) =>
{
  const
  {
    updater
  } = fixture(t,
  {
    fetchImpl: async () =>
      new Response('',
      {
        status: 302,
        headers:
        {
          location: 'https://evil.test/fake.exe'
        },
      }),
  });
  assert.equal((await updater.check()).phase, 'error');
  const unavailable = fixture(t,
  {
    fetchImpl: async () => new Response('',
    {
      status: 404
    }),
  }).updater;
  assert.equal((await unavailable.check()).phase, 'no-release');
  const rateLimited = fixture(t,
  {
    fetchImpl: async () => new Response('',
    {
      status: 429
    }),
  }).updater;
  assert.equal((await rateLimited.check()).phase, 'error');
});
test('cancellation stops a download; equal or older releases never trigger a downgrade', async (
  t) =>
{
  const
  {
    updater,
    opened
  } = fixture(t,
  {
    fetchImpl: async (url, options) =>
    {
      if (url === API_URL) return Response.json(release());
      return new Promise((resolve, reject) =>
        options.signal.addEventListener(
          'abort',
          () => reject(new Error('cancelled')),
          {
            once: true
          },
        ),
      );
    },
  });
  await updater.check();
  const pending = updater.download();
  await new Promise((resolve) => setTimeout(resolve, 30));
  updater.cancel();
  assert.equal((await pending).phase, 'available');
  assert.deepEqual(opened, []);
  for (const [version, phase] of [
      ['2.2.0', 'up-to-date'],
      ['2.3.0', 'local-newer'],
    ])
  {
    const item = fixture(t,
    {
      currentVersion: version
    }).updater;
    assert.equal((await item.check()).phase, phase);
    await item.download();
    assert.equal(item.state().phase, phase);
  }
});

test('a release published before download requires confirmation of the newly displayed version',
  async t =>
  {
    let latest = release();
    let downloads = 0;
    const item = fixture(t,
    {
      fetchImpl: async url =>
      {
        if (url === API_URL) return Response.json(latest);
        downloads++;
        return new Response(bytes);
      }
    });
    await item.updater.check();
    latest = newerRelease('2.3.0');
    const changed = await item.updater.download();
    assert.equal(changed.phase, 'available');
    assert.equal(changed.version, '2.3.0');
    assert.equal(changed.notice, 'release-changed');
    assert.equal(downloads, 0, 'no silent substitution of the authorized download');
    assert.equal((await item.updater.download()).phase, 'downloaded');
    assert.equal(downloads, 1);
  });

function newerRelease(version)
{
  const value = release();
  value.tag_name = 'v' + version;
  value.assets[0].name = 'QuotaOrb-Setup-' + version + '-x64.exe';
  value.assets[0].browser_download_url =
    'https://github.com/yeremyacuna/quota-orb/releases/download/v' +
    version + '/' + value.assets[0].name;
  return value;
}

test('install rechecks latest and refuses an older downloaded installer', async t =>
{
  let latest = release();
  const item = fixture(t,
  {
    fetchImpl: async url => url === API_URL ? Response.json(latest) : new Response(bytes)
  });
  await item.updater.check();
  await item.updater.download();
  assert.equal((await item.updater.check()).phase, 'downloaded',
    'the same verified installer remains ready');
  latest = newerRelease('3.0.0');
  const changed = await item.updater.install();
  assert.equal(changed.phase, 'available');
  assert.equal(changed.version, '3.0.0');
  assert.deepEqual(item.opened, []);
  await item.updater.download();
  await item.updater.install();
  assert.equal(path.basename(item.opened[0]), 'QuotaOrb-Setup-3.0.0-x64.exe');
});

test('offline or removed releases invalidate a previously ready installer', async t =>
{
  for (const status of [404, 429, 503])
  {
    let online = true;
    const item = fixture(t,
    {
      fetchImpl: async url => url === API_URL ?
        (online ? Response.json(release()) : new Response('',
        {
          status
        })) : new Response(bytes)
    });
    await item.updater.check();
    await item.updater.download();
    online = false;
    const state = await item.updater.install();
    assert.equal(state.phase, status === 404 ? 'no-release' : 'error');
    assert.equal(state.version, null);
    assert.deepEqual(item.opened, []);
  }
});
