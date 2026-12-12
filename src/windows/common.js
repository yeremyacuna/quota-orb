'use strict';
const path = require('node:path');

function secureWebPreferences()
{
  return {
    preload: path.join(__dirname, '..', 'preload.js'),
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: true,
    webSecurity: true,
    allowRunningInsecureContent: false,
    webviewTag: false,
    spellcheck: false,
    devTools: !require('electron').app.isPackaged,
  };
}

function harden(win)
{
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(() => (
  {
    action: 'deny'
  }));
  win.webContents.session.setPermissionCheckHandler(() => false);
  win.webContents.session.setPermissionRequestHandler(
    (_wc, _permission, callback) => callback(false),
  );
  return win;
}
// Keep the whole window inside a display's usable area (excluding the taskbar).
function clampBounds(bounds, area, margin = 8)
{
  const gap = Math.max(
    0,
    Math.min(margin, Math.floor((Math.min(area.width, area.height) - 1) / 2)),
  );
  const width = Math.max(
    1,
    Math.min(Math.round(bounds.width), area.width - 2 * gap),
  );
  const height = Math.max(
    1,
    Math.min(Math.round(bounds.height), area.height - 2 * gap),
  );
  const x = Math.max(
    area.x + gap,
    Math.min(Math.round(bounds.x), area.x + area.width - width - gap),
  );
  const y = Math.max(
    area.y + gap,
    Math.min(Math.round(bounds.y), area.y + area.height - height - gap),
  );
  return {
    x,
    y,
    width,
    height
  };
}
module.exports = {
  secureWebPreferences,
  harden,
  clampBounds
};
