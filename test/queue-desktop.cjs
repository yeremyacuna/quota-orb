'use strict';
// Native renderer/IPC/queue integration with a fake executor. No model turn or account read.
const { app, BrowserWindow, dialog } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const output = path.join(root, '.local/queue-desktop');
const fixture = path.join(output, 'fixture');
fs.mkdirSync(fixture, { recursive: true });
fs.writeFileSync(
  path.join(fixture, 'README.md'),
  'Synthetic review fixture. No private files.',
);
app.setPath('userData', path.join(output, 'profile'));
app.getVersion = () => require(path.join(root, 'package.json')).version;
app.disableHardwareAcceleration();
process.env.QUOTA_ORB_DEMO = '1';
process.env.QUOTA_ORB_NO_REFRESH = '1';
process.env.QUOTA_ORB_NO_AUTOSTART = '1';
const { validateSettings } = require('../src/settings');
fs.mkdirSync(app.getPath('userData'), { recursive: true });
fs.writeFileSync(
  path.join(app.getPath('userData'), 'settings.json'),
  JSON.stringify(
    validateSettings({ behavior: { language: 'es', checkUpdates: false } }),
  ),
);
// Each run owns a new queue. Never load or clear the actual user's jobs.
const queueFile = path.join(app.getPath('userData'), 'jobs.json');
fs.writeFileSync(queueFile, '[]');
const jobsModule = require('../src/jobs');
const createQueue = jobsModule.createJobQueue;
let queue;
let finish;
let executions = 0;
let confirmations = 0;
jobsModule.createJobQueue = (directory, options) => {
  queue = createQueue(directory, {
    ...options,
    execute: (_job, signal) => {
      executions++;
      return new Promise((resolve, reject) => {
        finish = resolve;
        signal.addEventListener(
          'abort',
          () => reject(new Error('Synthetic cancellation')),
          { once: true },
        );
      });
    },
  });
  return queue;
};
dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [fixture] });
dialog.showSaveDialog = async () => ({ canceled: false, filePath: path.join(output, 'review.md') });
dialog.showMessageBox = async (_owner, options) => {
  assert.ok(options.message.includes('cuota'));
  assert.ok(options.detail.includes(fixture));
  confirmations++;
  return { response: 1 };
};
require('../src/main');
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function observed(remaining) {
  const now = Date.now();
  return {
    providers: [
      {
        id: 'codex',
        enabled: true,
        stale: false,
        source: 'Codex account (official CLI)',
        updatedAt: now,
        fiveHour: { status: 'ok', remaining, resetsAt: now / 1000 + 1800 },
      },
    ],
  };
}
app.whenReady().then(async () => {
  try {
    let dashboard;
    for (let attempt = 0; attempt < 60; attempt++) {
      dashboard = BrowserWindow.getAllWindows().find((win) =>
        win.webContents.getURL().includes('/dashboard/'),
      );
      if (dashboard && !dashboard.webContents.isLoading()) break;
      await wait(100);
    }
    assert.ok(dashboard);
    dashboard.webContents.setBackgroundThrottling(false);
    const evaluate = (expression) =>
      dashboard.webContents.executeJavaScript(expression);
    await wait(900);
    await evaluate("location.hash='jobs';true");
    async function capture(name) {
      dashboard.show();
      dashboard.focus();
      // Screenshots use a neutral fixture alias; never publish a personal home path.
      await evaluate("(()=>{document.querySelectorAll('#job-folder-label,.job-folder').forEach(element=>element.textContent='[CARPETA DE PRUEBA]');const list=document.getElementById('job-list');scrollTo({top:Math.max(0,list.getBoundingClientRect().top+scrollY-60),behavior:'instant'});return true})()");
      await wait(300);
      const phase = await evaluate("document.getElementById('job-list').textContent");
      const expected = { 'queue-pending':'En cola', 'queue-waiting':'Esperando cuota', 'queue-running':'En curso', 'queue-result':'Completada', 'queue-cancelled':'Cancelada' }[name];
      assert.ok(phase.includes(expected), name + ' must show its actual queue state');
      if (process.env.QUOTA_ORB_TEST_SCREENSHOTS === '0') return;
      const debug = dashboard.webContents.debugger;
      debug.attach('1.3');
      try {
        const screenshot = await debug.sendCommand('Page.captureScreenshot', { format:'png', fromSurface:true });
        fs.writeFileSync(path.join(output,name+'.png'), Buffer.from(screenshot.data,'base64'));
      } finally { debug.detach(); }
    }
    await evaluate(
      "document.getElementById('job-title').value='PRUEBA SIMULADA · revisar fixture';document.getElementById('job-prompt').value='Ejecutor simulado: comprobar una revisión sin llamadas a modelos.';document.getElementById('job-minimum').value='70';document.getElementById('job-folder').click();true",
    );
    await wait(80);
    await evaluate("document.getElementById('job-preview').click();true");
    assert.equal(await evaluate("document.getElementById('job-preview-panel').open"), true);
    assert.equal(await evaluate("document.querySelector('#job-preview-panel pre').textContent.includes('70%')"), true);
    assert.equal(executions, 0);
    assert.equal(queue.state().jobs.length, 0);
    await evaluate("document.getElementById('job-add').click();true");
    await wait(100);
    assert.equal(queue.state().jobs.length, 1);
    assert.equal(executions, 0);
    await capture('queue-pending');
    await evaluate("document.querySelector('[data-start-job]').click();true");
    await wait(100);
    assert.equal(confirmations, 1);
    await queue.tick(observed(60));
    assert.equal(queue.state().jobs[0].status, 'waiting');
    assert.equal(executions, 0);
    await capture('queue-waiting');
    const running = queue.tick(observed(80));
    await wait(80);
    assert.equal(queue.state().jobs[0].status, 'running');
    assert.equal(executions, 1);
    await capture('queue-running');
    finish(
      'Resultado del ejecutor SIMULADO: revisión terminada.\n<script>window.injected=true</script>',
    );
    await running;
    await wait(100);
    assert.equal(queue.state().jobs[0].status, 'completed');
    await queue.tick(observed(75));
    await evaluate("document.querySelector('[data-export-job]').click();true");
    await wait(100);
    const exported = fs.readFileSync(path.join(output, 'review.md'), 'utf8');
    assert.ok(exported.includes('Antes: 80%'));
    assert.ok(exported.includes('Después: 75%'));
    assert.ok(exported.includes('<script>window.injected=true</script>'));
    assert.equal(executions, 1, 'Exporting must not execute another review');
    await evaluate(
      "document.querySelector('#job-list details').open=true;true",
    );
    assert.equal(await evaluate('window.injected === true'), false);
    assert.ok(
      await evaluate(
        "document.querySelector('#job-list pre').textContent.includes('<script>')",
      ),
    );
    await capture('queue-result');
    await evaluate(
      "document.getElementById('job-title').value='PRUEBA SIMULADA · cancelar';document.getElementById('job-prompt').value='Comprobar la cancelación del ejecutor simulado.';document.getElementById('job-add').click();true",
    );
    await wait(100);
    await evaluate("document.querySelector('[data-start-job]').click();true");
    await wait(100);
    const cancelling = queue.tick(observed(80));
    await wait(50);
    await evaluate("document.querySelector('[data-cancel-job]').click();true");
    await cancelling;
    assert.equal(queue.state().jobs[1].status, 'cancelled');
    assert.equal(queue.state().paused, true);
    await capture('queue-cancelled');
    const state = queue.state();
    const report = {
      synthetic: true,
      realModelTurns: 0,
      markdownExport: true,
      confirmations,
      executions,
      waitingForQuota: true,
      resultsEscaped: true,
      cancellation: true,
      pausedAfterCompletion: state.paused,
      statuses: state.jobs.map((job) => job.status),
    };
    fs.writeFileSync(
      path.join(output, 'verification.json'),
      JSON.stringify(report, null, 2),
    );
    console.log(JSON.stringify(report));
  } catch (error) {
    console.error(error.stack);
    process.exitCode = 1;
  } finally {
    if (process.exitCode) app.exit(process.exitCode);
    else app.quit();
  }
});
