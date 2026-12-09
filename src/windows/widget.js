'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { BrowserWindow, screen } = require('electron');
const { secureWebPreferences, harden } = require('./common');

function dimensions(settings, providerCount = 2) {
  const s = settings.appearance.widgetScale;
  const textExtra = Math.max(0, settings.appearance.fontScale - 1);
  const vertical = settings.appearance.orientation === 'vertical';
  const baseWidth =
    (vertical || providerCount <= 1 ? 108 : 220) +
    textExtra * (vertical || providerCount <= 1 ? 70 : 100);
  const baseHeight =
    (vertical ? Math.max(116, providerCount * 106) : 116) + textExtra * 24;
  return {
    width: Math.round(baseWidth * s),
    height: Math.round(baseHeight * s),
  };
}
function visiblePosition(pos, size) {
  if (!pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.y)) return null;
  return screen
    .getAllDisplays()
    .some(
      ({ workArea: a }) =>
        pos.x + 30 >= a.x &&
        pos.x < a.x + a.width &&
        pos.y + 30 >= a.y &&
        pos.y < a.y + a.height,
    )
    ? { x: Math.round(pos.x), y: Math.round(pos.y) }
    : null;
}
function createWidget({ port, settingsStore, userData }) {
  const posFile = path.join(userData, 'window-position.json');
  const settings = settingsStore.get();
  let providerCount = 2;
  const size = dimensions(settings, providerCount);
  let pos = null;
  try {
    pos = visiblePosition(JSON.parse(fs.readFileSync(posFile, 'utf8')), size);
  } catch {}
  const win = harden(
    new BrowserWindow({
      ...size,
      ...(pos || {}),
      useContentSize: true,
      frame: false,
      transparent: true,
      backgroundColor: '#00000000',
      hasShadow: false,
      alwaysOnTop: settings.behavior.alwaysOnTop,
      skipTaskbar: true,
      resizable: false,
      maximizable: false,
      fullscreenable: false,
      show: false,
      webPreferences: secureWebPreferences(),
    }),
  );
  win.setAlwaysOnTop(settings.behavior.alwaysOnTop, 'screen-saver');
  let expanded = false,
    baseBounds = null,
    saveTimer = null,
    drag = null;
  const save = () => {
    if (!settingsStore.get().behavior.rememberPosition || win.isDestroyed())
      return;
    const [x, y] = win.getPosition();
    fs.writeFileSync(posFile, JSON.stringify({ x, y }));
  };
  win.on('moved', () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 400);
  });
  win.once('ready-to-show', () => win.show());
  win.loadURL(`http://127.0.0.1:${port}/widget/`);
  function apply(next) {
    if (win.isDestroyed()) return;
    win.setAlwaysOnTop(next.behavior.alwaysOnTop, 'screen-saver');
    win.setIgnoreMouseEvents(next.behavior.clickThrough, { forward: true });
    const d = dimensions(next, providerCount),
      b = win.getBounds();
    if (!expanded) win.setBounds({ x: b.x, y: b.y, ...d });
    if (next.behavior.anchor !== 'none') anchor(next.behavior.anchor);
  }
  function anchor(corner) {
    const b = win.getBounds(),
      a = screen.getDisplayMatching(b).workArea,
      gap = 12;
    const x = corner.endsWith('right')
      ? a.x + a.width - b.width - gap
      : a.x + gap;
    const y = corner.startsWith('bottom')
      ? a.y + a.height - b.height - gap
      : a.y + gap;
    win.setPosition(x, y);
  }
  function hover(value) {
    if (settingsStore.get().behavior.clickThrough || expanded === value) return;
    expanded = value;
    if (value) {
      baseBounds = win.getBounds();
      const a = screen.getDisplayMatching(baseBounds).workArea;
      const s = settingsStore.get().appearance.widgetScale;
      const w = Math.min(
          Math.round(Math.max(360, baseBounds.width / s) * s),
          a.width,
        ),
        h = Math.min(Math.round((providerCount > 1 ? 178 : 154) * s), a.height);
      const x =
        baseBounds.x + w <= a.x + a.width
          ? baseBounds.x
          : Math.max(a.x, baseBounds.x + baseBounds.width - w);
      const y =
        baseBounds.y + h <= a.y + a.height
          ? baseBounds.y
          : Math.max(a.y, baseBounds.y + baseBounds.height - h);
      win.setBounds({ x, y, width: w, height: h });
    } else if (baseBounds) win.setBounds(baseBounds);
    win.webContents.send('widget:expanded', value);
  }
  function dragStart(x, y) {
    if (settingsStore.get().behavior.lockPosition) return;
    if (expanded) hover(false);
    drag = { x, y, bounds: win.getBounds() };
  }
  function dragMove(x, y) {
    if (drag)
      win.setPosition(
        Math.round(drag.bounds.x + x - drag.x),
        Math.round(drag.bounds.y + y - drag.y),
      );
  }
  function dragEnd() {
    drag = null;
    save();
  }
  function setProviderCount(count) {
    providerCount = Math.max(1, Math.min(8, Math.round(count) || 1));
    apply(settingsStore.get());
  }
  settingsStore.onChanged(apply);
  return {
    win,
    apply,
    anchor,
    hover,
    dragStart,
    dragMove,
    dragEnd,
    setProviderCount,
    save,
    dimensions,
  };
}
module.exports = { createWidget, dimensions, visiblePosition };
