'use strict';
const {
  app,
  ipcMain,
  clipboard,
  safeStorage,
  Notification,
} = require('electron');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const { startServer } = require('./server');
const { createSettingsStore } = require('./settings');
const { createHistoryStore } = require('./history');
const { createSecretStore } = require('./secrets');
const { createWidget } = require('./windows/widget');
const { createDashboard } = require('./windows/dashboard');
const { createFlyout } = require('./windows/flyout');
const { createTray } = require('./tray');
const { launchMode } = require('./launch');
const { authState: readClaudeAuthState } = require('./claude');
function authState() {
  if (process.env.QUOTA_ORB_DEMO === '1') return { status: 'demo' };
  return readClaudeAuthState();
}
const { watchCodexSessions } = require('./codex');
const { createAlertTracker } = require('./notifications');

if (process.env.QUOTA_ORB_CAPTURE_DIR)
  app.setPath(
    'userData',
    path.join(os.tmpdir(), `quota-orb-capture-${process.pid}`),
  );
const stateDir = app.getPath('userData');
fs.mkdirSync(stateDir, { recursive: true });
process.env.QUOTA_ORB_STATE_DIR = stateDir;
app.setPath('sessionData', path.join(stateDir, 'chromium'));
app.setPath('crashDumps', path.join(stateDir, 'crashes'));
app.commandLine.appendSwitch('disable-background-networking');
if (process.env.QUOTA_ORB_CAPTURE_DIR || process.platform === 'linux')
  app.disableHardwareAcceleration();
app.enableSandbox();
app.setAppUserModelId('com.yeremyacuna.quotaorb');

let widget,
  dashboard,
  flyout,
  trayController,
  server,
  usageService,
  settingsStore,
  historyStore,
  secretStore;
let quitting = false,
  refreshTimer = null,
  stopCodexWatch = () => {};
const alertTracker = createAlertTracker();
const primary = process.env.QUOTA_ORB_CAPTURE_DIR
  ? true
  : app.requestSingleInstanceLock();
if (!primary) app.quit();

function openDashboard() {
  if (!dashboard || dashboard.isDestroyed())
    dashboard = createDashboard(server.address().port);
  dashboard.show();
  if (dashboard.isMinimized()) dashboard.restore();
  dashboard.focus();
}
app.on('second-instance', () => openDashboard());

function setAutostart(settings) {
  if (process.env.QUOTA_ORB_NO_AUTOSTART) return;
  const enabled = settings.behavior.launchAtLogin;
  if (process.platform === 'linux') {
    const dir = path.join(os.homedir(), '.config', 'autostart'),
      file = path.join(dir, 'quota-orb.desktop');
    try {
      if (!enabled) {
        fs.rmSync(file, { force: true });
        return;
      }
      fs.mkdirSync(dir, { recursive: true });
      const exec = app.isPackaged
        ? `"${process.execPath}" --hidden`
        : `"${process.execPath}" "${app.getAppPath()}" --hidden`;
      fs.writeFileSync(
        file,
        `[Desktop Entry]\nType=Application\nName=Quota Orb\nExec=${exec}\nX-GNOME-Autostart-enabled=true\n`,
      );
    } catch {}
    return;
  }
  const value = { openAtLogin: enabled, args: ['--hidden'] };
  if (!app.isPackaged) {
    value.path = process.execPath;
    value.args = [app.getAppPath(), '--hidden'];
  }
  app.setLoginItemSettings(value);
}

function senderRole(event) {
  if (event.sender === widget?.win.webContents) return 'widget';
  if (event.sender === dashboard?.webContents) return 'dashboard';
  if (event.sender === flyout?.win.webContents) return 'flyout';
  return null;
}
function broadcast(channel, value) {
  for (const win of [widget?.win, dashboard, flyout?.win])
    if (win && !win.isDestroyed()) win.webContents.send(channel, value);
}
async function refresh(force = false) {
  const data = await usageService.getAll({ force });
  const notificationSettings = settingsStore.get().behavior.notifications;
  const enabled = notificationSettings.enabled && Notification.isSupported();
  for (const provider of data.providers || []) {
    const levels = alertTracker.update(
      provider,
      enabled,
      notificationSettings.levels,
    );
    for (const level of levels) {
      new Notification({
        title: provider.name + ' quota',
        body:
          Math.floor(provider.metric.remaining) +
          '% remaining - crossed the ' +
          level +
          '% alert.',
      }).show();
    }
  }
  trayController?.update(data);
  broadcast('usage:update', data);
  return data;
}
function resetRefreshTimer(settings) {
  clearInterval(refreshTimer);
  refreshTimer = setInterval(
    () => refresh(false).catch(() => {}),
    settings.behavior.refreshSeconds * 1000,
  );
}
function diagnostic() {
  const settings = settingsStore.get(),
    last = usageService.last();
  return JSON.stringify(
    {
      app: 'Quota Orb',
      version: app.getVersion(),
      platform: process.platform,
      arch: process.arch,
      node: process.versions.node,
      electron: process.versions.electron,
      settingsSchema: settings.schemaVersion,
      providers: (last?.providers || []).map((p) => ({
        id: p.id,
        status: p.status,
        updatedAt: p.updatedAt || null,
        stale: !!p.stale,
        source: p.source || null,
      })),
      claude: authState(),
      paths: {
        settings: 'userData/settings.json',
        history: 'userData/history.json',
      },
    },
    null,
    2,
  );
}
async function captureWindow(win, file) {
  try {
    fs.writeFileSync(file, (await win.webContents.capturePage()).toPNG());
    return;
  } catch {}
  const debug = win.webContents.debugger;
  debug.attach('1.3');
  try {
    const shot = await debug.sendCommand('Page.captureScreenshot', {
      format: 'png',
      fromSurface: true,
    });
    fs.writeFileSync(file, Buffer.from(shot.data, 'base64'));
  } finally {
    if (debug.isAttached()) debug.detach();
  }
}
function registerIpc() {
  ipcMain.handle('settings:get', (e) =>
    senderRole(e) ? settingsStore.get() : null,
  );
  ipcMain.handle('settings:set', (e, value) =>
    ['dashboard', 'flyout'].includes(senderRole(e))
      ? settingsStore.set(value)
      : settingsStore.get(),
  );
  ipcMain.handle('settings:reset', (e) =>
    senderRole(e) === 'dashboard' ? settingsStore.reset() : settingsStore.get(),
  );
  ipcMain.handle('app:info', (e) =>
    senderRole(e)
      ? {
          version: app.getVersion(),
          claude: authState(),
          encryptionAvailable: secretStore.available(),
        }
      : null,
  );
  ipcMain.handle('app:action', async (e, request) => {
    const role = senderRole(e);
    if (!role || !request || typeof request.name !== 'string') return false;
    if (request.name === 'refresh') return refresh(true);
    if (request.name === 'openDashboard') {
      openDashboard();
      return true;
    }
    if (request.name === 'toggleWidget') {
      widget.win.isVisible() ? widget.win.hide() : widget.win.show();
      return widget.win.isVisible();
    }
    if (request.name === 'closeFlyout' && role === 'flyout') {
      flyout.win.hide();
      return true;
    }
    if (request.name === 'copyDiagnostic' && role === 'dashboard') {
      clipboard.writeText(diagnostic());
      return true;
    }
    if (
      request.name === 'anchor' &&
      ['top-left', 'top-right', 'bottom-left', 'bottom-right'].includes(
        request.value,
      )
    ) {
      widget.anchor(request.value);
      return true;
    }
    return false;
  });
  ipcMain.handle('provider:claude-login', (e) => {
    if (senderRole(e) !== 'dashboard') return { launched: false };
    const check = spawnSync(
      process.platform === 'win32' ? 'where.exe' : 'which',
      ['claude'],
      { windowsHide: true },
    );
    if (check.status !== 0)
      return { launched: false, reason: 'Claude Code CLI is not installed.' };
    try {
      if (process.platform === 'win32')
        spawn('powershell.exe', ['-NoExit', '-Command', 'claude auth login'], {
          detached: true,
          windowsHide: false,
          stdio: 'ignore',
        }).unref();
      else
        spawn('claude', ['auth', 'login'], {
          detached: true,
          stdio: 'ignore',
        }).unref();
      return { launched: true };
    } catch {
      return { launched: false, reason: 'Claude Code could not be opened.' };
    }
  });
  ipcMain.handle('provider:gemini-login', (e) => {
    if (senderRole(e) !== 'dashboard') return { launched: false };
    const check = spawnSync(
      process.platform === 'win32' ? 'where.exe' : 'which',
      ['gemini'],
      { windowsHide: true },
    );
    if (check.status !== 0)
      return { launched: false, reason: 'Gemini CLI is not installed.' };
    try {
      if (process.platform === 'win32')
        spawn('powershell.exe', ['-NoExit', '-Command', 'gemini'], {
          detached: true,
          windowsHide: false,
          stdio: 'ignore',
        }).unref();
      else spawn('gemini', [], { detached: true, stdio: 'ignore' }).unref();
      return { launched: true };
    } catch {
      return { launched: false, reason: 'Gemini CLI could not be opened.' };
    }
  });
  ipcMain.handle('provider:secret-set', (e, request) => {
    if (
      senderRole(e) !== 'dashboard' ||
      !request ||
      request.id !== 'openrouter' ||
      typeof request.value !== 'string' ||
      request.value.length < 8 ||
      request.value.length > 4096
    )
      return false;
    secretStore.set(request.id, request.value);
    refresh(true).catch(() => {});
    return true;
  });
  ipcMain.handle('provider:secret-forget', (e, id) => {
    if (senderRole(e) !== 'dashboard' || id !== 'openrouter') return false;
    secretStore.forget(id);
    refresh(true).catch(() => {});
    return true;
  });
  const point = (v) => v && Number.isFinite(v.x) && Number.isFinite(v.y);
  ipcMain.on('widget:hover', (e, value) => {
    if (senderRole(e) === 'widget') widget.hover(!!value);
  });
  ipcMain.on('widget:layout', (e, count) => {
    if (senderRole(e) === 'widget' && Number.isFinite(count))
      widget.setProviderCount(count);
  });
  ipcMain.on('widget:drag-start', (e, p) => {
    if (senderRole(e) === 'widget' && point(p)) widget.dragStart(p.x, p.y);
  });
  ipcMain.on('widget:drag-move', (e, p) => {
    if (senderRole(e) === 'widget' && point(p)) widget.dragMove(p.x, p.y);
  });
  ipcMain.on('widget:drag-end', (e) => {
    if (senderRole(e) === 'widget') widget.dragEnd();
  });
}

if (primary)
  app
    .whenReady()
    .then(async () => {
      if (process.platform === 'darwin') app.dock?.hide();
      settingsStore = createSettingsStore(stateDir);
      historyStore = createHistoryStore(stateDir);
      secretStore = createSecretStore(stateDir, safeStorage);
      if (process.env.QUOTA_ORB_CAPTURE_DIR) {
        const captureSettings = settingsStore.get();
        captureSettings.behavior.language = 'es';
        captureSettings.providers = [
          { id: 'codex', enabled: true },
          { id: 'claude', enabled: true },
          { id: 'gemini', enabled: true },
        ];
        settingsStore.set(captureSettings);
      }
      const started = await startServer({
        port: Number(process.env.QUOTA_ORB_PORT) || 0,
        settingsStore,
        historyStore,
        providerContext: { secrets: secretStore },
      });
      server = started.server;
      usageService = started.usage;
      widget = createWidget({
        port: started.port,
        settingsStore,
        userData: stateDir,
      });
      flyout = createFlyout(started.port);
      trayController = createTray({
        widget,
        dashboard: openDashboard,
        flyout,
        onQuit: () => {
          quitting = true;
          app.quit();
        },
      });
      registerIpc();
      setAutostart(settingsStore.get());
      resetRefreshTimer(settingsStore.get());
      settingsStore.onChanged((settings) => {
        setAutostart(settings);
        resetRefreshTimer(settings);
        broadcast('settings:changed', settings);
        refresh(true).catch(() => {});
      });
      stopCodexWatch =
        process.env.QUOTA_ORB_DEMO === '1'
          ? () => {}
          : watchCodexSessions(() => refresh(true).catch(() => {}));
      if (launchMode(process.argv) === 'dashboard') openDashboard();
      refresh(true).catch(() => {});
      if (process.env.QUOTA_ORB_CAPTURE_DIR)
        setTimeout(async () => {
          try {
            const dir = process.env.QUOTA_ORB_CAPTURE_DIR;
            fs.mkdirSync(dir, { recursive: true });
            if (!dashboard || dashboard.isDestroyed()) openDashboard();
            await new Promise((resolve) => setTimeout(resolve, 1400));
            await captureWindow(dashboard, path.join(dir, 'dashboard.png'));
            await dashboard.webContents.executeJavaScript(
              "document.querySelector('#appearance').scrollIntoView()",
            );
            await new Promise((resolve) => setTimeout(resolve, 250));
            await captureWindow(
              dashboard,
              path.join(dir, 'dashboard-appearance.png'),
            );
            await dashboard.webContents.executeJavaScript(
              "document.querySelector('#accounts').scrollIntoView()",
            );
            await new Promise((resolve) => setTimeout(resolve, 250));
            await captureWindow(
              dashboard,
              path.join(dir, 'dashboard-accounts.png'),
            );
            await dashboard.webContents.executeJavaScript('scrollTo(0,0)');
            dashboard.setSize(640, 700);
            await new Promise((resolve) => setTimeout(resolve, 300));
            await captureWindow(
              dashboard,
              path.join(dir, 'dashboard-narrow.png'),
            );
            await captureWindow(widget.win, path.join(dir, 'widget.png'));
            widget.hover(true);
            await new Promise((resolve) => setTimeout(resolve, 700));
            await captureWindow(widget.win, path.join(dir, 'widget-hover.png'));
            widget.hover(false);
            const maxSettings = settingsStore.get();
            maxSettings.appearance.widgetScale = 2;
            maxSettings.appearance.fontScale = 1.5;
            maxSettings.appearance.radius = 32;
            settingsStore.set(maxSettings);
            await new Promise((resolve) => setTimeout(resolve, 500));
            await captureWindow(
              widget.win,
              path.join(dir, 'widget-max-scale.png'),
            );
            maxSettings.appearance.widgetScale = 1;
            maxSettings.appearance.fontScale = 1;
            maxSettings.appearance.radius = 14;
            settingsStore.set(maxSettings);
            await new Promise((resolve) => setTimeout(resolve, 400));
            flyout.showNear(trayController.tray.getBounds());
            await new Promise((resolve) => setTimeout(resolve, 900));
            await captureWindow(flyout.win, path.join(dir, 'flyout.png'));
          } catch (error) {
            console.error('Capture failed:', error.message);
          } finally {
            app.quit();
          }
        }, 1800);
    })
    .catch((error) => {
      console.error('Quota Orb could not start:', error.message);
      app.quit();
    });

app.on('before-quit', () => {
  quitting = true;
  clearInterval(refreshTimer);
  stopCodexWatch();
  if (dashboard) dashboard.__quitting = true;
  widget?.save();
  server?.close();
  trayController?.tray.destroy();
});
app.on('window-all-closed', () => {});
