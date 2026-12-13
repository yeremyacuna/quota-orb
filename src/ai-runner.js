"use strict";
const
{
  spawn,
  execFile
} = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const
{
  StringDecoder
} = require("node:string_decoder");

function removeOwnedTemporary(directory, working)
{
  if (path.dirname(path.resolve(working)) !== path.resolve(directory))
    throw Error("Invalid temporary directory");
  try
  {
    fs.rmSync(working,
    {
      recursive: true,
      force: true
    });
  }
  catch
  {}
}
// Shared process lifecycle. Provider modules own their executable and permission flags.
function runTextClient(
  {
    executable,
    args,
    cwd,
    prompt,
    signal,
    timeoutSeconds,
    outputFile,
    jsonEvents = false,
    eventFormat = "",
    maximumOutputBytes = 524288,
  },
  spawnProcess = spawn,
)
{
  return new Promise((resolve, reject) =>
  {
    let done = false,
      output = "",
      received = 0,
      answer = "",
      diagnostic = "";

    const decoder = new StringDecoder("utf8");
    const child = spawnProcess(executable, args,
    {
      cwd,
      windowsHide: true,
      stdio: ["pipe", "pipe", "pipe"],
    });
    const timer = setTimeout(() => finish("timeout"), timeoutSeconds * 1000);

    function stopTree()
    {
      if (!child.pid) return;
      if (process.platform === "win32")
        execFile(
          "taskkill.exe",
          ["/PID", String(child.pid), "/T", "/F"],
          {
            windowsHide: true
          },
          () =>
          {},
        );
      else child.kill("SIGTERM");
    }

    function finish(reason, code = 0)
    {
      if (done) return;
      done = true;
      output += decoder.end();
      if (code !== 0 && !reason)
        reason = /unknown|unexpected|unrecognized|invalid.*flag/i.test(
          diagnostic,
        ) ?
        "unsupported-client-options" :
        /login|sign.in|authentication|unauthorized/i.test(diagnostic) ?
        "login-required" :
        "client-error";
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
      if (reason) stopTree();
      if (outputFile)
      {
        try
        {
          if (fs.statSync(outputFile).size <= 262144)
            answer = fs.readFileSync(outputFile, "utf8");
        }
        catch
        {}
      }
      else if (!jsonEvents && !eventFormat) answer = output;
      if (jsonEvents && !answer)
      {
        const messages = new Map();
        let anonymous = 0;
        for (const line of output.split(/\r?\n/))
        {
          try
          {
            const event = JSON.parse(line);
            if (
              ["item.updated", "item.completed"].includes(event.type) &&
              event.item?.type === "agent_message" && typeof event.item.text === "string"
            )
              messages.set(event.item.id || 'anonymous-' + anonymous++, event.item.text);
          }
          catch
          {}
        }
        answer = [...messages.values()].join('\n');
      }
      if (eventFormat === "antigravity")
      {
        let deltas = "";
        for (const line of output.split(/\r?\n/))
        {
          try
          {
            const event = JSON.parse(line);
            if (
              event.event === "step_update" &&
              event.step_update?.step_type === "agent_response"
            )
              deltas += event.step_update.text_delta || "";
            if (event.event === "result")
            {
              const result = event.result;
              answer = result.structured_output ?
                JSON.stringify(result.structured_output) :
                result.response || "";
              if (result.status !== "SUCCESS") reason ||= "client-error";
            }
          }
          catch
          {}
        }
        answer ||= deltas;
      }
      if (
        !answer.trim() && [
          "client-error",
          "unsupported-client-options",
          "login-required",
          "input-error",
        ].includes(reason)
      )
        return reject(
          Error("Client failed; check official login and permissions"),
        );
      resolve(
      {
        result: answer.trim(),
        partial: !!reason,
        stopReason: reason || null,
      });
    }

    function abort()
    {
      finish(signal.reason === "quota" ? "quota" : "cancelled");
    }
    signal.addEventListener("abort", abort,
    {
      once: true
    });
    child.stdout.on("data", (chunk) =>
    {
      received += chunk.length;
      if (received > maximumOutputBytes) return finish("output-limit");
      output += decoder.write(chunk);
    });
    child.stderr.on("data", (chunk) =>
    {
      diagnostic = (diagnostic + chunk.toString("utf8")).slice(-8192);
      received += chunk.length;
      if (received > maximumOutputBytes * 2) finish("output-limit");
    });
    child.on("error", () =>
    {
      if (!done)
      {
        done = true;
        clearTimeout(timer);
        signal.removeEventListener("abort", abort);
        reject(Error("Client unavailable"));
      }
    });
    child.on("close", (code) => finish(null, code));
    child.stdin.on("error", () => finish("input-error"));
    child.stdin.end(prompt);
    if (signal.aborted) abort();
  });
}
module.exports = {
  runTextClient,
  removeOwnedTemporary
};
