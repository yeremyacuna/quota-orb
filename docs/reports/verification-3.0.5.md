# Verification: 3.0.5

- 92 unit tests passed, including unverified provider membership, failed rechecks, preserved tracking preferences and continuous session-file activity.
- The Electron field check passed with synthetic data. It covers disabled-provider connection checks, rejected Claude additions, appearance at 480/640/1100/1500 pixels, navigation, settings, and queue permission boundaries. Screenshot capture was explicitly disabled because Electron capturePage returned UnknownVizError in this session; this run is functional evidence, not a new screenshot gallery.
- A real read-only official Codex account probe returned ready. No model turn or token-consuming Claude renewal was started by this verification.
- Secret scanning passed before commit. Provider logos use a separate centered README table column; the rest of the approved README layout is retained.
- The developer's package spacing and electron-doctor study comments are preserved. The dependency lock retains the original registry dependency versions; only the application version is advanced.

## Limits

The prior installed settings already recorded Codex as disabled before the 3.0.4 installation. No audit trail identifies the earlier action, so a logout or backend outage cannot be asserted as its cause.

Activity-triggered account reads are limited to one attempt per five seconds, with normal idle caching and failure backoff. Session metadata does not prove a model is currently generating, and the provider may publish no intermediate percentage. The widget must retain the last actual value in that case. This pass did not run a controlled token-consuming conversation to demonstrate a percentage changing mid-response.
