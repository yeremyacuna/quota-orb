'use strict';

const fs = require('node:fs'); // files package
const path = require('node:path');
const icons = require('simple-icons');

// SVG path data describes shapes; the long openai value above is drawing data.
const siOpenaiPath =
  'M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z';

// Boxicons supplies the Antigravity mark; keep its MIT notice beside the shared SVG.
const antigravitySource = fs.readFileSync(
  path.join(__dirname, '..', 'src', 'ui', 'shared', 'antigravity-boxicons.svg'),
  'utf8',
);
const antigravityPath = antigravitySource.match(/<path d="([^"]+)"/)[1];
const variants = require('../src/logo-variants.json');

const providerPaths = {
  codex: siOpenaiPath,
  grok: icons.siX.path,
  claude: icons.siClaude.path,
  claudecode: icons.siClaudecode.path,
  anthropic: icons.siAnthropic.path,
  google: icons.siGoogle.path,
  kofi: icons.siKofi.path,
  antigravity: antigravityPath,
  openrouter: icons.siOpenrouter.path,
  opencode: icons.siOpencode.path,
  gemini: icons.siGooglegemini.path,
  deepseek: icons.siDeepseek.path,
  mistral: icons.siMistralai.path,
};

// Turn each shape into an SVG path element without changing its coordinates.
const serialized = {};
for (const providerId of Object.keys(providerPaths)) // d="coordinates" + <path />
{
  const drawingPath = providerPaths[providerId];
  serialized[providerId] = `<path fill="currentColor" d="${drawingPath}"/>`;
}

// This template is the JavaScript file consumed by the UI, not code run here.
const output = `(() =>
{
  const paths = ${JSON.stringify(serialized, null, 2)};
  const variants = ${JSON.stringify(variants, null, 2)};
  let selected = {};

  function escape(value)
  {
    return String(value ?? '').replace(/[&<>"']/g, (character) =>
    {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character];
    });
  }

  window.QuotaLogos =
  {
    options(id)
    {
      return (variants[id] || []).map((item) => ({ ...item }));
    },

    setVariants(value)
    {
      selected = {};
      for (const id of Object.keys(variants))
      {
        const choice = variants[id].find((item) => item.id === value?.[id]);
        selected[id] = choice?.id || variants[id][0].id;
      }
    },

    svg(id, label, variant)
    {
      const options = variants[id];
      const choice = options?.find((item) => item.id === variant);
      const key = choice?.id || selected[id] || options?.[0].id || id;
      const shape = paths[key];
      const accessibleLabel = escape(label || id);
      if (shape)
      {
        return '<svg viewBox="0 0 24 24" role="img" aria-label="' + accessibleLabel + '">' + shape + '</svg>';
      }
      return '<span class="monogram" aria-label="' + accessibleLabel + '">' + escape(String(label || id).slice(0, 1)) + '</span>';
    },
  };
})();
`;


// Running this generator replaces the shared logo file.
const outputFile = path.join(
  __dirname,
  '..',
  'src',
  'ui',
  'shared',
  'logos.js',
);

// write files sync on output
fs.writeFileSync(outputFile, output);