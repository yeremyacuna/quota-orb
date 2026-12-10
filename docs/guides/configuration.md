# Configuration

Reviewed against the 2.1.0 source on December 9, 2026 (America/Lima).

## Dashboard

Open the desktop or Start-menu shortcut to show Dashboard. A normal second launch focuses the existing Dashboard. Login startup uses `--hidden` for widget and tray only.

| Setting | Default and behavior |
|---|---|
| Main metric | Observed five-hour or weekly quota only. Derived daily metrics are no longer selectable. |
| Providers | Codex, Claude, and Antigravity disabled initially. The in-app connection guide explains installation, sign-in, enabling, and checking. Existing explicit preferences survive upgrades. |
| Refresh | 30 seconds, validated between 15 and 3,600 seconds. This checks quota, not application updates. Official Codex and Antigravity queries cache repeated reads for 30 seconds; local observations are a separate offline mode. No Codex model turn is started. |
| Stale threshold | 30 minutes, configurable from 1 to 1,440 minutes. |
| Startup | Disabled for fresh profiles; controlled in Dashboard. |
| Language | English by default; Spanish is available. |
| Notifications | Disabled by default; threshold levels default to 15% and 5%. |
| Claude CLI renewal | Disabled by default for new profiles; existing saved preferences are preserved. Can invoke a Haiku request and consume tokens; disable it to prevent automatic renewal. |
| Appearance | Colors, thresholds, opacity, radius, borders, orientation, and presets. Text scale is 75–150%; widget scale is 75–200%. Compact sizes are available again; the flyout also follows text scale. |
| Themes | Light adjusts logo/text contrast; Minimal removes the panel background. Custom retains your colors, opacity, and border choices on the dark base. It is not an additional provider. |
| Placement | Always-on-top, position memory, lock, click-through, and corner anchors. Dragging at least 3 pixels switches the anchor to None, so later refreshes keep the manually chosen position. A click or a locked widget does not detach. |
| Visibility | Dashboard has explicit Show, Hide, and Recover position controls. Recover disables click-through, detaches the anchor, and centers the widget on the pointer's monitor. The widget X collapses details; the separate minus button hides the entire widget. Both fade for 220 ms. |
| Codex source | Two explicit modes: Current official account (default), or Last local observation (offline). No silent fallback. An API-key billing account is not the subscription allowance. |

Quota checks run continuously. The validator clears the legacy paused flag; do not rely on a persistent pause setting.

## Hover, placement, and history

Hover opens after 900 ms. Details use a separate, lazily created transparent window with the compact widget’s width, above or below as space permits. The original orb window never resizes or moves during opening/closing, preventing its old surface from flashing at the wrong position. Details fade for 220 ms and are destroyed after closing. The pointer can cross the small gap between windows; leaving both dismisses details after a short delay. Corner placement leaves two logical pixels at each edge, excluding the taskbar.

The tray flyout fades and closes on focus loss/outside click or after the pointer stays outside for one second. **Free** (Spanish: **Libre**) means no corner anchor: retain a manually chosen position. It does not mean screen center.

## App updates

The Updates section checks GitHub’s latest stable Windows x64 release at startup and every six hours by default. The checkbox disables scheduled checks; manual checks remain available. A banner/desktop notice announces newer releases. Download shows progress and verifies exact size and SHA-256, from GitHub asset metadata or release SHA256SUMS.txt. Open verified installer starts the normal per-user installer after a second integrity check. Confirm Windows prompts, then reopen to see the actual installed version. Cancelling never removes the working app. Settings are preserved; no uninstall is needed.

Development/demo builds do not download updates. A local version ahead of GitHub is identified without downgrading. Version comparison and release tag/package validation prevent accidental mismatch, but source changes are not transferred by the updater: the maintainer must publish a matching tested release. No source repository or Git credentials are needed by end users.

Update checks send app version and normal request metadata to GitHub, not provider data. The updater retains Windows Internet-zone protection and does not bypass warnings or request elevation. Older releases without this feature need one manual upgrade.

The tray graph selects a provider and shows only weekly observations from the last seven days on a fixed 0–100% scale. Samples are saved while Quota Orb is running, once per new observation. Reset cycles are disconnected; missing time is not backfilled and no projection is shown.

## Local files

Electron's `userData` directory contains `settings.json` (schema version 2), `history.json`, and separate encrypted `provider-secrets.json`. Settings writes use a temporary file and rename. History retains provider identifiers, timestamps, and remaining percentages for up to 30 days. Do not put keys in settings, `.env` files, or documentation.

Optional keys are entered in Dashboard and passed to the main process for `safeStorage` encryption. Saving fails when OS encryption is unavailable. Quota Orb reads Claude credentials from the official location but does not directly rewrite them; the official CLI may update its own storage during renewal.

## Development variables

| Variable | Purpose |
|---|---|
| `QUOTA_ORB_CODEX_EXECUTABLE` | Optional path to the official Codex CLI executable; Windows otherwise discovers the installed Codex app, then PATH. |
| `QUOTA_ORB_ANTIGRAVITY_EXECUTABLE` | Optional absolute path to the official `agy` executable; otherwise uses the standard per-user location or PATH. |
| `CODEX_HOME` | Codex directory override; otherwise `~/.codex`. |
| `CLAUDE_CONFIG_DIR` | Claude Code directory override on Windows/Linux; otherwise `~/.claude`. |
| `QUOTA_ORB_PORT` | Fixed loopback port; otherwise an available port. |
| `QUOTA_ORB_NO_AUTOSTART=1` | Skip startup registration during development. |
| `QUOTA_ORB_NO_REFRESH=1` | Disable automatic Claude CLI renewal. |
| `QUOTA_ORB_CLAUDE_PERCENT=remaining` | Legacy payload compatibility override; does not change modern `utilization` semantics. |
| `QUOTA_ORB_DEMO=1` | Synthetic usage responses for visual inspection. |
| `QUOTA_ORB_CAPTURE_DIR` | Native capture output directory; also selects a temporary Electron profile. |

Demo mode skips Claude account-state reads and the Codex session watcher. Combine it with capture mode, `QUOTA_ORB_NO_AUTOSTART=1`, and `QUOTA_ORB_NO_REFRESH=1` for isolated native visual checks. See the [image catalog](../images/catalog.md) for the isolated browser preview method.

See [provider limitations](providers.md) for observation freshness and source availability.
