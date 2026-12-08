# Verification record

## Release 1.2.1 verification on December 8, 2026

- The local main branch contains the seven feature commits after public v1.0.1.
- All 26 automated tests pass on Windows with synthetic quota fixtures.
- The repository and Git-history secret check passes.
- The dependency lockfile now uses Electron 44.12.1 and corrected transitive dependencies. A tar 8.1.5 override addresses the remaining high-severity advisory.
- The dependency audit reports zero high and critical findings. Eleven moderate findings remain in the packaging dependency tree.
- The application postinstall explicitly completes the Electron binary download before running the doctor. This fixes clean-install failures observed in both Windows and Linux CI for the v1.2.0 tag.
- The dashboard, provider settings, real Codex 5-hour and weekly windows, flyout and local history are included.

### Known limitations carried into this release

- A quota snapshot whose reset time has passed is displayed as 100 percent until a newer observation arrives.
- Pace projections can extrapolate beyond the current quota cycle and require further work for sparse observations.
- The flyout history sampling and its seven-day label still need alignment.
- Claude usage and automatic CLI renewal remain experimental. Renewal can consume Haiku tokens.
- The Windows installer is unsigned. Cross-platform packaging, restart behavior, mixed-DPI handling, and clean installation or upgrade remain subject to the historical verification limits below.

## Historical verification from October 10, 2026
Last updated: October 10, 2026 (America/Lima).

## Verified on this Windows 11 PC

- 25 automated tests pass, including settings migration/validation, provider registry, OpenRouter credit conversion, launch arguments, metrics, projections, notifications, Codex parsing, Claude parsing, and HTTP defenses.
- Every JavaScript source file passes `node --check`.
- Repository and Git-history secret scan passes.
- Electron 44.7.0 was repaired and `npm run doctor` confirms `path.txt` and `dist/electron.exe`.
- Live Codex evidence produced 74% remaining from 26% used in a 10,080-minute window; the event was current at inspection time.
- Claude Code 2.1.195 is installed; no OAuth credential exists yet, so live Claude usage remains untested and the widget hides its unavailable ring.
- Dashboard, widget, expanded widget, and flyout rendered under Electron with fictitious values and were captured from their renderer areas.
- Dashboard has no horizontal overflow at 920 × 720; flyout controls fit at 360 × 570; two-provider widget columns remain separated.
- The Electron package allowlist remains `src/**/*`, `assets/**/*`, and `package.json`.

## Not yet verified with real external state

- Completing `claude auth login`, the real Anthropic usage payload, 401/429/5xx behavior, and near-expiry Haiku renewal.
- A real OpenRouter management key and credit response.
- Separate free and paid accounts.
- Full Windows sign-out/restart, clean install/upgrade/uninstall, mixed-DPI monitors, every taskbar edge, and monitor removal.
- macOS and Linux packaging.
- Exclusive fullscreen games; windowed fullscreen is the supported mode.

The installer remains unsigned. No source push, tag, release, or GitHub publication for version 1.1.0 has been performed.
