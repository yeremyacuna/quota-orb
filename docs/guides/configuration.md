# Configuration

<p align="center"><img src="../images/current/dashboard-behavior.png" alt="App settings; synthetic demonstration" width="900" /></p>

```mermaid
flowchart LR
  Connections[Connections] --> Readiness[Verify provider readiness]
  Settings[App settings] --> Validated[Validated local settings]
  Customize[Customize] --> Validated
  Validated --> Widget[Immediate widget changes]
```

The dashboard separates Overview, Connections, Customize, App settings, AI Space, and Help and updates. Use Connections for accounts and provider logos; Customize for appearance profiles; App settings for refresh, placement, permissions, alerts and portable preferences.

Preference export includes appearance, language, refresh/stale thresholds, window selection and notification rules. It excludes secrets, accounts/provider activation, paths, prompts, startup and shortcut permissions, and Claude renewal permission. Import uses a native file picker and explicit confirmation; existing excluded settings are preserved.


<details>
<summary>Settings reference and defaults</summary>

## Dashboard

Open the desktop or Start-menu shortcut to show Dashboard. A normal second launch focuses the existing Dashboard. Login startup uses `--hidden` for widget and tray only.

<div align="center">

| Setting | Default and behavior |
|:---:|:---:|
| Main metric | Observed five-hour or weekly quota only. Each provider can use the global choice or an explicit window in its Window selector. Missing windows stay unavailable; no silent fallback. |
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

</div>

Quota checks run continuously. The validator clears the legacy paused flag; do not rely on a persistent pause setting.


</details>

<details>
<summary>Widget placement, hover and history details</summary>

## Hover, placement, and history

Hover opens after 900 ms. Details use a separate, lazily created transparent window with the compact widget’s width, above or below as space permits. The original orb window never resizes or moves during opening/closing, preventing its old surface from flashing at the wrong position. Details fade for 220 ms and are destroyed after closing. The pointer can cross the small gap between windows; leaving both dismisses details after a short delay. Corner placement leaves two logical pixels at each edge, excluding the taskbar.

The tray flyout is 320 logical pixels wide. Provider switches enable/disable tracking directly, the refresh button checks quota, and the prominent button shows/hides the widget. Position/appearance and history are collapsed initially; expanding them preserves the tray-side edge. An example with three providers measures 320 × 378 pixels at standard text scale.

The tray flyout fades and closes on focus loss/outside click or after the pointer stays outside for one second. **Free** (Spanish: **Libre**) means no corner anchor: retain a manually chosen position. It does not mean screen center.


</details>

## App updates

The Updates section checks GitHub’s latest stable Windows x64 release at startup and every six hours by default. The checkbox disables scheduled checks; manual checks remain available. A banner/desktop notice announces newer releases. Download shows progress and verifies exact size and SHA-256, from GitHub asset metadata or release SHA256SUMS.txt. Open verified installer starts the normal per-user installer after a second integrity check. Confirm Windows prompts, then reopen to see the actual installed version. Cancelling never removes the working app. Settings are preserved; no uninstall is needed.

Development/demo builds do not download updates. A local version ahead of GitHub is identified without downgrading. Version comparison and release tag/package validation prevent accidental mismatch, but source changes are not transferred by the updater: the maintainer must publish a matching tested release. No source repository or Git credentials are needed by end users.

Update checks send app version and normal request metadata to GitHub, not provider data. The updater retains Windows Internet-zone protection and does not bypass warnings or request elevation. Older releases without this feature need one manual upgrade.

The tray graph selects a provider and shows only weekly observations from the last seven days on a fixed 0–100% scale. Samples are saved while Quota Orb is running, once per new observation. Reset cycles are disconnected; missing time is not backfilled and no projection is shown.

## Local files

Electron's `userData` directory contains `settings.json` (schema version 4), `history.json`, and separate encrypted `provider-secrets.json`. Settings writes use a temporary file and rename. History retains provider identifiers, timestamps, and remaining percentages for up to 30 days. Do not put keys in settings, `.env` files, or documentation.

Claude is available under **Add another provider**. Migration from older settings removes its inactive automatically inserted entry, while retaining active Claude connections. Adding any new provider requires a fresh successful quota check, including an addition with tracking disabled. The main-process guard also rejects unverified additions sent directly through IPC. Connection checks work while tracking is disabled; a quick-panel activation is verified before the switch turns on.

Optional keys are entered in Dashboard and passed to the main process for `safeStorage` encryption. Saving fails when OS encryption is unavailable. Quota Orb reads Claude credentials from the official location but does not directly rewrite them; the official CLI may update its own storage during renewal.

<details>
<summary>Development-only environment variables</summary>

## Development variables

<div align="center">

| Variable | Purpose |
|:---:|:---:|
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

</div>

Demo mode skips Claude account-state reads and the Codex session watcher. Combine it with capture mode, `QUOTA_ORB_NO_AUTOSTART=1`, and `QUOTA_ORB_NO_REFRESH=1` for isolated native visual checks. See the [image catalog](../images/catalog.md) for the isolated browser preview method.

See [provider limitations](providers.md) for observation freshness and source availability.


</details>

## Per-provider window preference

`providerMetrics` stores optional `fiveHour` or `weekly` overrides keyed by provider ID. An absent key follows `primaryMetric`. For example, Antigravity can explicitly show Weekly when its current response contains no five-hour bucket; this never changes Codex’s selected window or invents a percentage. Window labels are localized consistently in Dashboard, widget, flyout, and tray tooltip. The user can change these choices independently of the app language.

The Windows dashboard uses a compact native-caption overlay without a visible window title. F11/F12 or the fullscreen button enter/leave fullscreen; Escape exits. The sidebar branding and bottom version remain. Overview follows the latest tracking settings and excludes unauthenticated providers. Connection errors remain in the provider configuration.

Ring/logo pickers preview while dragging and save when the color is committed. The normal ring color is overridden by warning and critical thresholds. Eight-provider cards reflow instead of sharing overflowing controls. Unsupported or unconfigured tracking switches remain disabled until connection verification.

A saved tracking preference is retained during a connection failure so recovery can happen automatically. Its switch is gray until verified again, and it can still be turned off. Green indicates a verified connection. An observed percentage is a provider snapshot; “Last quota; refresh pending” means refresh failed, while “Waiting for new data” means the quota window expired. These states do not themselves mean that the account was logged out.

Ring consumption defaults to clockwise from the top, matching the application mark. **Appearance → Ring consumption** retains the previous counterclockwise option. The preview uses the same direction as the widget. Quota details use label/value rows across the card width and omit windows the provider does not report; if no supported window is present, the card says “No quota details”.

## Countdown and optional orb effects

The compact widget displays the selected quota window's reset countdown, including minutes in multi-day windows. The compact clock updates at minute precision and hover details show a local seconds countdown even when the provider observation is unchanged; it does not generate quota data or account requests. Expired windows still wait for a new observation. Details and preview use the same reset formatter.

**Customize → Appearance → Orb animation** offers Static, Turbo, Energy, Orbit, Football, Dragon aura, Anime spark, Racing and a custom symbol effect with duration and intensity controls. These decorations do not alter the arc, percentage or provider logo. Static is the default. Effects stop with reduced-motion preferences and pause while the widget is hidden.

## Quick panel, shortcuts and preferences

These application preferences do not grant Codex access to files or change Windows security permissions. The quick panel is the small tray panel, distinct from hover quota details and the full dashboard.

- Close after pointer leaves: closes the quick panel after the configured 1-30 second delay outside it. Moving back inside keeps it open. This does not hide the widget or close the dashboard.
- Keyboard shortcuts: Ctrl+Alt+O toggles the widget, Ctrl+Alt+D opens the dashboard, and Ctrl+Alt+Q opens the quick panel. These are global shortcuts while the app runs; a conflict is reported if another app owns one.
- Provider alerts: percentage thresholds separated by commas, for example 15, 5. Requires the main Threshold notifications switch, which takes priority over provider rules when evaluating alerts. Notifications fire on a downward threshold crossing, not at every refresh.
- Portable preferences: native JSON export/import for appearance, profiles, language, quota windows, refresh/stale settings and alerts. Authentication, provider activation, review folders/prompts/results, startup, shortcuts and Claude renewal permissions stay local. Import validates the document and requires confirmation before replacing included preferences.

Pausing the review queue does not pause quota updates. A stale observation means that freshness is uncertain; it does not imply logout, an exhausted quota or 0% remaining. Click-through sends pointer clicks to the window below the widget, so disable it from Dashboard if you need to drag or hover the widget. Recover position also disables click-through and returns the widget to a visible position.
