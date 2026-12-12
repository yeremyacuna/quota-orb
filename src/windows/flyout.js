'use strict';
const
{
  BrowserWindow,
  screen
} = require('electron');
const
{
  secureWebPreferences,
  harden,
  clampBounds
} = require('./common');

function flyoutBounds(size, area, tray, above)
{
  return clampBounds(
    {
      width: Math.min(320, area.width - 4),
      height: Math.min(size.height, area.height - 4),
      x: tray.x + tray.width - Math.min(320, area.width - 4),
      y: above ? tray.y - size.height - 2 : tray.y + tray.height + 2,
    },
    area,
    2,
  );
}

function createFlyout(port,
{
  settingsStore
} = {})
{
  let holdUntil = 0;
  let currentBehavior = settingsStore?.get().behavior ||
  {
    flyoutAutoDismiss: true,
    flyoutCloseSeconds: 2,
  };
  settingsStore?.onChanged?.((settings) =>
  {
    currentBehavior = settings.behavior;
  });
  const behavior = () => currentBehavior;

  function keepOpen()
  {
    holdUntil = Date.now() + behavior().flyoutCloseSeconds * 1000;
  }
  let win = null;
  let ready = null,
    trayBounds = null,
    aboveTray = true;
  let pointerTimer = null,
    closeTimer = null;

  function close()
  {
    clearInterval(pointerTimer);
    clearTimeout(closeTimer);
    const current = win;
    if (!current || current.isDestroyed()) return;
    current.webContents.send('flyout:closing');
    closeTimer = setTimeout(() =>
    {
      if (!current.isDestroyed()) current.close();
    }, 200);
  }

  function ensureWindow()
  {
    if (win && !win.isDestroyed()) return;
    win = harden(
      new BrowserWindow(
      {
        width: 320,
        height: 300,
        show: false,
        frame: false,
        resizable: false,
        skipTaskbar: true,
        alwaysOnTop: true,
        backgroundColor: '#00000000',
        transparent: true,
        hasShadow: false,
        webPreferences: secureWebPreferences(),
      }),
    );
    ready = win.loadURL(`http://127.0.0.1:${port}/flyout/`);
    win.on('closed', () =>
    {
      win = null;
      clearInterval(pointerTimer);
      clearTimeout(closeTimer);
    });
    // Pointer tracking owns automatic dismissal; showing the widget may move focus.
    // A blur event must not close the panel while the pointer is still inside.
  }
  async function showNear(bounds)
  {
    clearTimeout(closeTimer);
    ensureWindow();
    await ready;
    if (!win || win.isDestroyed()) return;
    const display = screen.getDisplayNearestPoint(
    {
      x: bounds.x,
      y: bounds.y
    });
    const area = display.workArea;
    trayBounds = {
      ...bounds
    };
    aboveTray = bounds.y > area.y + area.height / 2;
    win.setBounds(flyoutBounds(win.getBounds(), area, trayBounds, aboveTray));
    win.webContents.send('flyout:opened');
    win.show();
    win.focus();
    win.webContents.send('usage:refresh');
    clearInterval(pointerTimer);
    let leftAt = Date.now();
    pointerTimer = setInterval(() =>
    {
      if (!win || win.isDestroyed()) return;
      if (!behavior().flyoutAutoDismiss) return;
      const point = screen.getCursorScreenPoint(),
        bounds = win.getBounds();
      const inside =
        point.x >= bounds.x &&
        point.y >= bounds.y &&
        point.x < bounds.x + bounds.width &&
        point.y < bounds.y + bounds.height;
      if (inside) leftAt = null;
      else
      {
        leftAt = leftAt || Date.now();
        if (
          behavior().flyoutAutoDismiss &&
          Date.now() >= holdUntil &&
          Date.now() - leftAt >= behavior().flyoutCloseSeconds * 1000
        )
          close();
      }
    }, 100);
  }

  function fitHeight(height)
  {
    if (!win || win.isDestroyed()) return;
    const current = win.getBounds();
    const area = screen.getDisplayMatching(current).workArea;
    const nextHeight = Math.min(
      area.height - 4,
      Math.max(180, Math.ceil(height)),
    );
    if (Math.abs(nextHeight - current.height) < 2) return;
    const size = {
      ...current,
      height: nextHeight
    };
    win.setBounds(
      trayBounds ?
      flyoutBounds(size, area, trayBounds, aboveTray) :
      clampBounds(size, area, 2),
    );
  }
  return {
    get win()
    {
      return win;
    },
    showNear,
    fitHeight,
    close,
    keepOpen,
  };
}
module.exports = {
  createFlyout,
  flyoutBounds
};
