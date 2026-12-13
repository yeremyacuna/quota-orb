# Development tools


```mermaid
flowchart LR
  Tools[Development tools] --> Checks[Secret scan and Electron doctor]
  Tools --> Assets[Generate icons and provider logos]
  Tools --> Screens[Capture synthetic previews]
  Assets --> Runtime[Bundled resources]
  Screens --> Docs[Documentation images]
```

These scripts support development, checks and documentation. The packaged application ships src and assets; it does not execute tools while displaying quota.

<div align="center">

| Script | Input and result | If removed |
|:---:|:---:|:---:|
| check-secrets.js | Scans repository files and Git history for sensitive filenames and credential-like patterns. Reports locations and categories, not actual credentials. It does not query or attack provider APIs. | The npm security check and workflows that call it fail. Pattern matching cannot prove the absence of every secret. |
| electron-doctor.js | Checks Electron's executable and path.txt under node_modules for the host OS; reports success or recovery instructions. It does not build Windows/macOS/Linux installers or generate modules. | The doctor's npm command and postinstall check fail. Installed applications already contain their runtime. |
| generate-provider-logos.js | Reads bundled vector paths and Simple Icons; serializes shared SVG markup into src/ui/shared/logos.js. | Existing generated logos still work, but regeneration and its reproducibility test fail. |
| make-icon.js | Calculates RGBA pixels from ring geometry, compresses them and constructs PNG chunks with CRC checksums. Produces native-size Windows ICO representations, a 1024-pixel application PNG, tray PNGs and an ICNS wrapper. It does not read provider logos. | Existing app assets still work, but icon regeneration and tests importing its helpers fail. |
| capture-previews.cjs | Starts a synthetic local fixture and a headless browser to capture UI previews under docs/images/current. No provider adapters or real account data are loaded. | The installed app still works; preview regeneration is unavailable. |

</div>

The capture script belongs in tools because it is an executable producer of documentation assets. Its output belongs in docs. Documentation directories can legitimately contain helper scripts, so its old location was a choice, not a JavaScript rule. The moved script resolves the repository as the parent of tools. Run node tools/capture-previews.cjs; .cjs explicitly selects CommonJS.

make-icon.js starts with geometry, not an existing PNG:

```mermaid
flowchart LR
  Geometry[Ring distance and angle] --> RGBA[Four bytes per pixel: RGBA]
  RGBA --> Compression[zlib compression]
  Compression --> PNG[PNG header, pixels and CRC chunks]
  PNG --> Files[tray.png and app.png]
  PNG --> ICO[Windows ICO with native sizes]
  PNG --> ICNS[1024-pixel PNG inside app.icns]
```

Changing the application icon is independent from provider logo selection. See [logo variants](logo-variants.md) and the [contribution conventions](../development/code-style.md).
