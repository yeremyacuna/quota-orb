# Privacy and security

Quota Orb separates account observations, local preferences and explicitly authorized model requests. This guide describes the current boundaries and how to report a problem.

## Data flow

```mermaid
flowchart LR
  Official["Official provider tools / APIs"] --> Main["Main process: validate observations"]
  Main --> UI["Sandboxed widget, dashboard and tray"]
  UI --> IPC["Validated IPC requests"]
  IPC --> Main
  Main --> Local["Local preferences and history"]
  Key["Optional provider key"] --> Vault["OS-encrypted secret storage"]
  Vault --> Main
```

## What is stored or sent

| Feature | Boundary |
|---|---|
| Codex quota | Official CLI account query without a model turn, or separately selected local quota metadata. No manual credential inspection. |
| Antigravity quota | Official CLI usage query; ordinary refresh does not send a prompt. |
| Claude quota | Token used only for Anthropic's HTTPS usage endpoint. Stored credentials are not returned to the interface or directly rewritten by Quota Orb. Optional official CLI renewal can consume tokens and update the CLI's own credentials. |
| OpenRouter | A configured management key is encrypted with Electron safeStorage and used only for its provider API. Saving fails if OS encryption is unavailable. |
| Preferences | Validated settings stored locally; exported preferences exclude secrets, activation, executable paths, startup/shortcut permissions and Claude renewal permissions. |
| History | Local timestamps and observed percentages; no conversation text. |
| Review queue | Selected files and prompts may be sent to OpenAI and consume quota. Prompts, paths and results remain as unencrypted local text in userData/jobs.json until removed. |

Optional keys pass through the dashboard when entered. After storage, decrypted saved keys are not returned to the renderer. Credentials are excluded from logs and diagnostics.

## Review authorization

```mermaid
flowchart LR
  Select["Choose files and request"] --> Confirm["Native confirmation for review or fixed batch"]
  Confirm --> Gate["Fresh official quota check"]
  Gate --> Review["Isolated read-only review"]
  Review --> Result["Saved result; queue pauses"]
```

Startup clears approvals. Reviews use ephemeral sessions, an isolated working directory and ignored user configuration, without sandbox or hook-trust bypasses. Time/output limits and cancellation apply to the owned process. A quota threshold does not cap a running review, and cancellation cannot reverse quota already consumed. Delete saved results when no longer needed. See the [review queue guide](review-queue.md).

## Interface and network boundaries

- Renderers are sandboxed, isolated from Node.js, and cannot navigate freely, open new windows or obtain browser permissions.
- IPC validates the sender, action, provider ID, types and ranges.
- The local server binds to 127.0.0.1, validates Host, Origin, method and route, and uses a restrictive Content Security Policy.
- HTTP responses expose non-sensitive observations, not settings or credentials.
- Provider requests use the corresponding HTTPS domains. Secret scanning and CodeQL complement tests; none guarantees complete security.

## Updates

The in-app updater currently supports Windows x64. It accepts only the official repository, validated HTTPS redirects, expected asset names, bounded sizes and verified SHA-256 digests. It verifies the file again before opening it. Windows Internet-zone protection remains intact; the app does not elevate or unblock the installer. Download and installer opening require user actions, and automatic checks can be disabled.

A checksum verifies integrity against a release; it is not a publisher signature. macOS/Linux build artifacts are experimental and are not handled by this updater. Keep the operating system, Electron and official provider tools updated.

## Maintenance and private reports

Security fixes target the latest published release and main. Older versions may not receive fixes.

[Report a vulnerability privately on GitHub](https://github.com/yeremyacuna/quota-orb/security/advisories/new). Include the affected version, operating system, reproduction steps and impact. Exclude actual tokens, credentials and private account data. The initial-response target is seven days, not a guaranteed service level. Do not disclose suspected vulnerabilities in public issues.
