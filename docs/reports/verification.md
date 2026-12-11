# Verification record

Latest local UI/source pass: [3.0.1 screenshots and verification](ui-review-v3.0.1.md).

Earlier local pass: [3.0.0 workspace verification](workspace-v3.md). The records below retain their original version and dates.

## Version 2.2.0: explicit quota windows and compact Spanish controls

Implemented on the verified laptop on December 10, 2026 (America/Lima). The user explicitly requested real Antigravity message tests, Codex validation, Spanish for their current installation, a smaller tray panel, and quick activation controls.

Two authorized one-turn messages through gemini-4-hydrogen-low returned the requested short responses. The CLI reported 14,404 and 14,417 tokens (28,821 total, including CLI context). Observed Gemini weekly quota moved from 100% to 98.253762722%. Both observations lacked a five-hour bucket; no further generation tests were run. Sanitized local evidence is under ignored .local/real-quota-v22.json. No credential or conversation files were manually inspected or copied. Codex was checked with the official account/rateLimits/read protocol and the installed app; no separate Codex generation prompt was issued.

providerMetrics adds explicit per-provider fiveHour/weekly selections, with the global metric as the default. The laptop now explicitly shows Antigravity Weekly and Codex 5 h; language is es. No five-hour percentage is manufactured from weekly quota. Window labels and tray menus/tooltips are localized. The Antigravity reader coalesces queries and preserves failed-first-read status through its cooldown; cached successes retain their source time and become stale on failure. A settings change during a pending collection discards the obsolete selection before publishing.

The flyout is 320 logical pixels wide, includes per-provider tracking switches, a quota refresh button and prominent widget visibility control, and collapses placement/history initially. A three-provider browser fixture measures 320 × 378 pixels at standard text scale. Native synthetic checks measured a two-provider panel at 320 × 315 compact and 320 × 583 expanded, restoring the exact compact bounds and keeping the tray-side edge fixed. An isolated history segment now shows its actual point instead of disappearing when it cannot connect to a previous cycle.

68 automated tests pass, including weekly-only responses, failure coalescing, stale/recovery timestamps, explicit independent windows, in-flight settings changes, locale labels, and bottom-edge expansion/collapse. The native widget recorded 437 frames across all four corners, with zero primary resizes and zero orb-center movement. Details have two visible cards at body opacity 1, with no duplicate orb strip. Native evidence is in [widget-motion-v22.json](widget-motion-v22.json). Eighteen browser scenarios include Spanish, mixed windows, compact/expanded panels, switches and quick widget activation. Previews use synthetic data. npm ci with CI’s npm 10.9.9, secret scanning and the high-severity audit gate pass; 11 moderate development-tool findings remain.

The local installer completed with exit code 0 and installed executable/renderer report 2.2.0. SHA-256: AB18641CA74AF03B173A1C5DDD87E351AF88E7A56792CCC3612CE1A01AB25E5F. Installed ASAR bytes match the build; packaged main/settings/server/preload/provider/flyout files match source hashes. A settings comparison confirms preservation except the requested Spanish language and explicit provider windows. Installed-app IPC validation disabled Antigravity, confirmed its removal from the widget, re-enabled it, and confirmed its return with Semanal and 98.2%. Codex remained on a fresh official 5 h observation; both provider statuses were ok and non-stale. Claude remains unauthenticated, with its prior enable preference retained. The first installation attempt was rejected before execution; after explicit user authorization, one retry installed normally without elevation or defense changes.

Modified production areas: main/preload/settings, shared usage labels and tray localization, the existing Antigravity module, shared snapshot selection, Dashboard window controls, and flyout/widget presentation. Version metadata, relevant guides, architecture, roadmap, preview helper/images and regression tests were updated. No new provider module was added. The final normal-start snapshot reported fresh Antigravity weekly quota at 97.920000553% and Codex five-hour quota at 51%; these are later observations, separate from the immediate two-message test result. The app was finally restarted with widget/tray active and the temporary debugging port closed; automatic Claude renewal and autostart re-registration were suppressed for this validation process without changing their saved preferences. This pass has no commit, push, tag, or public release. Sleep/resume, physical mixed-DPI monitors, multi-hour resource tests, and a later public updater round trip remain outside the verified cases.


## December 10, 2026: publication checkpoint

The user approved the current interface and requested tests plus a source commit/push, followed by a pause for their own work. The verified laptop checkout is on main, initially at the same commit as origin/main. The 59 automated tests, Electron doctor, repository/history secret scan, and diff whitespace check pass again. No production feature changes were made in this checkpoint. The roadmap now separates completed 2.1.0 work from physical sleep/network/mixed-DPI and multi-hour checks that have not been performed. No account generation or credential renewal is used for validation. GitHub CI will independently validate the pushed source; a source push is separate from publishing an installer release. The initial GitHub validation exposed lockfile metadata inconsistencies: a previous version bump had changed transitive dependency versions, including a mismatched osx-sign entry. The lock was repaired through npm 10.9.9 in an isolated directory without running install scripts or changing the working node_modules. Registry tarball/version and root metadata regression checks were added. All 61 automated tests pass after repair, and an actual clean npm 10.9.9 install with scripts disabled succeeds in the isolated directory. CodeQL passed for the initial source checkpoint. Physical sleep, full network interruption, mixed-DPI monitors, and multi-hour soak tests remain pending; they are not represented as passed.


## Version 2.1.0: fixed orb surface, onboarding, and verified updates

Implemented on the verified test Windows laptop on December 9, 2026 (America/Lima). Hover waits 900 ms. The compact native window never changes bounds for hover: a separate same-width details window opens above/below it with two logical pixels at display work-area edges. This removes the resize path responsible for the old orb surface flashing at the wrong position. The hide button is amber; collapse is muted red. Details use a 220-ms native opacity fade because a hidden/inactive transparent renderer could stall its CSS fade at zero opacity. Reduced-motion preference skips the native fade. The auxiliary renderer is destroyed after closing, with pointer monitoring only while open.

Native isolated-profile checks cover all four corners, 437 sampled frames, zero primary resize events, zero orb-center movement, exact compact bounds retained, no orb strip visible inside the popup, two populated detail cards at body opacity 1, and dismissal after leaving both windows. Evidence: [widget-motion-v21.json](widget-motion-v21.json). A native synthetic crop is [widget-details-native.png](../images/current/widget-details-native.png). The earlier geometry-only checks were insufficient to establish first-frame visual correctness; the opacity check caught an additional transparency bug before installation. Physical monitor/DPI combinations beyond this laptop remain untested.

The tray flyout closes with a fade on outside click/focus loss or after one second outside. Reopening during a pending fade cancels that close. Free/Libre means no corner anchor, preserving manual placement rather than centering. Synthetic lifecycle tests cover hover retention, timeout, blur, and reopening.

A bilingual in-app guide covers official tool installation, sign-in, enabling, and checking Codex, Claude, and Antigravity. Tool detection is separate from quota/account availability. Login commands are copied for the user to run; official guide buttons are allowlisted. No provider installation, account login, or generation is performed automatically. Fresh profiles have all three providers and login startup disabled; existing explicit choices are preserved. Disabled Claude does not trigger account-state inspection from app info/diagnostics. The safe-diagnostic action copies versions and sanitized provider states.

The native dependency-free updater checks the official repository at startup and every six hours (optional), compares stable versions, reports a local version ahead of GitHub without downgrading, and offers explicit download/cancel/install actions. Streaming downloads enforce size, HTTPS origins/redirects, SHA-256 from release metadata or SHA256SUMS.txt, and a second check before installer opening. Windows Internet-zone metadata is retained; no elevation or defense bypass is performed. The release workflow now uploads SHA256SUMS.txt and retains tag/package version validation. No release was published in this pass.

59 automated tests passed, including corruption, truncation, oversized streams, hostile redirects, missing checksums, cache tampering, cancellation, installer-opening failures, and fresh-profile migration. Repository/history secret check passed. npm audit reported 11 moderate development-tool findings, no high/critical findings; no forced dependency downgrade was applied. Fourteen browser previews use synthetic data; the update example 2.2.0 is fictitious. Public GitHub latest-release API returned v1.2.1 during validation; the real updater correctly returned local-newer for 2.1.0. A real higher-version public update remains untested until a matching release is published. No generation prompts or Claude renewals were used in this pass.

The final local NSIS build completed with exit code 0, and the per-user upgrade completed with exit code 0 without uninstalling. Installed executable and renderer report 2.1.0. SHA-256: EC1606D72401288C14981690C7DF312AB6D6312160B46C7C3BE2260F7FDA1FC5. Installed ASAR hashes match the checkout for main, preload, window controller, updater, settings, and Dashboard/widget renderers. Saved settings remained byte-for-byte unchanged. The installed UI reports Codex and Antigravity as fresh/ok from their live sources; Claude remains unauthenticated and its CLI was not detected. The installed details panel has two cards at opacity 1 and zero orb-strip elements visible; closing it preserves widget visibility. The installed updater reports local-newer versus public v1.2.1.

After closing Dashboard/details, four app processes used 112.7 MiB private working set; CPU rounded to 0.000% over a 12.1-second idle sample. This is not a peak or long-term bound and does not establish a controlled reduction versus earlier samples. The app was restarted normally with widget/tray visible and the temporary loopback debugging port closed. Validation suppressed Claude renewal and autostart re-registration for this process without changing saved preferences. No provider login, generation prompt, elevation, defense changes, or GitHub publication was performed.

Additional files outside src/test: version metadata in package.json/package-lock.json; .github/workflows/release.yml for release checksums; README.md and SECURITY.md; current guides/architecture, preview helper, images/catalog and this evidence. No commit, push, tag, or release was made.

The sections below are historical records and can describe behavior superseded by 2.1.0.

## Version 2.0.0: synchronized widget and observed quota only

Implemented on the verified test Windows laptop on December 9, 2026 (America/Lima). Hover now waits 1,250 ms. The compact orb strip keeps its configured width, height, and absolute screen position while details open above or below it. A token-checked renderer acknowledgement prepares the pinned layout before native resizing; closing waits for the 220-ms fade before shrinking. Leaving waits 350 ms. Re-entering cancels closing, and stale acknowledgements cannot apply obsolete geometry. Collapse and Hide are separate controls in a reserved toolbar, without overlapping provider content. Hide/Show also fade. Anchors reach the exact work-area edge, excluding the taskbar.

Removed the duplicate Gemini adapter, account card, login IPC, and settings entry. Antigravity is the single Google quota provider. Codex has exactly two sources: current official account (default), or the last local observation offline. There is no silent fallback and no API-key allowance substituted for a subscription quota. Normal refresh defaults to 30 seconds and both official sources cache repeated queries for 30 seconds. This is polling of actual observations, not a webhook or an instantaneous token counter.

The tray panel has the app logo, a neutral all-provider header, centered SVG logos/corner icons, consistent controls, shared ring/percentage colors, and content-based height within the work area. Its history selector chooses a provider; the chart uses actual weekly observations over seven days with a fixed 0–100% axis and disconnected reset cycles. No backfill or projection is shown. Derived daily metrics were removed from selectable settings, and the usage service no longer computes projections. The Dashboard appearance preview now renders active provider snapshots instead of the old hardcoded 74% example. Fractional observed quota is displayed to one decimal, truncated so small consumption cannot round back up to 100%.

Native Electron motion validation recorded 419 animation frames across all four corners, with less than 0.000006 DIP of orb-center movement. Compact bounds restored exactly. The backdrop itself interpolated through 56–57 distinct heights per corner instead of snapping, with the orbs pinned throughout. At the tested 90% widget scale, native size was 230×115 compact and 230×322 expanded: width stayed 230 throughout. Pure geometry fixtures also cover negative monitor origins. Sanitized results are in [widget-motion-v2.json](widget-motion-v2.json). The 13 browser scenarios cover narrow, light, large, horizontal, vertical, bottom expansion, and Dashboard/tray presentation. Browser screenshots use synthetic data; native motion tests use an isolated profile and synthetic quota without account access.

The user explicitly authorized a real Antigravity generation test. A first CLI invocation failed; a bounded retry without the optional effort override succeeded, returned exactly OK in one turn, and reported 15,483 total tokens including CLI context. Official before/after Gemini quota changed from 100% to 99.843531847% for five hours and 99.960881472% weekly. No additional generation tests were run. Sanitized evidence is under ignored `.local/antigravity-smoke-v2.json`; private session content or credentials were not inspected.

50 automated tests passed, including two-source migration, duplicate-provider removal, exact-width/edge geometry, stale transition acknowledgements, animated hiding, one-decimal quota, and shared threshold colors. Secret/history scanning and syntax checks passed. Duplicate unchanged usage broadcasts are coalesced for up to 30 seconds; appearance changes still do not start account queries, and auxiliary windows remain lazy/released on close.

Changed files include widget controller/markup/style/renderer, main/preload IPC, settings, Codex and Antigravity adapters and registry, shared presentation helpers, flyout and Dashboard views, removal of the Gemini adapter, source/geometry/settings regression tests, package version metadata, current guides/README/previews, capture helper, and this verification record. Previous uncommitted changes are preserved. No commit, push, tag, or GitHub release was created. Mixed-DPI physical-monitor movement and long-term/peak resource behavior remain untested.

The local installer completed with exit code 0; the installed executable reports 2.0.0.0. Installer SHA-256: `5A3D72C4DFB1E08CC1AA25CD0775ECD83B0AD51C6C847F731D4D965915FE4F34`. Seven installed ASAR source files matched the checkout by SHA-256, including the final widget controller/style and snapshot-based Dashboard preview. The legacy Gemini module is absent from the package, and the installed provider API contains exactly one Antigravity entry and no Gemini entry. Live installed snapshots returned both Codex and Antigravity as enabled, `ok`, and non-stale; Antigravity retained the post-generation fractions recorded above. The native widget window was visible. A backup of the pre-upgrade settings is kept in ignored `.local/settings-before-v2.json`; appearance/placement were preserved, current official Codex selected, and refresh capped at 30 seconds. No elevation or system-defense changes were needed.

An immediate post-startup ten-second idle sample measured 101.5 MiB of private working set across four Quota Orb processes; CPU rounded to 0.00% of logical-machine capacity. This is a short observation, not a controlled comparison with earlier samples or a peak/long-term bound. Opening auxiliary windows increases usage until they are closed. Validation suppressed Claude automatic renewal through the process environment, preserving its saved preference.

After the final animated-backdrop build was reinstalled in place, installed-source hashes matched again, both live providers remained `ok`/non-stale, and the native widget remained visible. The final ten-second idle sample measured 97.2 MiB across four processes with CPU rounded to 0.00%. Separate installed observations covered an automatic refresh while retaining widget visibility; sanitized records are in ignored `.local/installed-v2-check.json`.

## Version 1.3.3: visibility, compact controls, and live Antigravity

The 1.3.2 minimum-scale restriction was reversed: text and widget scale again allow 75%. Dashboard now has explicit Show, Hide, and Recover position controls, synchronized with window visibility; recovery also clears click-through and the anchor. The widget X only collapses hover details. Repeated provider layouts no longer resize unchanged bounds. The compact/expanded provider grid is centered in both orientations. Dashboard preview is no longer stretched to the control column's full height, the flyout header uses a short status, its close icon is centered, and its font/height follow compact controls and content.

Dashboard and flyout renderers are destroyed on close; the flyout is created lazily. Appearance/position changes no longer trigger account refreshes, restart the refresh timer, or rewrite startup registration. These changes target avoidable CPU/network work and retained renderer memory, without weakening sandboxing or disabling graphics features globally.

Antigravity CLI 1.5.27 was downloaded from the Windows manifest referenced by Google's official installer. Its SHA-512 matched the manifest and Authenticode validation reported a valid Google LLC signature. It was placed at the standard per-user `LOCALAPPDATA/agy/bin/agy.exe` location without altering PATH, unblocking files, changing execution policy, or elevating. The official `usage --json` command returned Gemini five-hour and weekly quotas using the existing official login and reported zero model turns and zero tokens. No credentials were extracted or transferred. The new single provider module caches observations for 60 seconds, validates fractions/reset times, isolates Gemini from other model groups, and sanitizes failures.

Codex now exposes Auto, Official only, and Local only sources in Accounts. Local only avoids the live account query and may be stale; no API key is substituted for the subscription allowance. Tests use synthetic payloads and process mocks, including missing/invalid/expired quotas, legitimate 0/100, and the exact usage-only subcommand.

47 automated tests passed, including a process-mocked check that Codex Local mode starts no account process and Official only refuses local fallback. Native isolated Electron checks in `.local/native-1.3.3-final/verification.json` confirmed that closing details, ten repeated layouts, showing twice, and recovery keep the widget visible; closed Dashboard and flyout windows were destroyed. Native and browser views were reviewed with two provider cards, and the 75% compact preview was regenerated. Demo projections now remain unavailable with only two samples. This does not establish that every possible Windows compositor/DPI issue is fixed; no long-running physical-monitor stress test was performed.

Files changed in this pass: `src/providers/antigravity.js` (new), provider registry/Codex adapter, settings, main/preload/tray, all three window controllers, Dashboard/widget/flyout presentation, logo alias, demo fixture, `test/antigravity.test.js` (new), layout regression tests, version metadata, README and current guides/evidence/previews. Earlier uncommitted changes are preserved. No commit, push, tag, or GitHub release was created.

The final local installer completed with exit code 0 and the installed executable reports 1.3.3.0. SHA-256: `5A15D57D48202E9529BC0F519EE0537A1A8FC26AF0755D230EDAACBFF2CC6C63`. The installed loopback snapshot confirmed enabled, non-stale `ok` states for both Codex and Antigravity, using their official CLI sources. Antigravity reported real 100% remaining for both windows at that observation; these are not synthetic defaults. The widget window was found running. Existing settings were backed up under ignored `.local/settings-before-1.3.3.json`; Antigravity was enabled and compact text/widget scales set to 85%/90%. Other preferences were preserved. Validation suppressed automatic Claude renewal for this process without changing the saved privacy preference.

With Dashboard and flyout closed, four Quota Orb processes used 76.7 MiB of private working set and 0.02% CPU over a ten-second idle sample. The earlier 178.2 MiB sample included six processes with auxiliary windows loaded. This measures the benefit of releasing unused windows in that state; it is not a peak-resource or long-term performance bound, and opening Dashboard increases usage again.

A later native screenshot retry stalled before writing refreshed files; its isolated test processes were terminated. The native lifecycle JSON above comes from the preceding successful 1.3.3 check. Final flyout text/spacing and demo-projection adjustments were verified with regenerated browser previews and syntax/unit checks; the stale native image is not presented as the final flyout rendering.

Three installed-app observations over 41 seconds kept the native `Quota Orb Widget` window visible with both live providers active. The shared snapshot timestamp advanced during this interval, covering a scheduled refresh. Sanitized evidence is saved in ignored `.local/installed-1.3.3-check.json`. SHA-256 comparisons of installed ASAR contents against the checkout matched `main.js`, the Antigravity adapter, the final flyout renderer, and settings, confirming the installed build contains the final source rather than an earlier installer.

## Version 1.3.2: widget readability and placement

Implemented on the verified test Windows laptop on December 8, 2026 (America/Lima). A single expanded provider is centered, the light theme supplies readable logo/text colors without overwriting saved color choices, and the close control scales independently with an SVG centered inside a button whose radius follows the panel. Removed the native article title that produced a long tooltip over the percentage. Widget and text scale now have a 100% minimum. A real drag detaches a corner anchor after 3 pixels; clicking and position locking preserve it.

The Dashboard explains Custom as the user's appearance settings on the dark base, and clarifies that automatic updates refer to quota checks rather than application installer updates. The live-query note now describes the official Codex source and its 30-second cache instead of claiming all updates come from session files.

43 synthetic automated tests passed, including anchor detachment/lock, bounds, scale limits, and light-theme color contrast. The repository/history secret check and diff whitespace check passed. Eleven browser previews were regenerated; automatic geometry checks confirmed single-provider and close-icon horizontal centers within one pixel at 100% light/square and 200% dark/rounded settings, with no native article title. All four new widget scenarios were visually reviewed. Eight isolated native Electron captures were also generated under ignored `.local/native-1.3.2`; the expanded two-provider window was visually reviewed. These are synthetic fixtures and do not prove account connectivity or physical-monitor DPI behavior.

The horizontal/vertical second-provider previews use a Gemini manual/no-quota fixture, with no invented percentage. Antigravity's desktop executable was detected on the laptop, but neither `agy` nor `gemini` was available on PATH. No Antigravity quota integration, account login, credential inspection, or CLI installation was performed. Gemini CLI and Antigravity must not be presented as interchangeable data sources.

Before the upgrade, the installed 1.3.1 app used about 257.8 MiB of private working set across six processes in an idle sample. Aggregate CPU rounded to 0.00% of logical-machine capacity over 11.4 seconds. This short sample does not establish peak CPU, long-term memory, or refresh costs, and Electron has a substantial baseline footprint.

The local 1.3.2 installer completed with exit code 0 and the installed executable reports 1.3.2.0. Installer SHA-256: `B27DDFDEFE6FD07309A5BC6DB884B057AF8B5C09256FD47AC7AEB8E84972245F`. The running Dashboard was found by its window title; the installed app's loopback snapshot reported Codex `ok`, official CLI source, and non-stale five-hour/weekly values. Percentages are observations that change with use. Claude renewal was suppressed for this validation process via `QUOTA_ORB_NO_REFRESH=1`, without changing saved preferences. No elevation or defense changes were needed.

After installation, six app processes used 178.2 MiB of private working set, with 0.02% aggregate CPU over an eight-second idle sample, normalized to logical-machine capacity. This is not a controlled performance comparison with the earlier sample and does not prove a memory reduction or a long-term bound.

Changed in this pass: `src/ui/widget/{app.js,style.css}`, `src/ui/shared/usage-state.js`, `src/windows/widget.js`, `src/settings.js`, Dashboard markup/translations/help, `test/window-layout.test.js`, package version metadata, the configuration guide, documentation index, image catalog, preview helper, current previews, and this report. Existing uncommitted 1.3.1 provider consolidation/window changes are preserved. No commit, push, tag, or GitHub release was created.

## Version 1.3.1: provider consolidation and window polish

Codex and Claude now each have one provider module. Tests/imports were updated without compatibility shims in src/. Window bounds clamp the entire widget and flyout to the work area, including negative monitor origins and oversized scale settings. Display removal and work-area changes reflow the widget. Provider count and scale determine compact dimensions.

Widget expansion keeps compact rings in their original horizontal/vertical corner while revealing details. Collapse is debounced, SVG close controls replace text glyphs, percentage text uses provider accents, and transitions respect reduced motion. Flyout content scrolls on short displays; Dashboard has a narrow layout and smaller minimum window size.

41 unit tests passed, including work-area containment and small-display/large-scale cases. The local 1.3.1 installer exited successfully (code 0) and replaced the laptop executable; its loopback API confirmed the official Codex account source with fresh quota values after consolidation. No commit, push, tag, or release was created in this pass. Native synthetic captures were generated under ignored .local/native-1.3.1. Real mixed-DPI/taskbar relocation across physical monitors has not been exercised. Historical module names below describe earlier revisions.


## Version 1.3.0: official account quota

The local Windows installer completed with exit code 0 and updated the laptop installation from 1.2.1 to 1.3.0, preserving the existing user data. Claude CLI renewal was disabled for the validation process through QUOTA_ORB_NO_REFRESH=1 without editing saved preferences. Installer SHA-256: CE01D48E7B9EFD8CA25E566CF75CA5FEB0D85E204FDE4A6577D02A87CA4A9E04. No elevation, defense changes, or GitHub release publication was performed.

Added an official Codex app-server client using initialize, initialized, and account/rateLimits/read. It starts no thread or model turn, does not manually read credentials, suppresses process stderr, limits response size and lifetime, and sanitizes errors. Windows discovers the installed official Codex package or PATH; an explicit executable override is available.

A real laptop query succeeded and returned current five-hour and weekly limits, unlike the old local JSONL snapshot. Observed percentages changed while work continued, so the screenshot supplied earlier is not treated as a permanent expected value.

39 tests passed, including protocol handshake, timeout, bucket selection, and 100/80 normalization fixtures. npm ci and Electron doctor passed on this laptop. An isolated native Electron run rendered all three windows using synthetic values, without Codex watching, Claude credential-state reads, or autostart registration. Native screenshots are under ignored .local/native-1.3.0. Installer packaging was exercised locally without publishing a tag or GitHub release.

Official protocol reference: https://learn.chatgpt.com/docs/app-server

The earlier local-source findings below are historical context; version 1.3.0 prefers the official account query and retains local files as fallback.


## Unreleased accuracy and readability changes

Implemented locally after the documentation review, on December 8, 2026 (America/Lima). The installed laptop executable remains 1.2.1; source edits do not update an installed application.

- Diagnosed an old local Codex observation and an expired five-hour reset being converted to 100%. The corrected reader returns expired/unknown, retains the observation timestamp, and accepts valid five-hour data even without weekly data.
- Preserved Claude observation timestamps across cache hits and checked reset expiry on cached values. New profiles default to no automatic token-consuming CLI renewal; explicit saved preferences remain unchanged.
- History now records source timestamps once per provider, with weekly reset-cycle identity. Legacy rows remain readable but cannot drive cycle-aware estimates.
- Daily estimates reject missing/single-sample baselines. Projections require three same-cycle observations spanning at least one hour, at least one percentage point consumed, a fresh latest observation, and an exhaustion date before reset.
- Dashboard, widget, and flyout use shared presentation helpers and reject older responses. HTTP reads reuse the main-process snapshot; simultaneous collections are coalesced. Graphs use seven days and timestamp spacing.
- Alerts deduplicate provider/metric/cycle thresholds, suppress stale and derived values, and show only the most urgent threshold crossed in one update.
- Reformatted JavaScript source and tests, retaining the earlier uncommitted tools readability edits. Added a release tag/package-version check without publishing anything.

Verification: 36 automated tests passed, including ten new regression tests with synthetic fixtures. Browser rendering was exercised for ordinary and expired/stale quota scenarios; all three views showed waiting rather than 100%. Secret scanning passed. The source change has not been exercised as an installed native Electron build, against live Claude/OpenRouter accounts, across real machines, or through GitHub Actions. No installer, tag, commit, or push was created by this pass.

### Changed-file guide

| Files | Intentional behavior change |
|---|---|
| `src/codex.js`, `src/lib/format.js` | Expired/reset and timestamp handling, five-hour-only observations, numeric epoch strings, watcher error handling. |
| `src/claude.js`, `src/providers/claude.js` | Cache observation time, expiry and freshness. |
| `src/history.js`, `src/metrics.js` | Source-time history, cycle identity, guarded estimates. |
| `src/server.js` | Shared/coalesced snapshots, seven-day graph data, shared UI helper allowlist. |
| `src/notifications.js`, `src/main.js` | Cycle-aware alert state and most-urgent threshold grouping. |
| `src/settings.js` | New-profile Claude renewal defaults to disabled; saved preferences preserved. |
| `src/ui/shared/usage-state.js` | New shared display and response-order helpers. |
| Dashboard/widget/flyout `app.js` and `index.html` | Status, observation time, response ordering, graph time spacing, and shared helper loading. |
| `src/tray.js` | Stale marker in quota tooltip. |
| Other source JavaScript files and existing tests | Readability formatting; existing parsing tests updated for intentional behavior changes. |
| `test/accuracy.test.js` | Ten synthetic regression cases for data accuracy and coordination. |
| `.github/workflows/release.yml` | Reject a release tag that differs from the package version. |
| `README.md`, configuration/provider guides, roadmap, verification, current previews | Align documentation and synthetic browser images. |
| Local ignored `AGENTS.md` | Current maintenance agreement supersedes conflicting original requirements. |

Earlier edits in `tools/` were already uncommitted when this pass began; they are preserved and are not new changes from this pass. `package.json`, the lockfile, application assets, and the installed executable were not changed.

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
