# Roadmap

Current baseline: source version 1.2.1. Reviewed December 8, 2026 (America/Lima). Items below are planned work, not changes made by this documentation pass.

## Existing foundation

Dashboard, widget, tray flyout, real Codex windows, provider adapters, validated settings, encrypted optional keys, history storage, derived metrics, notifications, and Windows packaging exist. Their presence does not establish that every behavior is correct or fully tested.

## Implemented locally, pending native validation and release

Expired quotas no longer assume 100%; source timestamps are retained; history is deduplicated by observation with reset-cycle identity; derived metrics reject inadequate baselines; graphs use seven actual days; projections have freshness/cycle/horizon guards; views share snapshots and reject older responses. JavaScript source and tests are formatted for readability. See the verification record for limits.

The priorities below remain acceptance and follow-up criteria; they do not imply installer deployment.

## Priority 1: trustworthy quota states

- Replace the expired-reset assumption that reports 100% without a fresh observation.
- Distinguish unavailable, stale, observed zero, and observed 100%.
- Preserve source observation time instead of refreshing freshness when reusing cached data.
- Separate history by quota window/reset cycle and avoid repeated stale observations.

Acceptance: synthetic tests cover absent data, expired reset, cache reuse, genuine 0/100, and a new cycle. The interface shows an honest status and reset time without inventing renewal.

## Priority 2: honest estimates and history

- Restrict the seven-day graph to seven actual days and position points by timestamp.
- Require enough fresh observations from one cycle for projections; suppress implausible horizons.
- Show consumption today as unavailable when there is no suitable baseline; handle resets explicitly.
- Label budget assumptions and derived metrics consistently.

Acceptance: sparse data, irregular sampling, resets, midnight, flat usage, and stale values have deterministic fixtures. An unsupported projection displays unavailable rather than a remote date.

## Priority 3: useful alerts and explicit Claude behavior

- Scope alert deduplication by provider, metric, threshold, and reset cycle.
- Avoid multiple redundant notifications from a single refresh.
- New profiles now require opt-in for token-consuming Claude renewal; verify upgrade preferences remain intact.
- Replace the UI's fixed daily token-use estimate with a conditional explanation.

Acceptance: repeated snapshots do not repeat an alert; a new cycle can alert again. Disabling Claude renewal prevents CLI invocations. Tests never consume real tokens.

## Priority 4: release evidence

- Verify fresh Windows install, upgrade, settings retention, restart, and uninstall.
- Test mixed DPI, monitor removal, and taskbar edges.
- Establish signing and a documented release procedure; evaluate automatic updates separately.
- Record exact tools, source revision, commands, checksums, and outstanding dependency findings for each release.

Acceptance: a clean Windows environment produces and exercises the installer with recorded results. Binary reproducibility is claimed only if independently demonstrated.

## Defer

Do not add more provider adapters without a supported data source and useful semantics. macOS/Linux releases, cloud accounts, remote sync, and complex forecasting are outside the immediate Windows completion scope.
