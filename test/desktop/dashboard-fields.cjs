const
{
  app,
  BrowserWindow
} = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, "../..");
const output = path.join(root, '.local', 'native-field-checks');
fs.mkdirSync(output,
{
  recursive: true
});
app.getVersion = () => require(path.join(root, 'package.json')).version;
app.setPath('userData', path.join(output, 'profile'));
app.disableHardwareAcceleration();
process.env.QUOTA_ORB_DEMO = '1';
process.env.QUOTA_ORB_NO_AUTOSTART = '1';
process.env.QUOTA_ORB_NO_REFRESH = '1';
const
{
  validateSettings
} = require(path.join(root, 'src/settings'));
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
      },
      providers: [
      {
        id: 'codex',
        enabled: true
      },
      {
        id: 'antigravity',
        enabled: true
      }, ],
      providerMetrics:
      {
        antigravity: 'weekly'
      },
    }),
  ),
);
const errors = [];
app.on('web-contents-created', (_event, contents) =>
{
  contents.on('console-message', (event) =>
  {
    if (event.message?.includes('Uncaught')) errors.push(event.message);
  });
});
require(path.join(root, 'src/main'));
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
app.whenReady().then(async () =>
{
  try
  {
    let dashboard;
    for (let i = 0; i < 60; i++)
    {
      dashboard = BrowserWindow.getAllWindows().find((win) =>
        win.webContents.getURL().includes('/dashboard/'),
      );
      if (dashboard && !dashboard.webContents.isLoading()) break;
      await wait(250);
    }
    assert.ok(dashboard);
    dashboard.webContents.setBackgroundThrottling(false);
    await wait(1100);
    const evaluate = async (expression) =>
    {
      try
      {
        return await dashboard.webContents.executeJavaScript(expression);
      }
      catch (error)
      {
        throw new Error(
          'Renderer expression failed: ' +
          expression.slice(0, 260) +
          '\n' +
          error.message,
        );
      }
    };

    const screenshots = process.env.QUOTA_ORB_TEST_SCREENSHOTS !== '0';
    async function capture(name)
    {
      if (!screenshots) return;
      fs.writeFileSync(path.join(output, name), (await dashboard.webContents.capturePage())
        .toPNG());
    }
    await wait(100);
    dashboard.webContents.sendInputEvent(
    {
      type: 'keyDown',
      keyCode: 'F12'
    });
    await wait(350);
    assert.equal(dashboard.isFullScreen(), true);
    await capture('fullscreen.png');
    dashboard.webContents.sendInputEvent(
    {
      type: 'keyDown',
      keyCode: 'Escape',
    });
    await wait(350);
    assert.equal(dashboard.isFullScreen(), false);
    assert.equal(await evaluate("!!document.querySelector('#catalog [data-add=claude]')"),
      true);
    assert.equal(await evaluate(
      "!!document.querySelector('#provider-list [data-id=claude]')"), false);
    await evaluate("document.querySelector('[data-add=claude]').click();true");
    await wait(450);
    assert.equal(await evaluate(
      "!!document.querySelector('#provider-list [data-id=claude]')"), false);
    assert.equal(await evaluate("document.querySelector('[data-add=claude]').disabled"),
    true);

    // Reproduce the disabled-provider path instead of starting with a verified connection.
    await evaluate("quotaOrb.toggleProvider('codex',false)");
    await evaluate(
      "location.hash='setup';document.getElementById('setup-provider').value='codex';document.getElementById('setup-provider').dispatchEvent(new Event('change'));true"
      );
    assert.equal(await evaluate(
      "document.querySelector('[data-guide-check=codex]').disabled"), false);
    await evaluate("document.querySelector('[data-guide-check=codex]').click();true");
    await wait(450);
    assert.equal(await evaluate(
        "quotaOrb.getProviderState().then(states=>states.find(p=>p.id==='codex').ready)"),
      true);
    await evaluate("document.querySelector('[data-guide-enable=codex]').click();true");
    await wait(450);
    assert.equal(await evaluate(
        "quotaOrb.getSettings().then(s=>s.providers.find(p=>p.id==='codex').enabled)"),
      true);
    await capture('connection-verified.png');
    // Logo controls follow the selected provider under Connections.
    assert.equal(await evaluate(
      "!!document.querySelector('#appearance [data-logo-variant]')"), false);
    await evaluate(
      "document.getElementById('setup-provider').value='antigravity';document.getElementById('setup-provider').dispatchEvent(new Event('change'));true"
      );
    assert.equal(await evaluate(
      "document.querySelectorAll('#connection-logo [data-logo-variant]').length"), 3);
    assert.equal(await evaluate("!!document.querySelector('#open-support svg path')"), true);
    // Logo selection persists without enabling another provider or changing its quota window.
    await evaluate(
      "document.querySelector('[data-logo-provider=antigravity][data-logo-variant=antigravity]').click();true"
      );
    await wait(650);
    const logoSettings = await evaluate('quotaOrb.getSettings()');
    assert.equal(logoSettings.appearance.providerLogos.antigravity, 'antigravity');
    assert.equal(logoSettings.providerMetrics.antigravity, 'weekly');
    await evaluate(
      "document.getElementById('setup-provider').value='claude';document.getElementById('setup-provider').dispatchEvent(new Event('change'));document.querySelector('[data-logo-provider=claude][data-logo-variant=claudecode]').click();true"
      );
    await wait(650);
    assert.equal(await evaluate(
      "quotaOrb.getSettings().then(s=>s.appearance.providerLogos.claude)"), 'claudecode');
    assert.equal(await evaluate(
      "!!document.querySelector('#provider-list [data-id=claude]')"), false);
    const logoWidget = BrowserWindow.getAllWindows().find((win) => win.webContents.getURL()
      .includes('/widget/') && !win.webContents.getURL().includes('details'));
    assert.ok(logoWidget);
    assert.match(await logoWidget.webContents.executeJavaScript(
      "document.querySelector('[data-id=antigravity] .logo').innerHTML"), /m19\.94/);
    const persisted = JSON.parse(fs.readFileSync(path.join(app.getPath('userData'),
      'settings.json'), 'utf8'));
    assert.equal(persisted.appearance.providerLogos.antigravity, 'antigravity');
    // Match both edges of all connection controls to the full-width guide card.
    await evaluate("location.hash='setup';true");
    for (const width of [360, 480, 640, 800, 1100, 1500])
    {
      dashboard.setSize(width, 850);
      await wait(80);
      for (const provider of ['codex', 'claude', 'antigravity'])
      {
        await evaluate("document.getElementById('setup-provider').value='" + provider +
          "';document.getElementById('setup-provider').dispatchEvent(new Event('change'));true"
          );
        for (const expanded of [false, true])
        {
          const geometry = await evaluate(
            "(()=>{document.querySelector('.connection-logo-picker').open=" + expanded +
            ";const rect=(selector)=>{const r=document.querySelector(selector).getBoundingClientRect();return {left:r.left,right:r.right}};return {select:rect('#setup-provider'),logo:rect('.connection-logo-picker'),card:rect('#setup-cards .setup-card'),overflow:document.documentElement.scrollWidth>innerWidth,buttons:[...document.querySelectorAll('#setup-cards .actions button')].map(b=>b.getBoundingClientRect().width)}})()"
            );
          for (const name of ['select', 'logo'])
          {
            assert.ok(Math.abs(geometry[name].left - geometry.card.left) < 1, name +
              ' left edge ' + width);
            assert.ok(Math.abs(geometry[name].right - geometry.card.right) < 1, name +
              ' right edge ' + width);
          }
          assert.equal(geometry.overflow, false, provider + ' overflow ' + width);
          assert.ok(Math.max(...geometry.buttons) - Math.min(...geometry.buttons) < 1,
            'equal action widths ' + width);
        }
      }
    }
    dashboard.setSize(1100, 850);
    const initial = await evaluate('quotaOrb.getSettings()');
    const allIds = [
      'codex',
      'claude',
      'antigravity',
      'openrouter',
      'grok',
      'opencode',
      'deepseek',
      'mistral',
    ];
    const requested = structuredClone(initial);
    requested.providers = allIds.map((id) => (
    {
      id,
      enabled: true
    }));
    const guarded = await evaluate(
      'quotaOrb.saveSettings(' + JSON.stringify(requested) + ')',
    );
    for (const id of [
        'claude',
        'openrouter',
        'grok',
        'opencode',
        'deepseek',
        'mistral',
      ])
      assert.equal(
        guarded.providers.some((p) => p.id === id),
        false,
        id + ' must stay off without configuration',
      );
    const bypass = await evaluate("quotaOrb.toggleProvider('grok',true)");
    assert.equal(bypass, null);
    await wait(180);
    await evaluate("location.hash='home';true");
    const metaPositions = await evaluate(
      "[...document.querySelectorAll('#provider-list .provider-meta')].map(el=>el.getBoundingClientRect().x)",
    );
    assert.ok(
      Math.max(...metaPositions) - Math.min(...metaPositions) < 1,
      'Provider metadata columns must align',
    );
    await evaluate(
      "document.querySelector('[data-key=openrouter]').click();true",
    );
    await wait(60);
    assert.equal(
      await evaluate("document.querySelector('dialog.key-dialog')?.open"),
      true,
    );
    assert.equal(
      await evaluate("document.querySelector('dialog.key-dialog input').type"),
      'password',
    );
    await evaluate(
      "document.querySelector('dialog.key-dialog [data-cancel]').click();true",
    );
    assert.equal(
      await evaluate("document.querySelector('dialog.key-dialog')"),
      null,
    );
    const layouts = [];
    for (const width of [480, 640, 840, 1100, 1500])
    {
      dashboard.setSize(width, 820);
      await evaluate(
        "location.hash='appearance';scrollTo({top:0,behavior:'instant'});true",
      );
      await wait(160);
      const layout = await evaluate(
        "(()=>{const cards=[...document.querySelectorAll('.color-card')];return {cards:cards.length,overflow:document.documentElement.scrollWidth>innerWidth,escaped:cards.some(card=>{const box=card.getBoundingClientRect();return [...card.querySelectorAll('input')].some(input=>{const b=input.getBoundingClientRect();return b.left<box.left||b.right>box.right+1||b.bottom>box.bottom+1})})}})()",
      );
      assert.equal(layout.cards, 2);
      assert.equal(layout.overflow, false);
      assert.equal(layout.escaped, false);
      const alignment = await evaluate(`(() => {
        const grid = document.querySelector('#appearance .form-grid');
        const controls = [...grid.children].filter(el => el.tagName === 'LABEL')
          .map(label => label.querySelector('input,select'));
        const twoColumns = getComputedStyle(grid).gridTemplateColumns.split(' ').length === 2;
        const center = el => { const box = el.getBoundingClientRect(); return box.top + box.height / 2; };
        const paired = !twoColumns || controls.every((control, index) => index % 2 ||
          !controls[index + 1] || Math.abs(center(control) - center(controls[index + 1])) < 1);
        const colors = [...document.querySelectorAll('.color-card-controls')].every(row => {
          const inputs = [...row.querySelectorAll('input')];
          return getComputedStyle(row).gridTemplateColumns.split(' ').length === 1 ||
            Math.abs(center(inputs[0]) - center(inputs[1])) < 1;
        });
        const panel = document.getElementById('provider-colors');
        const form = document.querySelector('#appearance .two-col');
        const edges = Math.abs(panel.getBoundingClientRect().left - form.getBoundingClientRect().left) < 1;
        return { paired, colors, edges };
      })()`);
      assert.equal(alignment.paired, true, 'Appearance controls must share row centers at ' +
        width);
      assert.equal(alignment.colors, true,
        'Provider color controls must share row centers at ' + width);
      assert.equal(alignment.edges, true,
        'Provider colors must align with the appearance form at ' + width);
      layouts.push(
      {
        width,
        ...layout
      });
      await capture('appearance-' + width + '.png');
    }
    const originalColor = (await evaluate('quotaOrb.getSettings()')).appearance
      .providerColors.codex;
    await evaluate(
      "window.firstPicker=document.querySelector('[data-provider-color=codex]');firstPicker.value='#147abc';firstPicker.dispatchEvent(new Event('input'));const logo=document.querySelector('[data-logo-color=codex]');logo.value='#f59e0b';logo.dispatchEvent(new Event('input'));true",
    );
    await wait(300);
    assert.equal(
      await evaluate(
        "firstPicker.isConnected&&firstPicker===document.querySelector('[data-provider-color=codex]')",
      ),
      true,
      'Dragging a color must not recreate its picker',
    );
    assert.equal(
      (await evaluate('quotaOrb.getSettings()')).appearance.providerColors
      .codex,
      originalColor,
      'Colors commit on change',
    );
    assert.equal(
      await evaluate(
        "document.querySelector('.preview-provider[data-id=codex] .preview-value').style.color",
      ),
      'rgb(20, 122, 188)',
    );
    assert.equal(
      await evaluate(
        "document.querySelector('.preview-provider[data-id=codex] .preview-logo').style.color",
      ),
      'rgb(245, 158, 11)',
    );
    await evaluate(
      "firstPicker.dispatchEvent(new Event('change'));document.querySelector('[data-logo-color=codex]').dispatchEvent(new Event('change'));true",
    );
    await wait(300);
    assert.equal(
      (await evaluate('quotaOrb.getSettings()')).appearance.providerColors
      .codex,
      '#147abc',
    );
    assert.equal(
      (await evaluate('quotaOrb.getSettings()')).appearance.providerLogoColors
      .codex,
      '#f59e0b',
    );
    await capture('appearance-live-colors.png');
    await evaluate('quotaOrb.saveSettings(' + JSON.stringify(initial) + ')');
    dashboard.setSize(1080, 760);
    await wait(150);
    const animated = structuredClone(initial);
    animated.appearance.orbEffect = 'energy';
    await evaluate('quotaOrb.saveSettings(' + JSON.stringify(animated) + ')');
    await wait(150);
    assert.equal(await evaluate(
        "getComputedStyle(document.querySelector('.preview-orb'),'::after').animationName"),
      'orb-glow');
    for (const effect of ['football', 'dragon', 'anime', 'racing', 'custom'])
    {
      animated.appearance.orbEffect = effect;
      animated.appearance.orbSpeed = 2;
      animated.appearance.orbSymbol = 'dragon';
      await evaluate('quotaOrb.saveSettings(' + JSON.stringify(animated) + ')');
      await wait(80);
      const effectStyle = await evaluate(
        "(()=>{const s=getComputedStyle(document.querySelector('.preview-orb'),'::after');return {name:s.animationName,duration:s.animationDuration,content:s.content}})()"
        );
      assert.notEqual(effectStyle.name, 'none', effect);
      assert.equal(effectStyle.duration, '2s', effect);
      if (effect === 'football') assert.ok(effectStyle.content.includes('\u26bd'));
      if (effect === 'custom') assert.ok(effectStyle.content.includes('\ud83d\udc09'));
    }
    assert.equal(await evaluate("document.getElementById('profile-symbol').options.length"),
      7);
    const toggleOffsets = await evaluate(
      "[...document.querySelectorAll('.provider-row')].map(row=>{const a=row.querySelector('.switch').getBoundingClientRect(),b=row.querySelector('.provider-name').getBoundingClientRect();return Math.abs(a.y+a.height/2-b.y-b.height/2)})"
      );
    assert.ok(toggleOffsets.every(offset => offset < 3));
    const debuggerClient = dashboard.webContents.debugger;
    debuggerClient.attach('1.3');
    try
    {
      await debuggerClient.sendCommand('Emulation.setEmulatedMedia',
      {
        features: [
        {
          name: 'prefers-reduced-motion',
          value: 'reduce'
        }]
      });
      assert.equal(await evaluate(
        "getComputedStyle(document.querySelector('.preview-orb'),'::after').animationName"
        ), 'none');
    }
    finally
    {
      await debuggerClient.sendCommand('Emulation.setEmulatedMedia',
      {
        features: []
      });
      debuggerClient.detach();
    }
    await evaluate('quotaOrb.saveSettings(' + JSON.stringify(initial) + ')');
    await wait(100);
    const controls = await evaluate(
      "[...document.querySelectorAll('[data-path]')].map(element=>({path:element.dataset.path,type:element.type,options:element.options?[...element.options].map(option=>option.value):null,min:element.min,max:element.max,step:element.step}))",
    );
    const baseline = await evaluate('quotaOrb.getSettings()');
    const overview = await evaluate(
      "[...document.querySelectorAll('#overview .quota-card')].map(card=>({id:card.dataset.id,color:getComputedStyle(card.querySelector('.quota-value')).color}))",
    );
    assert.equal(
      overview.some((card) => card.id === 'claude'),
      false,
    );
    assert.equal(
      overview.find((card) => card.id === 'codex').color,
      'rgb(52, 211, 153)',
    );
    assert.equal(
      overview.find((card) => card.id === 'antigravity').color,
      'rgb(138, 180, 248)',
    );
    await evaluate(
      "(async()=>{const s=await quotaOrb.getSettings();s.providers.find(p=>p.id==='antigravity').enabled=false;await quotaOrb.saveSettings(s)})()",
    );
    await wait(100);
    assert.equal(
      await evaluate(
        "!!document.querySelector('#overview .quota-card[data-id=antigravity]')",
      ),
      false,
    );
    await evaluate('quotaOrb.saveSettings(' + JSON.stringify(baseline) + ')');
    await wait(100);

    const get = (value, key) =>
      key.split('.').reduce((result, part) => result?.[part], value);
    const set = (value, key, next) =>
    {
      const keys = key.split('.');
      const last = keys.pop();
      keys.reduce((result, part) => result[part], value)[last] = next;
    };
    const fieldChecks = [];
    for (const control of controls)
    {
      const before = await evaluate('quotaOrb.getSettings()');
      const current = get(before, control.path);
      let value;
      if (control.type === 'checkbox') value = !current;
      else if (control.options)
        value = control.options.find((option) => option !== current);
      else if (control.type === 'color') value = '#345678';
      else
        value =
        Number(current) +
        (control.step && control.step !== 'any' ? Number(control.step) : 1);
      const expected = structuredClone(before);
      set(expected, control.path, value);
      const validated = require(
        path.join(root, 'src/settings'),
      ).validateSettings(expected);
      await evaluate(
        '(()=>{const element=document.querySelector(' +
        JSON.stringify('[data-path="' + control.path + '"]') +
        ');' +
        (control.type === 'checkbox' ?
          'element.checked=' :
          'element.value=') +
        JSON.stringify(value) +
        ';element.dispatchEvent(new Event("input",{bubbles:true}));' +
        (control.type === 'color' ?
          'element.dispatchEvent(new Event("change",{bubbles:true}));' :
          '') +
        'return true})()',
      );
      await wait(320);
      const actual = await evaluate('quotaOrb.getSettings()');
      assert.deepEqual(
        get(actual, control.path),
        get(validated, control.path),
        control.path,
      );
      fieldChecks.push(control.path);
    }
    await evaluate('quotaOrb.saveSettings(' + JSON.stringify(baseline) + ')');
    await wait(120);
    await evaluate(
      "document.getElementById('profile-name').value='Synthetic profile';document.getElementById('profile-save').click();true",
    );
    await wait(120);
    assert.equal(
      (await evaluate('quotaOrb.getSettings()')).appearanceProfiles.length,
      1,
    );
    await evaluate("document.getElementById('profile-delete').click();true");
    await wait(100);
    assert.equal(
      (await evaluate('quotaOrb.getSettings()')).appearanceProfiles.length,
      0,
    );
    await evaluate(
      "document.getElementById('dismiss-seconds').value='0';document.getElementById('dismiss-seconds').dispatchEvent(new Event('change'));true",
    );
    await wait(120);
    assert.equal(
      (await evaluate('quotaOrb.getSettings()')).behavior.flyoutCloseSeconds,
      1,
    );
    await evaluate('quotaOrb.saveSettings(' + JSON.stringify(baseline) + ')');
    await wait(120);
    const advancedChecks = [];
    await evaluate(
      "document.getElementById('auto-dismiss').checked=false;document.getElementById('auto-dismiss').dispatchEvent(new Event('change'));true",
    );
    await wait(120);
    assert.equal(
      (await evaluate('quotaOrb.getSettings()')).behavior.flyoutAutoDismiss,
      false,
    );
    advancedChecks.push('flyoutAutoDismiss');
    for (const key of ['background', 'surface', 'text', 'accent'])
    {
      const selector = '[data-app-color="' + key + '"]';
      await evaluate(
        '(()=>{const element=document.querySelector(' +
        JSON.stringify(selector) +
        ');element.value="#456789";element.dispatchEvent(new Event("change"));return true})()',
      );
      await wait(120);
      assert.equal(
        (await evaluate('quotaOrb.getSettings()')).appAppearance[key],
        '#456789',
      );
      advancedChecks.push('appAppearance.' + key);
    }
    await evaluate('quotaOrb.saveSettings(' + JSON.stringify(baseline) + ')');
    await wait(100);
    await evaluate(
      "document.querySelector('[data-alert=codex]').checked=true;document.querySelector('[data-levels=codex]').value='80,20,20,-1,101,wrong';document.querySelector('[data-levels=codex]').dispatchEvent(new Event('change'));true",
    );
    await wait(120);
    assert.deepEqual(
      (await evaluate('quotaOrb.getSettings()')).behavior.notifications
      .providers.codex,
      {
        enabled: true,
        levels: [80, 20]
      },
    );
    advancedChecks.push('providerAlerts');
    await evaluate(
      "document.getElementById('shortcuts-enabled').checked=true;document.getElementById('shortcuts-enabled').dispatchEvent(new Event('change'));true",
    );
    await wait(120);
    const shortcutInfo = await evaluate('quotaOrb.getAppInfo()');
    assert.equal(Object.keys(shortcutInfo.shortcuts).length, 3);
    assert.ok(
      Object.values(shortcutInfo.shortcuts).every(
        (value) => typeof value === 'boolean',
      ),
    );
    advancedChecks.push('shortcutRegistration');
    await evaluate('quotaOrb.saveSettings(' + JSON.stringify(baseline) + ')');
    await wait(100);
    await evaluate(
      "document.getElementById('job-title').value='Borrador';document.getElementById('job-prompt').value='Solicitud sin enviar';document.getElementById('app-theme').value='light';document.getElementById('app-theme').dispatchEvent(new Event('change'));true",
    );
    await wait(150);
    const draftPreserved = await evaluate(
      "document.getElementById('job-title').value==='Borrador'&&document.getElementById('job-prompt').value==='Solicitud sin enviar'",
    );
    assert.equal(
      draftPreserved,
      true,
      'Changing settings must preserve an unsent review',
    );
    console.log(JSON.stringify(
    {
      fieldChecks,
      draftPreserved
    }));
    fs.writeFileSync(
      path.join(output, 'fields.json'),
      JSON.stringify(
      {
        fieldChecks,
        draftPreserved
      }, null, 2),
    );
    await evaluate('quotaOrb.saveSettings(' + JSON.stringify(baseline) + ')');
    await wait(100);
    const report = {
      pages: [],
      native: true,
      synthetic: true,
      screenshots
    };
    for (const page of [
        'home',
        'setup',
        'appearance',
        'behavior',
        'jobs',
        'about',
      ])
    {
      await evaluate('location.hash=' + JSON.stringify(page));
      await wait(100);
      const visible = await evaluate(
        "[...document.querySelectorAll('main > section')].filter(el=>!el.hidden).map(el=>el.id)",
      );
      report.pages.push(
      {
        page,
        visible
      });
      assert.ok(visible.length <= 2);
      await capture(page + '.png');
    }
    await evaluate(
      "location.hash='setup'; document.getElementById('setup-provider').value='antigravity';document.getElementById('setup-provider').dispatchEvent(new Event('change'));",
    );
    assert.equal(
      await evaluate(
        "document.querySelectorAll('#setup-cards .setup-card').length",
      ),
      1,
    );
    report.selectedAccount = await evaluate(
      "[...document.querySelectorAll('#accounts .account')].filter(el=>!el.hidden).map(el=>el.querySelector('[data-account-logo]').dataset.accountLogo)",
    );
    assert.deepEqual(report.selectedAccount, ['antigravity']);
    await evaluate(
      "(async()=>{location.hash='appearance';let s=await quotaOrb.getSettings();s.appAppearance.theme='light';await quotaOrb.saveSettings(s);})()",
    );
    await wait(200);
    report.light = await evaluate(
      '({theme:document.body.dataset.appTheme,color:getComputedStyle(document.body).color,background:getComputedStyle(document.body).backgroundColor})',
    );
    await capture('light.png');
    assert.equal(report.light.theme, 'light');
    dashboard.setSize(640, 700);
    await wait(200);
    report.narrowOverflow = await evaluate(
      'document.documentElement.scrollWidth > innerWidth',
    );
    assert.equal(report.narrowOverflow, false);
    await capture('narrow.png');
    const widget = BrowserWindow.getAllWindows().find((win) =>
      win.webContents.getURL().endsWith('/widget/'),
    );
    const centering = await widget.webContents.executeJavaScript(
      "[...document.querySelectorAll('.provider')].map(card=>{const strip=document.querySelector('.providers').getBoundingClientRect(),a=card.querySelector('.ring').getBoundingClientRect(),b=card.querySelector('.weekly').getBoundingClientRect();return {offset:Math.abs((a.top+b.bottom)/2-(strip.top+strip.bottom)/2),top:a.top-strip.top,bottom:strip.bottom-b.bottom}})"
      );
    assert.ok(centering.every(card => card.offset < 3 && card.top >= 6 && card.bottom >= 6));
    const screen = require('electron').screen;
    const originalCursor = screen.getCursorScreenPoint;
    screen.getCursorScreenPoint = () => (
    {
      x: widget.getBounds().x + 10,
      y: widget.getBounds().y + 10
    });
    try
    {
      await widget.webContents.executeJavaScript('quotaOrb.widgetHover(true, 260)');
      await wait(400);
      const details = BrowserWindow.getAllWindows().find((win) => win.webContents.getURL()
        .includes('?details=1'));
      assert.ok(details);
      const snapshot = await evaluate("fetch('/api/usage').then(r=>r.json())");
      snapshot.updatedAt = Date.now() + 1;
      snapshot.providers.find((p) => p.id === 'antigravity').fiveHour = {
        status: 'nodata'
      };
      details.webContents.send('usage:update', snapshot);
      await wait(70);
      const layout = await details.webContents.executeJavaScript(`(() => {
        const card = document.querySelector('.detail-provider[data-id=antigravity]');
        return { text: card.textContent, rows: card.querySelectorAll('.detail-stat').length,
          overflow: document.documentElement.scrollWidth > innerWidth,
          fullWidth: Math.abs(card.getBoundingClientRect().width - document.getElementById('detail-list').getBoundingClientRect().width) < 1,
          aligned: [...card.querySelectorAll('.detail-stat')].every(row => Math.abs(row.querySelector('strong').getBoundingClientRect().right - row.getBoundingClientRect().right) < 1) };
      })()`);
      assert.equal(layout.rows, 1);
      assert.equal(layout.text.includes('5 h'), false);
      assert.equal(layout.overflow, false);
      assert.equal(layout.fullWidth, true);
      assert.equal(layout.aligned, true);
      details.showInactive();
      await wait(100);
      assert.equal(await details.webContents.executeJavaScript("document.hidden"), false);
      const firstCountdown = await details.webContents.executeJavaScript(
        "document.querySelector('.detail-stat strong').textContent");
      const laterCountdown = await details.webContents.executeJavaScript(
        "new Promise(resolve=>setTimeout(()=>resolve(document.querySelector('.detail-stat strong').textContent),2200))"
        );
      console.log(JSON.stringify(
      {
        firstCountdown,
        laterCountdown,
        clock: await details.webContents.executeJavaScript(
          '({now:Date.now(),hidden:document.hidden})')
      }));
      assert.match(firstCountdown, /\d+ s/);
      assert.notEqual(firstCountdown, laterCountdown);
      await widget.webContents.executeJavaScript('quotaOrb.closeDetails()');
    }
    finally
    {
      screen.getCursorScreenPoint = originalCursor;
    }
    const forbidden = await widget.webContents.executeJavaScript(
      "quotaOrb.jobsAction('add',{job:{folder:'x',prompt:'x'}})",
    );
    assert.equal(forbidden, null);
    report.widgetCannotAccessJobs = true;
    assert.equal(
      await evaluate(
        "quotaOrb.jobsAction('add',{job:{folder:'C:/not-picked',prompt:'x'}})",
      ),
      null,
    );
    report.unpickedFolderRejected = true;
    report.fullscreenKeys = true;
    report.disabledProvidersOmitted = true;
    report.providerColorsMatch = true;
    report.appearanceLayouts = layouts;
    report.unconfiguredActivationRejected = true;
    report.nativeColorPickerPreserved = true;
    report.previewColorsVerified = true;
    report.metadataColumnsAligned = true;
    report.keyDialogVerified = true;
    report.fieldChecks = fieldChecks;
    report.advancedChecks = advancedChecks;
    report.draftPreserved = draftPreserved;
    await evaluate(
      "(async()=>{const snapshot=await(await fetch('/api/usage')).json();snapshot.updatedAt=Date.now();snapshot.providers.find(provider=>provider.id==='codex').metric.remaining=null;window.dispatchEvent(new CustomEvent('quota:usage',{detail:snapshot}));return true})()",
    );
    assert.equal(
      await evaluate(
        "document.querySelector('#overview .quota-card[data-id=codex] .quota-value').textContent",
      ),
      '\u2014',
    );
    report.missingPercentageStaysUnknown = true;
    report.errors = errors;
    assert.deepEqual(errors, []);
    fs.writeFileSync(
      path.join(output, 'verification.json'),
      JSON.stringify(report, null, 2),
    );
    console.log(JSON.stringify(report));
  }
  catch (error)
  {
    console.error(error.stack);
    fs.writeFileSync(path.join(output, 'failure.txt'), error.stack);
    process.exitCode = 1;
  }
  finally
  {
    if (process.exitCode) app.exit(process.exitCode);
    else app.quit();
  }
});
