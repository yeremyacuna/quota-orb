# 🧩 Architecture

<p align="center"><img src="../images/current/stack/javascript.svg" alt="javascript" /> <img src="../images/current/stack/nodejs.svg" alt="nodejs" /> <img src="../images/current/stack/electron.svg" alt="electron" /> <img src="../images/current/stack/git.svg" alt="git" /></p>

The Electron main process owns provider access, persisted state and native windows. The renderers display validated snapshots and request narrowly defined actions through the preload bridge.


```mermaid
flowchart TB
  Provider[Official clients and provider APIs] --> Adapters[src/providers]
  Adapters --> Service[Usage service in server.js]
  Service --> Snapshot[Shared quota snapshot]
  Snapshot --> Widget[Compact widget]
  Snapshot --> Dashboard[Dashboard]
  Snapshot --> Panel[Quick panel]
  Dashboard --> Bridge[preload.js and validated IPC]
  Bridge --> Main[main.js]
  Main --> Stores[Settings, history and secrets]
  Main --> Jobs[jobs.js and ai-runner.js]
  Jobs --> Files[ai-files.js explicit snapshots and proposals]
  Jobs --> Clients[Restricted official model clients]
```


## Module map

<div align="center">

| Area | Responsibility |
|:---:|:---:|
| `main.js`, `launch.js` | Startup, one application instance, tray and IPC orchestration. |
| `windows/` | Dashboard, widget, separate detail window, bounds and branding. |
| `providers/` | Catalog plus one production module per implemented provider: Codex, Antigravity, Claude and OpenRouter. |
| `server.js`, `metrics.js`, `history.js` | Validated observations, selected windows, history and shared snapshots. |
| `settings.js`, `preferences.js`, `secrets.js` | Validated local settings, portable preference allowlist and OS-encrypted optional keys. |
| `jobs.js`, `ai-runner.js`, `ai-files.js`, `review-report.js` | Authorization, task execution, bounded text sharing, safe proposals and Markdown export. |
| `activation.js`, `notifications.js`, `updates.js` | Connection readiness, threshold alerts and verified Windows updates. |
| `preload.js`, `ui/`, `lib/format.js` | Restricted bridge, dashboard/widget/panel rendering and shared formatting. |

</div>

## Quota observation lifecycle


```mermaid
flowchart LR
  Query[Enabled provider query] --> Validate[Validate source and reset time]
  Validate --> Select[Select the requested window]
  Select --> Publish[Publish shared snapshot]
  Publish --> History[Record each source observation once]
  Publish --> Views[Refresh views and local countdowns]
```


A missing five-hour bucket stays unavailable even when a weekly bucket exists. Stale, expired, zero and full observations are distinct. Reset countdowns use timestamps; elapsed time never invents a new percentage. History separates providers and reset cycles.

## Security boundaries

- The HTTP server binds to `127.0.0.1`, serves an allowlisted file map and quota/catalog reads, and validates request origins. Settings, secrets and model execution are not public HTTP endpoints.
- Renderers use context isolation, a sandbox and a restrictive content security policy. Main-process IPC checks the sender and the action payload; workspace actions belong to the dashboard.
- Provider readiness checks do not opt into Claude renewal. Optional renewal can consume quota and requires its own saved permission.
- AI Space sends only confirmed requests and selected text snapshots. Generated files require separate approval and a fresh destination subfolder.

See [AI Space](../guides/ai-space.md), [privacy](../guides/privacy-and-security.md) and [verification](../reports/verification.md).
