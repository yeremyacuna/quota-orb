'use strict';
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', 'node_modules', 'electron');
const pathFile = path.join(root, 'path.txt');
const executable = path.join(root, 'dist', process.platform === 'win32' ? 'electron.exe' : 'electron');
const ok = fs.existsSync(pathFile) && fs.existsSync(executable);

if (ok) {
  console.log(`Electron runtime OK (${process.version}).`);
  process.exit(0);
}

console.error([
  `Electron runtime is incomplete (${process.version}).`,
  `Missing: ${!fs.existsSync(pathFile) ? 'node_modules/electron/path.txt ' : ''}${!fs.existsSync(executable) ? 'node_modules/electron/dist/electron executable' : ''}`.trim(),
  'Recommended recovery on Windows:',
  '  1. Use Node.js 22 LTS.',
  '  2. Delete %LOCALAPPDATA%\\electron\\Cache if it contains a partial download.',
  '  3. Remove node_modules and run npm ci again.',
  '  4. If needed, run: node node_modules/electron/install.js',
].join('\n'));
process.exitCode = 1;
