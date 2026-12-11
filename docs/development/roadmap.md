# Roadmap

Current local baseline: source version 3.0.0. Reviewed December 11, 2026 (America/Lima). See [workspace verification](../reports/workspace-v3.md) for the new dashboard, preferences, and optional review queue. A paid queue review and a published update remain untested. See the [verification record](../reports/verification.md) for dated evidence and limitations.

## Completed baseline

- One production module per implemented provider: Codex, Claude, Antigravity, and OpenRouter.
- Explicit official-account or offline-local Codex source; official Antigravity quota query without generation.
- Missing, stale, expired, observed zero, and observed 100% remain distinct. Source times and reset cycles are preserved.
- Shared main-process snapshots, observation-deduplicated history, seven actual days on the tray chart, and no selectable derived estimates or projections.
- Explicit per-provider window selection, weekly-only Antigravity handling, coalesced failure recovery, and stale selection protection.
- Fixed compact widget bounds during hover, a separate fading details window, small edge margins, manual-placement recovery, and automatic flyout dismissal.
- In-app provider setup guide, opt-in defaults for fresh profiles, and preservation of existing explicit preferences.
- GitHub stable-release checks, verified downloads, cancellation, explicit installer opening, and release tag/version/checksum validation.
- Local Windows upgrade to 2.1.0, installed-source hash comparison, live Codex/Antigravity observations, native corner/visibility checks, and 68 automated tests.

## Remaining verification

| Area | Acceptance criterion | Current limit |
|---|---|---|
| Public updater round trip | Upgrade from one updater-enabled published version to a later official release; verify version and settings afterward. | Synthetic flow and live release lookup pass; a higher public release is still required. |
| Suspend and resume | Resume with the widget visible, valid placement, and a fresh or honestly stale observation. | Physical sleep/resume has not been exercised. |
| Network loss and recovery | Preserve last values with an honest status, then recover without creating quota values or repeating alerts. | Error/cache/timeout cases have automated coverage; full physical network interruption remains untested. |
| Displays and DPI | Keep controls readable and all windows usable across mixed DPI, taskbar positions, and monitor removal. | Geometry fixtures and laptop corner checks pass; mixed physical monitor/DPI combinations remain untested. |
| Extended resource use | Repeated panel opening/closing and a multi-hour session do not accumulate renderers, timers, or memory. | Short lifecycle checks and idle samples pass; no multi-hour soak claim. |
| Clean user profile | Follow the setup guide, enable only selected providers, restart, and confirm preferences. | Fresh defaults/migration are tested synthetically; a full new Windows-user walkthrough remains pending. |
| Claude compatibility | Verify official CLI login and usage response for the intended account without enabling renewal unless requested. | CLI is not detected on the tested laptop; no new login or token-consuming renewal is performed by tests. |

## Follow-up scope

Prioritize any reproducible failures from the remaining checks. Keep publisher signing and development-tool dependency updates as separate reviewed work. Do not add new providers or additional mini-apps before the user resumes development and chooses the next scope.
