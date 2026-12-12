# Image catalog

`review-3.0.2/` contains synthetic native Electron screenshots for eight-provider layout, independent color editing and simulated queue states. See the release verification report for scope and limits.

## Local 3.0.0 native previews

`current/dashboard.png`, `current/dashboard-connections.png`, and `current/dashboard-review-queue.png` were captured on December 11, 2026 in isolated native Electron windows with synthetic quotas and no credentials. The harness displays Electron’s version in its footer; the packaged app version is 3.0.0. Other images below retain their earlier provenance and may show the previous dashboard arrangement.

Reviewed December 9, 2026 (America/Lima).

## Current previews

Files under `current/` render the actual 2.0.0 HTML/CSS/JavaScript in headless Microsoft Edge with a synthetic usage response and a mocked Electron preload bridge. They show English UI and fictitious quota values. No provider adapter is loaded, no credentials or sessions are read, and no login, startup registration, notification, or real provider action is performed.

These images verify browser rendering only. They are not evidence of native Electron window dimensions, transparency, drag behavior, tray integration, encryption availability, or account connectivity. The encryption indicator is deliberately unavailable in this browser mock. Antigravity in the orientation previews uses fictitious quotas; live connectivity is verified separately in the verification report.

| File | Purpose |
|---|---|
| [dashboard.png](current/dashboard.png) | Main settings and provider list. |
| [dashboard-appearance.png](current/dashboard-appearance.png) | Appearance controls. |
| [dashboard-accounts.png](current/dashboard-accounts.png) | Synthetic account states. |
| [dashboard-narrow.png](current/dashboard-narrow.png) | Narrow viewport rendering. |
| [widget.png](current/widget.png) | Compact Codex and Antigravity with fictitious 74%/65% five-hour values. |
| [widget-hover.png](current/widget-hover.png) | Expanded details triggered through the mocked bridge. |
| [flyout.png](current/flyout.png) | Synthetic seven-record history; does not establish the real graph's time range. |
| [single-light.png](current/single-light.png) | One centered provider at its compact width, light theme, square corners, and separate collapse/hide controls. |
| [single-large.png](current/single-large.png) | Expanded single provider at 200% widget scale and rounded corners. |
| [two-horizontal.png](current/two-horizontal.png) | Synthetic Codex and Antigravity (Gemini) quotas arranged horizontally. |
| [two-vertical.png](current/two-vertical.png) | The same two cards arranged vertically. |
| [edge-bottom.png](current/edge-bottom.png) | Details above a bottom-pinned compact strip, with separate collapse/hide controls. |
| [compact-small.png](current/compact-small.png) | Restored 75% widget/text scale in a 96-by-96-pixel viewport. |

Regenerate on Windows with Node.js and Microsoft Edge:

```powershell
node docs/development/capture-previews.cjs
```

Run from the repository root. No npm packages are needed. `QUOTA_ORB_PREVIEW_BROWSER` can select another compatible Chromium executable. The helper creates separate disposable browser profiles under ignored `.local/docs-preview/`; it does not use your personal browser profile. It serves only local UI assets and synthetic endpoints on an available loopback port. Native Electron captures should replace these previews only after a similarly isolated capture path has been verified.

## Archived images

The nine original PNGs are preserved byte-for-byte under `archive/v1.2.0/`. The Dashboard visibly reports v1.2.0; exact capture revisions and synthetic-data provenance for the complete set were not independently established in this pass. The directory name identifies the old preview set, not a verified version for every file. Do not present this archive as current test evidence.

- [dashboard.png](archive/v1.2.0/dashboard.png)
- [dashboard-appearance.png](archive/v1.2.0/dashboard-appearance.png)
- [dashboard-accounts.png](archive/v1.2.0/dashboard-accounts.png)
- [dashboard-narrow.png](archive/v1.2.0/dashboard-narrow.png)
- [widget.png](archive/v1.2.0/widget.png)
- [widget-hover.png](archive/v1.2.0/widget-hover.png)
- [widget-max-scale.png](archive/v1.2.0/widget-max-scale.png)
- [flyout.png](archive/v1.2.0/flyout.png)
- [screenshot.png](archive/v1.2.0/screenshot.png)

The ambiguous `screenshot.png` and the archived max-scale image remain historical only. Current native captures, when run, are kept separately under ignored `.local/` and documented in the verification report.

### 2.1 connection guide and updater

Current previews were regenerated with synthetic data and no provider calls. `dashboard.png` includes the connection guide; `dashboard-updates.png` shows a fictitious 2.2.0 update for UI inspection, not a published release. `widget-hover.png` and `edge-bottom.png` now show the independent details panel (the compact orb window remains separate). Native placement evidence is in `../reports/widget-motion-v21.json`; the first transparent native capture exposed a stalled CSS fade. After the native-fade fix, widget-details-native.png contains a successfully rendered native crop with synthetic quota; the other previews use the browser fixture.

### 2.2 compact controls and Spanish examples

Current browser fixtures include `flyout.png` (compact), `flyout-expanded.png`, `dashboard-spanish.png`, and `widget-mixed-windows.png`. They use fictitious quota and a mocked bridge; interaction checks exercise provider switches and widget activation. The future-update example is fictitious version 2.3.0. `flyout-native.png` is a native Electron crop with synthetic data. The real user’s account captures are not published here. Native geometry/lifecycle evidence is in `../reports/widget-motion-v22.json`.

## README provider marks

`providers/` contains eight local SVG marks used only by the root README. Codex, Claude, Antigravity, OpenRouter, OpenCode, DeepSeek and Mistral reuse the existing shared logo paths; Antigravity uses the existing Gemini mark. The Grok/xAI row uses the Simple Icons X mark. Each mark has the same 40-by-40 frame, a dark contrast background and a 24-by-24 drawing area. These files do not change the application's icons or imply an implemented quota integration. Provider trademarks remain with their owners.
