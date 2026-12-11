# Architecture

Local 3.0.0 adds `jobs.js` (persistent, explicitly approved review queue), `preferences.js` (portable preference allowlist), and `ui/dashboard/workspace.js` (page navigation and workspace controls). Jobs are dashboard-only IPC, never HTTP. The Codex executor stays in `providers/codex.js`; it uses the official CLI in an isolated read-only working directory. See [queue boundaries](../guides/review-queue.md).

## Provider organization

Each implemented provider has one JavaScript module in src/providers/. Codex combines local snapshot parsing, the official account protocol, and its getUsage adapter in providers/codex.js. Claude combines its reader, cache, parsing, and adapter in providers/claude.js. The former src/codex.js, src/codex-live.js, and src/claude.js have been removed; imports and tests now point to the provider modules. The registry exposes only provider metadata to the UI, not test helpers.

Window geometry stays in windows/, presentation in ui/, and shared formatting in lib/. These represent different responsibilities rather than duplicate providers.

`providers/antigravity.js` handles the official `agy usage --json` query, Gemini-group normalization, timeout, and cache. The duplicate Gemini CLI adapter has been removed. Codex source selection lives in `settings.sources.codex` and is applied inside its existing provider module.


Reviewed against source version 2.2.0 on December 9, 2026 (America/Lima).

## Runtime

Quota Orb uses one Electron main process, one dependency-free Node HTTP server, and up to four sandboxed UI renderers:

- **Widget:** transparent, frameless, always-on-top, excluded from the taskbar, draggable through validated pointer IPC, with fixed compact bounds.
- **Quota details:** lazy auxiliary window at compact width; no orb strip is rendered there. It fades, then destroys its renderer on close. Keeping the primary native surface fixed avoids the Windows resize flash.
- **Dashboard:** configuration window created when opened and destroyed when closed to release its renderer.
- **Flyout:** created only when the tray panel is opened; explicit close, Escape, outside click/focus loss, or pointer inactivity outside destroys it. Its height follows content within the work area and the available monitor height.

Appearance changes and dragging broadcast settings without starting account queries. Refresh timers and startup registration are updated only when their corresponding preference changes. Unchanged provider counts/bounds do not resize the native widget. Show/Hide are explicit and idempotent; Recover clears click-through and anchoring, centers the widget, and shows it. Closing hover details does not hide the widget; a separate hide button does. The details renderer acknowledges readiness before showInactive displays it; primary bounds never change for hover. Both windows share the main-process usage snapshot.

A normal launch opens Dashboard and ensures the widget is visible. Login startup includes `--hidden`, which starts only widget and tray. A second launch focuses the existing Dashboard.

## Main-process modules

- `main.js`: lifecycle, launch modes, single instance, IPC, refresh timer, Codex file watching, startup registration, notifications, official CLI login launchers, and screenshot verification.
- `updates.js`: public GitHub stable-release checks, bounded downloads, progress/cancel, integrity verification, and explicit installer opening without elevation.
- `windows/`: ownership and placement for each window.
- `tray.js`: tray icon, left-click flyout, and context menu.
- `settings.js`: schema version, migration, validation, atomic persistence, and defaults.
- `history.js`: bounded 30-day percentage snapshots.
- `metrics.js`: five-hour, weekly, derived-today, daily-budget, and projection calculations.
- `secrets.js`: operating-system encryption through Electron `safeStorage`.
- `providers/`: metadata and adapters behind a common registry.
- `server.js`: static allowlist and sanitized usage summaries.

## Data flow

```text
Codex JSONL tails ──┐
Claude CLI OAuth ───┼─ provider registry ─ metrics/history ─ loopback API ─ renderers
OpenRouter credits ─┘                         │
                                              ├─ tray tooltip
settings.json ─ validation/migration ─────────└─ IPC change broadcast
```

The server binds to `127.0.0.1` on an available port. It serves a fixed file map, `GET /api/usage`, and `GET /api/providers`. It rejects foreign Host and Origin headers, cross-site requests, mutations, and unknown paths. It does not expose settings or secrets over HTTP.

## Provider contract

Adapters publish metadata and `getUsage(settings, context)`. Normalized results may contain:

```js
{
  id, name, status, updatedAt, stale, hint,
  fiveHour: { status, remaining, resetsAt },
  weekly: { status, remaining, resetsAt },
  metric: { status, remaining, resetsAt, label }
}
```

Codex first uses `providers/codex.js` to initialize an official app-server connection and call `account/rateLimits/read`, without creating a thread or model turn. It caches queries for 30 seconds, keeps stale successful results on network failure, and does not silently switch source on failure. Local mode is selected explicitly. The local reader reads at most 512 KiB from each of 24 recent session files, selects events by their internal timestamp, and watches the session directory for immediate updates. Claude encapsulates all compatibility handling for its undocumented endpoint and coalesces requests behind a three-minute cache. Antigravity reads only official `agy usage --json` output for Gemini quota windows, with a bounded timeout and 30-second cache. OpenRouter uses its documented credits endpoint only when enabled and given an encrypted management key.

## Settings and secrets

`userData/settings.json` contains versioned non-secret preferences. Invalid values are replaced or clamped to safe defaults. Writes use a temporary file followed by rename. `history.json` contains provider identifiers, timestamps, and remaining percentages. It retains up to 30 days; sampling and metric limitations are tracked in the [roadmap](roadmap.md).

Optional provider keys are entered in Dashboard and passed to the main process. Provider keys are stored separately in `provider-secrets.json` as `safeStorage` ciphertext. They are decrypted only in the main process and sent only to the selected provider domain. Diagnostics report only provider state, generic source names, and generic user-data paths.

## Renderer security

- `contextIsolation: true`
- `nodeIntegration: false`
- sandbox enabled application-wide and per renderer
- webviews disabled
- navigation, new windows, and browser permissions denied
- production DevTools disabled
- restrictive CSP and browser security headers
- narrow preload methods
- sender, type, range, provider-id, and action allowlist validation in IPC

The UI loads no remote scripts, fonts, images, analytics, or telemetry.

## Position and DPI behavior

Electron bounds use device-independent pixels. The widget restores a position only when a meaningful part remains inside a current display work area. Hover expansion chooses the direction that fits the matched display. Flyout placement uses the tray bounds and nearest work area, so taskbars on different edges remain supported by the same calculation.

Exclusive fullscreen games can cover the widget. Borderless/windowed fullscreen is required; Quota Orb does not attempt to bypass this platform boundary.

## Window choices and quick controls

The usage service resolves `providerMetrics[id]` before the global `primaryMetric`. All renderers consume that same selected metric; a settings change during an in-flight collection discards the obsolete selection before publishing. The Antigravity module exports an injectable reader factory for synthetic cache/failure tests while retaining one production provider file.

Flyout provider switches use a sender-checked `provider:toggle` request. The main process reads current settings and changes only the selected provider, avoiding stale whole-settings writes. Lock and opacity quick actions similarly update their own fields. Window placement remembers the tray-side edge while content grows or shrinks. The collapsed UI releases the same renderer on blur/timeout as before.

The 3.0.2 activation guard validates both provider toggles and settings writes in the main process. It delegates to the existing reader for each supported provider, always with Claude renewal disabled for readiness checks. Native Windows branding uses an ICO copied outside the ASAR archive and explicit relaunch/taskbar properties; development windows use a distinct application ID.
