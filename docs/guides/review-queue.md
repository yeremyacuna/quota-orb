# Quota-aware Codex reviews (legacy 3.1.x)

Version 3.2.0 replaces this page with [AI Space](ai-space.md). This document describes the preserved legacy workflow and its historical limitations.

The local 3.1.2 implementation provides a **Review queue** page. It currently supports Codex read-only reviews. Antigravity and Claude remain quota readers; they are not queue executors.

1. Connect Codex using its official account source and enable tracking.
2. Open Review queue, choose a folder through the native folder picker, and enter a title and review request.
3. Set the minimum five-hour quota (15–100%, default 30%) and timeout (30–600 seconds, default 120).
4. Add the review. Adding it does not start a model turn.
5. Choose **Authorize and start**, or explicitly authorize the current automatic batch. The native confirmation shows the folder, request, threshold, and possible consumption.
6. Read the result in the queue. Pause stops new tasks; Cancel interrupts the owned client process. Consumption already incurred is not refundable.

A queued review waits for an enabled Codex provider with an official account observation no older than 60 seconds, an unexpired five-hour bucket, and sufficient remaining percentage. Local/offline observations cannot start reviews. A batch requires a newer official observation after each review; the normal provider cache can delay the next task. Newly added jobs are excluded from an already approved batch.

The percentage is not a token budget. The threshold gates the **start** of a task and cannot cap the consumption of that task. A long task can cross below the threshold. Reviews may send requested file content to OpenAI through the official Codex CLI. Never select folders containing information you do not want the provider to process.

The executor uses `codex exec --sandbox read-only --ignore-user-config --ephemeral` with the selected folder as its working directory. Result output is kept in a separate app-owned temporary directory. The user's CLI configuration is ignored; file instructions must be treated as untrusted data. Normal CLI authentication remains required. It does not bypass sandbox, hook trust, or approval protections. An older CLI lacking these flags will fail rather than use a weaker mode. Process output and time are bounded; failures are not retried automatically.

Up to 50 jobs and bounded text results are stored locally in `userData/jobs.json`. Prompts, folder names and results are **not encrypted**. Completed/cancelled/failed entries can be deleted from the queue. They are never included in preference exports or the HTTP API. Access is limited to the trusted dashboard through IPC.

Restarting always pauses the queue and clears approvals. A task interrupted by a crash is marked interrupted and needs a new review request. Scheduling, cancellation, restrictive flags and output handling passed synthetic tests. Two real, explicitly authorized calls on December 12, 2026 returned responses but reported file-read authorization failure. A successful file-content review remains unverified. The UI labels a completed CLI call as Response received: this is not a promise that the requested analysis succeeded. See [3.1.1 verification](../reports/verification-3.1.1.md). A real paid review always needs its own explicit in-app confirmation.

## Local request preview

**Preview request** shows the selected folder, quota threshold, timeout and request text before adding anything to the queue. It is a local text preview: it neither starts a model nor consumes tokens. Adding a job and authorizing execution remain separate steps. The review engine is currently Codex only; connecting Claude or Antigravity quota does not provide an executor for those tools.

## Export a portable report

A finished, failed or cancelled job offers **Export Markdown**. The dashboard asks for a destination through the native save dialog. The file includes the request, folder, result, execution duration, and any recorded official five-hour quota observations before and after execution. Result text is fenced so literal markup remains text.

The first later fresh official observation is recorded even when the queue is paused; cached observations from before completion are excluded. If none has arrived yet, the report says so. The observations are not an exact cost attributable to the task, especially when other activity or a reset happens between them. Exporting never starts another model turn and sends no report to a remote service.

## Worked example

Use a small folder without credentials. For example, create example.js containing a function that returns 100 minus a supplied used percentage. Give the review a title such as Check quota calculation, choose a 30% minimum and a 120-second timeout, select that folder and request: Review only example.js. Identify missing validation for inputs below 0 or above 100. Explain the consequences and suggest a change; do not modify files.

Preview the request first. Add it to the queue, then authorize that card and confirm the native dialog. At 25% remaining, the authorized job waits. At 45% with a fresh official observation, it can start. If quota drops below 30% during execution, that threshold does not stop the active job. Read the returned text; an access-denied message is not a successful file review. Export Markdown to keep the response, or remove the local result if no longer needed. Pause prevents later starts; Cancel is the control for an active task. A timeout stops the owned process and records failure, not success.

| Control | Meaning |
|---|---|
| Title | A local label, up to 100 characters. |
| Minimum quota | Required remaining official five-hour Codex percentage to start; 15-100%. Not task consumption or a budget. |
| Time limit | 30-600 seconds. Stops the review process when exceeded. Not a token cap. |
| Choose folder | Native picker; choose only files you authorize the provider to process. |
| Request | The analysis you want, up to 12,000 characters. Execution is read-only. |
| Preview | Local text only; no model call. |
| Add | Saves a pending task; no model call. Up to 50 stored tasks. |
| Authorize and start | Native confirmation, then waits for sufficient fresh official quota and runs one task. |
| Automatic batch | Authorizes the pending tasks listed at that time. New tasks are excluded; tasks run one at a time, with a newer quota observation required between them. |
| Pause | Blocks future starts and exits batch mode; does not stop the active task. |
| Cancel | Cancels the selected pending job or stops its owned running process. |
| Read result | Expands the returned response. Read it to check whether file access and analysis succeeded. |
| Delete saved result | Removes that terminal job and result from local queue storage; does not delete the reviewed source folder. |
| Export Markdown | Saves a portable report through the native save dialog; no extra model call. Reports can contain paths, requests and code findings. |
