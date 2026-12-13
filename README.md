<div align="center">

<img src="assets/app.png" alt="Quota Orb" width="180" />

# Quota Orb

### Your quota and AI tokens, all in one place

Track observed AI account limits and credits from a compact desktop widget.

[![Validation](https://img.shields.io/github/actions/workflow/status/yeremyacuna/quota-orb/validate.yml?branch=main&style=for-the-badge&label=validation)](https://github.com/yeremyacuna/quota-orb/actions/workflows/validate.yml)
[![CodeQL](https://img.shields.io/github/actions/workflow/status/yeremyacuna/quota-orb/codeql.yml?branch=main&style=for-the-badge&label=CodeQL)](https://github.com/yeremyacuna/quota-orb/actions/workflows/codeql.yml)
[![Release](https://img.shields.io/github/v/release/yeremyacuna/quota-orb?style=for-the-badge)](https://github.com/yeremyacuna/quota-orb/releases/latest)
[![License](https://img.shields.io/github/license/yeremyacuna/quota-orb?style=for-the-badge)](LICENSE)

[![Download for Windows](https://img.shields.io/badge/Download-Windows_11_x64-0078D4?style=for-the-badge&logo=windows11&logoColor=white)](https://github.com/yeremyacuna/quota-orb/releases/latest)

[![Electron](https://img.shields.io/badge/Electron-47848F?style=flat-square&logo=electron&logoColor=white)](https://www.electronjs.org/)
[![Node.js](https://img.shields.io/badge/Node.js-5FA04E?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![CSS](https://img.shields.io/badge/CSS-663399?style=flat-square&logo=css&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)

</div>

<a id="table-of-contents"></a>

## 📑 Table of Contents

- [🧭 Overview](#overview)
- [🖼️ Preview](#preview)
- [🚀 Getting Started](#getting-started)
- [🤖 Providers](#providers)
- [🏗️ Architecture](#architecture)
- [🛠️ Tech Stack](#tech-stack)
- [📁 Project Structure](#project-structure)
- [📚 Documentation](#documentation)
- [🔐 Privacy and Security](#privacy-and-security)
- [🤝 Contributing](#contributing)
- [📄 License](#license)

<a id="overview"></a>

## 🧭 Overview

Quota Orb keeps provider-reported quota visible while you work. Its desktop widget, hover details and tray controls share the same observations.

- Observe remaining quota or credits, with honest missing/stale states.
- Choose provider windows and customize rings, layout and appearance.
- Configure connections through the in-app guide.
- Review seven days of saved observations and manage optional alerts.
- Download verified updates and use AI Space to ask, review shared files or prepare code files through official AI clients.

Percentages reflect provider data; they are not exact remaining-token counters.

<a id="preview"></a>

## 🖼️ Preview

<p align="center">
  <img src="docs/images/current/dashboard-providers.png" alt="Quota Orb dashboard with synthetic quota data" width="1100" />
</p>

<table>
  <thead><tr><th align="center">Compact widget</th><th align="center">Quota details</th></tr></thead>
  <tbody><tr>
    <td align="center"><img src="docs/images/current/widget.png" alt="Compact quota rings with synthetic data" width="320" /></td>
    <td align="center"><img src="docs/images/current/widget-details.png" alt="Separate quota details with synthetic data" width="460" /></td>
  </tr></tbody>
</table>

All preview values are synthetic. [Screenshot gallery and provenance](docs/images/catalog.md) · [Compact layouts](docs/reports/verification.md)

<a id="getting-started"></a>

## 🚀 Getting Started

### Install

1. Download the Windows x64 installer from [Releases](https://github.com/yeremyacuna/quota-orb/releases/latest).
2. Install and open **Quota Orb**.
3. Choose a provider in **Connections**, authenticate with its official tool and check the quota.
4. Enable tracking and show the widget.

Later updates are offered through **Help and updates**. Downloads and installation require your action. The unsigned Windows installer may trigger an unknown-publisher notice.

### Develop

Use Node.js 22 LTS.

```powershell
git clone https://github.com/yeremyacuna/quota-orb.git
cd quota-orb
npm ci
npm start
```

[Development, tests and packaging](docs/guides/development.md)

macOS DMG/ZIP and Linux AppImage/DEB targets are experimental. The packages workflow uploads build artifacts to its Actions run; Windows remains the tested release and in-app update target.

<a id="providers"></a>

## 🤖 Providers

| Logo | Provider | Integration | Data |
|:---:|---|---|---|
| <img src="docs/images/current/providers/codex.svg" alt="Codex logo" width="26" height="26" /> | **Codex** | Implemented | Official account rate limits or separately selected local observations. |
| <img src="docs/images/current/providers/antigravity.svg" alt="Antigravity logo" width="26" height="26" /> | **Antigravity** | Implemented | Gemini-group quota reported by the official CLI. |
| <img src="docs/images/current/providers/claude.svg" alt="Claude logo" width="26" height="26" /> | **Claude** | Experimental | Usage from an authenticated official CLI session. |
| <img src="docs/images/current/providers/openrouter.svg" alt="OpenRouter logo" width="26" height="26" /> | **OpenRouter** | Experimental | Account credits with a configured encrypted management key. |
| <img src="docs/images/current/providers/grok.svg" alt="Grok / xAI logo" width="26" height="26" /> | **Grok / xAI** | Catalog only | Tracking integration is not implemented. |
| <img src="docs/images/current/providers/opencode.svg" alt="OpenCode logo" width="26" height="26" /> | **OpenCode** | Catalog only | Tracking integration is not implemented. |
| <img src="docs/images/current/providers/deepseek.svg" alt="DeepSeek logo" width="26" height="26" /> | **DeepSeek** | Catalog only | Tracking integration is not implemented. |
| <img src="docs/images/current/providers/mistral.svg" alt="Mistral logo" width="26" height="26" /> | **Mistral** | Catalog only | Tracking integration is not implemented. |

Unsupported or unconfigured tracking stays disabled. [Provider details and limitations](docs/guides/providers.md)

<a id="architecture"></a>

## 🏗️ Architecture

```mermaid
flowchart LR
  Sources["Official tools / provider APIs"] --> Main["Electron main process"]
  Main --> Snapshot["Validated shared observation"]
  Snapshot --> Widget["Widget and details"]
  Snapshot --> Dashboard["Dashboard"]
  Snapshot --> Tray["Tray panel"]
  Dashboard --> Bridge["Validated IPC bridge"]
  Bridge --> Main
```

[Process model, storage and security boundaries](docs/development/architecture.md)

<a id="tech-stack"></a>

## 🛠️ Tech Stack

<div align="center">
<table align="center">
<thead><tr><th align="center">Application</th><th align="center">Development Tooling</th></tr></thead>
<tbody>
<tr><td align="center"><img alt="Electron" src="https://img.shields.io/badge/Electron-47848F?style=for-the-badge&amp;logo=electron&amp;logoColor=white" /></td><td align="center"><img alt="Git" src="https://img.shields.io/badge/Git-F05032?style=for-the-badge&amp;logo=git&amp;logoColor=white" /></td></tr>
<tr><td align="center"><img alt="Node.js" src="https://img.shields.io/badge/Node.js-5FA04E?style=for-the-badge&amp;logo=nodedotjs&amp;logoColor=white" /></td><td align="center"><img alt="GitHub" src="https://img.shields.io/badge/GitHub-181717?style=for-the-badge&amp;logo=github&amp;logoColor=white" /></td></tr>
<tr><td align="center"><img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&amp;logo=javascript&amp;logoColor=black" /></td><td align="center"><img alt="GitHub Actions" src="https://img.shields.io/badge/GitHub_Actions-2088FF?style=for-the-badge&amp;logo=githubactions&amp;logoColor=white" /></td></tr>
<tr><td align="center"><img alt="HTML5" src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&amp;logo=html5&amp;logoColor=white" /></td><td align="center"><img alt="electron-builder" src="https://img.shields.io/badge/electron--builder-47848F?style=for-the-badge&amp;logo=electron&amp;logoColor=white" /></td></tr>
<tr><td align="center"><img alt="CSS" src="https://img.shields.io/badge/CSS-663399?style=for-the-badge&amp;logo=css&amp;logoColor=white" /></td><td align="center"><img alt="Node.js test runner" src="https://img.shields.io/badge/Node.js_test_runner-5FA04E?style=for-the-badge&amp;logo=nodedotjs&amp;logoColor=white" /></td></tr>
</tbody>
</table>
</div>

Node.js also provides the local HTTP service and filesystem APIs. GitHub Actions runs tests, secret checks, CodeQL analysis and packaging.

<a id="project-structure"></a>

## 📁 Project Structure

```text
quota-orb/
├── .github/
│   ├── workflows/
│   │   ├── validate.yml          # Tests, secret checks and dependency audit
│   │   ├── codeql.yml            # Static security analysis
│   │   ├── packages.yml          # Windows, macOS and Linux build artifacts
│   │   └── release.yml           # Tagged Windows releases and checksums
│   └── dependabot.yml            # Dependency update proposals
├── assets/
│   ├── app.png                   # Application logo used by the interface
│   ├── app.ico                   # Windows shell and installer icon
│   ├── app.icns                  # macOS application icon
│   └── tray.png                  # System-tray icon
├── docs/
│   ├── guides/                   # Configuration, providers, privacy and setup
│   ├── development/              # Architecture, roadmap and preview tooling
│   ├── images/                   # Screenshots, provider marks and image catalog
│   ├── reports/                  # Dated verification records and results
│   └── README.md                 # Documentation index
├── src/
│   ├── main.js                   # Application lifecycle and orchestration
│   ├── preload.js                # Validated interface-to-main IPC bridge
│   ├── settings.js               # Defaults, validation and local persistence
│   ├── activation.js             # Provider connection and activation guards
│   ├── updates.js                # Verified release checks and downloads
│   ├── ai-files.js               # Explicit text sharing and safe file proposals
│   ├── ai-runner.js              # Bounded client processes and partial responses
│   ├── jobs.js                   # Authorized AI tasks and local conversation history
│   ├── review-report.js          # Portable Markdown review reports
│   ├── server.js                 # Loopback-only assets and usage endpoints
│   ├── history.js                # Timestamped quota observations
│   ├── metrics.js                # Provider-window selection and metrics
│   ├── notifications.js          # Threshold alerts
│   ├── preferences.js            # Safe preference import/export
│   ├── launch.js                  # Normal and hidden launch modes
│   ├── tray.js                    # Tray menu and quick controls
│   ├── lib/                      # Shared formatting helpers
│   ├── providers/                # Codex, Claude, Antigravity and OpenRouter
│   ├── windows/                  # Widget, dashboard, flyout and placement
│   └── ui/
│       ├── dashboard/            # Dashboard markup, styles and page controls
│       ├── widget/               # Compact rings and quota details
│       ├── flyout/               # Tray panel interface
│       └── shared/               # Design tokens, logos and observation state
├── test/                         # Unit regressions and native UI checks
├── tools/
│   ├── electron-doctor.js        # Electron installation diagnosis
│   ├── check-secrets.js          # File and Git-history secret checks
│   ├── generate-provider-logos.js # Shared provider SVG module generator
│   └── make-icon.js              # PNG and macOS icon generator
├── .gitignore                    # Local state and generated-file exclusions
├── package.json                  # Metadata, commands and packaging targets
├── package-lock.json             # Resolved npm dependency tree
├── LICENSE                       # MIT license
└── README.md                     # Project entry point
```

Local/generated folders such as `node_modules/`, `dist/` and `.local/`, and local `AGENTS.md` instructions, are excluded from Git.

<a id="documentation"></a>

## 📚 Documentation

[Documentation index](docs/README.md) · [Configuration](docs/guides/configuration.md) · [Providers](docs/guides/providers.md) · [Review queue](docs/guides/review-queue.md) · [Roadmap](docs/development/roadmap.md)

<a id="privacy-and-security"></a>

## 🔐 Privacy and Security

Read [Privacy and security](docs/guides/privacy-and-security.md) for data flows, local storage, permissions and private vulnerability reporting.

<a id="contributing"></a>

## 🤝 Contributing

Open an issue for reproducible bugs or propose a focused pull request. Run tests and the secret check, use synthetic fixtures, and document verification limits. [Development guide](docs/guides/development.md)

<a id="license"></a>

## 📄 License

[MIT](LICENSE). Provider trademarks belong to their respective owners.

<div align="center">

Created by [Yeremy Acuña](https://github.com/yeremyacuna)

</div>
