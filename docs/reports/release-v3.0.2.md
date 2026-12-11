# Version 3.0.2 — guarded providers and Windows appearance

Prepared and tested on December 11, 2026. This release includes the previously local dashboard pages, preference profiles and explicitly authorized read-only review queue, plus the fixes below.

## Provider activation

Only Codex, Claude, Antigravity and OpenRouter have implemented readers. Grok, OpenCode, DeepSeek and Mistral remain informational entries and cannot be enabled. Existing unsupported selections are switched off. A new activation requires a successful read-only connection check; changing settings directly or using the quick panel cannot bypass it. A lost credential or missing CLI disables tracking. A temporary network failure preserves an already configured tracking preference and shows an unavailable state.

Connection checks explicitly disable Claude CLI renewal, so checking readiness does not start a renewal model turn. The OpenRouter management key is entered in a password dialog, encrypted with operating-system storage, and checked before activation. Credit balances are labeled Credits, not five-hour or weekly quota. Missing credit usage cannot become a manufactured 100% balance.

## Appearance and branding

Color cards use separate headings and control rows, with eight-card layout checks at 480, 640, 1100 and 1500 pixels. Provider metadata columns align independently of the number of row buttons. Logo frames share the same dimensions while preserving each design's aspect ratio.

The native color picker is no longer recreated while its value changes. Preview colors are applied through DOM properties compatible with the existing Content Security Policy. Ring and logo colors are independent; warning/critical thresholds intentionally override the normal ring color.

Windows receives the original icon through an external ICO resource, explicit taskbar/relaunch metadata, and a separate development AppUserModelID. The ICO embeds the existing PNG without changing its drawing. It is copied outside app.asar so the Windows shell can load it. Installer and uninstaller use the same icon. Existing pinned Windows shortcuts may retain shell cache until reopened; no global icon cache was deleted.

## Verification

- 86 unit/regression tests passed, including activation gates, no-renewal checks, missing credits and original-icon preservation.
- Native dashboard integration passed: unsupported/unconfigured toggle rejection through IPC and full settings writes; password dialog; stable color picker; persisted ring/logo colors; matching preview colors; aligned provider columns; eight cards at four widths; existing fields, fullscreen and draft preservation.
- Native queue integration passed with a simulated executor: authorization, insufficient quota, running, completion, safe text output, cancellation and paused state. No real model request was used in that test.
- The Windows NSIS build completed successfully. Selected packaged source files and the external ICO matched the checkout.
- Secret/history check passed. Dependency audit reported 11 moderate development-tool findings and no high/critical findings; no forced dependency downgrade was applied.

The screenshots below contain synthetic quota data, not the user's actual quota. Physical pinned-taskbar cache behavior and a paid queue review are not claimed as tested. Linux/macOS interface behavior was not tested in this pass.

| Eight providers, wide layout | Independent live colors |
|---|---|
| ![Eight color cards](../images/review-3.0.2/appearance-1500.png) | ![Live ring and logo colors](../images/review-3.0.2/appearance-live-colors.png) |

| Narrow 480 px | Narrow 640 px |
|---|---|
| ![480 pixels](../images/review-3.0.2/appearance-480.png) | ![640 pixels](../images/review-3.0.2/appearance-640.png) |

| Queue waiting — simulated | Queue result — simulated |
|---|---|
| ![Waiting](../images/review-3.0.2/queue-waiting.png) | ![Result](../images/review-3.0.2/queue-result.png) |

## Public update test

The installed test application is intentionally kept at 3.0.1 so the user can test the published 3.0.2 update through Help and updates. On startup the optional release check runs after approximately ten seconds, then every six hours. A new stable version produces an in-app banner and system notification. Download and installer opening remain explicit user actions; they are not silently executed. Downloads require the official repository asset, size and SHA-256 checks.

Publication uses the repository tag workflow. See the [v3.0.2 release](https://github.com/yeremyacuna/quota-orb/releases/tag/v3.0.2) and [Actions](https://github.com/yeremyacuna/quota-orb/actions) for the public artifacts and CI results. No installer deployment is performed directly on the user's current installation during this release task.
