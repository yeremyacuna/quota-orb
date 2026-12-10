'use strict';
const { BrowserWindow, screen } = require('electron');
const { secureWebPreferences, harden, clampBounds } = require('./common');
function createFlyout(port) {
  let win = null;
  let ready = null;
  let pointerTimer = null,
    closeTimer = null;
  function close() {
    clearInterval(pointerTimer);
    clearTimeout(closeTimer);
    const current = win;
    if (!current || current.isDestroyed()) return;
    current.webContents.send('flyout:closing');
    closeTimer = setTimeout(() => {
      if (!current.isDestroyed()) current.close();
    }, 200);
  }
  function ensureWindow() {
    if (win && !win.isDestroyed()) return;
    win = harden(
      new BrowserWindow({
        width: 360,
        height: 560,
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
    win.on('closed', () => {
      win = null;
      clearInterval(pointerTimer);
      clearTimeout(closeTimer);
    });
    win.on('blur', close);
  }
  async function showNear(bounds) {
    clearTimeout(closeTimer);
    ensureWindow();
    await ready;
    if (!win || win.isDestroyed()) return;
    const display = screen.getDisplayNearestPoint({ x: bounds.x, y: bounds.y });
    const a = display.workArea;
    const b = win.getBounds();
    const x = Math.min(
      a.x + a.width - b.width - 2,
      Math.max(a.x + 2, bounds.x + bounds.width - b.width),
    );
    const above = bounds.y > a.y + a.height / 2;
    const y = above
      ? Math.max(a.y + 2, bounds.y - b.height - 2)
      : Math.min(a.y + a.height - b.height - 2, bounds.y + bounds.height + 2);
    win.setBounds(
      clampBounds(
        {
          ...b,
          x,
          y,
          width: Math.min(380, a.width - 4),
          height: Math.min(b.height, a.height - 4),
        },
        a,
        2,
      ),
    );
    win.webContents.send('flyout:opened');
    win.show();
    win.focus();
    win.webContents.send('usage:refresh');
    clearInterval(pointerTimer);
    let leftAt = Date.now();
    pointerTimer = setInterval(() => {
      if (!win || win.isDestroyed()) return;
      const point = screen.getCursorScreenPoint(),
        bounds = win.getBounds();
      const inside =
        point.x >= bounds.x &&
        point.y >= bounds.y &&
        point.x < bounds.x + bounds.width &&
        point.y < bounds.y + bounds.height;
      if (inside) leftAt = null;
      else {
        leftAt = leftAt || Date.now();
        if (Date.now() - leftAt >= 1000) close();
      }
    }, 100);
  }
  function fitHeight(height) {
    if (!win || win.isDestroyed()) return;
    const current = win.getBounds();
    const area = screen.getDisplayMatching(current).workArea;
    const nextHeight = Math.min(
      area.height - 4,
      Math.max(260, Math.ceil(height)),
    );
    if (Math.abs(nextHeight - current.height) < 2) return;
    const y =
      current.y > area.y + area.height / 2
        ? current.y + current.height - nextHeight
        : current.y;
    win.setBounds(clampBounds({ ...current, y, height: nextHeight }, area, 2));
  }
  return {
    get win() {
      return win;
    },
    showNear,
    fitHeight,
    close,
  };
}
module.exports = { createFlyout };
