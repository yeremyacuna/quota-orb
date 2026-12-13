# AI Space

<p align="center"><img src="../images/current/dashboard-jobs.png" alt="AI Space; synthetic demonstration" width="900" /></p>

```mermaid
flowchart LR
  Choose[Choose provider and mode] --> Share[Select text and permissions]
  Share --> Prepare[Preview and prepare]
  Prepare --> Confirm[Native confirmation]
  Confirm --> Response[Read response]
  Response --> Save[Approve proposed files separately]
```

AI Space supports Ask, Review and Create modes, available official clients, bounded conversation follow-ups, file proposals and pending-task ordering.

<details>
<summary>Official clients and execution restrictions</summary>

## Providers

- Codex uses the official CLI and existing official authentication. Each task runs in a temporary read-only directory with shell, browser, image viewing, integrations, hooks and agent delegation features disabled. It receives explicit text snapshots rather than asking the CLI to read the selected source folder.
- Antigravity uses official print mode, a discovered Gemini model, plan mode and a terminal sandbox. Per-session deny rules block direct file read/write, commands, MCP and web access. Shared input arrives through stdin.
- Claude has an adapter using official print mode with tools disabled, MCP disabled, no user/project setting sources and no persistent CLI session. Its native CLI is not installed on the development laptop, so that picker option remains disabled. No installation or paid Claude test is performed automatically.

Official reference: [Antigravity launch commands](https://antigravity.google/docs/cheatsheet/), [Antigravity permissions](https://antigravity.google/docs/permissions/), [Codex CLI](https://developers.openai.com/codex/cli/reference/), [Claude CLI](https://code.claude.com/docs/en/cli-reference).

These are cloud-backed clients, not local offline models. Execution can consume the selected provider's quota. Account and provider permissions remain those of the official client; no bypass flags are used.


</details>

## Example: generate files

1. Select a provider. Choose Create and try the HTML + CSS example.
2. Enter a title and your request. A folder is not required when nothing is being shared.
3. Enable permission to save generated proposals if you want files, not only text. This checkbox alone writes nothing.
4. Set the time limit, optional quota gate and optional observed-drop stop. Preview the request.
5. Prepare the task. It is saved locally without starting a model.
6. Confirm and send its card. The native dialog lists the provider, request, shared filenames, context count and time/quota settings.
7. Read the response and expand each proposed file as plain code. Generated HTML and SVG are not rendered or executed inside the dashboard.
8. Choose Create proposed files, pick an output directory and confirm the exact file list. Quota Orb creates a fresh QuotaOrb-xxxxxxxx subdirectory. Existing source files are not overwritten.

Text files such as HTML, CSS, JavaScript, Python, Markdown, JSON and SVG are supported. This is code/text generation; it does not promise raster image generation or execute the result. At most 12 proposed files are accepted. Absolute paths, parent traversal, duplicate paths, executable extensions and sensitive filenames are rejected.

## Example: review shared files

Choose Review, enable file sharing, select a folder and mark the text files to send. Unmarked files are not read into the model prompt. The bounded picker lists up to 30 files through five subdirectory levels; it skips hidden entries, symlinks, build/dependency folders and common sensitive filenames. Each file is limited to 32 KiB and the selection to 128 KiB. This filter cannot recognize every secret, so inspect your selection. The final native confirmation lists the shared files. Source code is not modified.


<details>
<summary>Conversation context and task ordering</summary>

## Conversation and ordering

Continue conversation creates a new draft with up to four recent user/assistant context entries from the same provider, with each entry bounded to 8,000 characters. It never sends automatically. Switching providers clears the follow-up link. New conversation starts an independent draft. Every sent turn remains a separate local task card.

Drag cards or use their Up/Down controls to reorder pending work. Reordering never runs a model; it is rejected while a task is active. Each new task requires its own native authorization. Startup always pauses work. Saved task records remain readable and exportable.


</details>

## Time and quota limits

- Time: a 120-second limit stops the owned client process tree after two minutes. Only received assistant output is preserved; a stopped process may have no complete response or valid file proposal yet.
- Minimum quota: a start gate, not a spending budget. Codex uses the official five-hour bucket. Antigravity uses its selected Gemini group's displayed quota window. Missing/stale data waits. Turning the gate off is explicit and shown in the confirmation.
- Observed-drop stop: 0 disables it; 1-20 requests interruption after a fresh same-reset observation shows at least that percentage-point drop. It requires the quota gate. Polling delay, concurrent usage and in-flight server work can exceed the target. It is not an exact token or percentage budget.
- Activity strip: task counts over seven local calendar days. It is not a token-cost calendar. Before/after quota readings are shared-account observations, not exact attribution to one task.

Cancel stops the selected active process; Pause blocks future starts. Text already processed may have consumed quota. There is no automatic paid retry after failure or restart.

## Storage and export

Prompts, input paths, bounded recent context and responses are stored in local jobs.json without encryption. Input snapshots are composed during authorized execution rather than persisted as attachments by Quota Orb. A provider client may retain its own history, particularly Antigravity; deleting a Quota Orb card does not delete external client/provider records. Deleting one card also does not remove context already copied into a later follow-up.

Markdown export uses the task's application language and includes the request, provider, mode, response and recorded quota observations. Exports can contain private information. They are never uploaded automatically.
