# Provider logo variants

<p align="center"><img src="../images/current/dashboard-logos.png" alt="Provider logo choices in Connections; synthetic demonstration" width="900" /></p>

```mermaid
flowchart LR
  Connect[Connections] --> Choose[Choose provider]
  Choose --> Logo[Expand logo picker]
  Logo --> Store[Save visual choice]
  Store --> Views[Widget and dashboard]
  Account[Account and quota reader remain unchanged] -.-> Views
```

Visual choices live under Connections. Select a provider and expand its current logo to choose a bundled drawing. These controls are no longer under Customize.

<div align="center">

| Tracked provider | Available drawings | Existing default |
|:---:|:---:|:---:|
| Codex | Bundled OpenAI path | OpenAI |
| Claude | Claude, Claude Code, Anthropic | Claude |
| Antigravity | Gemini, Google Antigravity, Google | Gemini |

</div>

A different drawing never changes the quota reader, model, authentication, enabled state or selected window. Claude variants can be previewed while Claude is unconfigured; choosing one does not connect it. All marks are bundled locally and retain independent user-selected logo colors. The same selection appears in the dashboard, preview, widget, quota details and quick panel. Appearance profiles include the chosen variants.

The installed Simple Icons package exports siClaude, siClaudecode, siAnthropic, siGooglegemini and siGoogle. It does not export OpenAI, ChatGPT, Codex or Google Antigravity marks. This describes the installed package, not every historical or future catalog. The existing OpenAI path remains bundled; SVG Viewer is a viewer/editor and matching path data alone does not establish provenance.

The Google Antigravity drawing comes from [Boxicons Core's brand SVG](https://github.com/box-icons/boxicons-core/blob/main/svg/brands/bx-google-antigravity.svg). Its [MIT notice](../../src/ui/shared/BOXICONS-LICENSE.txt) is bundled alongside the drawing and included in the application package. Provider names and marks remain their owners' trademarks. Other variants use the installed Simple Icons package.

The generator in tools/generate-provider-logos.js wraps vector path data into shared SVG markup and writes src/ui/shared/logos.js. It does not contact provider accounts. The selector accepts only bundled variants assigned to each provider; it does not load arbitrary SVG URLs or user code.

See the [bundled drawing gallery](../images/catalog.md#provider-drawings) for every available variant. The documentation assets illustrate the choices; runtime drawings remain owned by the shared application helper.
