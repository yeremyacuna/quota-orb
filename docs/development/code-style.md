# Code style for guided learning


```mermaid
flowchart LR
  Read[Understand the existing block] --> Edit[Focused readable edit]
  Edit --> Preserve[Preserve comments and behavior]
  Preserve --> Check[Run relevant checks]
```

Use this style for newly written or deliberately edited JavaScript blocks. Existing files are converted gradually as they are studied; do not run a repository-wide formatter.

- Put function and control-flow opening braces on a separate line (Allman style). Closing braces align with the start of their block; they are not centered on the page.
- Indent nested statements by two spaces. Keep readable blank lines between logical steps.
- Preserve the user's explanatory comments, grouping and intentional spacing. Do not replace them with compressed expressions.
- Prefer descriptive names and separate statements. Explain a non-obvious decision with a short comment.
- Keep reviewed tools stable. Edit a tool only when a requested feature needs it; preserve unrelated learning edits.
- Formatting changes must preserve behavior. Test intentional behavior changes separately.
- JSON remains valid JSON, without comments. Preserve the user's grouping in package manifests.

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
