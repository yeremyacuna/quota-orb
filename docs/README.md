# Documentation

Documentation for Quota Orb 1.2.1, reviewed on December 8, 2026 (America/Lima).

| Read this | For |
|---|---|
| [Configuration](guides/configuration.md) | Dashboard settings, local storage, and development variables. |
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
