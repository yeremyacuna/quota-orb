# Configuration

Reviewed against the 1.2.1 source on December 8, 2026 (America/Lima).

## Dashboard

Open the desktop or Start-menu shortcut to show Dashboard. A normal second launch focuses the existing Dashboard. Login startup uses `--hidden` for widget and tray only.

| Setting | Default and behavior |
|---|---|
| Main metric | Real five-hour window; weekly, consumption today, and daily budget are also available. The latter two are estimates. |
| Providers | Codex and Claude enabled initially; availability depends on their data sources. |
| Refresh | 60 seconds, validated between 15 and 3,600 seconds. Codex file changes also trigger refreshes. |
| Stale threshold | 30 minutes, configurable from 1 to 1,440 minutes. |
| Startup | Enabled by default; controlled in Dashboard. |
| Language | English by default; Spanish is available. |
| Notifications | Disabled by default; threshold levels default to 15% and 5%. |
| Claude CLI renewal | Disabled by default for new profiles; existing saved preferences are preserved. Can invoke a Haiku request and consume tokens; disable it to prevent automatic renewal. |
| Appearance | Colors, thresholds, opacity, radius, borders, scale, orientation, and presets. |
| Placement | Always-on-top, position memory, lock, click-through, and corner anchors. |

Updates run continuously. The validator clears the legacy paused flag; do not rely on a persistent pause setting.

## Local files

Electron's `userData` directory contains `settings.json` (schema version 2), `history.json`, and separate encrypted `provider-secrets.json`. Settings writes use a temporary file and rename. History retains provider identifiers, timestamps, and remaining percentages for up to 30 days. Do not put keys in settings, `.env` files, or documentation.

Optional keys are entered in Dashboard and passed to the main process for `safeStorage` encryption. Saving fails when OS encryption is unavailable. Quota Orb reads Claude credentials from the official location but does not directly rewrite them; the official CLI may update its own storage during renewal.

## Development variables

| Variable | Purpose |
|---|---|
| `QUOTA_ORB_CODEX_EXECUTABLE` | Optional path to the official Codex CLI executable; Windows otherwise discovers the installed Codex app, then PATH. |
| `CODEX_HOME` | Codex directory override; otherwise `~/.codex`. |
| `CLAUDE_CONFIG_DIR` | Claude Code directory override on Windows/Linux; otherwise `~/.claude`. |
| `QUOTA_ORB_PORT` | Fixed loopback port; otherwise an available port. |
| `QUOTA_ORB_NO_AUTOSTART=1` | Skip startup registration during development. |
| `QUOTA_ORB_NO_REFRESH=1` | Disable automatic Claude CLI renewal. |
| `QUOTA_ORB_CLAUDE_PERCENT=remaining` | Legacy payload compatibility override; does not change modern `utilization` semantics. |
| `QUOTA_ORB_DEMO=1` | Synthetic usage responses for visual inspection. |
| `QUOTA_ORB_CAPTURE_DIR` | Native capture output directory; also selects a temporary Electron profile. |

Demo mode skips Claude account-state reads and the Codex session watcher. Combine it with capture mode, `QUOTA_ORB_NO_AUTOSTART=1`, and `QUOTA_ORB_NO_REFRESH=1` for isolated native visual checks. See the [image catalog](../images/catalog.md) for the isolated browser preview method.

See [metric limitations](../development/roadmap.md) before interpreting derived values as usage evidence.
