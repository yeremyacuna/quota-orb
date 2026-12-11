# Version 3.0.3 - responsive dashboard navigation

Reviewed on December 11, 2026 (America/Lima). This pass addresses the compact desktop window layout shown in earlier reports. Quota Orb remains a Windows desktop application; these are native Electron window captures, not a mobile app release.

## Changes

- At up to 980 CSS pixels, the sidebar becomes a complete grid of six navigation tiles: three columns on medium windows and two on small windows. Labels wrap instead of producing a horizontal scrollbar. The selected tile has a full outline rather than the desktop side stripe.
- The original logo and application name remain visible at the upper left. The sidebar version footer is hidden in compact windows; version information remains in Help and updates.
- Compact navigation scrolls with the page so it does not cover forms on short screens. Home actions form two columns, long actions wrap, fields shrink with their cards, and ring/logo color controls share a row except at the smallest widths.
- Native minimum window width is now 360 pixels. Rendering at 320 pixels is tested as an extra lower-bound check.
- Alt+1 through Alt+6 navigate between pages. Shortcuts do not intercept text fields, selects or editable content. Keyboard users can skip the navigation and focus the main content.

## Verification

- 86 unit/regression tests passed.
- `npm run test:responsive`: 42 route/width combinations, covering all six pages at 320, 360, 444, 600, 800, 980 and 1100 CSS pixels. Checks cover document/control overflow, all six navigation links, active-page state, logo visibility, compact version hiding, navigation rows and color-control alignment.
- Native Alt+3 navigation, form shortcut exclusion and skip-to-content focus passed. Light-theme capture was reviewed.
- `npm run test:desktop` passed again, including 24 standard fields, seven advanced controls, unchanged draft preservation, activation guards, independent live colors, fullscreen and four eight-provider color layouts.
- The native review queue passed again using a simulated executor: quota waiting, authorization, completion, escaped results, cancellation and pause. There were zero real model turns.
- Screenshots were inspected after the automated checks. All quota data is synthetic, generated using an isolated test profile. No account sign-in, model request or installer execution occurred during this pass.

The installed application is left untouched. Distribution uses the tagged GitHub workflow; after publication, Help and updates can offer 3.0.3. Touch hardware and mobile browsers were not tested.

## Captures

| 360 pixels | 444 pixels |
|---|---|
| ![Compact home at 360 pixels](../images/review-3.0.3/home-360.png) | ![Compact home at 444 pixels](../images/review-3.0.3/home-444.png) |

| Connections | Appearance |
|---|---|
| ![Connections at 444 pixels](../images/review-3.0.3/setup-444.png) | ![Appearance at 444 pixels](../images/review-3.0.3/appearance-444.png) |

| App settings | Review queue |
|---|---|
| ![Settings at 444 pixels](../images/review-3.0.3/behavior-444.png) | ![Review queue at 444 pixels](../images/review-3.0.3/jobs-444.png) |

| Help and updates | Light theme |
|---|---|
| ![Help at 444 pixels](../images/review-3.0.3/about-444.png) | ![Light theme at 444 pixels](../images/review-3.0.3/home-light-444.png) |

[Medium window](../images/review-3.0.3/home-800.png) · [Desktop](../images/review-3.0.3/home-1100.png) · [Machine-readable checks](responsive-v3.0.3.json)
