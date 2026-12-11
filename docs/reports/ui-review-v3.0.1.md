# UI review and screenshot evidence — 3.0.1

Verified on December 11, 2026, on the test Windows laptop. The 3.0.1 source and Windows installer were verified and, after explicit user authorization, installed on the laptop. See the [installation record](installation-v3.0.1.md), including the remaining debugger cleanup. The screenshots below remain isolated native Electron tests with synthetic data.

## What changed

- Dashboard overview and widget now share the provider visibility rule. A disabled provider cannot reappear from an older snapshot. Unauthenticated providers are excluded from observed quota; connection problems remain visible in provider settings.
- Each overview percentage uses the same provider/threshold color as its widget ring. Missing numeric observations remain an em dash instead of turning into zero. Programmatic style assignment preserves the restrictive Content Security Policy.
- Windows uses a hidden title label with native caption buttons and a reserved draggable strip. The original app icon is explicitly assigned to the dashboard window. F11/F12 and the fullscreen button toggle fullscreen; Escape exits it. Native window title metadata remains for task switching/accessibility.
- The original PNG was not redesigned. Its Git blob still matches the first installer: `96561988a097ef44214be0a6cdd0289ea02a1928`. Both desktop and Start menu shortcuts point to the installed executable. Direct icon extraction finds the original resource, while the Windows shell icon query returns a generic application icon. A targeted refresh notification was sent for the executable and desktop shortcut; Explorer's visible icon after refresh was not independently confirmed.
- The shared service now sends valid five-hour-only observations to history. Previously the store accepted them, but its caller still required a weekly bucket.
- The previously tested unsent-review draft fix is included.

## Recorded checks

| Check | Result | Evidence |
|---|---|---|
| Automated unit/regression cases | 78 passed, 0 failed | [Full TAP log](unit-v3.0.1.tap) |
| Classic dashboard fields | 24 persisted through real input events | [Native field report](ui-fields-v3.0.1.json) |
| Additional controls | App colors, auto-dismiss, thresholds, shortcuts, profiles, provider selection, fullscreen keys, draft preservation | Same field report |
| Native queue workflow | Authorization boundary, insufficient quota, running, completed result, escaped result text, cancellation, paused state | [Queue report](queue-ui-v3.0.1.json) |
| Native widget corners | Four corners, zero orb displacement, original compact bounds restored | Ignored `.local/native-final-motion/verification.json` |
| Flyout lifecycle | Show/Hide stays open, hover/focus retention, two-second departure, keep-open preference | Native lifecycle log under `.local/` |
| Packaging | NSIS build completed; selected packaged source hashes match checkout | Local installer and ASAR inspection |

All quota values in this gallery are **synthetic**. The queue executor and confirmation responses are mocked in the test process; no real model turns, account logins, Claude renewals, or API purchases occur. Queue fixture paths are replaced with a neutral alias before screenshots. The three unit-test images are visual renderings of the actual TAP log, because those tests have no graphical interface.

The native dashboard harness supplies the application version from package.json, uses an isolated profile and suppresses startup registration. Captures use `webContents.capturePage`; Windows-hosted caption buttons are not part of that captured web surface. Pointer positions in the geometry/lifecycle harness are simulated. Physical mixed-monitor/DPI use and a real paid queue execution remain unverified.

## Logo comparison

![Original PNG, current PNG, executable resource and Windows shell icon](../images/review-3.0.1/logo-comparison.png)

## Dashboard pages

| Overview — only corresponding providers and colors | Connections — one provider guide |
|---|---|
| ![Overview](../images/review-3.0.1/dashboard-home.png) | ![Connections](../images/review-3.0.1/dashboard-setup.png) |

| Widget appearance | Application settings |
|---|---|
| ![Appearance](../images/review-3.0.1/dashboard-appearance.png) | ![Settings](../images/review-3.0.1/dashboard-behavior.png) |

| Queue form | Help and updates |
|---|---|
| ![Queue form](../images/review-3.0.1/dashboard-jobs.png) | ![Help](../images/review-3.0.1/dashboard-about.png) |

| Light application theme | Narrow window |
|---|---|
| ![Light theme](../images/review-3.0.1/dashboard-light.png) | ![Narrow layout](../images/review-3.0.1/dashboard-narrow.png) |

![Fullscreen web surface after F12](../images/review-3.0.1/dashboard-fullscreen.png)

## Queue states — simulated executor

| Added, not started | Waiting for sufficient fresh quota |
|---|---|
| ![Pending](../images/review-3.0.1/queue-pending.png) | ![Waiting](../images/review-3.0.1/queue-waiting.png) |

| Running | Completed, escaped text result |
|---|---|
| ![Running](../images/review-3.0.1/queue-running.png) | ![Result](../images/review-3.0.1/queue-result.png) |

![Cancelled and paused](../images/review-3.0.1/queue-cancelled.png)

## Widget corners and quick panel

| Top left | Top right |
|---|---|
| ![Top left](../images/review-3.0.1/top-left.png) | ![Top right](../images/review-3.0.1/top-right.png) |

| Bottom left | Bottom right |
|---|---|
| ![Bottom left](../images/review-3.0.1/bottom-left.png) | ![Bottom right](../images/review-3.0.1/bottom-right.png) |

![Compact flyout](../images/review-3.0.1/flyout-compact-native.png)

## All 78 automated test names

![Actual TAP results 1–26](../images/review-3.0.1/unit-results-1.png)
![Actual TAP results 27–52](../images/review-3.0.1/unit-results-2.png)
![Actual TAP results 53–78](../images/review-3.0.1/unit-results-3.png)

## Deployment and configuration blocker

Automatic approval review rejected the command to restart installed Quota Orb with a temporary debugger and disable Claude tracking. The reason returned was `blocked by policy`, without additional details. That command did not execute and no alternative route was used to change that installed setting. The earlier corrected-3.0.0 reinstall also remained blocked after explicit approval. After the user explicitly said to proceed, the new 3.0.1 installer completed successfully. A later automatic review blocked only the final debugger-close/reopen cleanup; see the installation record.

The last inspected installed settings had Codex, Claude and Antigravity toggles enabled, but Claude was unauthenticated. That explains its appearance in the older overview. The 3.0.1 visibility fix is now verified in both source and the installed renderer. Users can also turn off Claude's tracking switch in the installed Providers list.

Outside src/test, this pass changed package metadata, documentation and screenshot evidence. Original assets, LICENSE, .gitignore, tools and .github were not changed. No commit, push, tag or release was performed.

## Local installer artifact

QuotaOrb-Setup-3.0.1-x64.exe · 111763288 bytes · SHA-256 55DCD7CCBB6E2DD5F39B86928D47FEB87BFDCA83FC83911A8788C22904435A6A. The installer is unsigned. Selected packaged source files match the checkout. It was executed after explicit user authorization and has not been published.

[Open the complete HTML screenshot gallery](ui-review-v3.0.1.html).
