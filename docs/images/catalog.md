# 🖼️ Image catalog

These images were captured from the checked-in Electron UI in an isolated demonstration profile. Quota values and client capabilities are synthetic. No real model task, account login, credential renewal or personal project was used.

The files live under `current/`; provider SVG marks live under `current/providers/`. Screenshots illustrate features, not verified provider connectivity or physical macOS/Linux behavior.

<div align="center">

| Preview | What it illustrates |
|:---:|:---:|
| [Overview and synthetic quota cards](current/dashboard-providers.png) | Overview and synthetic quota cards |
| [Connections and installation guidance](current/dashboard-setup.png) | Connections and installation guidance |
| [Expanded provider logo selection](current/dashboard-logos.png) | Expanded provider logo selection |
| [Colors, preview and appearance settings](current/dashboard-appearance.png) | Colors, preview and appearance settings |
| [Refresh, placement and application behavior](current/dashboard-behavior.png) | Refresh, placement and application behavior |
| [AI Space task composition and empty synthetic task history](current/dashboard-jobs.png) | AI Space task composition and empty synthetic task history |
| [Explicit text-sharing and file-creation permissions](current/dashboard-permissions.png) | Explicit text-sharing and file-creation permissions |
| [Time and quota controls](current/dashboard-limits.png) | Time and quota controls |
| [Information and project support](current/dashboard-about.png) | Information and project support |
| [Connections in a narrow native window](current/dashboard-narrow.png) | Connections in a narrow native window |
| [Compact widget with fictitious observations](current/widget.png) | Compact widget with fictitious observations |
| [Separate quota-details window](current/widget-details.png) | Separate quota-details window |

</div>

## Browse the features

### Expanded provider logo selection

<p align="center"><img src="current/dashboard-logos.png" alt="Expanded provider logo selection; synthetic preview" width="900" /></p>

### AI Space task composition and empty synthetic task history

<p align="center"><img src="current/dashboard-jobs.png" alt="AI Space task composition and empty synthetic task history; synthetic preview" width="900" /></p>

### Time and quota controls

<p align="center"><img src="current/dashboard-limits.png" alt="Time and quota controls; synthetic preview" width="900" /></p>

### Separate quota-details window

<p align="center"><img src="current/widget-details.png" alt="Separate quota-details window; synthetic preview" width="900" /></p>

## Capture boundaries

Native capture confirms the demonstrated renderer can draw in Electron. It does not establish tray integration, startup registration, physical monitor changes, publisher trust or live provider compatibility. Hover details are a separate native window. Hidden account data and personal task records are excluded.

The reviewed `tools/capture-previews.cjs` remains a browser-based fixture generator. Browser captures and these native previews have different scope; refreshing one must not silently relabel the other as native evidence.

## Provider drawings

These are the bundled visual options, not separate quota integrations. The picker remains in Connections.

<div align="center">

| Provider | Available drawings |
|:---:|:---:|
| codex | <img src="current/providers/codex.svg" width="30" height="30" alt="OpenAI" /> OpenAI |
| claude | <img src="current/providers/claude.svg" width="30" height="30" alt="Claude" /> Claude · <img src="current/providers/claudecode.svg" width="30" height="30" alt="Claude Code" /> Claude Code · <img src="current/providers/anthropic.svg" width="30" height="30" alt="Anthropic" /> Anthropic |
| antigravity | <img src="current/providers/gemini.svg" width="30" height="30" alt="Gemini" /> Gemini · <img src="current/providers/antigravity.svg" width="30" height="30" alt="Google Antigravity" /> Google Antigravity · <img src="current/providers/google.svg" width="30" height="30" alt="Google" /> Google |

</div>

Stack badges under `current/stack/` use the installed Simple Icons drawings. Provider marks are bundled from the same sources as the application; see [logo variants](../guides/logo-variants.md) for the third-party notice and trademark boundaries.
