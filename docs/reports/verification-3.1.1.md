# Verification: 3.1.1

## Delivered

- Centered the complete compact-widget content with symmetric room for decorative effects; added 8 logical pixels of native window height rather than shifting content outside the window.
- Bounded the energy halo. Football now displays a moving ball instead of a question mark. Fixed a CSS specificity conflict that hid symbol decorations.
- Added dragon aura, anime spark, racing and a custom-symbol effect. Duration and intensity are adjustable. Effects use original CSS and emoji rather than licensed character images.
- Added seconds to hover-detail countdowns. Only a local clock changes; no extra provider requests or quota observations are created.
- Added profile symbols and saved a real local example, Turbo con simbolo, with the lightning-bolt symbol. Existing profiles and active appearance were preserved.
- Aligned provider switches with provider logos/names at wide and narrow layouts.
- Added the creator's Ko-fi page under Help and updates > Information. Payment configuration remains pending and the UI explains this.

## Checks

- All 100 unit tests passed, including settings bounds, profile-symbol persistence and per-second reset formatting.
- The Electron field harness passed at widths 480, 640, 840, 1100 and 1500 without overflow or renderer errors.
- Native assertions checked all new effects, the football/custom glyph, duration, reduced motion, switch alignment and compact-widget centering. Hover detail changed from 3 h 0 min 0 s to 2 h 59 min 59 s during the live timer check.
- The isolated native queue/export test passed with two simulated executions and zero model turns.
- Windows installer exited successfully. The installed 3.1.1 main process, provider executor, settings, dashboard, widget and effects matched the source. Validated settings matched the pre-install snapshot before the intentional example-profile addition.
- Computer Use confirmed installed version 3.1.1, the moving football decoration, aligned provider identities, saved profile symbol and visible Ko-fi section. Automated screenshot capture stayed disabled; live native screenshots were inspected.

## Real review limitation

Two small, explicitly authorized real queue requests ran against a public synthetic example file. The CLI returned a response and the queue saved it, then paused. Both responses reported that file-read authorization failed. Changing the review working directory from a temporary output directory to the chosen review folder did not resolve that environment restriction. Read-only sandboxing was retained; no permission or security protection was weakened. No further paid retries were attempted.

The queue transport, response persistence and pause behavior were observed with the real CLI. A successful file-content review remains unverified. A terminal completed status records receipt of the model response; users should read that response to assess whether the requested analysis succeeded. The model's inability to access a file is not a clean review result.

The local Markdown response report is retained in .local/real-review-3.1.1.md. It is excluded from the public repository because reports can contain personal paths and review requests.

No new GitHub Release was published in this pass; source changes and the locally installed application are distinct from public release assets.
