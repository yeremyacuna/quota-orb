# Image catalog

Reviewed December 8, 2026 (America/Lima).

## Current previews

Files under `current/` render the actual 1.2.1 HTML/CSS/JavaScript in headless Microsoft Edge with a synthetic usage response and a mocked Electron preload bridge. They show English UI and fictitious quota values. No provider adapter is loaded, no credentials or sessions are read, and no login, startup registration, notification, or real provider action is performed.

These images verify browser rendering only. They are not evidence of native Electron window dimensions, transparency, drag behavior, tray integration, encryption availability, or account connectivity. The encryption indicator is deliberately unavailable in this browser mock. The UI's existing Claude token-use estimate remains visible and is tracked for correction in the roadmap.

| File | Purpose |
|---|---|
| [dashboard.png](current/dashboard.png) | Main settings and provider list. |
| [dashboard-appearance.png](current/dashboard-appearance.png) | Appearance controls. |
| [dashboard-accounts.png](current/dashboard-accounts.png) | Synthetic account states. |
| [dashboard-narrow.png](current/dashboard-narrow.png) | Narrow viewport rendering. |
| [widget.png](current/widget.png) | Compact Codex widget with a synthetic 74% five-hour value. |
| [widget-hover.png](current/widget-hover.png) | Expanded details triggered through the mocked bridge. |
| [flyout.png](current/flyout.png) | Synthetic seven-record history; does not establish the real graph's time range. |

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

The ambiguous `screenshot.png` and max-scale image remain historical only; the refreshed gallery does not claim a new native max-scale verification.
