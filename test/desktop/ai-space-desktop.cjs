'use strict';
// Isolated end-to-end UI/IPC test. Fake clients; no account reads or model turns.
const
{
  app,
  BrowserWindow,
  dialog,
  ipcMain
} = require('electron');
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict');
const root = path.resolve(__dirname, "../.."),
  output = path.join(root, '.local/ai-space-test'),
  fixture = path.join(output, 'fixture');
fs.mkdirSync(fixture,
{
  recursive: true
});
fs.writeFileSync(
  path.join(fixture, 'example.js'),
  'function remaining(used) { return 100-used; }',
);
app.setPath('userData', path.join(output, 'profile'));
app.disableHardwareAcceleration();
process.env.QUOTA_ORB_DEMO = '1';
process.env.QUOTA_ORB_NO_AUTOSTART = '1';
process.env.QUOTA_ORB_NO_REFRESH = '1';
const
{
  validateSettings
} = require("../../src/settings");
fs.mkdirSync(app.getPath('userData'),
{
  recursive: true
});
fs.writeFileSync(
  path.join(app.getPath('userData'), 'settings.json'),
  JSON.stringify(
    validateSettings(
    {
      behavior:
      {
        language: 'es',
        checkUpdates: false
      }
    }),
  ),
);
// Disposable test profile only; never touch the installed queue.
fs.writeFileSync(path.join(app.getPath('userData'), 'jobs.json'), '[]');
let calls = 0,
  confirmations = 0,
  lastPrompt = '';
let pdfFilename = 'document.pdf';
let updateChecks = 0;
const handleIPC = ipcMain.handle.bind(ipcMain);
ipcMain.handle = (channel, listener) => handleIPC(channel, (event, ...arguments_) =>
{
  if (channel === 'updates:action' && arguments_[0] === 'check') updateChecks++;
  return listener(event, ...arguments_);
});
for (const id of ['codex', 'antigravity', 'claude'])
{
  const client = require("../../src/providers/" + id);
  client.workspaceExecutable = () =>
    id === 'claude' ? null : 'synthetic-client';
  if (id === 'antigravity')
    client.workspaceModels = async () => ['gemini-test-low'];
  if (id === 'codex')
  {
    client.workspaceTools = async () => (
    {
      webSearch: true,
      imageGeneration: true
    });
    client.workspaceModels = async () => ['codex-test'];
    client.workspaceModelCatalog = async () => [
    {
      model: 'codex-test',
      isDefault: true,
      defaultReasoningEffort: 'medium',
      reasoningEfforts: [
      {
        value: 'low',
        description: 'Fast'
      },
      {
        value: 'medium',
        description: 'Balanced'
      },
      {
        value: 'high',
        description: 'Deep'
      }]
    }];
  }
  client.executeWorkspace = async (job, prompt) =>
  {
    calls++;
    lastPrompt = prompt;
    if (job.prompt === 'Create illustrated PDF')
    {
      const bytes = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=',
        'base64');
      const result = JSON.stringify(
      {
        message: 'Before image\n[[image:1]]\nAfter image',
        files: [],
        images: [
        {
          kind: 'web',
          source: 'https://example.test/synthetic.png',
          caption: 'Synthetic image fixture'
        }]
      });
      return {
        result,
        partial: false,
        ...await require('../../src/ai-media').collectImages(job, result,
          app.getPath('userData'),
          {
            working: fixture,
            startedAt: Date.now(),
            signal: new AbortController().signal
          },
          {
            download: async () => bytes
          })
      };
    }
    if (job.prompt === 'Synthetic timeout') return {
      result: '',
      partial: true,
      stopReason: 'timeout'
    };
    return {
      result: job.mode === 'generate' ?
        JSON.stringify(
        {
          message: 'Ready <script>literal</script>',
          files: [
          {
            path: 'index.html',
            content: '<h1>Created safely</h1>'
          },
          {
            path: 'styles.css',
            content: 'body { color: blue; }'
          }, ],
        }) : 'Example review response',
      partial: false,
    };
  };
}
dialog.showOpenDialog = async () => (
{
  canceled: false,
  filePaths: [fixture]
});
dialog.showSaveDialog = async (_window, options) => (
{
  canceled: false,
  filePath: path.join(output, options.filters?.[0]?.extensions.includes('pdf') ?
    pdfFilename : 'report.md'),
});
dialog.showMessageBox = async () =>
{
  confirmations++;
  return {
    response: 1
  };
};
require('../../src/windows/confirmation').showConfirmation = dialog.showMessageBox;
require("../../src/main");
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
app.whenReady().then(async () =>
{
  try
  {
    let dashboard;
    for (let index = 0; index < 60; index++)
    {
      dashboard = BrowserWindow.getAllWindows().find((win) =>
        win.webContents.getURL().includes('/dashboard/'),
      );
      if (dashboard && !dashboard.webContents.isLoading()) break;
      await wait(150);
    }
    const evaluate = (expression) =>
      dashboard.webContents.executeJavaScript(expression);
    // The empty fixture first routes to Connections after async settings finish.
    // Wait for that startup transition before navigating to the section under test.
    for (let index = 0; index < 80; index++)
    {
      if (
        await evaluate(
          "location.hash === '#setup' && !!document.querySelector('#ai-provider option')",
        )
      )
        break;
      await wait(100);
    }
    await evaluate("location.hash='jobs'");
    await wait(150);
    assert.equal(
      await evaluate("document.querySelector('#page-title').textContent"),
      'Espacio IA',
    );
    assert.equal(await evaluate(
      "[...document.querySelectorAll('#ai-effort option')].some(option => option.value === 'high')"
    ), true);
    const invalidModel = await evaluate(
      "quotaOrb.workspaceAction('add',{job:{provider:'codex',mode:'ask',model:'not-in-catalog',prompt:'No files shared'}})"
    );
    assert.ok(invalidModel.error);
    const invalidEffort = await evaluate(
      "quotaOrb.workspaceAction('add',{job:{provider:'codex',mode:'ask',model:'codex-test',reasoningEffort:'unknown',prompt:'No files shared'}})"
    );
    assert.ok(invalidEffort.error);
    const formPreview = await evaluate(`(() => {
      document.querySelector('[data-ai-mode="generate"]').click();
      const model = document.querySelector('#ai-model');
      model.value = 'codex-test';
      model.dispatchEvent(new Event('change'));
      const effort = document.querySelector('#ai-effort');
      effort.value = 'high';
      effort.dispatchEvent(new Event('change'));
      document.querySelector('#ai-web').checked = true;
      document.querySelector('#ai-images').checked = true;
      document.querySelector('#ai-format').value = 'pdf';
      document.querySelector('#ai-format').dispatchEvent(new Event('change'));
      document.querySelector('#job-preview').click();
      return JSON.parse(document.querySelector('#ai-preview').textContent);
    })()`);
    assert.equal(formPreview.reasoningEffort, 'high');
    assert.equal(formPreview.allowWeb, true);
    assert.equal(formPreview.allowImages, true);
    assert.equal(formPreview.outputFormat, 'pdf');
    assert.equal(
      await evaluate(
        "document.querySelector('#ai-provider option[value=claude]').disabled",
      ),
      true,
    );
    const limitLayouts = [];
    async function verifyLimitLayout(width, language)
    {
      const geometry = await evaluate(`(() => {
        const rect = (selector) => {
          const box = document.querySelector(selector).getBoundingClientRect();
          return { top: box.top, bottom: box.bottom, left: box.left, right: box.right, height: box.height };
        };
        return {
          timeout: rect('#job-timeout'),
          minimum: rect('#job-minimum'),
          hint: rect('#ai-minutes'),
          labels: [...document.querySelectorAll('.ai-limits .workspace-grid > label')].map(label => label.getBoundingClientRect().top),
          overflow: document.documentElement.scrollWidth > innerWidth
        };
      })()`);
      const
      {
        timeout,
        minimum,
        hint
      } = geometry;
      const sideBySide = Math.abs(geometry.labels[0] - geometry.labels[1]) < 1;
      if (sideBySide)
      {
        assert.ok(Math.abs(timeout.top - minimum.top) < 1, 'aligned quota inputs ' + width +
          language);
      }
      else
      {
        assert.ok(minimum.top > hint.bottom, 'stacked fields have separate rows ' + width +
          language);
      }
      assert.equal(timeout.height, 38);
      assert.equal(minimum.height, 38);
      assert.ok(hint.top >= timeout.bottom + 4, 'hint has its own space');
      assert.equal(geometry.overflow, false);
      limitLayouts.push(
      {
        width,
        language,
        sideBySide,
        inputHeight: timeout.height
      });
    }
    const layouts = [];
    for (const width of [420, 640, 900, 1280, 1600])
    {
      dashboard.setSize(width, 850);
      await wait(70);
      const overflow = await evaluate(
        "document.documentElement.scrollWidth>innerWidth || document.querySelector('main').scrollWidth>document.querySelector('main').clientWidth",
      );
      assert.equal(overflow, false, 'overflow ' + width);
      const spacing = await evaluate(
        "(()=>{const note=document.querySelector('.ai-storage-note');const layout=document.querySelector('.ai-layout');const heading=document.querySelector('.ai-heading');const badge=document.querySelector('.ai-private');return {gap:layout.getBoundingClientRect().top-note.getBoundingClientRect().bottom,headingGap:parseFloat(getComputedStyle(heading).gap),lineHeight:parseFloat(getComputedStyle(note).lineHeight)/parseFloat(getComputedStyle(note).fontSize),badgeInside:badge.getBoundingClientRect().right<=heading.getBoundingClientRect().right+1}})()"
      );
      assert.ok(spacing.gap >= 16, 'storage note needs breathing room at ' + width);
      assert.ok(spacing.headingGap >= 16, 'heading spacing at ' + width);
      assert.ok(spacing.lineHeight >= 1.6, 'readable note at ' + width);
      assert.equal(spacing.badgeInside, true, 'history badge fits at ' + width);
      await verifyLimitLayout(width, 'es');
      layouts.push(width);
    }
    dashboard.setSize(1000, 1000);
    dashboard.show();
    await wait(300);
    await evaluate(
      "document.querySelector('.ai-limits').scrollIntoView({ block: 'center', behavior: 'instant' })"
    );
    await wait(150);
    const limitClip = await evaluate(`(() => {
      const limits = document.querySelector('.ai-limits');
      const box = limits.getBoundingClientRect();
      return { x: Math.floor(box.x), y: Math.floor(box.y), width: Math.ceil(box.width), height: Math.ceil(box.height) };
    })()`);
    console.log('Time/quota screenshot bounds', JSON.stringify(limitClip));
    const limitImage = await dashboard.webContents.capturePage(limitClip);
    fs.writeFileSync(path.join(output, 'time-quota-aligned.png'), limitImage.toPNG());
    dashboard.setSize(1400, 900);
    await wait(100);
    await evaluate(
      "document.querySelector('.ai-layout').scrollIntoView({block:'start',behavior:'instant'})"
    );
    await wait(100);
    fs.writeFileSync(path.join(output, 'ai-space-controls.png'), (await dashboard.webContents
      .capturePage()).toPNG());
    const folder = await evaluate("quotaOrb.workspaceAction('folder')");
    assert.equal(folder.folder, fixture);
    assert.ok(folder.files.some((file) => file.name === 'example.js'));
    const denied = await evaluate(
      "quotaOrb.workspaceAction('add',{job:{provider:'codex',mode:'review',prompt:'review',readFiles:true,folder:'C:/not-picked',inputFiles:[]}})",
    );
    assert.equal(denied, null);
    const widget = BrowserWindow.getAllWindows().find((win) =>
      win.webContents.getURL().endsWith('/widget/'),
    );
    assert.equal(
      await widget.webContents.executeJavaScript(
        "quotaOrb.workspaceAction('capabilities')",
      ),
      null,
    );
    const input = {
      provider: 'codex',
      mode: 'review',
      title: 'Snapshot review',
      prompt: 'Explain example.js',
      readFiles: true,
      folder: fixture,
      inputFiles: [path.join(fixture, 'example.js')],
      requireQuota: false,
      timeoutSeconds: 120,
      reasoningEffort: 'high',
    };
    let state = await evaluate(
      'quotaOrb.workspaceAction("add",{job:' + JSON.stringify(input) + '})',
    );
    assert.equal(calls, 0);
    await evaluate(
      'quotaOrb.workspaceAction("approve",{id:' +
      JSON.stringify(state.jobs[0].id) +
      '})',
    );
    for (let i = 0; i < 60; i++)
    {
      state = await evaluate("quotaOrb.jobsAction('state')");
      if (state.jobs[0].status === 'completed') break;
      await wait(80);
    }
    assert.equal(state.jobs[0].status, 'completed');
    assert.ok(lastPrompt.includes('return 100-used'));
    assert.ok(lastPrompt.includes('Answer in Spanish'));
    const generation = {
      provider: 'antigravity',
      model: 'gemini-test-low',
      mode: 'generate',
      title: 'HTML and CSS',
      prompt: 'Create two files',
      readFiles: false,
      allowCreate: true,
      folder: '',
      requireQuota: false,
      timeoutSeconds: 120,
      parentId: null,
    };
    state = await evaluate(
      'quotaOrb.workspaceAction("add",{job:' +
      JSON.stringify(generation) +
      '})',
    );
    const id = state.jobs.at(-1).id;
    await evaluate(
      'quotaOrb.workspaceAction("approve",{id:' + JSON.stringify(id) + '})',
    );
    for (let i = 0; i < 60; i++)
    {
      state = await evaluate("quotaOrb.jobsAction('state')");
      if (state.jobs.at(-1).status === 'completed') break;
      await wait(80);
    }
    assert.equal(calls, 2);
    assert.ok(!lastPrompt.includes('return 100-used'));
    await wait(80);
    assert.equal(await evaluate('window.literal'), undefined);
    assert.equal(
      await evaluate("document.querySelectorAll('.ai-file-proposal').length"),
      2,
    );
    const created = await evaluate(
      'quotaOrb.workspaceAction("create",{id:' + JSON.stringify(id) + '})',
    );
    assert.equal(created.created, true);
    assert.equal(
      fs.readFileSync(path.join(created.directory, 'index.html'), 'utf8'),
      '<h1>Created safely</h1>',
    );
    assert.ok(
      fs
      .readFileSync(path.join(fixture, 'example.js'), 'utf8')
      .includes('100-used'),
    );
    await evaluate(
      'quotaOrb.jobsAction("export",{id:' + JSON.stringify(id) + '})',
    );
    assert.ok(
      fs
      .readFileSync(path.join(output, 'report.md'), 'utf8')
      .includes('Espacio IA'),
    );
    const follow = {
      ...generation,
      provider: 'antigravity',
      mode: 'ask',
      prompt: 'Explain the files',
      parentId: id,
    };
    state = await evaluate(
      'quotaOrb.workspaceAction("add",{job:' + JSON.stringify(follow) + '})',
    );
    assert.equal(state.jobs.at(-1).context.length, 2);
    assert.equal(calls, 2);
    const ids = state.jobs.map((job) => job.id).reverse();
    await evaluate(
      'quotaOrb.workspaceAction("reorder",{ids:' + JSON.stringify(ids) + '})',
    );
    assert.equal(
      (await evaluate("quotaOrb.jobsAction('state')")).jobs[0].id,
      ids[0],
    );
    // Validate real Electron PDF rendering and the same dashboard IPC used by users.
    const pdfPath = path.join(output, 'document.pdf');
    if (fs.existsSync(pdfPath)) fs.unlinkSync(pdfPath);
    const pdfSaved = await evaluate(
      'quotaOrb.workspaceAction("pdf",{id:' + JSON.stringify(id) + '})',
    );
    assert.equal(pdfSaved.exported, true);
    assert.equal(fs.readFileSync(pdfPath).subarray(0, 5).toString(), '%PDF-');
    const originalPdf = fs.readFileSync(pdfPath);
    const overwrite = await evaluate(
      'quotaOrb.workspaceAction("pdf",{id:' + JSON.stringify(id) + '})',
    );
    assert.ok(overwrite.error);
    assert.deepEqual(fs.readFileSync(pdfPath), originalPdf);
    assert.equal(await widget.webContents.executeJavaScript(
      'quotaOrb.workspaceAction("pdf",{id:' + JSON.stringify(id) + '})'), null);

    await evaluate(`(() => {
      const time = document.querySelector('#job-timeout');
      time.value = '130';
      time.dispatchEvent(new Event('input'));
    })()`);
    assert.match(await evaluate("document.querySelector('#ai-limit-note').textContent"),
      /130/);
    assert.doesNotMatch(await evaluate(
      "document.querySelector('#ai-limit-note').textContent"), /120/);
    await evaluate("document.querySelector('#ai-gate').click()");
    assert.equal(await evaluate(
      "document.querySelector('#job-minimum').disabled && document.querySelector('#ai-drop').disabled"
    ), true);
    await evaluate("document.querySelector('.ai-help-button').focus()");
    assert.equal(await evaluate("document.querySelector('#help-time').hidden"), false);
    await evaluate(
      "document.querySelector('.ai-help-button').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))"
    );
    assert.equal(await evaluate("document.querySelector('#help-time').hidden"), true);

    const stoppedInput = {
      ...generation,
      provider: 'codex',
      model: 'codex-test',
      prompt: 'Synthetic timeout',
      timeoutSeconds: 130
    };
    state = await evaluate('quotaOrb.workspaceAction("add",{job:' + JSON.stringify(
      stoppedInput) + '})');
    const stoppedId = state.jobs.at(-1).id;
    await evaluate('quotaOrb.workspaceAction("approve",{id:' + JSON.stringify(stoppedId) +
      '})');
    for (let i = 0; i < 60; i++)
    {
      state = await evaluate("quotaOrb.jobsAction('state')");
      if (state.jobs.find(job => job.id === stoppedId).status === 'partial') break;
      await wait(80);
    }
    const stopped = state.jobs.find(job => job.id === stoppedId);
    assert.equal(stopped.result, '');
    assert.equal(stopped.stopReason, 'timeout');
    assert.equal(stopped.model, 'codex-test');
    await wait(100);
    const cardSelector = '[data-job="' + stoppedId + '"]';
    assert.match(await evaluate('document.querySelector(' + JSON.stringify(cardSelector) +
      ').textContent'), /sin respuesta recibida/);
    assert.equal(await evaluate('document.querySelector(' + JSON.stringify(cardSelector +
      ' [data-export]') + ').disabled'), true);
    assert.ok((await evaluate('quotaOrb.workspaceAction("pdf",{id:' + JSON.stringify(
      stoppedId) + '})')).error);
    await evaluate('document.querySelector(' + JSON.stringify(cardSelector +
      ' [data-retry]') + ').click()');
    assert.equal(await evaluate("document.querySelector('#job-prompt').value"),
      'Synthetic timeout');
    assert.equal(calls, 3, 'preparing another attempt never sends it');
    const illustrated = {
      ...generation,
      provider: 'codex',
      model: 'codex-test',
      reasoningEffort: 'high',
      allowWeb: true,
      allowImages: true,
      outputFormat: 'pdf',
      prompt: 'Create illustrated PDF'
    };
    state = await evaluate('quotaOrb.workspaceAction("add",{job:' + JSON.stringify(
      illustrated) + '})');
    const illustratedId = state.jobs.at(-1).id;
    await evaluate('quotaOrb.workspaceAction("approve",{id:' + JSON.stringify(illustratedId) +
      '})');
    for (let i = 0; i < 60; i++)
    {
      state = await evaluate("quotaOrb.jobsAction('state')");
      if (state.jobs.find(job => job.id === illustratedId).status === 'completed') break;
      await wait(80);
    }
    assert.equal(state.jobs.find(job => job.id === illustratedId).media.length, 1);
    assert.equal(state.jobs.find(job => job.id === illustratedId).reasoningEffort, 'high');
    await wait(100);
    await evaluate('document.querySelector(\'[data-images="' + illustratedId +
      '"]\').open = true');
    await wait(150);
    assert.equal(await evaluate('document.querySelector(\'[data-images="' + illustratedId +
      '"] img\').naturalWidth > 0'), true);
    pdfFilename = 'illustrated.pdf';
    const illustratedPath = path.join(output, pdfFilename);
    if (fs.existsSync(illustratedPath)) fs.unlinkSync(illustratedPath);
    assert.equal((await evaluate('quotaOrb.workspaceAction("pdf",{id:' + JSON.stringify(
      illustratedId) + '})')).exported, true);
    assert.ok(fs.statSync(illustratedPath).size > 1000);
    const beforeUpdatePage = updateChecks;
    await evaluate("location.hash='about'");
    await wait(150);
    assert.equal(updateChecks, beforeUpdatePage + 1);
    await evaluate(
      "(async()=>{window.dispatchEvent(new CustomEvent('quota:settings',{detail:await quotaOrb.getSettings()}));return true})()"
    );
    await wait(100);
    assert.equal(updateChecks, beforeUpdatePage + 1,
      'settings repaint must not repeat release checks');
    await evaluate("location.hash='jobs'");
    await wait(100);
    await evaluate("location.hash='about'");
    await wait(100);
    assert.equal(updateChecks, beforeUpdatePage + 2);
    await evaluate("location.hash='jobs'");
    await wait(100);
    const initial = await evaluate('quotaOrb.getSettings()');
    await evaluate(
      'quotaOrb.saveSettings(' +
      JSON.stringify(
      {
        ...initial,
        behavior:
        {
          ...initial.behavior,
          language: 'en'
        },
      }) +
      ')',
    );
    await wait(150);
    assert.equal(
      await evaluate("document.querySelector('#page-title').textContent"),
      'AI Space',
    );
    for (const width of [420, 640, 900, 1280, 1600])
    {
      dashboard.setSize(width, 850);
      await wait(70);
      await verifyLimitLayout(width, 'en');
    }
    const report = {
      synthetic: true,
      realModelTurns: 0,
      executions: calls,
      confirmations,
      layouts,
      limitLayouts,
      readConsent: true,
      filesCreated: true,
      sourcePreserved: true,
      modelSelection: true,
      followupContext: true,
      englishAndSpanish: true,
      widgetIPCRejected: true,
      pdfRendered: true,
      pdfOverwriteRejected: true,
      emptyTimeoutExplained: true,
      manualRetryOnly: true,
      dynamicTimeExplanation: true,
      keyboardTooltips: true,
      reasoningLevels: true,
      invalidModelAndEffortRejected: true,
      imagePermissions: true,
      illustratedPdfRendered: true,
      updatesCheckOnEntry: true,
    };
    fs.writeFileSync(
      path.join(output, 'result.json'),
      JSON.stringify(report, null, 2),
    );
    console.log(JSON.stringify(report));
    if (process.env.QUOTA_ORB_HOLD === '1')
    {
      console.log('Holding synthetic app for native visual inspection');
      return;
    }
    app.exit(0);
  }
  catch (error)
  {
    console.error(error.stack);
    app.exit(1);
  }
});
