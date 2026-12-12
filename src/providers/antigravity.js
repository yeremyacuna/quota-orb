"use strict";
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const
{
  execFile,
  spawnSync
} = require("node:child_process");

function resolveExecutable()
{
  const candidates = [process.env.QUOTA_ORB_ANTIGRAVITY_EXECUTABLE];
  if (process.platform === "win32")
  {
    candidates.push(
      path.join(process.env.LOCALAPPDATA || "", "agy/bin/agy.exe"),
    );
  }
  candidates.push(path.join(os.homedir(), ".local/bin/agy"));
  for (const candidate of candidates)
  {
    if (candidate && path.isAbsolute(candidate) && fs.existsSync(candidate))
      return candidate;
  }
  const found = spawnSync(
    process.platform === "win32" ? "where.exe" : "which",
    ["agy"],
    {
      encoding: "utf8",
      windowsHide: true,
      timeout: 3000,
    },
  );
  if (found.status !== 0) return null;
  return found.stdout.trim().split(/\r?\n/)[0] || null;
}

function normalizeUsage(payload, observedAt = Date.now(), now = Date.now())
{
  const groups = payload?.command?.data?.groups;
  if (payload?.status !== "SUCCESS" || !Array.isArray(groups)) return null;
  // Gemini limits must never be mixed with Claude/GPT limits in other groups.
  const geminiGroups = groups.filter((item) => /gemini/i.test(item.name || ""));
  const group =
    groups.find((item) => item.name === "Gemini Models") ||
    (geminiGroups.length === 1 ? geminiGroups[0] : null);
  if (!Array.isArray(group?.buckets)) return null;

  function windowQuota(window)
  {
    const bucket = group.buckets.find((item) => item.window === window);
    const fraction = bucket?.remaining_fraction;
    const reset = Date.parse(bucket?.reset_time) / 1000;
    if (
      typeof fraction !== "number" ||
      !Number.isFinite(fraction) ||
      fraction < 0 ||
      fraction > 1 ||
      !Number.isFinite(reset)
    )
    {
      return {
        status: "nodata"
      };
    }
    if (reset * 1000 <= now)
      return {
        status: "expired",
        remaining: null,
        resetsAt: reset
      };
    return {
      status: "ok",
      remaining: fraction * 100,
      resetsAt: reset
    };
  }
  const fiveHour = windowQuota("5h");
  const weekly = windowQuota("weekly");
  return {
    status: [fiveHour, weekly].some((item) => item.status === "ok") ?
      "ok" :
      "nodata",
    connected: true,
    source: "Antigravity official CLI · Gemini group",
    fiveHour,
    weekly,
    updatedAt: observedAt,
  };
}

function readQuota(executable, run = execFile)
{
  return new Promise((resolve, reject) =>
  {
    // This is the official usage subcommand. Never send a model prompt or read credential files.
    run(
      executable,
      ["usage", "--json"],
      {
        encoding: "utf8",
        windowsHide: true,
        timeout: 20000,
        maxBuffer: 1024 * 1024,
        env:
        {
          ...process.env,
          AGY_CLI_DISABLE_AUTO_UPDATE: "true"
        },
      },
      (error, stdout) =>
      {
        if (error)
          return reject(
            new Error(
              "Antigravity quota query failed. Open the official CLI to check sign-in.",
            ),
          );
        try
        {
          resolve(JSON.parse(stdout));
        }
        catch
        {
          reject(
            new Error("Antigravity did not return a supported quota response."),
          );
        }
      },
    );
  });
}

function createUsageReader(
{
  read = readQuota,
  resolve = resolveExecutable,
  clock = Date.now,
} = {})
{
  let cached = null;
  let pending = null;
  let nextCheck = 0;
  let lastFailure = null;

  async function update()
  {
    const executable = resolve();
    if (!executable)
    {
      lastFailure = {
        status: "missing-cli",
        hint: "Antigravity CLI (agy) is not installed.",
      };
      if (cached) cached.failed = true;
      return;
    }
    try
    {
      const payload = await read(executable);
      const at = clock();
      if (!normalizeUsage(payload, at, at))
        throw new Error("Unsupported quota");
      cached = {
        payload,
        at,
        failed: false
      };
      lastFailure = null;
    }
    catch
    {
      lastFailure = {
        status: "unavailable",
        hint: "Open Antigravity CLI and complete official sign-in, then check again.",
      };
      if (cached) cached.failed = true;
    }
  }
  return async function getUsage(settings)
  {
    if (!pending && clock() >= nextCheck)
    {
      nextCheck = clock() + 30000;
      // Every caller awaits the same query, including failed first reads.
      pending = update().finally(() =>
      {
        pending = null;
      });
    }
    if (pending) await pending;
    const value = cached ?
      normalizeUsage(cached.payload, cached.at, clock()) :
      null;
    return {
      id: "antigravity",
      name: "Antigravity",
      ...(value || lastFailure ||
      {
        status: "unavailable"
      }),
      ...(cached?.failed ?
      {
        hint: lastFailure?.hint
      } :
      {}),
      stale:
        !!cached &&
        (cached.failed ||
          clock() - cached.at > settings.behavior.staleMinutes * 60000),
    };
  };
}
const getUsage = createUsageReader();

module.exports = {
  id: "antigravity",
  name: "Antigravity",
  availability: "supported",
  hint: "Official agy usage --json query; Gemini group only, no model turn.",
  getUsage,
  createUsageReader,
  normalizeUsage,
  readQuota,
  resolveExecutable,
};

module.exports.workspaceExecutable = resolveExecutable;
module.exports.executeWorkspace = async function(
  job,
  prompt,
  signal,
  directory,
)
{
  const working = fs.mkdtempSync(path.join(directory, "ai-agy-"));
  const permissions = {
    permissions:
    {
      allow: [],
      ask: [],
      deny: [
        "read_file(*)",
        "write_file(*)",
        "read_url(*)",
        "execute_url(*)",
        "command(*)",
        "mcp(*)",
      ],
    },
  };
  try
  {
    return await require("../ai-runner").runTextClient(
    {
      executable: resolveExecutable(),
      cwd: working,
      prompt: JSON.stringify(
      {
        event: "user",
        message:
        {
          content: prompt
        }
      }) + "\n",
      signal,
      eventFormat: "antigravity",
      timeoutSeconds: job.timeoutSeconds,
      args: [
        "--input-format",
        "stream-json",
        "--model",
        job.model,
        "--output-format",
        "stream-json",
        "--mode",
        "plan",
        "--sandbox",
        "--disable-slash-commands",
        "--print-timeout",
        job.timeoutSeconds + "s",
        "--settings",
        JSON.stringify(permissions),
        ...(job.mode === "generate" ?
          [
            "--json-schema",
            JSON.stringify(require("../ai-files").artifactSchema),
          ] :
          []),
      ],
    });
  }
  finally
  {
    require("../ai-runner").removeOwnedTemporary(directory, working);
  }
};

let workspaceModelCache = null;
module.exports.workspaceModels = async function()
{
  if (workspaceModelCache && Date.now() - workspaceModelCache.at < 900000)
    return workspaceModelCache.models;
  const executable = resolveExecutable();
  if (!executable) return [];
  const models = await new Promise((resolve) =>
    execFile(
      executable,
      ["models"],
      {
        windowsHide: true,
        timeout: 10000,
        maxBuffer: 65536
      },
      (error, stdout) =>
      resolve(
        error ?
        [] :
        stdout
        .split(/\r?\n/)
        .map((line) => line.split(/\s+/)[0])
        .filter((name) => /^gemini-[a-zA-Z0-9_-]+$/.test(name)),
      ),
    ),
  );
  workspaceModelCache = {
    at: Date.now(),
    models
  };
  return models;
};
