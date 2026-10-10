# Verification record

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
