# Tests

These tests let contributors and CI check changes with controlled fixtures. Test profiles, captures and generated reports stay under ignored `.local/` or `output/` directories.

## Start with the unit suite

```powershell
npm test
node --test test/unit/core/launch.test.js
node --test test/unit/workspace/ai-files.test.js
```

`npm test` discovers the `*.test.js` files through the package script. Node reports the cases that passed or failed and exits with a nonzero code when a check fails. Providers, processes, downloads and screens are replaced with controlled fixtures where relevant; the tests do not require signing into your account.

## Native interface checks

| Command | Script | Scope |
|:---:|:---:|:---:|
| `npm run test:desktop` | `dashboard-fields.cjs` | Settings, controls, provider readiness, appearance, details and window geometry. |
| `npm run test:queue-desktop` | `ai-space-desktop.cjs` | The current AI Space flow, consent, simulated clients, safe files, context and layout. |
| `npm run test:responsive` | `dashboard-responsive.cjs` | Page/width combinations, keyboard navigation and overflow. |

These scripts open Electron windows and use disposable profiles. They are validated on Windows; mocked platform tests and CI packaging do not prove physical desktop behavior on another OS. Never point a test profile at installed application data or replace a fake executor with a paid client as part of an ordinary check.

## Test groups

| Directory | Responsibility |
|:---:|:---:|
| `unit/core/` | Accuracy, formatting, launch, metrics, notifications, robustness and settings. |
| `unit/providers/` | Provider parsing, authentication readiness, caching and observation changes. |
| `unit/workspace/` | Text sharing, processes, quota gates, task lifecycle and Markdown reports. |
| `unit/ui/` | Branding, window layout, appearance and provider drawings. |
| `unit/distribution/` | Packaging, updates, Electron checks and icon/logo generators. |
| `desktop/` | Native Electron integration with isolated profiles and synthetic data. |

The three native scripts in the command table above live under `desktop/`. The unit glob in `package.json` covers every `unit/*/*.test.js` file. Do not add a deeper directory without also updating discovery.

Keep distinct regression cases even when their setup looks similar. Change an expectation only after understanding the intended behavior. See the [development guide](../docs/guides/development.md) and [code style](../docs/development/code-style.md).
