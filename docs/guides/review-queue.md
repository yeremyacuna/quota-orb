# Quota-aware Codex reviews

The local 3.0.0 implementation adds a **Review queue** page. It currently supports Codex read-only reviews. Antigravity and Claude remain quota readers; they are not queue executors.

1. Connect Codex using its official account source and enable tracking.
2. Open Review queue, choose a folder through the native folder picker, and enter a title and review request.
3. Set the minimum five-hour quota (15–100%, default 30%) and timeout (30–600 seconds, default 120).
4. Add the review. Adding it does not start a model turn.
5. Choose **Authorize and start**, or explicitly authorize the current automatic batch. The native confirmation shows the folder, request, threshold, and possible consumption.
6. Read the result in the queue. Pause stops new tasks; Cancel interrupts the owned client process. Consumption already incurred is not refundable.

A queued review waits for an enabled Codex provider with an official account observation no older than 60 seconds, an unexpired five-hour bucket, and sufficient remaining percentage. Local/offline observations cannot start reviews. A batch requires a newer official observation after each review; the normal provider cache can delay the next task. Newly added jobs are excluded from an already approved batch.

The percentage is not a token budget. The threshold gates the **start** of a task and cannot cap the consumption of that task. A long task can cross below the threshold. Reviews may send requested file content to OpenAI through the official Codex CLI. Never select folders containing information you do not want the provider to process.

The executor uses `codex exec --sandbox read-only --ignore-user-config --ephemeral` in an isolated app-owned working directory. It does not load the user's CLI configuration or project integrations from the review target. Normal CLI authentication remains required. It does not bypass sandbox, hook trust, or approval protections. An older CLI lacking these flags will fail rather than use a weaker mode. Process output and time are bounded; failures are not retried automatically.

Up to 50 jobs and bounded text results are stored locally in `userData/jobs.json`. Prompts, folder names and results are **not encrypted**. Completed/cancelled/failed entries can be deleted from the queue. They are never included in preference exports or the HTTP API. Access is limited to the trusted dashboard through IPC.

Restarting always pauses the queue and clears approvals. A task interrupted by a crash is marked interrupted and needs a new review request. No model turns were used to validate this queue: scheduling, cancellation, flags and output handling were tested with synthetic executors. A real paid review still needs its own explicit in-app confirmation.

## Local request preview

**Preview request** shows the selected folder, quota threshold, timeout and request text before adding anything to the queue. It is a local text preview: it neither starts a model nor consumes tokens. Adding a job and authorizing execution remain separate steps. The review engine is currently Codex only; connecting Claude or Antigravity quota does not provide an executor for those tools.

## Export a portable report

A finished, failed or cancelled job offers **Export Markdown**. The dashboard asks for a destination through the native save dialog. The file includes the request, folder, result, execution duration, and any recorded official five-hour quota observations before and after execution. Result text is fenced so literal markup remains text.

The first later fresh official observation is recorded even when the queue is paused; cached observations from before completion are excluded. If none has arrived yet, the report says so. The observations are not an exact cost attributable to the task, especially when other activity or a reset happens between them. Exporting never starts another model turn and sends no report to a remote service.
