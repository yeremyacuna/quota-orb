'use strict';
// Use the official Codex app-server protocol. Never read or copy its credentials.
const { spawn, execFile } = require('node:child_process');
const readline = require('node:readline');
const fs = require('node:fs');
const { windowFrom, WEEK_MINUTES, SHORT_MINUTES } = require('./codex');

let executablePromise;
let pending;
let cached;
let nextCheck = 0;

function resolveExecutable() {
  if (process.env.QUOTA_ORB_CODEX_EXECUTABLE)
    return Promise.resolve(process.env.QUOTA_ORB_CODEX_EXECUTABLE);
  if (process.platform !== 'win32') return Promise.resolve('codex');
  if (!executablePromise) {
    executablePromise = new Promise((resolve) => {
      // Resolve only the installed official package, without scanning the disk.
      const command =
        "$p = Get-AppxPackage -Name 'OpenAI.Codex' | Select-Object -First 1; if ($p) { Join-Path $p.InstallLocation 'app\\resources\\codex.exe' }";
      execFile(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-Command', command],
        { windowsHide: true, timeout: 5000 },
        (error, stdout) => {
          const bundled = error ? '' : stdout.trim();
          if (bundled && fs.existsSync(bundled)) {
            resolve(bundled);
            return;
          }
          execFile(
            'where.exe',
            ['codex.exe'],
            { windowsHide: true, timeout: 3000 },
            (findError, output) =>
              resolve(findError ? null : output.trim().split(/\r?\n/)[0]),
          );
        },
      );
    });
  }
  return executablePromise;
}

function readAccountLimits(
  executable,
  spawnProcess = spawn,
  timeoutMs = 20000,
) {
  return new Promise((resolve, reject) => {
    let child;
    let lines;
    let finished = false;
    let initialized = false;
    let receivedBytes = 0;
    const timer = setTimeout(
      () => finish(new Error('Codex quota query timed out')),
      timeoutMs,
    );
    function finish(error, result) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      lines?.close();
      child?.stdin?.destroy();
      child?.kill();
      if (error) reject(error);
      else resolve(result);
    }
    function send(message) {
      child.stdin.write(JSON.stringify(message) + '\n');
    }
    try {
      child = spawnProcess(executable, ['app-server'], {
        windowsHide: true,
        stdio: ['pipe', 'pipe', 'ignore'],
      });
      child.on('error', () =>
        finish(new Error('Codex runtime is unavailable')),
      );
      child.on('exit', () =>
        finish(new Error('Codex quota query ended early')),
      );
      child.stdin.on('error', () =>
        finish(new Error('Codex connection closed')),
      );
      lines = readline.createInterface({ input: child.stdout });
      child.stdout.on('data', (chunk) => {
        receivedBytes += Buffer.byteLength(chunk);
        if (receivedBytes > 1024 * 1024)
          finish(new Error('Codex quota response exceeded the safety limit'));
      });
      lines.on('line', (line) => {
        let message;
        try {
          message = JSON.parse(line);
        } catch {
          return;
        }
        if (message.id === 1 && !initialized) {
          if (message.error) {
            finish(new Error('Codex initialization failed'));
            return;
          }
          initialized = true;
          send({ method: 'initialized', params: {} });
          // No thread/start or turn/start: this query does not invoke a model.
          send({ id: 2, method: 'account/rateLimits/read' });
        } else if (message.id === 2 && initialized) {
          if (message.error)
            finish(new Error('Codex account limits are unavailable'));
          else finish(null, message.result);
        }
      });
      send({
        id: 1,
        method: 'initialize',
        params: {
          clientInfo: {
            name: 'quota_orb',
            title: 'Quota Orb',
            version: '1.3.0',
          },
        },
      });
    } catch {
      finish(new Error('Unable to start the Codex quota query'));
    }
  });
}

function normalizeLimits(result, observedAt = Date.now(), now = Date.now()) {
  const bucket = result?.rateLimitsByLimitId
    ? result.rateLimitsByLimitId.codex
    : result?.rateLimits;
  if (!bucket || (bucket.limitId && bucket.limitId !== 'codex')) return null;
  const normalized = {};
  for (const name of ['primary', 'secondary']) {
    const window = bucket[name];
    if (window)
      normalized[name] = {
        used_percent: window.usedPercent,
        window_minutes: window.windowDurationMins,
        resets_at: window.resetsAt,
      };
  }
  const weekly = windowFrom(normalized, WEEK_MINUTES, now);
  const fiveHour = windowFrom(normalized, SHORT_MINUTES, now);
  if (
    ![weekly, fiveHour].some((window) =>
      ['ok', 'expired'].includes(window.status),
    )
  )
    return null;
  return {
    status: [weekly, fiveHour].some((window) => window.status === 'ok')
      ? 'ok'
      : 'expired',
    weekly,
    fiveHour,
    updatedAt: observedAt,
    stale: false,
    source: 'Codex account (official CLI)',
  };
}

async function getLiveCodexUsage() {
  if (pending) return pending;
  if (Date.now() < nextCheck)
    return cached
      ? { ...normalizeLimits(cached.result, cached.at), stale: cached.failed }
      : null;
  pending = (async () => {
    try {
      const executable = await resolveExecutable();
      if (!executable) throw new Error('No official Codex runtime');
      const result = await readAccountLimits(executable);
      const value = normalizeLimits(result);
      if (!value) throw new Error('No supported Codex quota bucket');
      cached = { result, at: value.updatedAt, failed: false };
      nextCheck = Date.now() + 30000;
      return value;
    } catch {
      nextCheck = Date.now() + 30000;
      if (!cached) return null;
      cached.failed = true;
      return {
        ...normalizeLimits(cached.result, cached.at),
        stale: true,
        hint: 'Live refresh failed; showing the last official observation.',
      };
    }
  })().finally(() => {
    pending = null;
  });
  return pending;
}
module.exports = { getLiveCodexUsage, normalizeLimits, readAccountLimits };
