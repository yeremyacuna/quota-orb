'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const
{
  Readable,
  Transform
} = require('node:stream');
const
{
  pipeline
} = require('node:stream/promises');

const REPOSITORY = 'yeremyacuna/quota-orb';
const API_URL =
  'https://api.github.com/repos/' + REPOSITORY + '/releases/latest';
const MAX_INSTALLER = 512 * 1024 * 1024;

function versionParts(value)
{
  const match = /^v?(\d{1,6})\.(\d{1,6})\.(\d{1,6})$/.exec(value || '');
  return match ? match.slice(1).map(Number) : null;
}

function compareVersions(left, right)
{
  const a = versionParts(left),
    b = versionParts(right);
  if (!a || !b) throw new Error('Invalid stable version');
  for (let index = 0; index < 3; index++)
  {
    if (a[index] !== b[index]) return Math.sign(a[index] - b[index]);
  }
  return 0;
}

function allowedDownloadUrl(value)
{
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password || url.port)
    return false;
  if (url.hostname === 'api.github.com') return url.href === API_URL;
  if (url.hostname === 'github.com')
    return url.pathname.startsWith('/' + REPOSITORY + '/releases/download/');
  return [
    'release-assets.githubusercontent.com',
    'objects.githubusercontent.com',
    'github-releases.githubusercontent.com',
  ].includes(url.hostname);
}

function releaseAsset(release)
{
  if (release.draft || release.prerelease || !versionParts(release.tag_name))
    throw new Error('Invalid release');
  const version = release.tag_name.replace(/^v/, '');
  const filename = 'QuotaOrb-Setup-' + version + '-x64.exe';
  const url =
    'https://github.com/' +
    REPOSITORY +
    '/releases/download/' +
    release.tag_name +
    '/' +
    filename;
  const asset = release.assets?.find((item) => item.name === filename);
  if (
    !asset ||
    asset.browser_download_url !== url ||
    !Number.isSafeInteger(asset.size) ||
    asset.size <= 0 ||
    asset.size > MAX_INSTALLER
  )
    throw new Error('Invalid installer asset');
  const digest = /^sha256:([a-f0-9]{64})$/i.exec(asset.digest || '');
  return {
    version,
    filename,
    url,
    size: asset.size,
    sha256: digest?.[1].toLowerCase(),
    releaseUrl: 'https://github.com/' + REPOSITORY + '/releases/tag/' + release.tag_name,
  };
}
async function hashFile(file)
{
  const hash = crypto.createHash('sha256');
  for await (const chunk of fs.createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}
async function smallBody(response, maximum)
{
  const chunks = [];
  let length = 0;
  for await (const chunk of response.body)
  {
    length += chunk.length;
    if (length > maximum) throw new Error('Response exceeds limit');
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString('utf8');
}

function createUpdater(
{
  currentVersion,
  directory,
  enabled = true,
  fetchImpl = fetch,
  openInstaller,
  onChange = () =>
  {},
  platform = process.platform,
})
{
  const folder = path.resolve(directory);
  let state = {
    phase: 'idle',
    currentVersion,
    version: null,
    percent: 0
  };
  let candidate = null,
    ready = null,
    controller = null;

  function sameRelease(left, right)
  {
    return !!left && !!right && ['version', 'filename', 'url', 'size', 'sha256']
      .every(key => left[key] === right[key]);
  }

  function publish(change)
  {
    state = {
      ...state,
      ...change
    };
    onChange(
    {
      ...state
    });
    return {
      ...state
    };
  }
  async function request(url, signal)
  {
    for (let redirect = 0; redirect <= 5; redirect++)
    {
      if (!allowedDownloadUrl(url)) throw new Error('Untrusted update origin');
      const response = await fetchImpl(url,
      {
        signal,
        redirect: 'manual',
        headers:
        {
          'User-Agent': 'QuotaOrb/' + currentVersion,
          Accept: 'application/vnd.github+json',
        },
      });
      if ([301, 302, 303, 307, 308].includes(response.status))
      {
        url = new URL(response.headers.get('location'), url).href;
        continue;
      }
      return response;
    }
    throw new Error('Too many redirects');
  }
  async function check()
  {
    if (!enabled) return publish(
    {
      phase: 'disabled'
    });
    if (
      ['checking', 'downloading', 'verifying', 'installing'].includes(
        state.phase,
      )
    )
      return {
        ...state
      };
    publish(
    {
      phase: 'checking',
      error: null,
      notice: null
    });
    controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try
    {
      const response = await request(API_URL, controller.signal);
      if (response.status === 404)
      {
        candidate = null;
        ready = null;
        return publish(
        {
          phase: 'no-release',
          version: null
        });
      }
      if (!response.ok) throw new Error('Release request failed');
      const release = JSON.parse(await smallBody(response, 2 * 1024 * 1024));
      if (
        !versionParts(release.tag_name) ||
        release.draft ||
        release.prerelease
      )
        throw new Error('Invalid stable release');
      const version = release.tag_name.replace(/^v/, '');
      const comparison = compareVersions(version, currentVersion);
      if (comparison <= 0)
      {
        candidate = null;
        ready = null;
        return publish(
        {
          phase: comparison < 0 ? 'local-newer' : 'up-to-date',
          version,
        });
      }
      const previous = candidate;
      const next = releaseAsset(release);
      if (!next.sha256)
      {
        const sumUrl =
          'https://github.com/' +
          REPOSITORY +
          '/releases/download/' +
          release.tag_name +
          '/SHA256SUMS.txt';
        if (
          !release.assets?.some(
            (asset) =>
            asset.name === 'SHA256SUMS.txt' &&
            asset.browser_download_url === sumUrl,
          )
        )
          throw new Error('No verified checksum');
        const sums = await request(sumUrl, controller.signal);
        if (!sums.ok) throw new Error('Checksum unavailable');
        const lines = (await smallBody(sums, 65536))
          .split(/\r?\n/)
          .map((line) => line.trim().split(/\s+\*?/));
        const matching = lines.filter(
          (parts) =>
          parts[1] === next.filename && /^[a-f0-9]{64}$/i.test(parts[0]),
        );
        if (matching.length !== 1) throw new Error('Invalid checksum file');
        next.sha256 = matching[0][0].toLowerCase();
      }
      candidate = next;
      if (!sameRelease(ready, candidate)) ready = null;
      return publish(
      {
        phase: ready ? 'downloaded' : 'available',
        version: candidate.version,
        releaseUrl: candidate.releaseUrl,
        percent: ready ? 100 : 0,
        notice: previous && !sameRelease(previous, candidate) ? 'release-changed' : null,
      });
    }
    catch
    {
      candidate = null;
      ready = null;
      return publish(
      {
        phase: 'error',
        error: 'check',
        version: null
      });
    }
    finally
    {
      clearTimeout(timer);
      controller = null;
    }
  }
  async function download()
  {
    if (
      !enabled ||
      !candidate ||
      !['available', 'error', 'downloaded'].includes(state.phase)
    )
      return {
        ...state
      };
    // The user's click authorized the version displayed, not an unknown newer release.
    const selected = candidate;
    await check();
    if (!sameRelease(selected, candidate)) return {
      ...state
    };
    const update = {
      ...candidate
    };
    const file = path.join(folder, update.filename),
      partial = file + '.part';
    if (path.dirname(file) !== folder)
      throw new Error('Unsafe update destination');
    controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10 * 60 * 1000);
    publish(
    {
      phase: 'downloading',
      error: null,
      percent: 0
    });
    try
    {
      await fs.promises.mkdir(folder,
      {
        recursive: true
      });
      await fs.promises.rm(partial,
      {
        force: true
      });
      const response = await request(update.url, controller.signal);
      if (!response.ok || !response.body) throw new Error('Download failed');
      const hash = crypto.createHash('sha256');
      let received = 0,
        lastProgress = 0;
      const progress = new Transform(
      {
        transform(chunk, encoding, done)
        {
          received += chunk.length;
          if (received > update.size)
          {
            done(new Error('Download exceeds declared size'));
            return;
          }
          hash.update(chunk);
          if (Date.now() - lastProgress > 150)
          {
            lastProgress = Date.now();
            publish(
            {
              percent: Math.floor((received / update.size) * 100)
            });
          }
          done(null, chunk);
        },
      });
      await pipeline(
        Readable.fromWeb(response.body),
        progress,
        fs.createWriteStream(partial,
        {
          flags: 'wx',
          mode: 0o600
        }),
      );
      publish(
      {
        phase: 'verifying',
        percent: 100
      });
      if (received !== update.size || hash.digest('hex') !== update.sha256)
        throw new Error('Integrity mismatch');
      await fs.promises.rm(file,
      {
        force: true
      });
      await fs.promises.rename(partial, file);
      // Preserve Windows Internet-zone protections. Never unblock or elevate an installer.
      if (platform === 'win32')
        await fs.promises.writeFile(
          file + ':Zone.Identifier',
          '[ZoneTransfer]\r\nZoneId=3\r\nHostUrl=' + update.url + '\r\n',
        );
      ready = {
        file,
        ...update
      };
      return publish(
      {
        phase: 'downloaded',
        percent: 100
      });
    }
    catch
    {
      const cancelled = controller.signal.aborted;
      await fs.promises.rm(partial,
      {
        force: true
      }).catch(() =>
      {});
      ready = null;
      return publish(
      {
        phase: cancelled ? 'available' : 'error',
        error: cancelled ? 'cancelled' : 'download',
        percent: 0,
      });
    }
    finally
    {
      clearTimeout(timer);
      controller = null;
    }
  }
  async function install()
  {
    if (!ready || state.phase !== 'downloaded') return {
      ...state
    };
    const selected = ready;
    await check();
    if (!sameRelease(selected, ready) || state.phase !== 'downloaded')
      return {
        ...state
      };
    publish(
    {
      phase: 'verifying'
    });
    try
    {
      if (
        (await fs.promises.stat(ready.file)).size !== ready.size ||
        (await hashFile(ready.file)) !== ready.sha256
      )
        throw new Error('Changed installer');
      publish(
      {
        phase: 'installing'
      });
      const error = await openInstaller(ready.file);
      if (error) throw new Error('Installer did not open');
      // The official NSIS installer handles closing/restarting the app, after Windows confirmation.
      return publish(
      {
        phase: 'installer-opened'
      });
    }
    catch
    {
      ready = null;
      return publish(
      {
        phase: 'error',
        error: 'install'
      });
    }
  }
  return {
    state: () => (
    {
      ...state
    }),
    check,
    download,
    install,
    cancel: () => controller?.abort(),
  };
}
module.exports = {
  createUpdater,
  compareVersions,
  releaseAsset,
  allowedDownloadUrl,
  API_URL,
};
