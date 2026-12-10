'use strict';
const { BrowserWindow, screen } = require('electron');
const { secureWebPreferences, harden, clampBounds } = require('./common');
function createDashboard(port) {
  const area = screen.getPrimaryDisplay().workArea;
  const size = clampBounds(
    { x: area.x + 40, y: area.y + 40, width: 1080, height: 760 },
    area,
  );
  const win = harden(
    new BrowserWindow({
      ...size,
      minWidth: Math.min(480, size.width),
      minHeight: Math.min(400, size.height),
      show: false,
      backgroundColor: '#0b1018',
      title: 'Quota Orb',
      autoHideMenuBar: true,
      webPreferences: secureWebPreferences(),
    }),
  );
  win.once('ready-to-show', () => win.show());
  // Closing releases this renderer; opening Dashboard creates it again.
  win.loadURL(`http://127.0.0.1:${port}/dashboard/`);
  return win;
}
module.exports = { createDashboard };
