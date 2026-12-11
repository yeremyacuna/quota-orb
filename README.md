<div align="center">

<img src="assets/app.png" alt="Quota Orb icon" width="128" />

# Quota Orb

### Codex, Claude, and AI quota awareness from the Windows desktop

A private floating widget, configuration dashboard, and tray flyout for Windows 11.

[![Validation](https://img.shields.io/github/actions/workflow/status/yeremyacuna/quota-orb/validate.yml?branch=main&style=for-the-badge&label=validation&logo=githubactions&logoColor=white)](https://github.com/yeremyacuna/quota-orb/actions/workflows/validate.yml)
[![CodeQL](https://img.shields.io/github/actions/workflow/status/yeremyacuna/quota-orb/codeql.yml?branch=main&style=for-the-badge&label=CodeQL&logo=github)](https://github.com/yeremyacuna/quota-orb/actions/workflows/codeql.yml)
[![Release](https://img.shields.io/github/v/release/yeremyacuna/quota-orb?style=for-the-badge&logo=github&logoColor=white)](https://github.com/yeremyacuna/quota-orb/releases/latest)
[![License](https://img.shields.io/github/license/yeremyacuna/quota-orb?style=for-the-badge)](LICENSE)

[![Download for Windows](https://img.shields.io/badge/Download-Windows_11_x64-0078D4?style=for-the-badge&logo=windows11&logoColor=white)](https://github.com/yeremyacuna/quota-orb/releases/latest)

</div>

---

Local source version: **3.0.3**. See the [responsive dashboard review](docs/reports/responsive-v3.0.3.md) for six-tile compact navigation, visible branding, keyboard shortcuts and native screenshots. The [3.0.2 verification](docs/reports/release-v3.0.2.md) covers provider activation and Windows icons. Installed versions can differ from source.

## What it does

Quota Orb displays the usage that each provider actually exposes. For Codex, the main ring defaults to the real **five-hour** window and the smaller line shows the remaining weekly quota and reset time. The Dashboard selects observed five-hour or weekly quota globally or explicitly per provider. A provider that reports only weekly quota can show that window without changing Codex’s five-hour selection. Estimates and projections are not displayed.

- Opening the desktop or Start-menu shortcut opens the **Dashboard** and ensures the widget is running.
- Windows login starts `--hidden`: widget and tray only, without opening the Dashboard.
- Dashboard provides explicit Show, Hide, and Recover position controls. Closing widget details keeps the widget visible. Dashboard and tray windows release their renderers when closed.
- Left-clicking the tray icon opens a compact **flyout** with per-provider tracking switches, quota refresh and widget visibility. Position/opacity and seven-day history expand when needed. History selects weekly or five-hour observations. The flyout waits two seconds after pointer departure by default and remains open during Show/Hide actions.
- Right-clicking the tray icon opens Show/Hide widget, Open Dashboard, and Quit.
- Hovering for 900 ms opens a separate quota-details panel at the same width. The orb window never resizes; both remain within a two-logical-pixel edge margin.
- Dashboard separates Overview, Connections, Appearance, App settings, Review queue, and Help. The connection dropdown shows one provider at a time. Application themes are independent from widget colors; profiles, per-provider alerts, optional shortcuts and safe preference import/export are available.
- Provider tracking requires a supported reader and a verified connection. Unimplemented entries stay disabled; connection checks do not trigger Claude renewal.
- The optional [Codex review queue](docs/guides/review-queue.md) runs explicitly approved read-only reviews when a fresh official five-hour quota meets the chosen threshold. A threshold cannot cap a running review’s consumption.
- The in-app connection guide covers Codex, Claude, and Antigravity. Fresh profiles start with all providers and login startup disabled; upgrades preserve explicit choices.
- App updates are checked on startup and every six hours (optional). The app offers download progress, verifies the release SHA-256, then opens the installer only on request.

The widget does not appear on the taskbar. It remembers its position, stays inside a visible display after monitor changes, and uses one shared refresh timer.

## Preview

The dashboard overview preview uses the real Electron views with fictitious data. Other previews retain the earlier browser/mocked-bridge scenarios; they do not verify account behavior. See the [image catalog](docs/images/catalog.md) for provenance and archived captures.

<div align="center">

| Widget | Separate quota details |
|---|---|
| <img src="docs/images/current/widget.png" alt="Quota Orb widget" width="220" /> | <img src="docs/images/current/widget-hover.png" alt="Quota Orb auxiliary details panel" width="340" /> |

| Dashboard | Tray flyout |
|---|---|
| <img src="docs/images/current/dashboard.png" alt="Quota Orb configuration Dashboard" width="520" /> | <img src="docs/images/current/flyout.png" alt="Quota Orb tray flyout" width="260" /> |

</div>

## Install

1. Open the [latest release](https://github.com/yeremyacuna/quota-orb/releases/latest).
2. Download `QuotaOrb-Setup-<version>-x64.exe`.
3. Run the installer and launch **Quota Orb** from the Start menu or desktop shortcut.
4. Follow **Connection guide**: install the official provider tool, sign in there, enable the provider, and check its quota.

For later releases, use **Updates** inside the app. Download and installation remain explicit. The existing per-user installer upgrades the app and preserves settings; uninstalling first is unnecessary. Older versions without the updater need a one-time manual upgrade. The locally developed version can be newer than the public release: the updater reports that state and never downgrades.

End users do not need Git, Node.js, npm, this repository, or its documentation. The installer contains the Electron runtime and packaged application. GitHub's automatic source archives are for developers.

> [!WARNING]
> The installer is not digitally signed yet. Windows SmartScreen may show an unknown-publisher warning. Download it only from this repository's official Releases page.

## Data sources

### Codex

Quota Orb first queries the official Codex app server with `account/rateLimits/read`. This reads the signed-in account quota without starting a model turn or manually reading credentials. It requires an installed, authenticated Codex runtime. In the separately selected Local mode, Quota Orb reads the tails of recent JSONL session files under `CODEX_HOME/sessions`, or `~/.codex/sessions`. It identifies the five-hour window with `window_minutes === 300` and the weekly window with `window_minutes === 10080`, independently of the `primary` or `secondary` field name.

The percentage is **remaining**: `100 - used_percent`. The default source is a fresh official account observation; optional Local mode shows this computer's last observation without a silent source change. The official query refreshes account limits even when local session files are old. Local mode only changes when Codex writes an event. Dashboard shows observation age and fades it after the configured stale threshold, 30 minutes by default.

The JSONL rate-limit shape is an observed Codex implementation detail, not a documented public API, and may change.

### Claude

The Claude desktop application alone does not provide the CLI session required by Quota Orb. In Dashboard, select **Connect Claude** or run:

```powershell
claude auth login
```

Quota Orb respects `CLAUDE_CONFIG_DIR`; otherwise it reads only `%USERPROFILE%\.claude\.credentials.json`. It never searches browsers or other credential stores. On macOS, it uses the official Claude Code Keychain item.

The Anthropic OAuth usage endpoint is undocumented and may change. Claude is therefore marked **experimental**. Token renewal remains delegated to the official CLI, at most once every ten minutes. Automatic renewal is disabled by default for new profiles and can be enabled in Dashboard. Existing saved preferences are preserved. It invokes a Haiku request through the official CLI and can consume tokens. Attempt frequency depends on credential expiry and CLI results; it is not a fixed daily schedule.

### Other providers

Antigravity's official `agy usage --json` command supplies the Gemini-group quota windows currently reported by the CLI without a model turn. A missing five-hour bucket remains unavailable; select Weekly explicitly for that provider when weekly data is available. Install and authenticate the official CLI separately, then enable **Antigravity** in Dashboard. Quota Orb discovers its standard per-user installation or `QUOTA_ORB_ANTIGRAVITY_EXECUTABLE`. The desktop application alone is not the CLI. See [Google's quota command documentation](https://antigravity.google/docs/cli/commands/usage/).

| Provider | Classification | Current behavior |
|---|---|---|
| Codex | Supported | Current official account quota or a separately selected last local observation. |
| Antigravity | Supported | Official CLI Gemini-group quota with five-hour/weekly reset times; does not mix other model groups. |
| Claude | Experimental | Weekly OAuth usage through the official CLI session. |
| OpenRouter | Experimental | Remaining account credits through the documented credits API; requires a management key encrypted with Electron `safeStorage`. Credits are not labeled as a weekly quota. |
| Grok / xAI | Manual | Official APIs expose team billing usage, not a personal weekly allowance. |
| OpenCode | Manual | Plan limits are documented, but current usage is exposed in its console rather than a documented usage API. |
| DeepSeek | Manual | The API returns account balance but no maximum or reset window for a percentage ring. |
| Mistral | Manual | The Admin API returns organization consumption, not a personal remaining quota. |

See [Provider research](docs/guides/providers.md) for evidence and domain details. Providers without a usable quota or credit source are shown as manual or unavailable; the metric limitations below describe remaining issues with supported sources.

## Current metric limitations

- The flyout shows samples from the last seven days, positioned by timestamp. Older stored history remains available for retention purposes.
- Expired reset times produce a waiting-for-data state rather than an assumed 100%. The local Codex fallback observes this computer only; the preferred official query retrieves account quota even when this computer's session metadata is old.

Values are source observations, not token-count estimates. The graph uses actual weekly observations on a fixed 0–100% axis, without projections.

In Accounts, Codex has exactly two choices: the current official account query, or the fast/offline last local observation. Local observations may be old. Subscription quota and usage billed to an API key are separate sources; adding a key does not expose the subscription allowance.

## Dashboard settings

- Provider visibility and order.
- Main metric: observed 5 h or weekly quota.
- Ring colors, thresholds, opacity, radius, border, text scale, widget scale, orientation, and presets.
- Refresh interval, stale threshold, always-on-top, position lock, click-through, corner anchoring, position memory, startup, English/Spanish interface, and threshold notifications.
- Account status, Claude and Gemini CLI connection, and Claude renewal preference.
- Version, encryption availability, and sanitized diagnostic copy.

Settings live in Electron's `userData/settings.json`, use a versioned schema, and are validated and migrated on load. History stores provider identifiers, timestamps, and quota percentages, is retained for 30 days, and does not store conversation content. Provider secrets are stored separately with operating-system encryption.

## Privacy and security

- `contextIsolation: true`, Chromium sandboxing, no Node integration, and no webviews.
- Browser permissions, navigation, popups, and production DevTools are denied.
- Restrictive CSP with only local scripts, styles, images, and same-origin requests.
- Dependency-free HTTP server bound only to `127.0.0.1`, with Host, Origin, method, and route validation and no CORS.
- Claude OAuth tokens are read in the main process and are not returned to the interface. Optional provider keys are entered in Dashboard and passed to the main process for encrypted storage and API requests; stored key values are not returned to the interface. Do not include credentials in logs, screenshots, diagnostics, or Git.
- Only active providers may contact their documented domains. Codex account refresh uses the official CLI and its account service; Local mode uses no network. Antigravity uses its official CLI account service, without a model prompt during normal refresh. Claude contacts `api.anthropic.com`; OpenRouter contacts `openrouter.ai` only when enabled and configured.
- CI runs unit tests, secret scanning, dependency auditing, and CodeQL.

Report vulnerabilities through [private vulnerability reporting](https://github.com/yeremyacuna/quota-orb/security/advisories/new). See [SECURITY.md](SECURITY.md).

## Repository structure

| Folder | Purpose |
|---|---|
| `.github/` | Validation, CodeQL, release automation, and Dependabot. |
| `assets/` | Existing application and tray icons; both are preserved in packaging. |
| `docs/` | [Documentation index](docs/README.md), user guides, architecture, roadmap, dated reports, and image catalog. |
| `src/providers/` | Provider adapters and central registry. |
| `src/windows/` | Widget, Dashboard, and flyout window ownership. |
| `src/ui/` | Shared design tokens plus isolated UI for each window. |
| `test/` | Unit, migration, provider, metric, launch-mode, notification, and HTTP security tests. |
| `tools/` | Development utilities for secret checking, Electron diagnostics, and icon/logo generation. |

## Development
For a native Windows UI regression pass with synthetic quotas, run `npm run test:desktop`. It uses an isolated profile, exercises dashboard fields and checks that unsent review drafts survive settings changes. It does not sign in or send model requests.
Run `npm run test:responsive` to check all six pages at seven window widths, keyboard navigation and compact branding using a separate synthetic profile.


Use Node.js **22 LTS** for the supported development path.

```powershell
git clone git@github.com:yeremyacuna/quota-orb.git
cd quota-orb
npm ci
npm run doctor
npm test
npm run security:check
npm start
```

If Electron installation completes without `node_modules/electron/path.txt` or `dist/electron.exe`, `postinstall` and `npm run doctor` now fail with recovery instructions. On Windows, clear `%LOCALAPPDATA%\electron\Cache`, reinstall with Node 22 LTS, or run `node node_modules/electron/install.js`.

Build the installer with:

```powershell
npm run dist
```

`dist/` is ignored and generated by the build command above. Byte-for-byte reproducibility of installers has not been verified. Only `src/`, `assets/`, and runtime `package.json` are packaged; documentation, tests, tools, agent instructions, `.env` files, credentials, and local state are excluded.

## License

Quota Orb uses the [MIT License](LICENSE). MIT permits use, copying, modification, distribution, sublicensing, and sale while disclaiming warranties and limiting liability to the extent allowed by law. It does not prevent others from copying the public source and is not a guarantee against every legal claim.

The embedded provider marks originate from [Simple Icons](https://simpleicons.org) under CC0 where available. Trademarks belong to their owners. Quota Orb is independent and is not affiliated with OpenAI, Anthropic, OpenRouter, or the other listed providers.

<div align="center">

Created by [Yeremy Acuña](https://github.com/yeremyacuna)

**[Download Quota Orb](https://github.com/yeremyacuna/quota-orb/releases/latest)**

</div>
