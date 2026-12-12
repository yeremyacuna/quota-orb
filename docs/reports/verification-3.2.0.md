# Verification: AI Space 3.2.0

December 12, 2026 (America/Lima). Work performed on the original Windows laptop.

## Delivered behavior

AI Space replaces the review-only navigation item. Ask, Review and Generate modes use official installed clients. The section includes original inline SVG illustrations, examples, a Gemini model selector, explicit file sharing, follow-up context, task reordering, a seven-day task-count strip and localized Markdown export. The original six-section dashboard layout is preserved.

Input sharing is selected per task. Text snapshots are bounded and sent only after native confirmation. Generated proposals are displayed as escaped code. Saving requires a separate native folder picker and exact-file confirmation, creates a fresh subfolder and never overwrites the selected source project. Generated code is not executed by the application.

## Automated evidence

- All 111 unit tests passed, including attachment bounds, traversal rejection, output validation, no-overwrite behavior, quota gates, observed-drop cancellation, partial output, assistant-only event parsing and Antigravity's stdin protocol.
- The isolated Electron AI Space test passed with two simulated executions and three native confirmation stubs; it sends zero real model turns. It verifies shared-file review prompts, HTML/CSS proposals, actual safe file creation, preserved source, follow-up context, task ordering, unavailable Claude, Gemini selection, English/Spanish output metadata, trusted IPC and rejection of an unpicked source directory.
- Responsive AI Space widths passed at 420, 640, 900, 1280 and 1600 pixels without horizontal overflow. The test now waits for the empty profile's startup navigation before choosing AI Space.
- The existing native dashboard field test passed across five appearance widths and all settings, activation guards, seconds countdown and draft preservation.
- Secret scanning passed before the final report was added. Final file count is recorded in the local verification log.

Logs and synthetic fixtures stay under ignored .local/. Automated desktop tests use isolated profiles and fake clients; they do not renew Claude or consume provider quota.

## Real client checks

1. Installed Codex completed a minimal generation request. Its structured response proposed ejemplo.html. The native output-folder and file-list confirmations were exercised, and a real 151-byte HTML document was created under an ignored test-output subfolder. It contains the requested heading and was inspected as text, not executed.
2. The initial Antigravity attempt failed before a model response: its --print option consumed the next flag as the prompt. The adapter was corrected to the documented stdin stream-json protocol. A regression test asserts that contract.
3. With the corrected adapter, Antigravity reviewed the explicitly selected synthetic example.js snapshot and identified missing numeric validation and bounds in remainingQuota. The response was complete, not a placeholder.
4. The corrected installed application then completed a separate one-sentence Antigravity Ask task through the actual task card and native confirmation. Its response explained HTML in Spanish. This verifies the installed IPC-to-client-to-saved-response path.

For these small real checks the quota-start gate was explicitly disabled in each task and shown as Off in native consent, because the account was below the normal minimum at the time. This was test-specific; the default gate remains enabled. Before/after readings reflect the shared account, not an exact per-task cost. The original CALCULADORA record was preserved.

## Limits and deployment

Claude's native CLI is absent on this laptop. Its adapter exists, but the picker disables it and no real Claude execution was claimed. macOS/Linux execution and packaging were not validated here.

A time cap stops the owned client process tree and preserves received assistant output; a complete response or file may not exist at interruption. A 1% or 2% observed-drop stop is approximate because polling, concurrent usage and in-flight work can overshoot. It is not an exact percentage or token spending budget. The activity strip counts tasks and does not claim to be a cost calendar.

The final Windows installer completed with exit code 0. Installed source files and the installed version were checked against the checkout; validated user settings matched the pre-upgrade snapshot. The queue was left paused with no pending authorized task. Installation preserves local task history. No new public GitHub release is claimed by this report.

## Changed files

- Product summary and version: README.md, package.json, package-lock.json.
- Guides and evidence: docs/README.md, docs/guides/ai-space.md, docs/guides/review-queue.md, docs/guides/privacy-and-security.md, docs/reports/verification-3.2.0.md.
- Permissions, execution and storage: src/ai-files.js, src/ai-runner.js, src/jobs.js, src/main.js, src/preload.js, src/review-report.js.
- Official client adapters: src/providers/codex.js, src/providers/antigravity.js, src/providers/claude.js.
- Section delivery and UI: src/server.js, src/ui/dashboard/index.html, src/ui/dashboard/workspace.js, src/ui/dashboard/ai-space.js, src/ui/dashboard/ai-space.css.
- Tests: test/ai-files.test.js, test/ai-queue.test.js, test/ai-runner.test.js, test/ai-space-desktop.cjs.

Unrelated in-progress learning edits in tools and the moved capture-previews script are preserved locally and excluded from this feature commit.
