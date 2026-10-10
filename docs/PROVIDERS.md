# Provider research

Research date: October 10, 2026. Only primary provider documentation was used. A documented consumption value is not treated as a remaining quota unless the provider also supplies a meaningful maximum or allowance.

| Provider | Classification | Evidence and decision | Network domain when enabled |
|---|---|---|---|
| Codex | Supported | Locally observed five-hour and weekly `rate_limits` snapshots. The JSONL shape is not a public API, so parsing remains defensive. | None |
| Claude | Experimental | Claude Code officially supports account authentication, while `/api/oauth/usage` is undocumented. The adapter stays isolated and optional. | `api.anthropic.com` |
| OpenRouter | Experimental | The [credits API](https://openrouter.ai/docs/api/api-reference/credits/get-credits) returns total credits and total usage for a management key. Quota Orb labels the result `credits`, without a reset time. | `openrouter.ai` |
| Grok / xAI | Manual | xAI documents [team billing usage](https://docs.x.ai/developers/rest-api-reference/management/billing) through a separate management API and per-response costs, but not a personal remaining weekly allowance. | None |
| OpenCode | Manual | OpenCode documents [plan limits](https://docs.opencode.ai/docs/go/) and says current usage is tracked in its console. No supported usage endpoint was found. | None |
| Gemini | Connected/manual | Quota Orb detects the official Gemini CLI authentication method without reading credentials. Google documents `/stats model` as the supported quota view and explicitly prohibits third-party reuse of Gemini CLI OAuth, so no percentage is synthesized. See [authentication](https://github.com/google-gemini/gemini-cli/blob/main/docs/get-started/authentication.mdx) and [quotas](https://github.com/google-gemini/gemini-cli/blob/main/docs/resources/quota-and-pricing.md). | None |
| DeepSeek | Manual | The documented [balance API](https://api-docs.deepseek.com/api/get-user-balance/) returns available currency balance, but no configured maximum or reset window. | None |
| Mistral | Manual | The [Admin usage API](https://docs.mistral.ai/admin/admin-api/usage-metrics) returns organization consumption and costs, not a personal remaining quota. | None |

OpenRouter is the only additional live adapter in 1.1. Its management key is accepted only from Dashboard, length-checked in IPC, encrypted using Electron `safeStorage`, never returned to a renderer, and removable with the Forget action.
