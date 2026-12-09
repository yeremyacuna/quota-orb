# Verification record

## Version 1.3.0: official account quota

The local Windows installer completed with exit code 0 and updated the laptop installation from 1.2.1 to 1.3.0, preserving the existing user data. Claude CLI renewal was disabled for the validation process through QUOTA_ORB_NO_REFRESH=1 without editing saved preferences. Installer SHA-256: CE01D48E7B9EFD8CA25E566CF75CA5FEB0D85E204FDE4A6577D02A87CA4A9E04. No elevation, defense changes, or GitHub release publication was performed.

Added an official Codex app-server client using initialize, initialized, and account/rateLimits/read. It starts no thread or model turn, does not manually read credentials, suppresses process stderr, limits response size and lifetime, and sanitizes errors. Windows discovers the installed official Codex package or PATH; an explicit executable override is available.

A real laptop query succeeded and returned current five-hour and weekly limits, unlike the old local JSONL snapshot. Observed percentages changed while work continued, so the screenshot supplied earlier is not treated as a permanent expected value.

39 tests passed, including protocol handshake, timeout, bucket selection, and 100/80 normalization fixtures. npm ci and Electron doctor passed on this laptop. An isolated native Electron run rendered all three windows using synthetic values, without Codex watching, Claude credential-state reads, or autostart registration. Native screenshots are under ignored .local/native-1.3.0. Installer packaging was exercised locally without publishing a tag or GitHub release.

Official protocol reference: https://learn.chatgpt.com/docs/app-server

The earlier local-source findings below are historical context; version 1.3.0 prefers the official account query and retains local files as fallback.


## Unreleased accuracy and readability changes

Implemented locally after the documentation review, on December 8, 2026 (America/Lima). The installed laptop executable remains 1.2.1; source edits do not update an installed application.

- Diagnosed an old local Codex observation and an expired five-hour reset being converted to 100%. The corrected reader returns expired/unknown, retains the observation timestamp, and accepts valid five-hour data even without weekly data.
- Preserved Claude observation timestamps across cache hits and checked reset expiry on cached values. New profiles default to no automatic token-consuming CLI renewal; explicit saved preferences remain unchanged.
- History now records source timestamps once per provider, with weekly reset-cycle identity. Legacy rows remain readable but cannot drive cycle-aware estimates.
- Daily estimates reject missing/single-sample baselines. Projections require three same-cycle observations spanning at least one hour, at least one percentage point consumed, a fresh latest observation, and an exhaustion date before reset.
- Dashboard, widget, and flyout use shared presentation helpers and reject older responses. HTTP reads reuse the main-process snapshot; simultaneous collections are coalesced. Graphs use seven days and timestamp spacing.
- Alerts deduplicate provider/metric/cycle thresholds, suppress stale and derived values, and show only the most urgent threshold crossed in one update.
- Reformatted JavaScript source and tests, retaining the earlier uncommitted tools readability edits. Added a release tag/package-version check without publishing anything.

Verification: 36 automated tests passed, including ten new regression tests with synthetic fixtures. Browser rendering was exercised for ordinary and expired/stale quota scenarios; all three views showed waiting rather than 100%. Secret scanning passed. The source change has not been exercised as an installed native Electron build, against live Claude/OpenRouter accounts, across real machines, or through GitHub Actions. No installer, tag, commit, or push was created by this pass.

### Changed-file guide

| Files | Intentional behavior change |
|---|---|
| `src/codex.js`, `src/lib/format.js` | Expired/reset and timestamp handling, five-hour-only observations, numeric epoch strings, watcher error handling. |
| `src/claude.js`, `src/providers/claude.js` | Cache observation time, expiry and freshness. |
| `src/history.js`, `src/metrics.js` | Source-time history, cycle identity, guarded estimates. |
| `src/server.js` | Shared/coalesced snapshots, seven-day graph data, shared UI helper allowlist. |
| `src/notifications.js`, `src/main.js` | Cycle-aware alert state and most-urgent threshold grouping. |
| `src/settings.js` | New-profile Claude renewal defaults to disabled; saved preferences preserved. |
| `src/ui/shared/usage-state.js` | New shared display and response-order helpers. |
| Dashboard/widget/flyout `app.js` and `index.html` | Status, observation time, response ordering, graph time spacing, and shared helper loading. |
| `src/tray.js` | Stale marker in quota tooltip. |
| Other source JavaScript files and existing tests | Readability formatting; existing parsing tests updated for intentional behavior changes. |
| `test/accuracy.test.js` | Ten synthetic regression cases for data accuracy and coordination. |
| `.github/workflows/release.yml` | Reject a release tag that differs from the package version. |
| `README.md`, configuration/provider guides, roadmap, verification, current previews | Align documentation and synthetic browser images. |
| Local ignored `AGENTS.md` | Current maintenance agreement supersedes conflicting original requirements. |

Earlier edits in `tools/` were already uncommitted when this pass began; they are preserved and are not new changes from this pass. `package.json`, the lockfile, application assets, and the installed executable were not changed.

## Documentation review: December 8, 2026

Reviewed the Windows laptop checkout and source version 1.2.1. This pass reorganizes documentation and previews; it does not change runtime behavior or publish a release.

Checks performed in this pass: `git diff --check` passed; the capture helper passed `node --check`; 45 local Markdown/image links resolved; all nine archived PNGs matched their original Git bytes; seven new synthetic browser previews were generated and visually inspected. Runtime unit tests, provider calls, installer builds, and dependency audits were not rerun. Browser previews use synthetic data and a mocked preload bridge; they do not verify native Electron windows, IPC, tray integration, credentials, or provider connectivity. See the [image catalog](../images/catalog.md).

## Recorded release evidence: 1.2.1

The previous verification record reports the following; these results were not rerun as part of a documentation-only change:

- 26 automated tests passed with synthetic fixtures.
- Repository and Git-history secret checks passed.
- Electron 44.12.1 was resolved in the lockfile; `tar` was overridden to 8.1.5.
- At that audit time, zero high/critical and eleven moderate dependency findings were recorded. This is not a current vulnerability assessment.
- The explicit Electron postinstall download addressed clean-install failures seen for the v1.2.0 tag.
- Earlier session verification recorded successful v1.2.1 installation and a running widget on the laptop. A controlled clean-install/upgrade/uninstall matrix was not completed.

## Historical checks: October 10, 2026

The earlier record reported 25 passing tests, JavaScript syntax checks, a repaired Electron runtime, and synthetic Electron captures. It also recorded a local Codex observation. These machine-specific observations do not describe today's account state.

The [original v1.0.1 audit](audit-v1.0.1.md) predates Dashboard, settings, and history. Its missing-feature findings are historical.

## Outstanding verification

- Fresh Claude account payloads, legacy percentage semantics, expiry, throttling, network failure, and CLI renewal.
- A real OpenRouter management-key response and free/paid plan differences.
- Windows restart, controlled clean install/upgrade/uninstall, mixed DPI, monitor removal, and all taskbar edges.
- macOS and Linux packaging, native platform behavior, installer signing, and automatic updates.
- Reliable reset, freshness, graph horizon, daily baseline, and projection behavior described in the [roadmap](../development/roadmap.md).

## Repeating checks

For runtime changes, use the documented development setup, then run `npm test`, `npm run security:check`, `npm run doctor`, and the checks relevant to the changed behavior. Record failures and untested cases explicitly. Do not present source inspection or browser previews as end-to-end account verification.
