'use strict';
const path = require('node:path');
const { Tray, Menu, nativeImage } = require('electron');
function createTray({ widget, dashboard, flyout, onQuit }) {
  const tray = new Tray(
    nativeImage.createFromPath(
      path.join(__dirname, '..', 'assets', 'tray.png'),
    ),
  );
  const menu = () =>
    Menu.buildFromTemplate([
      {
        label: widget.win.isVisible() ? 'Hide widget' : 'Show widget',
        click: () => (widget.win.isVisible() ? widget.hide() : widget.show()),
      },
      { label: 'Recover widget position', click: () => widget.recover() },
      { label: 'Open Dashboard', click: dashboard },
      { type: 'separator' },
      { label: 'Quit', click: onQuit },
    ]);
  tray.on('click', () => flyout.showNear(tray.getBounds()));
  if (process.platform === 'linux') tray.setContextMenu(menu());
  else tray.on('right-click', () => tray.popUpContextMenu(menu()));
  tray.setToolTip('Quota Orb');
  return {
    tray,
    update(data) {
      const value = data.providers
        ?.filter((p) => p.enabled && p.metric?.status === 'ok')
        .map(
          (p) =>
            `${p.name}: ${p.stale ? 'stale ' : ''}${Math.floor(p.metric.remaining)}%`,
        )
        .join(' · ');
      tray.setToolTip(value || 'Quota Orb');
    },
  };
}
module.exports = { createTray };
