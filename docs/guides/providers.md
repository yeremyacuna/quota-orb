# Providers

Implementation inventory reviewed on December 8, 2026, for source version 1.3.0. Historical external research was recorded on October 10, 2026; this pass did not revalidate every provider's current public API or terms. Manual means Quota Orb has no live quota adapter for that provider, not that no API could ever exist.

| Provider | Implementation | Source and limitation |
|---|---|---|
| Codex | Official CLI with local fallback | First calls the official app-server `account/rateLimits/read` using the installed Codex login. No model turn is started and no credentials are manually read. If unavailable, reads bounded JSONL tails under `CODEX_HOME/sessions` or `~/.codex/sessions`. Selects 300-minute and 10,080-minute windows. Observed JSONL fields are not a stable public API. |
| Claude | Experimental | Reads official CLI OAuth state and calls `api.anthropic.com/api/oauth/usage`. Supports modern `seven_day.utilization` and a legacy weekly shape. The endpoint is undocumented; account-specific legacy semantics remain unverified. |
| OpenRouter | Experimental | Calls `openrouter.ai/api/v1/credits` with an encrypted management key. Displays remaining credits as a percentage of returned total credits, without a reset time. It is not a weekly allowance. |
| Gemini | Connection detection/manual | Checks CLI availability and non-secret configuration or presence of relevant environment variables. This is a configuration signal, not proof that a remote login is valid. Does not reuse Gemini OAuth credentials or fetch quota; directs the user to `/stats model` in the CLI. |
| Grok / xAI | Manual | Registry entry and guidance only. No live quota request. |
| OpenCode | Manual | Registry entry and guidance only. No live quota request. |
| DeepSeek | Manual | Registry entry and guidance only. No live quota request. |
| Mistral | Manual | Registry entry and guidance only. No live quota request. |

## Data and privacy

Only enabled live adapters are queried. Codex does not make a network request. Claude delegates credential renewal to the official CLI, with a ten-minute attempt cooldown; a Haiku request can consume tokens. Renewal defaults to disabled for new profiles; existing saved preferences are preserved and can be changed in Dashboard.

OpenRouter keys are accepted through Dashboard, validated in IPC, encrypted by `safeStorage`, and removable through Forget. Stored keys are not returned to the renderer. No real account or credential was used during this documentation pass.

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
