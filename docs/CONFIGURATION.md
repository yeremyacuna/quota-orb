# Owner configuration

Most settings belong in Dashboard and persist under Electron `userData/settings.json`. The file has a versioned schema, is validated on read, and must never contain provider keys.

## Process variables

| Variable | Purpose | Default |
|---|---|---|
| `CODEX_HOME` | Overrides the Codex data directory. | `~/.codex` |
| `CLAUDE_CONFIG_DIR` | Overrides the official Claude Code configuration directory. | `~/.claude` |
| `QUOTA_ORB_PORT` | Uses a fixed loopback port. | Available random port |
| `QUOTA_ORB_NO_AUTOSTART=1` | Prevents login registration during development. | Dashboard setting |
| `QUOTA_ORB_NO_REFRESH=1` | Disables Claude CLI renewal regardless of Dashboard. | Dashboard setting |
| `QUOTA_ORB_CLAUDE_PERCENT=remaining` | Compatibility override for the legacy Claude percentage field. | Treat legacy field as used |
| `QUOTA_ORB_DEMO=1` | Uses fictitious values for visual verification. | Disabled |
| `QUOTA_ORB_CAPTURE_DIR=<path>` | Captures all four windows with an isolated temporary profile, then exits. | Disabled |

Do not place keys or tokens in `.env` files. OpenRouter keys entered in Dashboard are encrypted with Windows Data Protection through Electron `safeStorage` and stored separately from settings.

## Maintainer files

- `package.json`: scripts, version, package allowlist, installer identity, and Windows target.
- `src/settings.js`: public settings schema and validation bounds.
- `src/providers/index.js`: provider registry and classifications.
- `src/ui/shared/tokens.css`: shared visual system.
- `.github/workflows/validate.yml`: Node 22 install doctor, tests, secrets, and dependency audit.
- `.github/workflows/release.yml`: tagged Windows installer publishing.
- `.gitignore`: credentials, certificates, state, logs, and build output exclusions.
- `SECURITY.md`: supported versions and private reporting.
