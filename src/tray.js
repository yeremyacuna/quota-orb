'use strict';
const path = require('node:path');
const
{
  Tray,
  Menu,
  nativeImage
} = require('electron');
const usageText = require('./ui/shared/usage-state');

function createTray(
{
  widget,
  dashboard,
  flyout,
  onQuit,
  settingsStore
})
{
  const language = () => settingsStore?.get().behavior.language || 'en';
  const words = (english, spanish) => (language() === 'es' ? spanish : english);
  const tray = new Tray(
    nativeImage.createFromPath(
      path.join(__dirname, '..', 'assets', 'tray.png'),
    ),
  );
  const menu = () =>
    Menu.buildFromTemplate([
    {
      label: widget.win.isVisible() ?
        words('Hide widget', 'Ocultar widget') :
        words('Show widget', 'Mostrar widget'),
      click: () => (widget.win.isVisible() ? widget.hide() : widget.show()),
    },
    {
      label: words('Recover widget position', 'Recuperar posición'),
      click: () => widget.recover(),
    },
    {
      label: words('Open dashboard', 'Abrir configuración'),
      click: dashboard,
    },
    {
      type: 'separator'
    },
    {
      label: words('Quit', 'Salir'),
      click: onQuit
    }, ]);
  tray.on('click', () => flyout.showNear(tray.getBounds()));
  if (process.platform === 'linux') tray.setContextMenu(menu());
  else tray.on('right-click', () => tray.popUpContextMenu(menu()));
  tray.setToolTip('Quota Orb');
  return {
    tray,
    update(data)
    {
      const value = data?.providers
        ?.filter((provider) => provider.enabled && provider.status !== 'noauth')
        .map((provider) =>
        {
          const metric = usageText.metric(provider);
          const label = usageText.windowLabel(metric.label, language());
          const value =
            metric.status === 'ok' ?
            usageText.percentage(provider) :
            usageText.statusText(provider, language());
          return (
            provider.name +
            ' (' +
            label +
            '): ' +
            (provider.stale ? words('stale ', 'obsoleto ') : '') +
            value
          );
        })
        .join(' · ');
      tray.setToolTip((value || 'Quota Orb').slice(0, 127));
    },
  };
}
module.exports = {
  createTray
};
