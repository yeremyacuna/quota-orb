# ✅ Verification record

This is a concise record for the checked-in application and documentation. It distinguishes automated evidence from platform behavior that still needs physical testing.

## Evidence

<div align="center">

| Check | Scope |
|:---:|:---:|
| Unit suite | All 115 tests passed: synthetic provider parsing, state, settings, windows, file permissions, task execution, updates and resource generation. This includes native-size Windows icon representations and high-resolution PNG checks. |
| Native dashboard | Field persistence, activation guards, provider logos, colors and window layouts in an isolated Windows profile. |
| Native AI Space | Fake clients, native confirmation stubs, bounded sharing, safe generated files, follow-up context and English/Spanish layouts. Zero real model turns. |
| Responsive controls | Time/quota geometry at five widths in English and Spanish; 42 native dashboard route/width checks and keyboard/skip-link checks passed. |
| Documentation previews | Native Electron screenshots using synthetic observations and client availability. |
| Documentation integrity | Relative links, images, centered tables, diagrams and absence of release-numbered guide introductions checked locally. |
| Publication boundaries | Personal output is ignored; docs, tests and tools are excluded from the application packaging allowlist. |

</div>

## How to reproduce

```powershell
npm test
npm run security:check
npm run test:desktop
npm run test:queue-desktop
npm run test:responsive
```

Desktop scripts use their own profiles and synthetic data. They must never be redirected to the installed application's data directory. Do not invoke real Claude renewal or live paid tasks as an ordinary test.

## Limits

CI-built installers are not proof of physical macOS/Linux UI compatibility. Apple notarization, physical mixed-DPI setups, sleep/resume and extended resource monitoring remain separate checks. Quota percentage changes are provider observations, not exact per-task token attribution. Secret scanning cannot recognize every possible secret.

Older reports and screenshots were removed from the public documentation tree after a private local backup. Feature instructions are maintained in the [guides](../README.md), rather than in historical release reports.
