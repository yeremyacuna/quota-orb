'use strict';
// Render real UI assets with synthetic data; never load provider adapters or credentials.
const fs = require('node:fs');  // files
const path = require('node:path'); // root
const http = require('node:http'); // http server

const { spawn } = require('node:child_process');

// New Captures Directories
const root = path.resolve(__dirname, '..');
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
  { id: 'openrouter', name: 'OpenRouter', availability: 'experimental', requiresKey: true }, 
  ...['grok', 'opencode', 'deepseek', 'mistral'].map((id) => ({id,  name: id, availability: 'manual'})),
];

let scenario = {};

function usage() {
  const now = Date.now();

  const weekly = { status: 'ok', remaining: 86, resetsAt: now / 1000 + 432000 };
  const fiveHour = { status: 'ok', remaining: 74, resetsAt: now / 1000 + 10800 };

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

  if (scenario.weeklyOnly) 
  {
    const provider = result.providers.find(
      (provider) => provider.id === 'antigravity',
    );
    if (provider) 
    {
      provider.fiveHour = { status: 'nodata' };
      provider.weekly = { ...weekly, remaining: 98.2 };
      provider.metric = { ...provider.weekly, label: 'week' };
    }
  }
  return result;
}

function bridge() {
  const previewSettings = structuredClone(settings);
  if (scenario.language) previewSettings.behavior.language = scenario.language;
  if (scenario.weeklyOnly)
    previewSettings.providerMetrics.antigravity = 'weekly';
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

  const callbacks={};let mockVisible=false;
  window.quotaOrb={
    jobsAction:async()=>({paused:true,automatic:false,jobs:[]}),onJobs:()=>()=>{},preferencesAction:async()=>false,
    getProviderState:async()=>['codex','claude','antigravity','openrouter','grok','opencode','deepseek','mistral'].map(id=>({id,supported:['codex','claude','antigravity','openrouter'].includes(id),ready:['codex','antigravity'].includes(id),reason:['codex','antigravity'].includes(id)?'ok':'unsupported'})),checkProvider:async()=>({ready:false}),onProviderState:()=>()=>{},
    getSettings:async()=>demoSettings,saveSettings:async s=>s,resetSettings:async()=>demoSettings,
    getAppInfo:async()=>({version:${JSON.stringify(version)},encryptionAvailable:false}),
    getSetupState:async()=>[{id:'codex',installed:true},{id:'claude',installed:false},{id:'antigravity',installed:true}],setupAction:async()=>false,
    getUpdateState:async()=>({phase:'available',currentVersion:'${version}',version:'3.1.0'}),updateAction:async()=>({phase:'disabled'}),onUpdate:()=>{},
    onWidgetVisibilityAnimation:fn=>{callbacks.visibility=fn},detailsReady:()=>callbacks.visibility?.(true),closeDetails:()=>{},
    toggleProvider:async(id,enabled)=>{demoSettings.providers.find(p=>p.id===id).enabled=enabled;return demoSettings},
    action:async(name,value)=>{if(name==='showWidget')return mockVisible=true;if(name==='hideWidget')return mockVisible=false;if(name==='widgetState')return mockVisible;if(name==='refresh')return await(await fetch('/api/usage')).json();if(name==='toggleLockPosition'){demoSettings.behavior.lockPosition=!demoSettings.behavior.lockPosition;return demoSettings;}if(name==='setWidgetOpacity'){demoSettings.appearance.backgroundOpacity=value;return demoSettings;}return false;},connectClaude:async()=>({launched:false}),connectGemini:async()=>({launched:false}),openAntigravity:async()=>({launched:false}),
    saveProviderSecret:async()=>false,forgetProviderSecret:async()=>false,
    onSettings:()=>()=>{},onUsageRefresh:()=>()=>{},onUsage:()=>()=>{},
    onExpanded:fn=>{callbacks.expanded=fn},widgetHover:()=>{},widgetLayout:()=>{},dragStart:()=>{},dragMove:()=>{},dragEnd:()=>{}
  };
  window.addEventListener('load',()=>setTimeout(()=>{
    const p=new URLSearchParams(location.search);
    if(p.get('section')) location.hash=p.get('section');
    if(p.has('expanded')) callbacks.expanded?.({phase:'open',expanded:true,compactHeight:128,alignBottom:p.has('up')});
    document.getElementById('widget')?.classList.add('close-visible');
    document.title='Quota Orb synthetic UI preview';
  },250));`;
}

const server = http.createServer((req, res) => 
{
  const url = new URL(req.url, 'http://127.0.0.1');

  if (url.pathname === '/api/usage' || url.pathname === '/api/providers') 
  {
    res.setHeader('Content-Type', 'application/json');
    return res.end(
      JSON.stringify(url.pathname.endsWith('usage') ? usage() : catalog),
    );
  }

  if (url.pathname === '/preview-bridge.js') 
  {
    res.setHeader('Content-Type', 'application/javascript');
    return res.end(bridge());
  }

  let file = url.pathname.startsWith('/assets/') ? path.join(root, url.pathname) : path.join(root, 'src/ui', url.pathname);

  if (url.pathname.endsWith('/')) file = path.join(file, 'index.html');
  if (
    !file.startsWith(path.join(root, 'src/ui') + path.sep) &&
    !file.startsWith(path.join(root, 'assets') + path.sep)
  ) {
    res.writeHead(403);
    return res.end();
  }
  try 
  {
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
  } 
  catch 
  {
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

  try 
  {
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
        expression: `location.hash=${JSON.stringify(section)}`,
      });
    await new Promise((r) => setTimeout(r, 400));
    if (name.startsWith('flyout')) {
      const measured = await send('Runtime.evaluate', {
        expression:
          "Math.ceil(document.querySelector('main').getBoundingClientRect().height)",
        returnByValue: true,
      });
      const compactHeight = measured.result.value;
      if (compactHeight > 430)
        throw new Error('Flyout is unexpectedly tall: ' + compactHeight);
      await send('Runtime.evaluate', {
        expression:
          "document.querySelector('[data-provider=codex]').click();true",
      });
      await new Promise((resolve) => setTimeout(resolve, 80));
      const toggled = await send('Runtime.evaluate', {
        expression:
          "quotaOrb.getSettings().then(s=>s.providers.find(p=>p.id==='codex').enabled)",
        awaitPromise: true,
        returnByValue: true,
      });
      if (toggled.result.value !== false)
        throw new Error('Provider switch failed');
      await send('Runtime.evaluate', {
        expression:
          "document.querySelector('[data-provider=codex]').click();document.getElementById('toggle').click();true",
      });
      await new Promise((resolve) => setTimeout(resolve, 80));
      const visible = await send('Runtime.evaluate', {
        expression:
          "document.getElementById('toggle').getAttribute('aria-pressed')",
        returnByValue: true,
      });
      if (visible.result.value !== 'true')
        throw new Error('Quick widget visibility failed');
      if (name === 'flyout-expanded')
        await send('Runtime.evaluate', {
          expression:
            "document.getElementById('history-panel').open=true;document.getElementById('placement').open=true;true",
        });
      const heightResult = await send('Runtime.evaluate', {
        expression:
          "Math.ceil(document.querySelector('main').getBoundingClientRect().height)",
        returnByValue: true,
      });
      await send('Emulation.setDeviceMetricsOverride', {
        width,
        height: heightResult.result.value,
        deviceScaleFactor: 1,
        mobile: false,
      });
      console.log(
        'Verified compact height, provider switch and widget activation: ' +
          compactHeight +
          ' px',
      );
    }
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
    await capture(
      'flyout',
      '/flyout/?second=1&weeklyOnly=1&language=es',
      320,
      430,
    );
    await capture(
      'flyout-expanded',
      '/flyout/?second=1&weeklyOnly=1&language=es',
      320,
      650,
    );
    await capture(
      'dashboard-spanish',
      '/dashboard/?second=1&weeklyOnly=1&language=es&section=providers',
      1100,
      850,
    );
    await capture(
      'widget-mixed-windows',
      '/widget/?second=1&weeklyOnly=1&language=es',
      256,
      128,
    );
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
