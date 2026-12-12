# Documentation

Documentation for the local Quota Orb 3.2.3 implementation, reviewed on December 12, 2026 (America/Lima). Public releases and the installed version can differ.

| Read this | For |
|---|---|
| [Development tools](guides/tools.md) | What each tool produces, its runtime boundary and the moved capture script. |
| [Provider logo variants](guides/logo-variants.md) | Visual choices, bundled sources and unchanged quota readers. |
| [Learning code style](development/code-style.md) | Gradual Allman braces, readable steps and preserved user comments. |
| [Configuration](guides/configuration.md) | Dashboard settings, local storage, and development variables. |
| [Development and packaging](guides/development.md) | npm commands, package files, platform formats and build verification limits. |
| [Privacy and security](guides/privacy-and-security.md) | Data-flow diagrams, local storage, permissions, updates and private reports. |
| [AI Space](guides/ai-space.md) | Ask, review, generate files, permissions, provider clients and observed limits. |
| [Review queue, legacy](guides/review-queue.md) | Historical 3.1.x Codex workflow and limitations. |
| [3.2.3 connection alignment](reports/verification-3.2.3.md) | Equal control edges and responsive connection-step buttons. |
| [3.2.2 connections and spacing](reports/verification-3.2.2.md) | Relocated logo picker, local Ko-fi mark and measured AI Space spacing. |
| [3.2.1 logo choices verification](reports/verification-3.2.1.md) | Shared logo selection, preserved learning tools and native tests. |
| [3.2.0 AI Space verification](reports/verification-3.2.0.md) | Real Codex generation, Antigravity responses, permission tests and limits. |
| [3.0.3 responsive review](reports/responsive-v3.0.3.md) | Compact six-tile navigation, logo, keyboard access and native screenshots at seven widths. |
| [3.0.2 release verification](reports/release-v3.0.2.md) | Activation gates, responsive color controls, branding and public update testing. |
| [Installed 3.0.1](reports/installation-v3.0.1.md) | Authorized upgrade, installed checks and remaining debugger cleanup. |
| [UI review and screenshots](reports/ui-review-v3.0.1.md) | 3.0.1 provider visibility, colors, title bar, queue tests and complete image gallery. |
| [Workspace verification](reports/workspace-v3.md) | Local 3.0.0 evidence and limitations. |
| [Providers](guides/providers.md) | What each adapter implements and which limits remain unknown. |
| [Architecture](development/architecture.md) | Processes, modules, data flow, and security boundaries. |
| [Roadmap](development/roadmap.md) | Priorities and acceptance criteria for the next changes. |
| [Verification](reports/verification.md) | Recorded evidence, checks in this documentation pass, and untested behavior. |
| [Original audit](reports/audit-v1.0.1.md) | Historical findings for v1.0.1; not the current implementation. |
| [Image catalog](images/catalog.md) | Current synthetic previews and archived screenshots. |

## Organization

- `guides/`: instructions for using and configuring the current application.
- `development/`: how the application works and what should change next.
- `reports/`: dated evidence and explicitly historical reports.
- `images/`: previews and their provenance, separate from written guides.

The root [README](../README.md) introduces the product. This index navigates the detailed documentation; other Markdown files are topic documents, not competing project READMEs.

Keep documentation in English. Update the relevant guide when behavior changes, record what was actually tested, and keep historical findings clearly dated. Screenshots must use synthetic data and state whether they verify browser rendering or native Electron behavior.
