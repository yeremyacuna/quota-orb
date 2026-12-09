'use strict';
const { BrowserWindow, screen } = require('electron');
const { secureWebPreferences, harden } = require('./common');
function createFlyout(port) {
  const win = harden(
    new BrowserWindow({
      width: 360,
      height: 500,
      show: false,
      frame: false,
      resizable: false,
      skipTaskbar: true,
      alwaysOnTop: true,
      backgroundColor: '#0b1018',
      webPreferences: secureWebPreferences(),
    }),
  );
  win.loadURL(`http://127.0.0.1:${port}/flyout/`);
  function showNear(bounds) {
    const display = screen.getDisplayNearestPoint({ x: bounds.x, y: bounds.y });
    const a = display.workArea;
    const b = win.getBounds();
    const x = Math.min(
      a.x + a.width - b.width - 8,
      Math.max(a.x + 8, bounds.x + bounds.width - b.width),
    );
    const above = bounds.y > a.y + a.height / 2;
    const y = above
      ? Math.max(a.y + 8, bounds.y - b.height - 8)
      : Math.min(a.y + a.height - b.height - 8, bounds.y + bounds.height + 8);
    win.setPosition(Math.round(x), Math.round(y));
    win.show();
    win.focus();
    win.webContents.send('usage:refresh');
  }
  return { win, showNear };
}
module.exports = { createFlyout };
