<div align="center">

<img src="assets/app.png" alt="Quota Orb" width="180" />

# Quota Orb

### Your AI quota, at a glance

Track observed AI account limits and credits from a compact desktop widget.

[![Validation](https://img.shields.io/github/actions/workflow/status/yeremyacuna/quota-orb/validate.yml?branch=main&style=for-the-badge&label=validation)](https://github.com/yeremyacuna/quota-orb/actions/workflows/validate.yml)
[![CodeQL](https://img.shields.io/github/actions/workflow/status/yeremyacuna/quota-orb/codeql.yml?branch=main&style=for-the-badge&label=CodeQL)](https://github.com/yeremyacuna/quota-orb/actions/workflows/codeql.yml)
[![Release](https://img.shields.io/github/v/release/yeremyacuna/quota-orb?style=for-the-badge)](https://github.com/yeremyacuna/quota-orb/releases/latest)
[![License](https://img.shields.io/github/license/yeremyacuna/quota-orb?style=for-the-badge)](LICENSE)

[![Download for Windows](https://img.shields.io/badge/Download-Windows_11_x64-0078D4?style=for-the-badge&logo=windows11&logoColor=white)](https://github.com/yeremyacuna/quota-orb/releases/latest)

Built with **Electron · Node.js · JavaScript · HTML/CSS · electron-builder**

</div>

## Table of Contents

- [Overview](#overview)
- [Preview](#preview)
- [Getting Started](#getting-started)
- [Providers](#providers)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Documentation](#documentation)
- [Privacy and Security](#privacy-and-security)
- [Contributing](#contributing)
- [License](#license)

## Overview

Quota Orb keeps provider-reported quota visible while you work. Its desktop widget, hover details and tray controls share the same observations.

- Observe remaining quota or credits, with honest missing/stale states.
- Choose provider windows and customize rings, layout and appearance.
- Configure connections through the in-app guide.
- Review seven days of saved observations and manage optional alerts.
- Download verified updates and explicitly authorize optional Codex reviews.

Percentages reflect provider data; they are not exact remaining-token counters.

## Preview

| Widget | Dashboard |
|---|---|
| <img src="docs/images/current/widget.png" alt="Quota widget with synthetic values" width="220" /> | <img src="docs/images/review-3.0.3/home-1100.png" alt="Desktop dashboard with synthetic data" width="520" /> |

[Screenshot gallery and provenance](docs/images/catalog.md) · [Compact layouts](docs/reports/responsive-v3.0.3.md)

## Getting Started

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

## Providers

| Provider | Integration | Data |
|---|---|---|
| Codex | Implemented | Official account rate limits or separately selected local observations. |
| Antigravity | Implemented | Gemini-group quota reported by the official CLI. |
| Claude | Experimental | Usage from an authenticated official CLI session. |
| OpenRouter | Experimental | Account credits with a configured encrypted management key. |
| Grok / xAI | Catalog only | Tracking integration is not implemented. |
| OpenCode | Catalog only | Tracking integration is not implemented. |
| DeepSeek | Catalog only | Tracking integration is not implemented. |
| Mistral | Catalog only | Tracking integration is not implemented. |

Unsupported or unconfigured tracking stays disabled. [Provider details and limitations](docs/guides/providers.md)

## Architecture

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

## Tech Stack

| Layer | Technology |
|---|---|
| Desktop runtime | Electron: Chromium and Node.js |
| Interface | JavaScript, HTML, CSS and local SVG logos |
| Local service | Node.js HTTP and filesystem APIs |
| Packaging | electron-builder and Windows NSIS |
| Quality | Node test runner, GitHub Actions and CodeQL |

## Project Structure

```text
assets/       Application and tray icons
docs/         Guides, architecture and dated evidence
src/          Main process, providers, windows and interface
test/         Unit and native UI checks
tools/        Development checks and resource generators
.github/      Validation, analysis and release workflows
```

## Documentation

[Documentation index](docs/README.md) · [Configuration](docs/guides/configuration.md) · [Providers](docs/guides/providers.md) · [Review queue](docs/guides/review-queue.md) · [Roadmap](docs/development/roadmap.md)

## Privacy and Security

Read [Privacy and security](docs/guides/privacy-and-security.md) for data flows, local storage, permissions and private vulnerability reporting.

## Contributing

Open an issue for reproducible bugs or propose a focused pull request. Run tests and the secret check, use synthetic fixtures, and document verification limits. [Development guide](docs/guides/development.md)

## License

[MIT](LICENSE). Provider trademarks belong to their respective owners.

<div align="center">

Created by [Yeremy Acuña](https://github.com/yeremyacuna)

</div>
