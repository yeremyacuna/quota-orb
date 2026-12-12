'use strict';

// Node.js modules for checking files and building paths.
const fs = require('node:fs');  // files
const path = require('node:path'); 

const electronDirectory = path.join(__dirname, '..', 'node_modules', 'electron');
const pathFile = path.join(electronDirectory, 'path.txt');

// Electron uses a different executable path to application bundle.
let executableName = 'electron';  /* LINUX */
if (process.platform === 'win32') 
{
  executableName = 'electron.exe';  /* WINDOWS */
} 
else if (process.platform === 'darwin') 
{
  executableName = path.join('Electron.app', 'Contents', 'MacOS', 'Electron');  /* MACOS */
}

const executable = path.join(electronDirectory, 'dist', executableName);  // set the path for the directory of executable
const pathFileExists = fs.existsSync(pathFile); // exist?
const executableExists = fs.existsSync(executable); // exist?
const installationIsComplete = pathFileExists && executableExists; // correct installation

// Check in real time
if (installationIsComplete) 
{
  console.log(`Electron runtime OK (${process.version}).`);
  process.exit(0);
}

// Build the same message in separate, readable steps.
let missingFiles = 'Missing: ';
if (!pathFileExists) 
{
  missingFiles += 'node_modules/electron/path.txt ';
}
if (!executableExists)
{
  missingFiles += 'node_modules/electron/dist/electron executable';
}

// Information backup message
const recoveryMessages = 
[
  `Electron runtime is incomplete (${process.version}).`,
  missingFiles.trim(),
  'Recommended recovery:',
  '  1. Use Node.js 22 LTS.',
  process.platform === 'win32' ? '  2. Delete %LOCALAPPDATA%\\electron\\Cache if it contains a partial download.' : '  2. Check the Electron download cache if a previous download was interrupted.',
  '  3. Remove node_modules and run npm ci again.',
  '  4. If needed, run: node node_modules/electron/install.js',
];

console.error(recoveryMessages.join('\n'));
// A nonzero exit code lets npm and CI detect a failed check.
process.exitCode = 1;
