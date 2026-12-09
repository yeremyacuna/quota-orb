# Verification record

## Documentation review: December 8, 2026

Reviewed the Windows laptop checkout and source version 1.2.1. This pass reorganizes documentation and previews; it does not change runtime behavior or publish a release.

Checks performed in this pass: `git diff --check` passed; the capture helper passed `node --check`; 45 local Markdown/image links resolved; all nine archived PNGs matched their original Git bytes; seven new synthetic browser previews were generated and visually inspected. Runtime unit tests, provider calls, installer builds, and dependency audits were not rerun. Browser previews use synthetic data and a mocked preload bridge; they do not verify native Electron windows, IPC, tray integration, credentials, or provider connectivity. See the [image catalog](../images/catalog.md).

## Recorded release evidence: 1.2.1

The previous verification record reports the following; these results were not rerun as part of a documentation-only change:

- 26 automated tests passed with synthetic fixtures.
- Repository and Git-history secret checks passed.
- Electron 44.12.1 was resolved in the lockfile; `tar` was overridden to 8.1.5.
- At that audit time, zero high/critical and eleven moderate dependency findings were recorded. This is not a current vulnerability assessment.
- The explicit Electron postinstall download addressed clean-install failures seen for the v1.2.0 tag.
- Earlier session verification recorded successful v1.2.1 installation and a running widget on the laptop. A controlled clean-install/upgrade/uninstall matrix was not completed.

## Historical checks: October 10, 2026

The earlier record reported 25 passing tests, JavaScript syntax checks, a repaired Electron runtime, and synthetic Electron captures. It also recorded a local Codex observation. These machine-specific observations do not describe today's account state.

The [original v1.0.1 audit](audit-v1.0.1.md) predates Dashboard, settings, and history. Its missing-feature findings are historical.

## Outstanding verification

- Fresh Claude account payloads, legacy percentage semantics, expiry, throttling, network failure, and CLI renewal.
- A real OpenRouter management-key response and free/paid plan differences.
- Windows restart, controlled clean install/upgrade/uninstall, mixed DPI, monitor removal, and all taskbar edges.
- macOS and Linux packaging, native platform behavior, installer signing, and automatic updates.
- Reliable reset, freshness, graph horizon, daily baseline, and projection behavior described in the [roadmap](../development/roadmap.md).

## Repeating checks

For runtime changes, use the documented development setup, then run `npm test`, `npm run security:check`, `npm run doctor`, and the checks relevant to the changed behavior. Record failures and untested cases explicitly. Do not present source inspection or browser previews as end-to-end account verification.
