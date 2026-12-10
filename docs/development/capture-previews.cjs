'use strict';
// Render real UI assets with synthetic data; never load provider adapters or credentials.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const root = path.resolve(__dirname, '../..');
const output = path.join(root, 'docs/images/current');
const profileRoot = path.join(root, '.local/docs-preview');
const settings = structuredClone(
  require(path.join(root, 'src/settings')).DEFAULTS,
);
const version = require(path.join(root, 'package.json')).version;
settings.providers = [
  { id: 'codex', enabled: true },
  { id: 'claude', enabled: false },
];
settings.behavior.launchAtLogin = false;
settings.privacy.claudeAutoRefresh = false;
const edge =
  process.env.QUOTA_ORB_PREVIEW_BROWSER ||
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const catalog = [
  { id: 'codex', name: 'Codex', availability: 'supported' },
  { id: 'claude', name: 'Claude', availability: 'experimental' },
  { id: 'antigravity', name: 'Antigravity', availability: 'supported' },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    availability: 'experimental',
    requiresKey: true,
  },
  ...['grok', 'opencode', 'deepseek', 'mistral'].map((id) => ({
    id,
    name: id,
    availability: 'manual',
  })),
];
let scenario = {};
function usage() {
  const now = Date.now();
  const weekly = { status: 'ok', remaining: 86, resetsAt: now / 1000 + 432000 };
  const fiveHour = {
    status: 'ok',
    remaining: 74,
    resetsAt: now / 1000 + 10800,
  };
  const result = {
    updatedAt: now,
    providers: [
      {
        id: 'codex',
        name: 'Codex',
        enabled: true,
        status: 'ok',
        updatedAt: now - 120000,
        stale: false,
        metric: { ...fiveHour, label: '5 h' },
        weekly,
        fiveHour,
        history: [94, 92, 90, 89, 88, 87, 86].map((n, i) => ({
          at: now - (6 - i) * 86400000,
          weeklyRemaining: n,
        })),
        projectionAt: null,
      },
      {
        id: 'claude',
        name: 'Claude',
        enabled: true,
        status: 'noauth',
        hint: 'Synthetic preview: no account connected.',
      },
    ],
  };
  if (scenario.second)
    result.providers.push({
      id: 'antigravity',
      name: 'Antigravity',
      enabled: true,
      status: 'ok',
      connected: true,
      updatedAt: now,
      metric: { ...fiveHour, remaining: 65, label: '5 h' },
      weekly: { ...weekly, remaining: 90 },
      fiveHour: { ...fiveHour, remaining: 65 },
    });
  return result;
}
function bridge() {
  const previewSettings = structuredClone(settings);
  if (scenario.theme) previewSettings.appearance.theme = scenario.theme;
  if (scenario.scale)
    previewSettings.appearance.widgetScale = Number(scenario.scale);
  if (scenario.text)
    previewSettings.appearance.fontScale = Number(scenario.text);
  if (scenario.radius !== undefined)
    previewSettings.appearance.radius = Number(scenario.radius);
  if (scenario.orientation)
    previewSettings.appearance.orientation = scenario.orientation;
  if (scenario.second)
    previewSettings.providers.push({ id: 'antigravity', enabled: true });
  return `const demoSettings=${JSON.stringify(previewSettings)};
  const callbacks={};
  window.quotaOrb={
    getSettings:async()=>demoSettings,saveSettings:async s=>s,resetSettings:async()=>demoSettings,
    getAppInfo:async()=>({version:${JSON.stringify(version)},encryptionAvailable:false}),
    getSetupState:async()=>[{id:'codex',installed:true},{id:'claude',installed:false},{id:'antigravity',installed:true}],setupAction:async()=>false,
    getUpdateState:async()=>({phase:'available',currentVersion:'2.1.0',version:'2.2.0'}),updateAction:async()=>({phase:'disabled'}),onUpdate:()=>{},
    onWidgetVisibilityAnimation:fn=>{callbacks.visibility=fn},detailsReady:()=>callbacks.visibility?.(true),closeDetails:()=>{},
    action:async()=>false,connectClaude:async()=>({launched:false}),connectGemini:async()=>({launched:false}),openAntigravity:async()=>({launched:false}),
    saveProviderSecret:async()=>false,forgetProviderSecret:async()=>false,
    onSettings:()=>()=>{},onUsageRefresh:()=>()=>{},onUsage:()=>()=>{},
    onExpanded:fn=>{callbacks.expanded=fn},widgetHover:()=>{},widgetLayout:()=>{},dragStart:()=>{},dragMove:()=>{},dragEnd:()=>{}
  };
  window.addEventListener('load',()=>setTimeout(()=>{
    const p=new URLSearchParams(location.search);
    if(p.get('section')) document.getElementById(p.get('section'))?.scrollIntoView();
    if(p.has('expanded')) callbacks.expanded?.({phase:'open',expanded:true,compactHeight:128,alignBottom:p.has('up')});
    document.getElementById('widget')?.classList.add('close-visible');
    document.title='Quota Orb synthetic UI preview';
  },250));`;
}
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  if (url.pathname === '/api/usage' || url.pathname === '/api/providers') {
    res.setHeader('Content-Type', 'application/json');
    return res.end(
      JSON.stringify(url.pathname.endsWith('usage') ? usage() : catalog),
    );
  }
  if (url.pathname === '/preview-bridge.js') {
    res.setHeader('Content-Type', 'application/javascript');
    return res.end(bridge());
  }
  let file = url.pathname.startsWith('/assets/')
    ? path.join(root, url.pathname)
    : path.join(root, 'src/ui', url.pathname);
  if (url.pathname.endsWith('/')) file = path.join(file, 'index.html');
  if (
    !file.startsWith(path.join(root, 'src/ui') + path.sep) &&
    !file.startsWith(path.join(root, 'assets') + path.sep)
  ) {
    res.writeHead(403);
    return res.end();
  }
  try {
    let data = fs.readFileSync(file);
    const ext = path.extname(file);
    res.setHeader(
      'Content-Type',
      {
        '.html': 'text/html',
        '.js': 'application/javascript',
        '.css': 'text/css',
        '.png': 'image/png',
      }[ext] || 'application/octet-stream',
    );
    if (ext === '.html')
      data = data
        .toString()
        .replace('<head>', '<head><script src="/preview-bridge.js"></script>');
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
async function capture(name, route, width, height) {
  scenario = Object.fromEntries(new URL('http://preview' + route).searchParams);
  const profile = path.join(profileRoot, name + '-' + Date.now());
  const child = spawn(
    edge,
    [
      '--headless',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-networking',
      '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
      '--remote-debugging-port=0',
      '--user-data-dir=' + profile,
      'about:blank',
    ],
    { windowsHide: true, stdio: 'ignore' },
  );
  let socket;
  try {
    const portFile = path.join(profile, 'DevToolsActivePort');
    for (let i = 0; !fs.existsSync(portFile) && i < 100; i++)
      await new Promise((r) => setTimeout(r, 100));
    let port;
    // Edge may briefly hold this file while writing it on Windows.
    for (let attempt = 0; attempt < 50 && !port; attempt++) {
      try {
        port = Number(fs.readFileSync(portFile, 'utf8').split('\n')[0]) || null;
      } catch (error) {
        if (!['ENOENT', 'EBUSY', 'EACCES'].includes(error.code)) throw error;
      }
      if (!port) await new Promise((resolve) => setTimeout(resolve, 100));
    }
    if (!port)
      throw new Error('Preview browser did not expose a debugging port');
    const targets = await (
      await fetch(`http://127.0.0.1:${port}/json/list`)
    ).json();
    socket = new WebSocket(
      targets.find((t) => t.type === 'page').webSocketDebuggerUrl,
    );
    await new Promise((resolve, reject) => {
      socket.onopen = resolve;
      socket.onerror = reject;
    });
    let id = 0;
    const waiting = new Map();
    socket.onmessage = (event) => {
      const m = JSON.parse(event.data);
      if (waiting.has(m.id)) {
        const { resolve, reject, timer } = waiting.get(m.id);
        clearTimeout(timer);
        waiting.delete(m.id);
        m.error ? reject(new Error(m.error.message)) : resolve(m.result);
      }
    };
    const send = (method, params = {}) =>
      new Promise((resolve, reject) => {
        const key = ++id;
        const timer = setTimeout(
          () => reject(new Error('CDP timeout ' + method)),
          10000,
        );
        waiting.set(key, { resolve, reject, timer });
        socket.send(JSON.stringify({ id: key, method, params }));
      });
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await send('Page.navigate', {
      url: `http://127.0.0.1:${server.address().port}${route}`,
    });
    await new Promise((r) => setTimeout(r, 1200));
    const section = new URL('http://preview' + route).searchParams.get(
      'section',
    );
    if (section)
      await send('Runtime.evaluate', {
        expression: `document.getElementById(${JSON.stringify(section)}).scrollIntoView({behavior:'instant',block:'start'})`,
      });
    await new Promise((r) => setTimeout(r, 400));
    if (name.startsWith('single-')) {
      const geometry = await send('Runtime.evaluate', {
        expression: `JSON.stringify((()=>{const w=document.getElementById('widget').getBoundingClientRect();const r=document.querySelector('.ring').getBoundingClientRect();const b=document.getElementById('widget-close').getBoundingClientRect();const icon=document.querySelector('#widget-close svg').getBoundingClientRect();return {center:Math.abs(r.x+r.width/2-w.x-w.width/2),closeCenter:Math.abs(b.x+b.width/2-icon.x-icon.width/2),tooltip:!!document.querySelector('.provider[title]')}})())`,
        returnByValue: true,
      });
      const measured = JSON.parse(geometry.result.value);
      if (measured.center > 1 || measured.closeCenter > 1 || measured.tooltip)
        throw new Error(
          'Widget geometry regression: ' + JSON.stringify(measured),
        );
      console.log(
        'Verified centering, close alignment and no native tooltip: ' + name,
      );
    }
    const shot = await send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: false,
    });
    fs.writeFileSync(
      path.join(output, name + '.png'),
      Buffer.from(shot.data, 'base64'),
    );
    console.log('Captured ' + name);
  } finally {
    socket?.close();
    child.kill();
  }
}
server.listen(0, '127.0.0.1', async () => {
  try {
    fs.mkdirSync(output, { recursive: true });
    fs.mkdirSync(profileRoot, { recursive: true });
    await capture('dashboard', '/dashboard/?second=1', 1100, 850);
    await capture(
      'dashboard-updates',
      '/dashboard/?second=1&section=updates',
      1100,
      850,
    );
    await capture(
      'dashboard-appearance',
      '/dashboard/?second=1&section=appearance',
      1100,
      850,
    );
    await capture(
      'dashboard-accounts',
      '/dashboard/?second=1&section=accounts',
      1100,
      850,
    );
    await capture('dashboard-narrow', '/dashboard/?second=1', 640, 850);
    await capture('widget', '/widget/?second=1', 256, 128);
    await capture('widget-hover', '/widget/?details=1&second=1', 256, 380);
    await capture('flyout', '/flyout/?second=1', 360, 660);
    await capture('single-light', '/widget/?theme=light&radius=0', 128, 128);
    await capture('single-large', '/widget/?scale=2&radius=32', 256, 256);
    await capture('two-horizontal', '/widget/?second=1', 256, 128);
    await capture(
      'two-vertical',
      '/widget/?second=1&orientation=vertical',
      128,
      240,
    );
    await capture('edge-bottom', '/widget/?details=1&second=1&up=1', 256, 380);
    await capture('compact-small', '/widget/?scale=.75&text=.75', 96, 96);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    server.close();
  }
});
