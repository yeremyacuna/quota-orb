# Tests

Keep tests in the repository so contributors and CI can check changes with the same fixtures. Test profiles, captures and reports are local outputs under `.local/`; personal learning PDFs belong under ignored `output/`.

## Start with the unit suite

```powershell
npm test
node --test test/launch.test.js
node --test test/ai-files.test.js
```

`npm test` discovers the `*.test.js` files through the package script. Node reports the cases that passed or failed and exits with a nonzero code when a check fails. Providers, processes, downloads and screens are replaced with controlled fixtures where relevant; the tests do not require signing into your account.

## Native interface checks

| Command | Script | Scope |
|:---:|:---:|:---:|
| `npm run test:desktop` | `dashboard-fields.cjs` | Settings, controls, provider readiness, appearance, details and window geometry. |
| `npm run test:queue-desktop` | `ai-space-desktop.cjs` | The current AI Space flow, consent, simulated clients, safe files, context and layout. |
| `npm run test:responsive` | `dashboard-responsive.cjs` | Page/width combinations, keyboard navigation and overflow. |

These scripts open Electron windows and use disposable profiles. They are validated on Windows; mocked platform tests and CI packaging do not prove physical desktop behavior on another OS. Never point a test profile at installed application data or replace a fake executor with a paid client as part of an ordinary check.

## Study order

1. `launch`, `format`, `metrics` and `settings`: small inputs and explicit expectations.
2. Provider readers, activation and accuracy: parsing, state and freshness boundaries.
3. Window layout, personalization and alerts: geometry and user preferences.
4. AI files, runner, queue and workspace: permissions, process simulation and lifecycle.
5. Updates, packaging and generators: integrity and distribution boundaries.
6. Native desktop scripts: integration of the interface and main-process checks.

Keep distinct regression cases even when their setup looks similar. Change an expectation only after understanding the intended behavior. See the [development guide](../docs/guides/development.md) and [code style](../docs/development/code-style.md).
