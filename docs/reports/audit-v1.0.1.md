# Historical audit: Quota Orb v1.0.1

> Archived report for revision 27c5343, dated October 10, 2026. Findings and machine observations below apply to that revision and inspection only. Several planned features now exist. See [current architecture](../development/architecture.md), [verification](verification.md), and [roadmap](../development/roadmap.md) for the current baseline.

Audit date: 2026-10-10  
Audited revision: `27c5343` (`v1.0.1`)  
Scope: Phase 0 only. No runtime code, icons, packaging, or published artifacts were changed.

## Executive result

The current widget has a sound small-process architecture and its existing security controls are effective: the renderer is sandboxed, the HTTP server is loopback-only, requests are restricted, and the repository secret scan passes. All 15 automated tests pass when loopback networking is available.

There is one critical development blocker: the local Electron installation is incomplete. The installed package has neither `node_modules/electron/path.txt` nor `node_modules/electron/dist/electron.exe`, so `npm start`, captures, and local packaging cannot be trusted on this checkout. The requested dashboard, flyout, provider registry, settings schema, and history do not exist yet; these are planned additions rather than regressions in the current widget.

## Evidence: Codex accuracy

Quota Orb reads the tail of recent files under `CODEX_HOME/sessions`, or `~/.codex/sessions` when `CODEX_HOME` is unset. On this machine `CODEX_HOME` is unset, and the active Codex desktop session is writing to the default location. The inspected event was reduced to quota fields only; no conversation text, identifiers, paths, or credentials were copied.

```json
{
  "observed_at": "2026-10-10T15:07:51Z",
  "used_percent": 26,
  "remaining_percent": 74,
  "window_minutes": 10080,
  "resets_at": 1792208732,
  "resets_at_utc": "2026-10-17T03:45:32Z"
}
```

The displayed percentage is **remaining**, not used: `100 - 26 = 74`. The earlier 77% was a valid older snapshot, but it is not a live ChatGPT profile value. The event above was about 35 seconds old when checked. Codex writes a new value when Codex activity produces a new rate-limit event; Quota Orb does not independently refresh that value from OpenAI.

The code correctly identifies the weekly window with `window_minutes === 10080`, regardless of whether it appears in `primary` or `secondary`. A reset time in the past returns 100%, and that behavior has a passing unit test.

OpenAI's public documentation describes shared Codex configuration under `~/.codex`, but does not document the session JSONL layout or `rate_limits` payload as a stable API. The reader must therefore remain defensive and the README must call this an observed local implementation detail. This machine confirms the Codex desktop app uses the default session root; a separate CLI/IDE installation was not independently exercised. Supporting the existing `CODEX_HOME` override covers an alternate root without inventing additional directories.

## Evidence: Claude

The current `sin sesión` state is reproduced and explained without reading or displaying a token:

- Claude Code `2.1.195` is installed and provides `claude auth login`.
- `CLAUDE_CONFIG_DIR` is currently unset.
- `%USERPROFILE%\.claude\.credentials.json` does not exist.
- Therefore no `claudeAiOauth`, access token, or expiry is available to Quota Orb.

The current code only checks the default Windows path and does not honor `CLAUDE_CONFIG_DIR`; this must be corrected before adding the connection flow. No request was made to the undocumented usage endpoint because there is no authenticated credential. Consequently, the real semantics of the legacy `limits[kind="weekly_all"].percent` field remain unverified on this account. The modern `seven_day.utilization` branch is treated as used percentage; the legacy assumption and `QUOTA_ORB_CLAUDE_PERCENT` compatibility override must remain clearly isolated until a sanitized real response can verify it.

Anthropic documents Claude Code authentication and secure credential handling, but the quota endpoint used by this project is not a public supported API. It must stay encapsulated, optional, and described as experimental. The existing automatic refresh delegates to the official CLI, is rate-limited to one attempt per ten minutes, does not write the credential file, and suppresses command output. It still needs a user-facing setting and must explain that it can consume a few Haiku tokens roughly three times per day.

## Findings

### Critical

1. **The local Electron runtime is incomplete.** This checkout uses Node `24.16.0`; both `path.txt` and `dist/electron.exe` are absent. There is no `postinstall` or `doctor` script, so installation can fail silently and leave development commands unusable. Add deterministic checks, remediation text for the Electron cache, and a Node 22 LTS recommendation. CI already uses Node 22.

### Important

1. **Codex freshness is not exposed.** `lastRateLimitEvent` retains a timestamp, but `getCodexUsage` discards it. The UI can present an old value as current. Return `updatedAt`, calculate age, and mark values stale after a configurable 30 minutes.
2. **Only weekly Codex data reaches the UI.** The local event also provides the real five-hour window, but the current reader discards it. The requested main metric and weekly secondary line require both windows plus explicit labels.
3. **Claude's Windows configuration override is ignored.** Resolve credentials from `CLAUDE_CONFIG_DIR` when set, otherwise use the default `.claude` directory. Continue to read only the official credential location and never search elsewhere.
4. **Claude status is too coarse.** Missing credentials, expired credentials, network errors, and unsupported payloads need separate sanitized states and actionable hints. If Claude cannot connect, it should be disabled cleanly so the widget can show Codex alone.
5. **The requested entry points do not exist.** A normal launch and a second instance currently show the widget; login startup has no `--hidden` argument; tray left-click toggles the widget; and the right-click menu only contains Quit. Dashboard and flyout windows need separate lifecycles.
6. **The current drag implementation prevents hover interaction.** The entire card uses `-webkit-app-region: drag`, so renderer pointer events cannot implement the expanded hover panel. Replace it with validated pointer-driven drag IPC while preserving drag from the full widget surface.
7. **There is no versioned settings, migration, provider, or history layer.** Appearance, behavior, provider order, encrypted provider secrets, and 30-day snapshots need main-process-owned modules with schema validation and narrow IPC.
8. **Future window sizes are not included in position validation.** Restoration validates a fixed 140x100 rectangle while the renderer can request a different height. Dashboard, flyout, scale, orientation, taskbar edges, monitor removal, and mixed DPI require per-window bounds validation against the nearest display work area.
9. **Automatic startup is always enabled.** `enableAutostart()` writes the login setting on every launch and provides no user control. It also launches development mode without a silent-start argument.
10. **The requested provider claims require separate verification.** No additional provider should be marked supported until its documented API or legitimate local source and its quota semantics are confirmed. API keys, when applicable, must remain in Electron `safeStorage` and never enter settings JSON or renderer diagnostics.

### Minor

1. The implementation uses the English endpoint `/api/usage`, while the original specification named `/api/uso`. Keeping the existing English route is consistent with the repository language; an alias is unnecessary unless backward compatibility requires it.
2. Design values remain embedded in `src/ui/style.css`. They should move to shared CSS tokens before building the other windows.
3. The tooltip helper accepts an unused parameter, and current UI status strings are not localized. These can be cleaned up when the shared provider presentation layer is added.
4. Synchronous tail reads are bounded to 512 KiB across at most 24 files and are acceptable at the current refresh rate. Provider work should avoid moving network or unbounded file operations into the renderer.

## Windows 11 and security review

- **Single instance:** present, but the second-instance handler must focus the future Dashboard.
- **Login startup:** present, but it needs `--hidden` and a persisted setting.
- **Taskbar:** the widget correctly uses `skipTaskbar`; the future Dashboard should not.
- **Multiple monitors and taskbars:** basic work-area validation exists. Actual monitor removal, mixed-DPI placement, and taskbars on each edge have not been exercised.
- **Timers:** one renderer refresh interval is present and overlapping fetches are prevented. Claude requests are coalesced and cached. No current timer leak was found.
- **Large files:** Codex reads bounded tails rather than full session files.
- **Renderer:** `contextIsolation`, sandboxing, disabled Node integration, denied navigation/windows/permissions, and production DevTools restrictions are present.
- **Local server:** loopback binding, Host/Origin/Sec-Fetch-Site validation, GET-only routing, fixed asset allowlist, no CORS, restrictive CSP, and security headers are present and tested.
- **IPC:** the current height message validates sender and numeric bounds. Every new settings, drag, credential, and command channel will need equivalent sender and schema validation.
- **Packaging:** ASAR packaging includes only source, assets, and `package.json`; user credentials and development documents are not shipped. Existing application and tray icons must remain unchanged.

## Verification performed

- `npm test`: 15/15 passed. The loopback server test required running outside the restricted sandbox; its first `EACCES` was environmental.
- `npm run security:check`: passed across 32 repository files and Git history.
- Git state before this report: `main` matched `origin/main` at `v1.0.1`.
- Electron integrity: failed (`path.txt` and `electron.exe` missing).
- Live Codex source: verified locally with sanitized quota fields.
- Live Claude usage: not tested because no CLI OAuth credential exists.
- Windows installer behavior, login startup, tray behavior, position persistence, mixed DPI, multiple monitors, and exclusive fullscreen: not re-tested in this audit because the local Electron runtime is incomplete.
- Free/paid plans and additional providers: not tested.

## Proposed correction plan

No implementation should start until this audit and the main-metric decision are approved.

1. **Foundation commit:** add `doctor`/`postinstall`; repair the local Electron install; preserve both icons; add tests for install diagnostics and launch-mode argument parsing.
2. **Data commit:** introduce a provider registry; return Codex five-hour and weekly windows with `updatedAt`/staleness; honor `CLAUDE_CONFIG_DIR`; add explicit Claude states; keep all token handling in the main process.
3. **Settings commit:** add a versioned, validated, migratable `settings.json`, safe defaults, `safeStorage` helpers, and narrow IPC. Add the requested calculation, projection, and migration tests.
4. **Entry-point and Dashboard commits:** implement normal-launch Dashboard, silent `--hidden` startup, single-instance focusing, provider/account/appearance/behavior/diagnostic sections, live preview, accessibility, and immediate setting updates.
5. **Widget and flyout commits:** add shared design tokens, selectable and labeled main metric, weekly secondary data, pointer-based dragging, edge-aware hover expansion, tray flyout, pause/update controls, bounded local history, and rhythm projection.
6. **Claude connection commit:** expose an explicit user-click action for `claude auth login`, re-check the credential afterward, add the automatic-refresh toggle, and disable Claude cleanly when unavailable.
7. **Provider research commits:** classify each requested provider only from current primary documentation. Implement documented sources individually; otherwise label the provider experimental, manual, or unavailable.
8. **Release preparation:** run tests and secret scan after every logical commit, capture sanitized windows, test a clean Windows 11 install where possible, update architecture/roadmap/README, and stop before any push or release for explicit approval.

## Open decision

Codex exposes a real five-hour window and a weekly window, not a daily limit. The proposed default is **5 h**, clearly labeled, with Dashboard choices for derived consumption today, derived daily budget, or weekly. Approval is required before implementing this presentation because the two daily choices are estimates derived from local snapshots rather than provider limits.

## Primary references

- OpenAI: [Codex configuration and shared local config](https://developers.openai.com/learn/docs-mcp)
- OpenAI: [Codex local clients and `~/.codex` configuration](https://developers.openai.com/plugins/build/plugins)
- Anthropic: [Set up and authenticate Claude Code](https://docs.anthropic.com/en/docs/claude-code/getting-started)
- Anthropic: [Claude Code CLI reference](https://docs.anthropic.com/en/docs/claude-code/cli-usage)
