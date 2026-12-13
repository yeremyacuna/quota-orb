"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const
{
  EventEmitter
} = require("node:events");
const
{
  PassThrough
} = require("node:stream");
const
{
  runTextClient
} = require("../../../src/ai-runner");

function fakeClient(onInput)
{
  return (_file, args, options) =>
  {
    assert.equal(options.shell, undefined);
    const child = new EventEmitter();
    for (const name of ["stdin", "stdout", "stderr"])
      child[name] = new PassThrough();
    child.stdin.on("finish", () => onInput(child, args));
    return child;
  };
}

test(
  'Codex keeps received agent-message updates on timeout without exposing reasoning or duplicating items',
  async () =>
  {
    const result = await runTextClient(
      {
        executable: 'fake',
        args: [],
        cwd: 'fixture',
        prompt: 'hello',
        signal: new AbortController().signal,
        timeoutSeconds: 0.02,
        outputFile: 'missing-synthetic-output',
        jsonEvents: true
      },
      fakeClient(child =>
      {
        for (const event of [
          {
            type: 'item.updated',
            item:
            {
              id: 'reason',
              type: 'reasoning',
              text: 'Private reasoning'
            }
          },
          {
            type: 'item.updated',
            item:
            {
              id: 'answer',
              type: 'agent_message',
              text: 'Part'
            }
          },
          {
            type: 'item.updated',
            item:
            {
              id: 'answer',
              type: 'agent_message',
              text: 'Partial document'
            }
          }, ]) child.stdout.write(JSON.stringify(event) + '\n');
      }));
    assert.equal(result.result, 'Partial document');
    assert.equal(result.stopReason, 'timeout');
    assert.equal(result.partial, true);
  });
test("timeout preserves received text and cancellation does not invent output", async () =>
{
  const result = await runTextClient(
    {
      executable: "fake",
      args: [],
      cwd: "fixture",
      prompt: "hello",
      signal: new AbortController().signal,
      timeoutSeconds: 0.02,
    },
    fakeClient((child) => child.stdout.write("Partial answer")),
  );
  assert.equal(result.partial, true);
  assert.equal(result.stopReason, "timeout");
  assert.equal(result.result, "Partial answer");
  const controller = new AbortController();
  const pending = runTextClient(
    {
      executable: "fake",
      args: [],
      cwd: "fixture",
      prompt: "hello",
      signal: controller.signal,
      timeoutSeconds: 5,
    },
    fakeClient(() =>
    {}),
  );
  controller.abort("quota");
  const stopped = await pending;
  assert.equal(stopped.stopReason, "quota");
  assert.equal(stopped.result, "");
});
test("UTF-8 and Codex event output retain only assistant text", async () =>
{
  const event =
    JSON.stringify(
    {
      type: "item.completed",
      item:
      {
        type: "agent_message",
        text: "Answer"
      },
    }) + "\n";
  const result = await runTextClient(
    {
      executable: "fake",
      args: [],
      cwd: "fixture",
      prompt: "hello",
      signal: new AbortController().signal,
      timeoutSeconds: 5,
      jsonEvents: true,
    },
    fakeClient((child) =>
    {
      child.stdout.write(event);
      child.emit("close", 0);
    }),
  );
  assert.equal(result.result, "Answer");
  assert.equal(result.partial, false);
});

test("Antigravity keeps assistant deltas on timeout and structured result on completion",
  async () =>
  {
    const options = {
      executable: "fake",
      args: [],
      cwd: "fixture",
      prompt: "{}\n",
      signal: new AbortController().signal,
      timeoutSeconds: 0.02,
      eventFormat: "antigravity",
    };
    const partial = await runTextClient(
      options,
      fakeClient((child) =>
      {
        child.stdout.write(
          JSON.stringify(
          {
            event: "init",
            init:
            {
              cwd: "private"
            }
          }) + "\n",
        );
        child.stdout.write(
          JSON.stringify(
          {
            event: "step_update",
            step_update:
            {
              step_type: "agent_response",
              text_delta: "Respuesta parcial",
            },
          }) + "\n",
        );
      }),
    );
    assert.equal(partial.result, "Respuesta parcial");
    assert.equal(partial.stopReason, "timeout");
    const complete = await runTextClient(
      {
        ...options,
        timeoutSeconds: 5
      },
      fakeClient((child) =>
      {
        child.stdout.write(
          JSON.stringify(
          {
            event: "result",
            result:
            {
              status: "SUCCESS",
              structured_output:
              {
                message: "Listo",
                files: []
              },
            },
          }) + "\n",
        );
        child.emit("close", 0);
      }),
    );
    assert.deepEqual(JSON.parse(complete.result),
    {
      message: "Listo",
      files: [],
    });
    assert.equal(complete.partial, false);
  });

test("client errors without an assistant answer fail rather than appear as a partial success",
  async () =>
  {
    await assert.rejects(
      runTextClient(
        {
          executable: "fake",
          args: [],
          cwd: "fixture",
          prompt: "hello",
          signal: new AbortController().signal,
          timeoutSeconds: 5,
        },
        fakeClient((child) =>
        {
          child.stderr.write("Error: --print took --model as its prompt");
          child.emit("close", 2);
        }),
      ),
      /Client failed/,
    );
  });

test("Antigravity adapter uses stdin events without treating the next flag as a print prompt",
  async (t) =>
  {
    const fs = require("node:fs"),
      path = require("node:path"),
      os = require("node:os");
    const directory = fs.mkdtempSync(
      path.join(os.tmpdir(), "quotaorb-agy-contract-"),
    );
    const executable = path.join(directory, "fake-agy.exe");
    fs.writeFileSync(executable, "fixture");
    const previous = process.env.QUOTA_ORB_ANTIGRAVITY_EXECUTABLE;
    process.env.QUOTA_ORB_ANTIGRAVITY_EXECUTABLE = executable;
    const runner = require("../../../src/ai-runner");
    const original = runner.runTextClient;
    runner.runTextClient = async (options) =>
    {
      assert.equal(options.args.includes("--print"), false);
      assert.equal(
        options.args[options.args.indexOf("--input-format") + 1],
        "stream-json",
      );
      assert.equal(
        options.args[options.args.indexOf("--output-format") + 1],
        "stream-json",
      );
      assert.equal(options.eventFormat, "antigravity");
      assert.deepEqual(JSON.parse(options.prompt),
      {
        event: "user",
        message:
        {
          content: "Shared synthetic text"
        },
      });
      assert.ok(options.args.includes("--sandbox"));
      assert.match(
        options.args[options.args.indexOf("--settings") + 1],
        /write_file/,
      );
      return {
        result: "Reviewed",
        partial: false
      };
    };
    t.after(() =>
    {
      runner.runTextClient = original;
      if (previous === undefined)
        delete process.env.QUOTA_ORB_ANTIGRAVITY_EXECUTABLE;
      else process.env.QUOTA_ORB_ANTIGRAVITY_EXECUTABLE = previous;
      assert.equal(path.dirname(directory), os.tmpdir());
      fs.rmSync(directory,
      {
        recursive: true,
        force: true
      });
    });
    const result = await require("../../../src/providers/antigravity").executeWorkspace(
      {
        mode: "review",
        model: "gemini-test",
        timeoutSeconds: 30
      },
      "Shared synthetic text",
      new AbortController().signal,
      directory,
    );
    assert.equal(result.result, "Reviewed");
  });
