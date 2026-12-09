# Architecture

Reviewed against source version 1.3.0 on December 8, 2026 (America/Lima).

## Runtime

Quota Orb uses one Electron main process, one dependency-free Node HTTP server, and three sandboxed renderers:

- **Widget:** transparent, frameless, always-on-top, excluded from the taskbar, draggable through validated pointer IPC, and expandable on hover.
- **Dashboard:** normal configuration window opened by a user launch or tray command.
- **Flyout:** compact tray panel positioned inside the work area nearest the tray; it closes on blur or Escape.

A normal launch opens Dashboard and ensures the widget is visible. Login startup includes `--hidden`, which starts only widget and tray. A second launch focuses the existing Dashboard.

## Main-process modules

- `main.js`: lifecycle, launch modes, single instance, IPC, refresh timer, Codex file watching, startup registration, notifications, official CLI login launchers, and screenshot verification.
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

Codex first uses `codex-live.js` to initialize an official app-server connection and call `account/rateLimits/read`, without creating a thread or model turn. It caches queries for 30 seconds, keeps stale successful results on network failure, and falls back to local files when no live result exists. The local reader reads at most 512 KiB from each of 24 recent session files, selects events by their internal timestamp, and watches the session directory for immediate updates. Claude encapsulates all compatibility handling for its undocumented endpoint and coalesces requests behind a three-minute cache. Gemini connection detection reads only non-secret CLI settings and leaves quota inspection to `/stats model`. OpenRouter uses its documented credits endpoint only when enabled and given an encrypted management key.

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
