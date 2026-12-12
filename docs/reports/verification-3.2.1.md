# Verification: provider logo choices 3.2.1

December 12, 2026 (America/Lima). Verified in the original Windows laptop checkout.

## Changes

- Added local visual choices for Claude (Claude, Claude Code, Anthropic) and Antigravity (Gemini, Google Antigravity, Google). Kept the existing OpenAI mark for Codex and all prior defaults.
- Added the selector under Customize with equal 24-pixel SVG drawing boxes and a responsive button grid. The shared helper applies the same choice throughout the dashboard, preview, widget, details and quick panel.
- Added provider-scoped validation. A logo choice cannot activate a provider, change authentication or switch its quota window. Unknown variants and remote URLs fall back to the existing default.
- Escaped logo accessible labels and kept SVG markup bundled locally. Included the Boxicons Core source SVG and MIT notice in the packaged src tree.
- Recorded gradual Allman formatting in the local maintenance agreement and public code-style guide. Preserved existing comments and user spacing; no repository-wide formatter was run.
- Kept the user's capture-previews.cjs move to tools and updated the current regeneration command. The moved script already resolves its repository root correctly.
- Explained the five tools and the distinction between generated application assets and development scripts.

## Checks

All 113 unit tests passed, including variant allowlists, preserved defaults/provider configuration, safe labels and generator/runtime reproducibility. The native Electron dashboard test passed with simulated data and no real model calls. Its new checks select Antigravity through the UI, verify persistence to settings.json and the actual widget path, select Claude Code without enabling Claude, and preserve the Antigravity weekly window. Existing checks cover settings, color pickers, independent colors, activation guards, countdowns and responsive layouts at 480, 640, 840, 1100 and 1500 pixels.

The initial test update exposed a missing file-read stub in the generator test and a duplicate variable in the desktop harness; both were corrected before the passing final runs. The package-lock consistency test also caught an overly broad version replacement; the unrelated dependency version was restored. Final version edits affect only application metadata.

npm run doctor passed and capture-previews.cjs passed syntax checking. The capture script was not run to replace the documentation image gallery, so this report does not claim regenerated previews. macOS/Linux packaging and visual rendering were not tested here. The secret check passed; local logs record its final count.

SHA-256 comparisons confirmed check-secrets.js, electron-doctor.js, make-icon.js and the moved capture-previews.cjs are byte-for-byte unchanged from the beginning of this task. Only generate-provider-logos.js needed feature changes; its user comments and naming were retained. make-icon.js learning edits remain separate from this feature commit.

## Relevant files

- Generator and relocation: tools/generate-provider-logos.js, tools/capture-previews.cjs, removed historical docs/development/capture-previews.cjs location, docs/images/catalog.md.
- Validation and local marks: src/settings.js, src/logo-variants.json, src/ui/shared/logos.js, src/ui/shared/antigravity-boxicons.svg, src/ui/shared/BOXICONS-LICENSE.txt.
- UI consumers: src/ui/dashboard/app.js, src/ui/dashboard/style.css, src/ui/widget/app.js, src/ui/flyout/app.js.
- Checks: test/logo-variants.test.js, test/provider-logo-generator.test.js, test/dashboard-fields.cjs.
- Guides: docs/README.md, docs/guides/tools.md, docs/guides/logo-variants.md, docs/development/code-style.md, this report.
- Application version only: package.json and the application entries in package-lock.json.

The Windows 3.2.1 installer completed with exit code 0. Nine installed source/asset files matched the checkout, including the bundled MIT notice. Validated user settings matched the pre-install backup. The installed Customize page was inspected visually with all six variant buttons visible and aligned; previous default selections were preserved. The app was left open on that page.
