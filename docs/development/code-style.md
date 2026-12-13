# Contributing code

<p align="center"><img src="../images/current/stack/javascript.svg" alt="javascript" /> <img src="../images/current/stack/nodejs.svg" alt="nodejs" /> <img src="../images/current/stack/electron.svg" alt="electron" /> <img src="../images/current/stack/git.svg" alt="git" /></p>

Use the surrounding code as the starting point for a focused contribution. The conventions below keep reviews readable and make behavior changes easier to verify.

## Before opening a pull request

```mermaid
flowchart LR
  Reproduce[Reproduce with a fixture] --> Patch[Make a focused change]
  Patch --> Check[Run tests and secret check]
  Check --> Review[Document and open a pull request]
```

Include reproduction steps, relevant test results and updated guidance. Add native checks and a synthetic screenshot when the interface changes; avoid unrelated formatting or dependency upgrades.

## Repository conventions

- Use two spaces for indentation and Allman braces for JavaScript blocks.
- Prefer descriptive names, separate statements and blank lines between logical steps.
- Keep comments that explain constraints or non-obvious decisions. Update them when the behavior changes.
- Validate incoming data at process and provider boundaries; keep unknown quota distinct from zero.
- Keep generated files reproducible. When changing the resource format, update its generator and regression checks together.

```js
function remainingQuota(usedPercent)
{
  if (!Number.isFinite(usedPercent))
  {
    return null;
  }

  return Math.max(0, Math.min(100, 100 - usedPercent));
}
```

## Choose the relevant check

<div align="center">

| Change | Start here |
|:---:|:---:|
| Provider parsing or readiness | test/unit/providers and test/unit/core |
| File access or AI execution | test/unit/workspace |
| Placement or appearance | test/unit/ui and test/desktop |
| Packaging, updates or icons | test/unit/distribution |

</div>

For setup and commands, see [development](../guides/development.md). For architecture and trust boundaries, see [architecture](architecture.md) and [privacy](../guides/privacy-and-security.md).
