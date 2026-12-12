# Verification: connection alignment 3.2.3

December 12, 2026 (America/Lima), original Windows laptop.

The provider selector and logo disclosure now fill the same available width as the guide card below. Removed the different 360-pixel and 560-pixel limits. Connection-step buttons use equal two-column cells and a single column at window widths of 480 pixels or less.

The native Electron dashboard test passed with synthetic data and no model calls. New geometry checks cover Codex, Claude and Antigravity, the logo picker both open and closed, and widths of 360, 480, 640, 800, 1100 and 1500 pixels: 36 combinations. Both left and right edges match the guide card within one pixel, all step buttons have equal widths, and no horizontal overflow was observed. Existing dashboard checks also passed with no renderer errors.

Both package/lock consistency tests passed. The secret check passed before this report was added; the final count is available in the ignored local log. No macOS/Linux build or rendering claim is made.

Changed files: src/ui/dashboard/style.css; test/dashboard-fields.cjs; application version metadata in package.json and package-lock.json; docs/README.md and this report. The user's tools/make-icon.js learning edits remain untouched.
