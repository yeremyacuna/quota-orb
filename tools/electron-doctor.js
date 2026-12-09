'use strict';

// Node.js modules for checking files and building paths.
const fs = require('node:fs');
const path = require('node:path');

const electronDirectory = path.join(__dirname, '..', 'node_modules', 'electron');
const pathFile = path.join(electronDirectory, 'path.txt');

// Keep the existing platform selection; this check does not launch Electron.
let executableName = 'electron';
if (process.platform === 'win32') {
  executableName = 'electron.exe';
}

const executable = path.join(electronDirectory, 'dist', executableName);
const pathFileExists = fs.existsSync(pathFile);
const executableExists = fs.existsSync(executable);
const installationIsComplete = pathFileExists && executableExists;

if (installationIsComplete) {
  console.log(`Electron runtime OK (${process.version}).`);
  process.exit(0);
}

// Build the same message in separate, readable steps.
let missingFiles = 'Missing: ';
if (!pathFileExists) {
  missingFiles += 'node_modules/electron/path.txt ';
}
if (!executableExists) {
  missingFiles += 'node_modules/electron/dist/electron executable';
}

const recoveryMessages = [
  `Electron runtime is incomplete (${process.version}).`,
  missingFiles.trim(),
  'Recommended recovery on Windows:',
  '  1. Use Node.js 22 LTS.',
  '  2. Delete %LOCALAPPDATA%\\electron\\Cache if it contains a partial download.',
  '  3. Remove node_modules and run npm ci again.',
  '  4. If needed, run: node node_modules/electron/install.js',
];

console.error(recoveryMessages.join('\n'));
// A nonzero exit code lets npm and CI detect a failed check.
process.exitCode = 1;