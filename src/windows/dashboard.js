'use strict';
const
{
  BrowserWindow,
  screen
} = require('electron');
const
{
  applicationIcon,
  brandWindow
} = require('./branding');
const
{
  secureWebPreferences,
  harden,
  clampBounds
} = require('./common');

function applyTitleBarTheme(win, palette = {})
{
  if (process.platform !== 'win32' || !win || win.isDestroyed()) return;
  const light = palette.theme === 'light';
  win.setTitleBarOverlay(
  {
    color: light ?
      '#eef2f7' :
      palette.theme === 'custom' ?
      palette.background :
      '#0b1018',
    symbolColor: light ?
      '#172132' :
      palette.theme === 'custom' ?
      palette.text :
      '#f8fafc',
    height: 36,
  });
}

function createDashboard(port, palette)
{
  const area = screen.getPrimaryDisplay().workArea;
  const size = clampBounds(
    {
      x: area.x + 40,
      y: area.y + 40,
      width: 1080,
      height: 760
    },
    area,
  );
  const win = harden(
    new BrowserWindow(
    {
      ...size,
      minWidth: Math.min(360, size.width),
      minHeight: Math.min(400, size.height),
      show: false,
      backgroundColor: '#0b1018',
      title: 'Quota Orb',
      icon: process.platform === 'win32' ? applicationIcon() : undefined,
      titleBarStyle: process.platform === 'darwin' ? 'default' : 'hidden',
      titleBarOverlay: process.platform === 'win32' ?
        {
          color: '#0b1018',
          symbolColor: '#f8fafc',
          height: 36
        } :
        undefined,
      autoHideMenuBar: true,
      webPreferences: secureWebPreferences(),
    }),
  );
  brandWindow(win);
  applyTitleBarTheme(win, palette);
  win.once('ready-to-show', () => win.show());
  // Keep native resize/snap/window buttons, while omitting the old title label.
  win.webContents.on('before-input-event', (event, input) =>
  {
    if (input.type !== 'keyDown') return;
    if (
      ['F11', 'F12'].includes(input.key) &&
      !input.control &&
      !input.alt &&
      !input.meta
    )
    {
      event.preventDefault();
      win.setFullScreen(!win.isFullScreen());
    }
    else if (input.key === 'Escape' && win.isFullScreen())
    {
      event.preventDefault();
      win.setFullScreen(false);
    }
  });
  const reportFullscreen = () =>
    win.webContents.send('dashboard:fullscreen', win.isFullScreen());
  win.on('enter-full-screen', reportFullscreen);
  win.on('leave-full-screen', reportFullscreen);
  // Closing releases this renderer; opening Dashboard creates it again.
  win.loadURL(`http://127.0.0.1:${port}/dashboard/`);
  return win;
}
module.exports = {
  createDashboard,
  applyTitleBarTheme
};
