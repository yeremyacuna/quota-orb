'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
test(
  'Windows branding uses the original PNG inside an external ICO and a separate development identity',
  () =>
  {
    const icon = fs.readFileSync(path.join(__dirname, '../assets/app.ico'));
    assert.equal(icon.readUInt16LE(2), 1);
    assert.equal(icon.readUInt16LE(4), 1);
    assert.deepEqual(
      icon.subarray(icon.readUInt32LE(18)),
      fs.readFileSync(path.join(__dirname, '../assets/app.png')),
    );
    const electron = {
      app:
      {
        isPackaged: false,
        getAppPath: () => 'C:/project'
      },
    };
    const context = {
      module:
      {
        exports:
        {}
      },
      __dirname: path.join(__dirname, '../src/windows'),
      process:
      {
        platform: 'win32',
        resourcesPath: 'C:/resources',
        execPath: 'C:/Quota Orb.exe',
      },
      require: (name) => (name === 'electron' ? electron : require(name)),
    };
    vm.runInNewContext(
      fs.readFileSync(path.join(__dirname, '../src/windows/branding.js'), 'utf8'),
      context,
    );
    const branding = context.module.exports;
    let details;
    branding.brandWindow(
    {
      setIcon: (iconPath) => assert.ok(iconPath.endsWith('app.ico')),
      setAppDetails: (value) =>
      {
        details = value;
      },
    });
    assert.equal(details.appId, 'com.yeremyacuna.quotaorb.development');
    electron.app.isPackaged = true;
    branding.brandWindow(
    {
      setIcon()
      {},
      setAppDetails: (value) =>
      {
        details = value;
      },
    });
    assert.equal(details.appId, 'com.yeremyacuna.quotaorb');
    assert.equal(details.appIconPath, path.join('C:/resources', 'app.ico'));
    assert.equal(details.relaunchDisplayName, 'Quota Orb');
  });
