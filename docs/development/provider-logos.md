# 📱Provider logo generator, step by step


```mermaid
flowchart LR
  Paths[Bundled SVG drawing paths] --> Serialize[Wrap each path as SVG markup]
  Serialize --> Source[Generate logos.js]
  Source --> Runtime[QuotaLogos.svg]
  Runtime --> UI[Provider identity in the interface]
```

All entries in `providerPaths` are SVG drawing instructions stored as strings. They are not filesystem paths or subdirectories. `M`, `L`, `C` and similar SVG commands describe geometry.

<div align="center">

| Name | What it contains | When used |
|:---:|:---:|:---:|
| Local OpenAI path | The knot drawing, stored directly in this tool | Generation |
| `icons.siClaude.path` and similar entries | Drawing strings supplied by `simple-icons` | Generation |
| `providerPaths` | Provider identifier → drawing string | Generation |
| `serialized` | Provider identifier → `<path fill="currentColor" d="..."/>` | Generation |
| `output` | The complete JavaScript source text to write | Generation |
| `outputFile` | The filesystem destination: `src/ui/shared/logos.js` | Generation |
| `fs.writeFileSync(outputFile, output)` | Writes that text to disk, replacing the generated file | Generation |
| `QuotaLogos.svg(id, label)` | Wraps the saved path in an SVG element with its viewBox and accessible label | Application runtime |

</div>


The installed Simple Icons catalog includes `siClaude`, `siClaudecode`, `siOpenrouter` and `siOpenaigym`. OpenAI Gym is a separate brand from the ChatGPT knot. It does not export `siOpenai`, `siChatgpt` or `siCodex` in this checkout. The local knot path fills that gap; every provider then follows the same serialization loop.

`openaiPath` is a clear name for the local drawing string. Renaming a variable requires updating its reference in `providerPaths` too. The tool does not contact providers, query quotas or run models. Running it writes a shared source file that is later packaged with the app.
