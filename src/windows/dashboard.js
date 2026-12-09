'use strict';
const { BrowserWindow } = require('electron');
const { secureWebPreferences, harden } = require('./common');
function createDashboard(port) {
  const win = harden(
    new BrowserWindow({
      width: 1080,
      height: 760,
      minWidth: 600,
      minHeight: 520,
      show: false,
      backgroundColor: '#0b1018',
      title: 'Quota Orb',
      autoHideMenuBar: true,
      webPreferences: secureWebPreferences(),
    }),
  );
  win.once('ready-to-show', () => win.show());
  win.on('close', (e) => {
    if (!win.__quitting) {
      e.preventDefault();
      win.hide();
    }
  });
  win.loadURL(`http://127.0.0.1:${port}/dashboard/`);
  return win;
}
module.exports = { createDashboard };
