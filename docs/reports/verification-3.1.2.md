# Verification: 3.1.2

December 12, 2026. This pass clarifies the review queue and application settings; it does not claim a new successful real review.

- Renamed the completed-call UI label to Response received. Added a warning that the returned response may report file-access or analysis limitations.
- Labeled each task percentage as its minimum remaining quota to start, rather than leaving a bare percentage that could look like task consumption.
- Added an in-app How to use this queue guide explaining local preview, add versus authorization, quota gates, pause versus cancellation, batch scope and restart behavior.
- Renamed Quick panel and permissions to Quick panel, shortcuts and preferences. Clarified that these settings do not grant file access to Codex.
- Fixed the master notification switch so a per-provider rule cannot override it. Added a regression test for master, provider and unsupported-notification cases.
- Updated the queue and configuration guides with a worked example, all controls and the recorded real-review limitation.

All 101 unit tests passed. The Electron dashboard field test passed, including five responsive widths, the new effect controls, local seconds countdown, activation guards and preserved draft fields. The secret check inspected 202 repository files and Git history successfully before this report was added.

No new model review was started in this pass. Previous real calls received model responses reporting file-read authorization failure; successful file-content review remains unverified. The queue remains paused, retains those responses and requires explicit authorization for future execution.

The Windows installer exited with code 0. Installed version 3.1.2, main-process notification gate and dashboard source matched the checkout. Validated settings matched the pre-install snapshot.
