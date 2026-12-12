'use strict';
const {
  app,
  ipcMain,
  clipboard,
  safeStorage,
  Notification,
  shell,
  dialog,
  globalShortcut,
} = require('electron');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const { startServer } = require('./server');
const { createActivationGuard } = require('./activation');
const { catalog: providerCatalog } = require('./providers');
const { applicationId } = require('./windows/branding');
let activationGuard;
const { createSettingsStore } = require('./settings');
const { createHistoryStore } = require('./history');
const { createSecretStore } = require('./secrets');
const { createWidget } = require('./windows/widget');
const { createDashboard, applyTitleBarTheme } = require('./windows/dashboard');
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
const { createJobQueue } = require('./jobs');
const { exportPreferences, importPreferences } = require('./preferences');
let jobQueue;
let shortcutStatus = {};
const reviewFolders = new Set();
function configureShortcuts() {
  globalShortcut.unregisterAll();
  shortcutStatus = {};
  if (!settingsStore.get().behavior.shortcutsEnabled) return;
  const actions = {
    'CommandOrControl+Alt+O': () =>
      widget.win.isVisible() ? widget.hide() : widget.show(),
    'CommandOrControl+Alt+D': openDashboard,
    'CommandOrControl+Alt+Q': () =>
      flyout.showNear(trayController.tray.getBounds()),
  };
  for (const [key, action] of Object.entries(actions))
    shortcutStatus[key] = globalShortcut.register(key, action);
}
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
app.setAppUserModelId(applicationId());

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
    dashboard = createDashboard(
      server.address().port,
      settingsStore.get().appAppearance,
    );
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
  jobQueue?.tick(data).catch(() => {});
  activationGuard.observe(data);
  const next = settingsStore.get();
  let invalidActivation = false;
  for (const configured of next.providers) {
    if (
      configured.enabled &&
      !activationGuard.supported(configured.id)
    ) {
      configured.enabled = false;
      invalidActivation = true;
    }
  }
  if (invalidActivation) {
    settingsStore.set(next);
    return refresh(false);
  }
  broadcast('providers:state', activationGuard.state());
  const notificationSettings = settingsStore.get().behavior.notifications;
  const enabled = notificationSettings.enabled && Notification.isSupported();
  for (const provider of data.providers || []) {
    const rule = notificationSettings.providers?.[provider.id];
    const levels = alertTracker.update(
      provider,
      rule ? rule.enabled && Notification.isSupported() : enabled,
      rule?.levels || notificationSettings.levels,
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
  ipcMain.handle('preferences:action', async (event, action) => {
    if (senderRole(event) !== 'dashboard') return false;
    try {
      if (action === 'export') {
        const choice = await dialog.showSaveDialog(dashboard, {
          defaultPath: 'quota-orb-preferences.json',
          filters: [{ name: 'JSON', extensions: ['json'] }],
        });
        if (choice.canceled || !choice.filePath) return false;
        fs.writeFileSync(
          choice.filePath,
          exportPreferences(settingsStore.get()),
          { mode: 0o600 },
        );
        return true;
      }
      if (action === 'import') {
        const choice = await dialog.showOpenDialog(dashboard, {
          properties: ['openFile'],
          filters: [{ name: 'JSON', extensions: ['json'] }],
        });
        if (choice.canceled || !choice.filePaths[0]) return false;
        if (fs.statSync(choice.filePaths[0]).size > 262144) return false;
        const next = importPreferences(
          fs.readFileSync(choice.filePaths[0], 'utf8'),
          settingsStore.get(),
        );
        const answer = await dialog.showMessageBox(dashboard, {
          type: 'question',
          buttons: ['Cancelar', 'Importar'],
          defaultId: 0,
          cancelId: 0,
          message: '¿Importar apariencia, idioma y avisos?',
          detail:
            'Se conservarán tus cuentas, permisos de inicio, carpetas y trabajos.',
        });
        if (answer.response !== 1) return false;
        settingsStore.set(next);
        return true;
      }
    } catch {
      return false;
    }
    return false;
  });
  ipcMain.handle('jobs:action', async (event, request) => {
    if (senderRole(event) !== 'dashboard') return null;
    try {
      if (request?.action === 'folder') {
        const choice = await dialog.showOpenDialog(dashboard, {
          properties: ['openDirectory'],
        });
        if (choice.canceled || !choice.filePaths[0]) return null;
        const folder = fs.realpathSync(choice.filePaths[0]);
        reviewFolders.add(folder);
        return folder;
      }
      if (request?.action === 'add') {
        if (
          !reviewFolders.has(request.job?.folder) ||
          fs.realpathSync(request.job.folder) !== request.job.folder
        )
          return null;
        return jobQueue.add(request.job);
      }
      if (request?.action === 'export') {
        const job = jobQueue.state().jobs.find((item) => item.id === request.id);
        if (!job || ['queued', 'waiting', 'running'].includes(job.status)) return null;
        const choice = await dialog.showSaveDialog(dashboard, {
          title: 'Exportar informe de revisión',
          defaultPath: 'QuotaOrb-review-' + job.id + '.md',
          filters: [{ name: 'Markdown', extensions: ['md'] }],
        });
        if (choice.canceled || !choice.filePath) return { exported: false };
        const { reviewMarkdown } = require('./review-report');
        fs.writeFileSync(choice.filePath, reviewMarkdown(job), { encoding: 'utf8', mode: 0o600 });
        return { exported: true };
      }
      if (request?.action === 'approve') {
        const job = jobQueue
          .state()
          .jobs.find((item) => item.id === request.id);
        if (
          !job ||
          jobQueue.state().active ||
          !['queued', 'waiting'].includes(job.status)
        )
          return jobQueue.state();
        if (fs.realpathSync(job.folder) !== job.folder) return null;
        const answer = await dialog.showMessageBox(dashboard, {
          type: 'question',
          buttons: ['Cancelar', 'Autorizar esta revisión'],
          defaultId: 0,
          cancelId: 0,
          message:
            'Esta revisión enviará tu solicitud y los archivos que Codex consulte a OpenAI, y puede consumir cuota.',
          detail:
            job.title +
            '\nCarpeta: ' +
            job.folder +
            '\n\n' +
            job.prompt +
            '\n\nSolo lectura. Una tarea a la vez. Esperará una cuota oficial de 5 h de al menos ' +
            job.minimum +
            '%. El umbral no limita el coste de una tarea ya iniciada.',
        });
        if (
          answer.response === 1 &&
          fs.realpathSync(job.folder) === job.folder
        ) {
          jobQueue.approve(job.id);
          refresh(true).catch(() => {});
        }
      }
      if (request?.action === 'batch') {
        const pending = jobQueue
          .state()
          .jobs.filter((job) => ['queued', 'waiting'].includes(job.status));
        if (!pending.length || jobQueue.state().active) return jobQueue.state();
        for (const job of pending)
          if (fs.realpathSync(job.folder) !== job.folder) return null;
        const answer = await dialog.showMessageBox(dashboard, {
          type: 'question',
          buttons: ['Cancelar', 'Autorizar este lote'],
          defaultId: 0,
          cancelId: 0,
          message:
            '¿Ejecutar automáticamente estas ' +
            pending.length +
            ' revisiones con Codex?',
          detail:
            'Puede consumir cuota y enviar a OpenAI los archivos consultados. Solo lectura. Se comprobará una cuota oficial reciente entre tareas. El umbral no limita el coste de una tarea ya iniciada. Solo se autoriza esta lista; los trabajos nuevos y el reinicio requieren otra autorización.\n\n' +
            pending
              .map(
                (job) =>
                  job.title +
                  ' · mínimo ' +
                  job.minimum +
                  '% · ' +
                  job.folder +
                  '\n' +
                  job.prompt,
              )
              .join('\n\n'),
        });
        if (answer.response === 1) {
          jobQueue.approveBatch(pending.map((job) => job.id));
          refresh(true).catch(() => {});
        }
        return jobQueue.state();
      }
      if (request?.action === 'remove') return jobQueue.remove(request.id);
      if (request?.action === 'pause') return jobQueue.pause();
      if (request?.action === 'cancel') return jobQueue.cancel(request.id);
      return jobQueue.state();
    } catch {
      return null;
    }
  });
  ipcMain.handle('providers:state', (event) =>
    ['dashboard', 'flyout'].includes(senderRole(event))
      ? activationGuard.state()
      : [],
  );
  ipcMain.handle('providers:check', async (event, id) => {
    if (senderRole(event) !== 'dashboard') return null;
    const result = await activationGuard.check(id);
    broadcast('providers:state', activationGuard.state());
    return result;
  });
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
  ipcMain.handle('provider:toggle', async (event, request) => {
    if (
      !['dashboard', 'flyout'].includes(senderRole(event)) ||
      typeof request?.enabled !== 'boolean'
    )
      return null;
    const next = settingsStore.get();
    const provider = next.providers.find(
      (provider) => provider.id === request.id,
    );
    if (!provider) return null;
    provider.enabled = request.enabled;
    const safe = await activationGuard.persist(next);
    broadcast('providers:state', activationGuard.state());
    return safe;
  });
  ipcMain.handle('settings:get', (e) =>
    senderRole(e) ? settingsStore.get() : null,
  );
  ipcMain.handle('settings:set', async (event, value) => {
    if (!['dashboard', 'flyout'].includes(senderRole(event)))
      return settingsStore.get();
    const safe = await activationGuard.persist(
      require('./settings').validateSettings(value),
    );
    broadcast('providers:state', activationGuard.state());
    return safe;
  });
  ipcMain.handle('settings:reset', (e) =>
    senderRole(e) === 'dashboard' ? settingsStore.reset() : settingsStore.get(),
  );
  ipcMain.handle('app:info', (e) =>
    senderRole(e)
      ? {
          shortcuts: shortcutStatus,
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
    if (
      role === 'flyout' &&
      ['showWidget', 'hideWidget', 'recoverWidget'].includes(request.name)
    )
      flyout.keepOpen();
    if (request.name === 'toggleFullscreen' && role === 'dashboard') {
      dashboard.setFullScreen(!dashboard.isFullScreen());
      return dashboard.isFullScreen();
    }
    if (request.name === 'openSupport' && role === 'dashboard') {
      await shell.openExternal('https://ko-fi.com/yeremyacu');
      return true;
    }
    if (request.name === 'refresh') return refresh(true);
    if (request.name === 'toggleLockPosition' && role === 'flyout') {
      const next = settingsStore.get();
      next.behavior.lockPosition = !next.behavior.lockPosition;
      return settingsStore.set(next);
    }
    if (
      request.name === 'setWidgetOpacity' &&
      role === 'flyout' &&
      Number.isFinite(request.value) &&
      request.value >= 0 &&
      request.value <= 1
    ) {
      const next = settingsStore.get();
      next.appearance.backgroundOpacity = request.value;
      return settingsStore.set(next);
    }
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
    activationGuard.invalidate(request.id);
    const next = settingsStore.get();
    const provider = next.providers.find(
      (provider) => provider.id === request.id,
    );
    if (provider) {
      provider.enabled = false;
      settingsStore.set(next);
    }
    broadcast('providers:state', activationGuard.state());
    refresh(true).catch(() => {});
    return true;
  });
  ipcMain.handle('provider:secret-forget', (e, id) => {
    if (senderRole(e) !== 'dashboard' || id !== 'openrouter') return false;
    secretStore.forget(id);
    activationGuard.invalidate(id);
    const next = settingsStore.get();
    const provider = next.providers.find((provider) => provider.id === id);
    if (provider) {
      provider.enabled = false;
      settingsStore.set(next);
    }
    broadcast('providers:state', activationGuard.state());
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
      jobQueue = createJobQueue(stateDir, {
        execute: (job, signal) =>
          codexProvider.executeReview(job, signal, stateDir),
        changed: (state) => {
          if (dashboard && !dashboard.isDestroyed())
            dashboard.webContents.send('jobs:changed', state);
        },
      });
      historyStore = createHistoryStore(stateDir);
      secretStore = createSecretStore(stateDir, safeStorage);
      activationGuard = createActivationGuard({
        catalog: providerCatalog,
        settingsStore,
        demo: process.env.QUOTA_ORB_DEMO === '1',
        readUsage: (id, settings) =>
          providerCatalog
            .find((provider) => provider.id === id)
            .getUsage(settings, { secrets: secretStore }),
      });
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
      flyout = createFlyout(started.port, { settingsStore });
      trayController = createTray({
        settingsStore,
        widget,
        dashboard: openDashboard,
        flyout,
        onQuit: () => {
          quitting = true;
          app.quit();
        },
      });
      registerIpc();
      configureShortcuts();
      scheduleUpdateChecks();
      setAutostart(settingsStore.get());
      resetRefreshTimer(settingsStore.get());
      let previous = settingsStore.get();
      settingsStore.onChanged((settings) => {
        applyTitleBarTheme(dashboard, settings.appAppearance);
        if (
          settings.behavior.shortcutsEnabled !==
          previous.behavior.shortcutsEnabled
        )
          configureShortcuts();
        if (settings.behavior.language !== previous.behavior.language)
          trayController.update(usageService.last());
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
          [
            'providers',
            'primaryMetric',
            'providerMetrics',
            'privacy',
            'sources',
          ].some(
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
          : watchCodexSessions(() => {
              if (settingsStore.get().providers.some(
                (provider) => provider.id === 'codex' && provider.enabled,
              )) refresh(true).catch(() => {});
            });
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
  jobQueue?.dispose();
  globalShortcut.unregisterAll();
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
