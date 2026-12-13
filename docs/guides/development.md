# Development and packaging

<p align="center"><img src="../images/current/stack/javascript.svg" alt="javascript" /> <img src="../images/current/stack/nodejs.svg" alt="nodejs" /> <img src="../images/current/stack/electron.svg" alt="electron" /> <img src="../images/current/stack/git.svg" alt="git" /></p>


```mermaid
flowchart LR
  Checkout[Repository checkout] --> Install[npm ci]
  Install --> Check[Doctor, tests and secret scan]
  Check --> Run[npm start]
  Check --> Package[Build on matching host OS]
  Package --> Review[Review installer and checksum]
```

Use Node.js 22 LTS. End users install a release and do not need Node.js, Git or npm.

```powershell
npm ci
npm run doctor
npm start
```

package.json describes the project, entry point, scripts, dependency ranges and electron-builder configuration. npm init can create a starting manifest; the project-specific fields are maintained by hand. npm generates package-lock.json to record resolved dependency versions and integrity information. npm ci uses that lockfile. JSON permits blank lines; key order does not establish execution order.

## Electron in this project

Electron combines Chromium for HTML/CSS/JavaScript views with Node.js and native desktop APIs. src/main.js owns application lifecycle, windows and services. Each open interface has a renderer; src/preload.js exposes a narrow IPC bridge instead of giving the view unrestricted Node.js access.

electron-builder packages that runtime and the application files into distributable formats. It is responsible for installer options such as shortcuts and icons; it is not the provider quota reader. The installed program includes Electron, so an end user does not install npm separately.

tools/ contains development-time checks and resource generators. The manifest invokes the doctor during dependency installation and exposes the secret checker as a command. The packaged widget uses the resulting resources, not the generator scripts. Deleting a generator leaves existing resources in place but removes the regeneration workflow; deleting a verifier breaks commands or CI steps that call it.

## Checks

<div align="center">

| Command | Purpose |
|:---:|:---:|
| npm test | Unit and regression checks with synthetic fixtures. |
| npm run security:check | Pattern-based file and Git-history secret check. |
| npm run test:desktop | Native dashboard fields and color/layout checks on Windows. |
| npm run test:responsive | Six dashboard pages at seven widths, using an isolated profile. |
| npm run test:queue-desktop | AI Space permissions, simulated clients, proposed files, context and responsive control geometry; no real model turn. |

</div>

The three native desktop scripts are Windows-tested development checks. They do not establish macOS/Linux UI compatibility. CodeQL statically analyzes the source for potential security issues; it does not execute or validate all application behavior.

## Package targets

<div align="center">

| Build host | Command | Output | Status |
|:---:|:---:|:---:|:---:|
| Windows x64 | npm run dist:win | NSIS .exe | Established release target. |
| macOS | npm run dist:mac | .dmg and .zip for the host architecture | Experimental build; no Apple notarization or physical Mac validation claimed. |
| Linux x64 | npm run dist:linux | .AppImage and .deb | Experimental build; desktop integration is not physically validated. |

</div>

Build each target on its matching OS. The packages workflow compiles these targets independently and uploads artifacts to its GitHub Actions run; it does not publish a release or install on a user's machine. Run it manually or let relevant main-branch changes trigger it. Review the actual run results before claiming a format was built successfully.

The existing tagged release workflow still publishes the Windows installer and its checksum. The current in-app updater accepts Windows x64 assets only; the new formats do not imply cross-platform automatic updates. Signing/notarization and physical UI testing are separate work. No credentials or signing keys are added to the repository.

## Files and icons

Only src/, assets/ and runtime package.json are included by the packaging allowlist. Documentation, tests, tools, credentials and local state are excluded. Electron itself is bundled by the packager.

- app.png and tray.png keep the existing Windows/UI drawing.
- app.ico remains the external Windows shell/installer resource.
- app.icns adds a high-resolution macOS representation from the same existing drawing algorithm.

make-icon.js generates the PNGs and macOS resource when run directly; importing its pure helpers does not write files. It also regenerates the multi-size Windows ICO and high-DPI tray representations. Keep all icon resources consistent if intentionally changing the artwork.

<details>
<summary>Troubleshoot an incomplete Electron installation</summary>

## Troubleshooting

The doctor checks path.txt and the platform's executable, including Electron.app/Contents/MacOS/Electron on macOS. It checks file presence, not the integrity of the full download. For an interrupted installation, use the supported Node version, inspect the platform's Electron cache and reinstall dependencies. On Windows, the cache commonly lives at %LOCALAPPDATA%/electron/Cache. If needed, run node node_modules/electron/install.js.

See [configuration](configuration.md), [provider boundaries](providers.md), [privacy](privacy-and-security.md) and [architecture](../development/architecture.md) for details that are intentionally kept out of the root README.


</details>

## Download boundaries

Published application downloads include Windows x64, Linux x64 and macOS Apple Silicon packages. macOS packages are not Apple-notarized. Native desktop behavior outside Windows still requires physical validation. The Windows updater does not install Linux or macOS packages.
