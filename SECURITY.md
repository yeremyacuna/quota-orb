# Security Policy

## Supported versions

Security fixes are applied to the latest published release and the `main` branch. Older releases may no longer receive fixes.

| Version | Supported |
|---|---|
| Latest release | Yes |
| `main` | Yes |
| Older releases | No |

## Reporting a vulnerability

Do not disclose a suspected vulnerability in a public issue. Use GitHub's [private vulnerability reporting form](https://github.com/yeremyacuna/quota-orb/security/advisories/new) instead.

Include the affected version, operating system, reproduction steps, impact, and any proposed mitigation. Do not include real access tokens, credential files, or private account data. The maintainer aims to provide an initial response within seven days; this is a target, not a guaranteed response time.

## Security boundaries

Quota Orb queries Codex account rate limits through the official installed CLI without manually reading credentials or starting model turns, or reads local session quota metadata when that separate source is selected, and sends the Claude OAuth access token only to Anthropic's HTTPS usage endpoint. Quota Orb does not return Claude tokens to the renderer or directly write Claude credential files. Tokens are excluded from application logs and diagnostics. When automatic renewal is enabled, Quota Orb may invoke the official Claude CLI, which can renew credentials and update its own credential storage. That CLI request can consume tokens. Optional provider keys are entered in the Dashboard renderer and passed to the main process for encryption with Electron `safeStorage`. Stored keys are kept separately from settings and are not returned to the renderer. Provider API requests use the corresponding provider's HTTPS domain; saving a key fails if operating-system encryption is unavailable.

The optional Codex review queue is a separate, explicitly authorized execution feature. It can send selected file content and prompts to OpenAI and consume account quota. Each review or fixed batch requires a native confirmation; startup clears all approvals. Reviews use an isolated working directory, read-only sandbox, ephemeral sessions, and ignored user configuration. No sandbox or hook-trust bypass is used. Time/output bounds and cancellation apply to the owned child process; cancellation cannot undo consumed quota. Queue prompts, folder paths and results are stored as unencrypted local text in userData/jobs.json, excluded from preference exports and HTTP responses. Delete saved results when no longer needed.

Preference import/export uses a whitelist and excludes credentials, provider activation, executable paths, jobs, prompts, startup/shortcut permissions and Claude renewal permissions. Import cannot silently enable these permissions.

All renderers are sandboxed and isolated from Node.js. Browser permissions, navigation, and new windows are denied. IPC validates the sender, action, provider ID, types, and ranges. The local HTTP server listens only on `127.0.0.1`, validates Host, Origin, request method, and route, applies a restrictive Content Security Policy, and returns only non-sensitive quota summaries.

Update checks use only the official GitHub repository and validated HTTPS redirects. Installer filenames, sizes, and SHA-256 digests are checked against release metadata (or its checksum asset), and checked again before opening. Windows Internet-zone protection is retained. A checksum establishes integrity against the release; it is not a publisher signature. Installation is never elevated or unblocked by the app. The user must request the installer and handle normal Windows confirmation. Update checks can be disabled in Dashboard.

No software can guarantee complete security. Keep Windows, Electron dependencies, Codex, and the Claude CLI updated, and install Quota Orb only from this repository's official Releases page.
