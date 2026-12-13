'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('electron doctor contains actionable recovery guidance', () =>
{
  const source = fs.readFileSync(
    path.join(__dirname, "../../..", 'tools', 'electron-doctor.js'),
    'utf8',
  );
  assert.match(source, /Node\.js 22 LTS/);
  assert.match(source, /electron\\\\Cache/);
  assert.match(source, /electron\/install\.js/);
});

test('doctor checks each platform bundle and rejects missing installation files', () =>
{
  const source = fs.readFileSync(path.join(__dirname, "../../../tools/electron-doctor.js"), 'utf8');
  const root = path.resolve('synthetic-electron-project');
  const directory = path.join(root, 'node_modules', 'electron');
  for (const platform of ['win32', 'linux', 'darwin'])
  {
    const executable = platform === 'win32' ?
      'electron.exe' :
      platform === 'darwin' ?
      path.join('Electron.app', 'Contents', 'MacOS', 'Electron') :
      'electron';
    for (const missing of [null, 'path', 'executable'])
    {
      const expectedFiles = new Set([
        ...(missing === 'path' ? [] : [path.join(directory, 'path.txt')]),
        ...(missing === 'executable' ? [] : [path.join(directory, 'dist', executable)]),
      ]);
      const fakeProcess = {
        platform,
        version: 'v22.0.0',
        exitCode: 0,
        exit(code)
        {
          this.exitCode = code;
          throw new Error('doctor-completed');
        },
      };
      try
      {
        vm.runInNewContext(source,
        {
          __dirname: path.join(root, 'tools'),
          process: fakeProcess,
          console:
          {
            log()
            {},
            error()
            {}
          },
          require(id)
          {
            if (id === 'node:fs') return {
              existsSync(file)
              {
                return expectedFiles.has(file);
              }
            };
            if (id === 'node:path') return path;
            throw new Error('Unexpected import');
          },
        });
      }
      catch (error)
      {
        if (error.message !== 'doctor-completed') throw error;
      }
      assert.equal(fakeProcess.exitCode, missing ? 1 : 0, platform + ': ' + missing);
    }
  }
});
