'use strict';
const {
  app,
  ipcMain,
  clipboard,
  safeStorage,
  Notification,
  shell,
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
const { authState: readClaudeAuthState } = require('./providers/claude');
function authState() {
  if (process.env.QUOTA_ORB_DEMO === '1') return { status: 'demo' };
  return readClaudeAuthState();
}
const { watchCodexSessions } = require('./providers/codex');
const { createAlertTracker } = require('./notifications');
const { createUpdater } = require('./updates');
const codexProvider = require('./providers/codex');
const antigravityProvider = require('./providers/antigravity');
const SETUP = Object.freeze({
  codex: {
    url: 'https://developers.openai.com/codex/cli/',
    command: 'codex login',
  },
  claude: {
    url: 'https://code.claude.com/docs/en/setup',
    command: 'claude auth login',
  },
  antigravity: {
    url: 'https://antigravity.google/docs/getting-started/?tab=cli',
    command: 'agy',
  },
});
let updater, updateTimer, startupUpdateTimer;
const announcedUpdates = new Set();

async function setupExecutables() {
  if (process.env.QUOTA_ORB_DEMO === '1') return {};
  const found = spawnSync(
    process.platform === 'win32' ? 'where.exe' : 'which',
    ['claude'],
    { windowsHide: true, timeout: 3000, encoding: 'utf8' },
  );
  const native = path.join(
    os.homedir(),
    '.local',
    'bin',
    process.platform === 'win32' ? 'claude.exe' : 'claude',
  );
  return {
    codex: await codexProvider.resolveExecutable(),
    claude:
      found.status === 0
        ? found.stdout.trim().split(/\r?\n/)[0]
        : fs.existsSync(native)
          ? native
          : null,
    antigravity: antigravityProvider.resolveExecutable(),
  };
}
async function setupState() {
  const executables = await setupExecutables();
  return Object.keys(SETUP).map((id) => ({ id, installed: !!executables[id] }));
}

function announceUpdate(state) {
  broadcast('updates:state', state);
  if (state.phase !== 'available' || announcedUpdates.has(state.version))
    return;
  announcedUpdates.add(state.version);
  if (!Notification.isSupported()) return;
  const es = settingsStore.get().behavior.language === 'es';
  const notice = new Notification({
    title: 'Quota Orb ' + state.version,
    body: es
      ? 'Nueva versión disponible. Abre el dashboard para descargarla.'
      : 'An update is available. Open the dashboard to download it.',
  });
  notice.on('click', openDashboard);
  notice.show();
}
function scheduleUpdateChecks() {
  clearInterval(updateTimer);
  clearTimeout(startupUpdateTimer);
  if (!settingsStore.get().behavior.checkUpdates) return;
  startupUpdateTimer = setTimeout(() => updater.check(), 10000);
  updateTimer = setInterval(() => updater.check(), 6 * 60 * 60 * 1000);
}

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
let lastBroadcastKey = '',
  lastBroadcastAt = 0;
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
  if (event.sender === widget?.detailsWin?.webContents) return 'widget-details';
  if (
    dashboard &&
    !dashboard.isDestroyed() &&
    event.sender === dashboard.webContents
  )
    return 'dashboard';
  if (event.sender === flyout?.win?.webContents) return 'flyout';
  return null;
}
function broadcast(channel, value) {
  for (const win of [widget?.win, widget?.detailsWin, dashboard, flyout?.win])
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
  const key = JSON.stringify(
    data.providers.map(
      ({
        id,
        enabled,
        status,
        updatedAt,
        stale,
        metric,
        weekly,
        fiveHour,
      }) => ({
        id,
        enabled,
        status,
        updatedAt,
        stale,
        metric,
        weekly,
        fiveHour,
      }),
    ),
  );
  if (key === lastBroadcastKey && Date.now() - lastBroadcastAt < 30000)
    return data;
  lastBroadcastKey = key;
  lastBroadcastAt = Date.now();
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
      claude: settings.providers.some((p) => p.id === 'claude' && p.enabled)
        ? authState()
        : { status: 'disabled' },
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
  async function bounded(promise) {
    let timer;
    try {
      return await Promise.race([
        promise,
        new Promise((resolve, reject) => {
          timer = setTimeout(
            () => reject(new Error('Native capture timed out')),
            4000,
          );
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  }
  try {
    fs.writeFileSync(
      file,
      (await bounded(win.webContents.capturePage())).toPNG(),
    );
    return;
  } catch {}
  const debug = win.webContents.debugger;
  debug.attach('1.3');
  try {
    const shot = await bounded(
      debug.sendCommand('Page.captureScreenshot', {
        format: 'png',
        fromSurface: true,
      }),
    );
    fs.writeFileSync(file, Buffer.from(shot.data, 'base64'));
  } finally {
    if (debug.isAttached()) debug.detach();
  }
}
function registerIpc() {
  ipcMain.handle('setup:state', (event) =>
    senderRole(event) === 'dashboard' ? setupState() : [],
  );
  ipcMain.handle('setup:action', async (event, request) => {
    if (
      senderRole(event) !== 'dashboard' ||
      !Object.hasOwn(SETUP, request?.provider || '')
    )
      return false;
    const guide = SETUP[request.provider];
    if (request.action === 'docs') {
      await shell.openExternal(guide.url);
      return true;
    }
    if (request.action === 'copy') {
      const executable = (await setupExecutables())[request.provider];
      const suffix =
        request.provider === 'codex'
          ? ' login'
          : request.provider === 'claude'
            ? ' auth login'
            : '';
      // Copy a PowerShell command, including paths for bundled/non-PATH clients. Never run it automatically.
      const command =
        executable && process.platform === 'win32'
          ? "& '" + executable.replaceAll("'", "''") + "'" + suffix
          : guide.command;
      clipboard.writeText(command);
      return true;
    }
    return false;
  });
  ipcMain.handle('updates:state', (event) =>
    senderRole(event) === 'dashboard' ? updater.state() : null,
  );
  ipcMain.handle('updates:action', (event, action) => {
    if (senderRole(event) !== 'dashboard') return null;
    if (action === 'check') return updater.check();
    if (action === 'download') return updater.download();
    if (action === 'install') return updater.install();
    if (action === 'cancel') {
      updater.cancel();
      return updater.state();
    }
    return updater.state();
  });
  ipcMain.handle('provider:antigravity-open', (event) => {
    if (senderRole(event) !== 'dashboard') return { launched: false };
    const executable = path.join(
      process.env.LOCALAPPDATA || '',
      'Programs/antigravity/Antigravity.exe',
    );
    if (!fs.existsSync(executable))
      return {
        launched: false,
        reason: 'Antigravity desktop is not installed.',
      };
    spawn(executable, [], {
      detached: true,
      stdio: 'ignore',
      windowsHide: false,
    }).unref();
    return { launched: true };
  });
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
          claude: settingsStore
            .get()
            .providers.some((p) => p.id === 'claude' && p.enabled)
            ? authState()
            : { status: 'disabled' },
          encryptionAvailable: secretStore.available(),
          widgetVisible: widget.win.isVisible(),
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
      widget.win.isVisible() ? widget.hide() : widget.show();
      return widget.win.isVisible();
    }
    if (request.name === 'widgetState') return widget.win.isVisible();
    if (request.name === 'showWidget') {
      widget.show();
      return true;
    }
    if (request.name === 'hideWidget') {
      widget.hide();
      return false;
    }
    if (request.name === 'recoverWidget') {
      widget.recover();
      return true;
    }
    if (request.name === 'closeFlyout' && role === 'flyout') {
      flyout.close();
      return true;
    }
    if (request.name === 'copyDiagnostic' && role === 'dashboard') {
      clipboard.writeText(diagnostic());
      return true;
    }
    if (
      request.name === 'anchor' &&
      ['top-left', 'top-right', 'bottom-left', 'bottom-right', 'none'].includes(
        request.value,
      )
    ) {
      const next = settingsStore.get();
      next.behavior.anchor = request.value;
      settingsStore.set(next);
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
  ipcMain.on('flyout:layout', (event, height) => {
    if (senderRole(event) === 'flyout' && Number.isFinite(height))
      flyout.fitHeight(height);
  });
  ipcMain.on('widget:hover', (e, value) => {
    if (senderRole(e) === 'widget')
      widget.hover(
        !!value?.expanded,
        Number.isFinite(value?.height) ? value.height : undefined,
      );
  });
  ipcMain.on('widget:details-ready', (event, reducedMotion) => {
    if (senderRole(event) === 'widget-details')
      widget.detailsReady(event.sender.id, reducedMotion === true);
  });
  ipcMain.on('widget:close-details', (event) => {
    if (['widget', 'widget-details'].includes(senderRole(event)))
      widget.closeDetails();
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
          { id: 'antigravity', enabled: true },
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
      updater = createUpdater({
        currentVersion: app.getVersion(),
        directory: path.join(stateDir, 'updates'),
        enabled:
          app.isPackaged &&
          process.platform === 'win32' &&
          process.arch === 'x64' &&
          process.env.QUOTA_ORB_DEMO !== '1',
        openInstaller: (file) => shell.openPath(file),
        onChange: announceUpdate,
      });
      widget = createWidget({
        port: started.port,
        settingsStore,
        userData: stateDir,
      });
      const reportVisibility = () =>
        broadcast('widget:visible', widget.win.isVisible());
      widget.win.on('show', reportVisibility);
      widget.win.on('hide', reportVisibility);
      widget.win.webContents.on('render-process-gone', () => {
        if (!quitting) widget.win.webContents.reload();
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
      scheduleUpdateChecks();
      setAutostart(settingsStore.get());
      resetRefreshTimer(settingsStore.get());
      let previous = settingsStore.get();
      settingsStore.onChanged((settings) => {
        if (settings.behavior.checkUpdates !== previous.behavior.checkUpdates)
          scheduleUpdateChecks();
        if (settings.behavior.launchAtLogin !== previous.behavior.launchAtLogin)
          setAutostart(settings);
        if (
          settings.behavior.refreshSeconds !== previous.behavior.refreshSeconds
        )
          resetRefreshTimer(settings);
        broadcast('settings:changed', settings);
        const needsUsage =
          ['providers', 'primaryMetric', 'privacy', 'sources'].some(
            (key) =>
              JSON.stringify(settings[key]) !== JSON.stringify(previous[key]),
          ) ||
          settings.behavior.staleMinutes !== previous.behavior.staleMinutes;
        previous = settings;
        // Appearance and dragging do not require account/network queries.
        if (needsUsage) refresh(true).catch(() => {});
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
            if (!widget.detailsWin) throw new Error('Details did not open');
            await captureWindow(
              widget.detailsWin,
              path.join(dir, 'widget-hover.png'),
            );
            await widget.win.webContents.executeJavaScript(
              "document.getElementById('widget-close').click()",
            );
            await new Promise((resolve) => setTimeout(resolve, 200));
            if (!widget.win.isVisible())
              throw new Error('Closing details hid the widget');
            for (let index = 0; index < 10; index++) widget.setProviderCount(2);
            if (!widget.win.isVisible())
              throw new Error('Repeated quota layouts hid the widget');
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
            await flyout.showNear(trayController.tray.getBounds());
            await new Promise((resolve) => setTimeout(resolve, 900));
            await captureWindow(flyout.win, path.join(dir, 'flyout.png'));
            flyout.win.close();
            dashboard.close();
            await new Promise((resolve) => setTimeout(resolve, 300));
            widget.hide();
            widget.show();
            widget.show();
            widget.recover();
            if (!widget.win.isVisible())
              throw new Error('Widget recovery failed');
            fs.writeFileSync(
              path.join(dir, 'verification.json'),
              JSON.stringify(
                {
                  version: app.getVersion(),
                  widgetVisible: widget.win.isVisible(),
                  closeDetailsKeepsWidget: true,
                  repeatedLayoutsKeepWidget: true,
                  recovery: true,
                  dashboardReleased: dashboard.isDestroyed(),
                  flyoutReleased: !flyout.win,
                },
                null,
                2,
              ),
            );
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
  clearInterval(updateTimer);
  clearTimeout(startupUpdateTimer);
  updater?.cancel();
  stopCodexWatch();
  if (dashboard) dashboard.__quitting = true;
  widget?.save();
  server?.close();
  trayController?.tray.destroy();
});
app.on('window-all-closed', () => {});
