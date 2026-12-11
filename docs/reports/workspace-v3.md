# Local 3.0.0 workspace verification

Implemented on the test Windows laptop on December 11, 2026 (America/Lima). The user explicitly authorized the per-user 3.0.0 upgrade after the local build was ready. It is installed on that laptop; it has not been published.

## Delivered behavior

- Six separate dashboard pages: Overview, Connections, Appearance, App settings, Review queue, Help/updates. Accounts and authorization are outside Overview; version is in the sidebar footer.
- One provider guide and account panel at a time, selected by dropdown. Installation and sign-in steps differ by provider.
- Overview shows the selected quota window, source, observation timestamp, and unavailable/stale state.
- Tray panel remains open while hovered. Showing/hiding the widget cannot close it through a focus-change event. Pointer departure waits two seconds by default, configurable from 1–30 seconds or disabled.
- Independent application colors and widget appearance, dark/light/custom application themes, and up to eight named appearance profiles.
- Per-provider notification rules, optional Ctrl+Alt+O/D/Q shortcuts with conflict reporting, and preference import/export excluding accounts, secrets, folders, jobs, startup permissions, and Claude renewal permission.
- History stores valid five-hour-only observations and separate reset identities. Tray history selects weekly or five-hour data without estimating missing periods.
- Optional local Codex read-only review queue with native confirmation, quota gating, explicit batches, bounded output/time, cancellation, no automatic retry, and no execution after restart. See [Review queue](../guides/review-queue.md).

## Evidence and limits

76 automated tests passed. The new suite covers stale/local/expired/missing quota gates, explicit approval, serialization, cancellation, crash recovery, automatic batch boundaries, fresh observations between reviews, restrictive CLI arguments using a fake process, portable preference filtering, appearance bounds, and five-hour-only history. Repository/history secret check passed.

An isolated Electron run used synthetic providers and the real main/preload/server/dashboard code. All six page visibility mappings passed; the connection selector showed only the selected account; light colors applied; a 640-pixel window had no horizontal overflow; the widget was denied access to jobs; unpicked folders were rejected; no uncaught renderer errors were recorded. Local artifacts are ignored under `.local/native-v3/`. Native harness runtime reports Electron's version, while the packaged application metadata is 3.0.0.

Read-only live checks at 2026-12-11T16:52:46Z returned Codex 80% five-hour and 48% weekly, and Antigravity 98.253762722% weekly with no five-hour bucket. Those are observations at that time, not permanent values. No separate provider generation prompt or Claude renewal was started for these checks. Antigravity desktop was opened and left running. The earlier controlled Antigravity generation evidence belongs to the 2.2.0 verification; it was not repeated or presented as a new consumption experiment.

Not verified: a real paid queue review, real queue cancellation while the model is generating, a public higher-version update, macOS/Linux, or a digitally signed installer. The app remains dependent on the provider's CLI availability and account limits. A percentage threshold is not a hard cost cap.

## Changed-file boundary

New production modules: `src/jobs.js`, `src/preferences.js`, `src/ui/dashboard/workspace.js`. Codex execution remains inside `src/providers/codex.js`; there is still one production file per provider. Existing settings, history, main/preload, server static allowlist, dashboard and flyout modules were updated. New tests are in `test/workspace.test.js`; flyout regression expectations now use the requested two-second behavior.

Outside `src/` and `test/`: package.json/package-lock.json root version, README, documentation guides/index/report, and selected synthetic native previews. SECURITY.md was updated for the optional execution feature and unencrypted local job storage. LICENSE, .gitignore, tools and .github were not changed by this pass. Earlier uncommitted 2.2.0 changes were preserved. Nothing was committed, pushed, tagged or released.

## Authorized installation

The NSIS Windows x64 build completed with exit code 0. Installer: QuotaOrb-Setup-3.0.0-x64.exe, 111,762,208 bytes, SHA-256 8B07CA5BA2199F94AB6C86B47A26B4B17EF3F482AA76A451C55155F2C95F5BA4. Signature status remains NotSigned. No protection bypass or elevation was used. The authorized silent per-user upgrade returned exit code 0; installed executable version and renderer both report 3.0.0.

Installed ASAR files matched the checkout for main, jobs, preferences, dashboard workspace, flyout controller and flyout renderer. Canonically validated preferences before and after installation matched exactly. Language remains Spanish. The saved profile had Antigravity tracking disabled and no per-provider window override; that choice was preserved. An integration check temporarily enabled Antigravity with an explicit weekly selection, verified its real 98.253762722% weekly observation and lack of five-hour bucket, then restored the original preferences. Codex reported 72% five-hour and 46% weekly in that later observation. Claude remains unauthenticated.

The installed review queue was paused, with no active or approved jobs. All six installed dashboard page mappings passed. The temporary loopback debugger was closed and the installed app restarted normally with the dashboard open. Antigravity desktop remains running. Validation suppressed Claude renewal and autostart re-registration for those processes without changing stored preferences. Local private artifacts: .local/installed-v3-check.json, .local/installed-v3-dashboard.png, and .local/settings-before-v3-install.json. They are ignored and were not copied into public documentation.

See [complete working-tree file list](changed-files-v3.txt). It includes preserved changes from the earlier uncommitted 2.2.0 work.

## Final follow-up verification

The user requested Antigravity to remain visible for their own message tests. Its tracking is now enabled and its explicit metric is weekly. The installed widget showed one Antigravity provider at 98.2% (the underlying official observation was 98.253762722%), alongside Codex. No duplicate Gemini provider was present. This intentional change supersedes the disabled setting preserved during the initial installation check. No new generation prompts were sent by the verification tools.

A broader native Electron test exercised all 24 classic data-path controls through input events and checked persisted values against validation, plus application colors, auto-dismiss, notification thresholds and keyboard shortcut registration. It also exercised appearance profile save/delete, the provider selector, theme contrast, six page mappings, narrow layout, and dashboard-only IPC restrictions. It found and fixed an unsent-review draft loss when a settings broadcast rebuilt the form. The regression now asserts preservation of title/prompt; minimum quota and timeout are preserved by the same form snapshot. The reproducible synthetic test is test/dashboard-fields.cjs, run with npm run test:desktop. It uses an isolated profile, fake quotas, and suppressed renewal/autostart, with no login or model calls.

A fresh native geometry/lifecycle run passed all four corners across 439 sampled frames, with zero orb displacement and no compact-window resizes during details. The flyout compact bounds returned exactly after expansion. Real renderer button clicks successfully hid and showed the owned test widget while keeping the quick panel visible. Simulated pointer position/focus changes verified that hovering prevents dismissal, departure waits two seconds plus fade, and the keep-open preference disables automatic dismissal. This is native window/renderer evidence with synthetic quotas and simulated pointer coordinates, not a physical mouse or multi-monitor test. Artifacts remain ignored under .local/native-final-motion and .local/native-field-checks.

All 76 unit/regression tests passed again. No claim is made that every future environment, provider response or physical display combination has been verified. Antigravity percentages are periodic official observations with a 30-second reader cache; the UI does not promise a visible change after every message or instantaneous account propagation.

### Installer blocker for the final draft fix

The corrected local installer was rebuilt successfully: 111,762,268 bytes, SHA-256 2A7C05A47DAA3A1703DFC8D467BFB2AB376D9837E9982D5CF6A5FBBBCD8F4C16, still NotSigned. This supersedes the initial build hash above for the current local artifact. The user explicitly authorized reinstalling the corrected 3.0.0 build. Automatic approval review rejected the installation command with blocked by policy, including the one permitted retry after that new authorization. No detailed reason was returned. The installer was not executed, and installed ASAR comparison confirms the unsent-draft fix is not installed. No alternative installation route was attempted.

Antigravity activation and weekly selection are saved and active in the existing installed 3.0.0. The temporary debugger is closed and the installed app was reopened normally. The source fix, passing native regression test and corrected installer remain available locally. The installer deployment is the remaining blocker; the field and quota verification evidence above still applies to the tested source and, where identified, the existing installed build.
