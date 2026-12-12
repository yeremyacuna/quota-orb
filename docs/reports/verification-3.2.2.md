# Verification: connections, support and AI Space 3.2.2

December 12, 2026 (America/Lima), original Windows laptop.

## Changes

Provider logo choices moved from Customize to Connections. The picker follows the selected Codex, Claude or Antigravity provider and opens from its current logo summary. The selected mark and independent logo color remain visible. Codex explains that it currently has one bundled drawing. Choosing another mark does not activate a provider or change authentication or quota windows. Existing choices are preserved.

The support button now includes the installed Simple Icons Ko-fi drawing as local SVG. Its existing external destination and payment-configuration notice remain unchanged.

AI Space now stacks its introductory badge below the explanation on narrow layouts. The local-history notice has its own bordered block with 24-pixel top spacing and 20-pixel separation from the composer. Introductory text, task statuses, disclosure controls and answer blocks have explicit line heights and gaps.

## Evidence

All 113 unit tests passed. The native dashboard test verifies that logo controls are absent from Customize, follow provider selection in Connections, persist to settings and update the widget without activating Claude; it also checks that the Ko-fi button contains a bundled SVG. Its existing responsive/settings checks remain part of this pass.

The isolated AI Space test passed with zero real model turns, two fake executions and three confirmation stubs. At 420, 640, 900, 1280 and 1600 pixels it verifies no horizontal overflow, a minimum 16-pixel gap between the history notice and composer, readable note line height and a badge that remains within its heading. It also verifies task review/generation, actual safe file creation, recent context, model selection, localization and trusted IPC.

No new paid provider request was needed. The existing real-client checks remain documented in verification-3.2.0.md. macOS/Linux rendering and installers were not tested here. Local test logs are stored under ignored .local/.

## Files

src/ui/dashboard/app.js, index.html, style.css, ai-space.js and ai-space.css; tools/generate-provider-logos.js and generated src/ui/shared/logos.js; test/dashboard-fields.cjs and test/ai-space-desktop.cjs; package.json and application version entries in package-lock.json; docs/README.md, docs/guides/logo-variants.md and this report.

The user's make-icon.js learning edits remain untouched and separate from this feature.

The Windows 3.2.2 installer exited with code 0. All six changed packaged UI files matched source and validated settings matched the backup, including the user's Anthropic and Google Antigravity selections. Installed Connections, the Ko-fi button and AI Space spacing were inspected visually. The app was left open on AI Space; no model task was sent during this pass.
