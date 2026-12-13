# 🧭 Roadmap

The checked-in application is the maintenance baseline. Future work should be a focused change with its own acceptance criteria, rather than a rewrite of already reviewed code.


```mermaid
flowchart LR
  Feedback[Reproducible feedback] --> Reproduce[Synthetic reproduction]
  Reproduce --> Change[Focused change]
  Change --> Verify[Tests and native checks]
  Verify --> Docs[Update the affected guide]
  Docs --> Release[Separate release decision]
```


## Established capabilities

- Shared quota snapshots, explicit provider windows, honest stale/unknown states and reset countdowns.
- Connections with readiness checks and logo selection; configurable appearance profiles and orb effects.
- AI Space requests, file permissions, bounded context, task ordering, cancellation and Markdown export.
- Verified Windows updater downloads and build outputs for Windows, Linux and macOS.

## Remaining validation and maintenance

<div align="center">

| Area | Acceptance criterion |
|:---:|:---:|
| Physical macOS and Linux use | Validate installation, tray, permissions and native window behavior on real desktops. CI packaging is not this test. |
| Publisher trust | Review code signing and Apple notarization separately; checksums are not publisher signatures. |
| Displays and sleep | Check mixed DPI, monitor removal, taskbar placement and resume without losing usable bounds. |
| Long sessions | Measure resource use over an extended session with repeated panel and task operations. |
| Claude compatibility | Exercise the installed official CLI and account-specific usage response with explicit authorization; do not enable paid renewal during ordinary tests. |
| Dependencies | Review update proposals and security advisories, keeping unrelated upgrades out of functional fixes. |

</div>

New providers, larger animation editors and stronger token-budget guarantees are not promised features. Prioritize actual failures and preserve the permission boundaries described in [privacy](../guides/privacy-and-security.md).
