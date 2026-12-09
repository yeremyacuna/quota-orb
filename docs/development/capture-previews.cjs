'use strict';
// Render real UI assets with synthetic data; never load provider adapters or credentials.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const root = path.resolve(__dirname, '../..');
const output = path.join(root, 'docs/images/current');
const profileRoot = path.join(root, '.local/docs-preview');
const settings = structuredClone(require(path.join(root, 'src/settings')).DEFAULTS);
const version = require(path.join(root, 'package.json')).version;
settings.behavior.launchAtLogin = false;
settings.privacy.claudeAutoRefresh = false;
const edge = process.env.QUOTA_ORB_PREVIEW_BROWSER || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const catalog = [
  { id: 'codex', name: 'Codex', availability: 'supported' },
  { id: 'claude', name: 'Claude', availability: 'experimental' },
  { id: 'gemini', name: 'Gemini', availability: 'manual' },
  { id: 'openrouter', name: 'OpenRouter', availability: 'experimental', requiresKey: true },
  ...['grok', 'opencode', 'deepseek', 'mistral'].map(id => ({ id, name: id, availability: 'manual' }))
];
function usage() {
  const now = Date.now();
  const weekly = { status: 'ok', remaining: 86, resetsAt: now / 1000 + 432000 };
  const fiveHour = { status: 'ok', remaining: 74, resetsAt: now / 1000 + 10800 };
  return { updatedAt: now, providers: [
    { id: 'codex', name: 'Codex', enabled: true, status: 'ok', updatedAt: now - 120000, stale: false,
      metric: { ...fiveHour, label: '5 h' }, weekly, fiveHour,
      history: [94, 92, 90, 89, 88, 87, 86].map((n, i) => ({ at: now - (6-i)*86400000, weeklyRemaining: n })), projectionAt: null },
    { id: 'claude', name: 'Claude', enabled: true, status: 'noauth', hint: 'Synthetic preview: no account connected.' }
  ] };
}
function bridge() {
  return `const demoSettings=${JSON.stringify(settings)};
  const callbacks={};
  window.quotaOrb={
    getSettings:async()=>demoSettings,saveSettings:async s=>s,resetSettings:async()=>demoSettings,
    getAppInfo:async()=>({version:${JSON.stringify(version)},encryptionAvailable:false}),
    action:async()=>({}),connectClaude:async()=>({launched:false}),connectGemini:async()=>({launched:false}),
    saveProviderSecret:async()=>false,forgetProviderSecret:async()=>false,
    onSettings:()=>()=>{},onUsageRefresh:()=>()=>{},onUsage:()=>()=>{},
    onExpanded:fn=>{callbacks.expanded=fn},widgetHover:()=>{},widgetLayout:()=>{},dragStart:()=>{},dragMove:()=>{},dragEnd:()=>{}
  };
  window.addEventListener('load',()=>setTimeout(()=>{
    const p=new URLSearchParams(location.search);
    if(p.get('section')) document.getElementById(p.get('section'))?.scrollIntoView();
    if(p.has('expanded')) callbacks.expanded?.(true);
    document.title='Quota Orb synthetic UI preview';
  },250));`;
}
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  if (url.pathname === '/api/usage' || url.pathname === '/api/providers') {
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify(url.pathname.endsWith('usage') ? usage() : catalog));
  }
  if (url.pathname === '/preview-bridge.js') { res.setHeader('Content-Type','application/javascript'); return res.end(bridge()); }
  let file = url.pathname.startsWith('/assets/') ? path.join(root, url.pathname) : path.join(root, 'src/ui', url.pathname);
  if (url.pathname.endsWith('/')) file = path.join(file, 'index.html');
  if (!file.startsWith(path.join(root,'src/ui')+path.sep) && !file.startsWith(path.join(root,'assets')+path.sep)) { res.writeHead(403); return res.end(); }
  try {
    let data = fs.readFileSync(file);
    const ext = path.extname(file);
    res.setHeader('Content-Type', ({'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png'})[ext] || 'application/octet-stream');
    if(ext === '.html') data = data.toString().replace('<head>', '<head><script src="/preview-bridge.js"></script>');
    res.end(data);
  } catch { res.writeHead(404); res.end(); }
});
async function capture(name, route, width, height) {
  const profile = path.join(profileRoot, name + '-' + Date.now());
  const child = spawn(edge, ['--headless', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
    '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
  let socket;
  try {
    const portFile = path.join(profile, 'DevToolsActivePort');
    for (let i=0; !fs.existsSync(portFile) && i<100; i++) await new Promise(r=>setTimeout(r,100));
    const port = Number(fs.readFileSync(portFile,'utf8').split('\n')[0]);
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    socket = new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
    await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
    let id=0; const waiting=new Map();
    socket.onmessage=event=>{const m=JSON.parse(event.data);if(waiting.has(m.id)){const {resolve,reject,timer}=waiting.get(m.id);clearTimeout(timer);waiting.delete(m.id);m.error?reject(new Error(m.error.message)):resolve(m.result);}};
    const send=(method,params={})=>new Promise((resolve,reject)=>{const key=++id;const timer=setTimeout(()=>reject(new Error('CDP timeout '+method)),10000);waiting.set(key,{resolve,reject,timer});socket.send(JSON.stringify({id:key,method,params}));});
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await send('Page.navigate',{url:`http://127.0.0.1:${server.address().port}${route}`});
    await new Promise(r=>setTimeout(r,1200));
    const section = new URL('http://preview'+route).searchParams.get('section');
    if(section) await send('Runtime.evaluate',{expression:`document.getElementById(${JSON.stringify(section)}).scrollIntoView({behavior:'instant',block:'start'})`});
    await new Promise(r=>setTimeout(r,400));
    const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
    fs.writeFileSync(path.join(output,name+'.png'),Buffer.from(shot.data,'base64'));
    console.log('Captured '+name);
  } finally {socket?.close();child.kill();}
}
server.listen(0,'127.0.0.1',async()=>{
  try {
    fs.mkdirSync(output,{recursive:true});fs.mkdirSync(profileRoot,{recursive:true});
    await capture('dashboard','/dashboard/',1100,850);
    await capture('dashboard-appearance','/dashboard/?section=appearance',1100,850);
    await capture('dashboard-accounts','/dashboard/?section=accounts',1100,850);
    await capture('dashboard-narrow','/dashboard/',640,850);
    await capture('widget','/widget/',220,180);
    await capture('widget-hover','/widget/?expanded=1',420,310);
    await capture('flyout','/flyout/',380,620);
  } catch(error) { console.error(error.message);process.exitCode=1; }
  finally {server.close();}
});