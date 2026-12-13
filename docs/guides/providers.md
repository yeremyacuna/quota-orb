# Providers

<p align="center"><img src="../images/current/dashboard-setup.png" alt="Connection setup; synthetic demonstration" width="900" /></p>

```mermaid
flowchart LR
  Install[Install official tool] --> Login[Sign in officially]
  Login --> Verify[Check readiness]
  Verify --> Enable[Enable supported tracking]
  Enable --> Window[Choose an actual quota window]
```

Tracking uses official clients or provider-specific APIs where implemented. Catalog-only entries are visible guidance, not enabled quota integrations.

<div align="center">

| Provider | Implementation | Source and limitation |
|:---:|:---:|:---:|
| Codex | Official CLI or explicit local mode | First calls the official app-server `account/rateLimits/read` using the installed Codex login. No model turn is started and no credentials are manually read. In separately selected Local mode, reads bounded JSONL tails under `CODEX_HOME/sessions` or `~/.codex/sessions`. Selects 300-minute and 10,080-minute windows. Observed JSONL fields are not a stable public API. |
| Antigravity | Official CLI | Executes `agy usage --json` with a 20-second timeout, bounded output, and a 30-second cache. Reads only the Gemini model group, with numeric remaining fractions and valid reset times. Missing/count-only/expired windows never become 0% or 100%. The CLI may return weekly quota without a five-hour bucket. An explicit per-provider Weekly choice displays that actual quota. Concurrent failures retain useful status during the cooldown; cached successes keep their original observation time and become stale on failure. The CLI handles its own authentication; raw output and credentials are never exposed to renderers. |
| Claude | Experimental | Reads official CLI OAuth state and calls `api.anthropic.com/api/oauth/usage`. Supports modern `seven_day.utilization` and a legacy weekly shape. The endpoint is undocumented; account-specific legacy semantics remain unverified. |
| OpenRouter | Experimental | Calls `openrouter.ai/api/v1/credits` with an encrypted management key. Displays remaining credits as a percentage of returned total credits, without a reset time. It is not a weekly allowance. |
| Grok / xAI | Manual | Registry entry and guidance only. No live quota request. |
| OpenCode | Manual | Registry entry and guidance only. No live quota request. |
| DeepSeek | Manual | Registry entry and guidance only. No live quota request. |
| Mistral | Manual | Registry entry and guidance only. No live quota request. |

</div>

<details>
<summary>Provider data and authentication details</summary>

## Data and privacy

Only enabled live adapters are queried. Codex Local mode avoids an account request; its official account mode and Antigravity use their official clients to query the backend without starting model turns. Appearance changes do not trigger account queries. Claude delegates credential renewal to the official CLI, with a ten-minute attempt cooldown; a Haiku request can consume tokens. Renewal defaults to disabled for new profiles; existing saved preferences are preserved and can be changed in Dashboard.

OpenRouter keys are accepted through Dashboard, validated in IPC, encrypted by `safeStorage`, and removable through Forget. Stored keys are not returned to the renderer. The Antigravity query was exercised with the laptop's existing official login; no credentials were extracted or transferred.

Official Antigravity reference: [Model quotas](https://antigravity.google/docs/cli/commands/usage/). The duplicate Gemini CLI adapter has been removed; Antigravity is the only Google quota provider. API-key billing quotas must not be substituted for subscription quotas.


</details>

## Historical research references

These links preserve the earlier research trail; they are not a claim of fresh external verification.

- [OpenRouter credits](https://openrouter.ai/docs/api/api-reference/credits/get-credits)
- [xAI billing](https://docs.x.ai/developers/rest-api-reference/management/billing)
- [OpenCode plans](https://docs.opencode.ai/docs/go/)
- [Gemini CLI authentication](https://github.com/google-gemini/gemini-cli/blob/main/docs/get-started/authentication.mdx)
- [Gemini CLI quotas](https://github.com/google-gemini/gemini-cli/blob/main/docs/resources/quota-and-pricing.md)
- [DeepSeek balance](https://api-docs.deepseek.com/api/get-user-balance/)
- [Mistral usage](https://docs.mistral.ai/admin/admin-api/usage-metrics)

Before adding a live adapter, verify its supported source, authorization model, percentage semantics, reset behavior, and missing-data handling with synthetic fixtures. See the [roadmap](../development/roadmap.md).

## Activation guard

Only implemented readers can be activated. Use Check connection after completing official sign-in or entering an OpenRouter management key. A successful read-only probe unlocks the tracking switch. Unsupported providers cannot be activated through the dashboard, flyout or a full settings write. Missing credentials/CLI disable tracking; network failures preserve a previously configured selection. Readiness probes never opt into Claude renewal. OpenRouter credits remain separate from five-hour and weekly quotas.

<details>
<summary>How Codex refresh behaves during a task</summary>

## Codex refresh while working

Account mode normally caches a successful query for 30 seconds. Session-file change notifications now request a fresh official query during activity, with a minimum five-second interval. The watcher uses file-change metadata only and does not read message content. Continuous writes no longer postpone refresh indefinitely. Failed account requests retain their 30-second backoff. Local mode still shows only recorded observations and cannot poll the account.

Only percentages actually returned by Codex are displayed. If the service publishes the same value during a turn, the widget retains that value until a newer one is available; it never interpolates consumption. Codex quota is distinct from ordinary ChatGPT chat usage. The official protocol documents account/rateLimits/read and account/rateLimits/updated; it does not guarantee an account percentage update for each streamed token. See [Codex App Server](https://developers.openai.com/codex/app-server/).


</details>
