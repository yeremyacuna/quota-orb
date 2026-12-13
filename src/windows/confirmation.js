'use strict';
const path = require('node:path');
const
{
  pathToFileURL
} = require('node:url');
const
{
  BrowserWindow,
  app,
  ipcMain,
  screen
} = require('electron');
const
{
  harden,
  clampBounds
} = require('./common');
const
{
  applicationIcon
} = require('./branding');
const pending = new Map();
let registered = false;

function authorized(event)
{
  const entry = pending.get(event.sender.id);
  return entry && event.senderFrame === event.sender.mainFrame &&
    event.senderFrame.url === entry.url ? entry : null;
}

function register()
{
  if (registered) return;
  registered = true;
  ipcMain.handle('confirmation:read', event => authorized(event)?.payload || null);
  ipcMain.handle('confirmation:answer', (event, accepted) =>
  {
    const entry = authorized(event);
    if (!entry || typeof accepted !== 'boolean') return false;
    entry.finish(accepted);
    return true;
  });
}

function showConfirmation(parent, options, appearance = {}, language = 'en')
{
  if (!parent || parent.isDestroyed() || [...pending.values()].some(entry => entry.parent ===
      parent))
    return Promise.resolve(
    {
      response: 0
    });
  register();
  const file = path.join(__dirname, '../ui/confirmation/index.html');
  const area = screen.getDisplayMatching(parent.getBounds()).workArea;
  const bounds = parent.getBounds();
  const size = clampBounds(
  {
    x: bounds.x + (bounds.width - 580) / 2,
    y: bounds.y + (bounds.height - 460) / 2,
    width: 580,
    height: 460
  }, area);
  const window = harden(new BrowserWindow(
  {
    ...size,
    parent,
    modal: true,
    show: false,
    frame: false,
    minWidth: Math.min(320, size.width),
    minHeight: Math.min(300, size.height),
    minimizable: false,
    maximizable: false,
    autoHideMenuBar: true,
    title: 'Quota Orb',
    backgroundColor: appearance.theme === 'light' ? '#eef2f7' : '#0b1018',
    icon: process.platform === 'win32' ? applicationIcon() : undefined,
    webPreferences:
    {
      preload: path.join(__dirname, '../preload-confirmation.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      webviewTag: false,
      spellcheck: false,
      devTools: !app.isPackaged
    },
  }));
  return new Promise(resolve =>
  {
    const senderId = window.webContents.id;
    let settled = false;

    function finish(accepted)
    {
      if (settled) return;
      settled = true;
      pending.delete(senderId);
      resolve(
      {
        response: accepted ? 1 : 0
      });
      if (!window.isDestroyed()) window.destroy();
    }
    pending.set(senderId,
    {
      parent,
      url: pathToFileURL(file).href,
      finish,
      payload:
      {
        language,
        appearance,
        message: String(options.message || ''),
        detail: String(options.detail || ''),
        cancel: options.buttons?.[0] || 'Cancel',
        confirm: options.buttons?.[1] || 'Confirm'
      },
    });
    window.once('closed', () => finish(false));
    window.once('ready-to-show', () => window.show());
    window.loadFile(file).catch(() => finish(false));
  });
}
module.exports = {
  showConfirmation
};
