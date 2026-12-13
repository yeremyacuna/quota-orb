'use strict';
const
{
  app,
  BrowserWindow
} = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, "../..");
const output = path.join(root, '.local', 'responsive-dashboard');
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
} = require("../../src/settings");
fs.mkdirSync(app.getPath('userData'),
{
  recursive: true
});
fs.writeFileSync(path.join(app.getPath('userData'), 'settings.json'), JSON.stringify(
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
    }],
  })));
const errors = [];
app.on('web-contents-created', (_event, contents) =>
{
  contents.on('console-message', event =>
  {
    if (event.message?.includes('Uncaught')) errors.push(event.message);
  });
});
require("../../src/main");
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
app.whenReady().then(async () =>
{
  try
  {
    let dashboard;
    for (let attempt = 0; attempt < 60; attempt++)
    {
      dashboard = BrowserWindow.getAllWindows().find(win => win.webContents.getURL().includes(
        '/dashboard/'));
      if (dashboard && !dashboard.webContents.isLoading()) break;
      await wait(250);
    }
    assert.ok(dashboard, 'Dashboard opened');
    dashboard.webContents.setBackgroundThrottling(false);
    await wait(1000);
    dashboard.setMinimumSize(320, 400);
    const evaluate = async expression =>
    {
      try
      {
        return await dashboard.webContents.executeJavaScript(expression);
      }
      catch (error)
      {
        throw new Error(expression.slice(0, 200) + ': ' + error.message);
      }
    };
    const pages = ['home', 'setup', 'appearance', 'behavior', 'jobs', 'about'];
    const report = {
      synthetic: true,
      layouts: [],
      errors
    };
    for (const width of [320, 360, 444, 600, 800, 980, 1100])
    {
      dashboard.setContentSize(width, 900);
      // Resizing is asynchronous; wait for the renderer instead of assuming one frame.
      for (let attempt = 0; attempt < 40; attempt++)
      {
        if (await evaluate('innerWidth') === width) break;
        await wait(50);
      }
      for (const page of pages)
      {
        await evaluate('location.hash=' + JSON.stringify(page));
        await wait(70);
        const layout = await evaluate(`(() => {
          const nav = document.querySelector('.page-navigation');
          const links = [...nav.querySelectorAll('a')];
          const shown = element => !!element.getClientRects().length;
          const bounds = element => { const r = element.getBoundingClientRect(); return {x:r.x,y:r.y,right:r.right,bottom:r.bottom}; };
          return {
            width: innerWidth,
            overflow: document.documentElement.scrollWidth > innerWidth,
            navOverflow: nav.scrollWidth > nav.clientWidth,
            navBoxes: links.map(bounds),
            linkCount: links.length,
            active: nav.querySelector('[aria-current="page"]')?.hash,
            logoVisible: shown(document.querySelector('.brand')) && document.querySelector('.brand img').naturalWidth > 0,
            versionVisible: shown(document.querySelector('.sidebar-footer')),
            colorRows: [...document.querySelectorAll('.color-card-controls')].filter(shown).map(row => [...row.children].map(label => label.getBoundingClientRect().y)),
            escapedControls: [...document.querySelectorAll('main input,main select,main button,main textarea')].filter(shown).filter(el => {const r=el.getBoundingClientRect();return r.left < -1 || r.right > innerWidth + 1;}).map(el=>el.id||el.tagName)
          };
        })()`);
        report.layouts.push(
        {
          page,
          ...layout
        });
        assert.equal(layout.width, width);
        assert.equal(layout.overflow, false, page + ' document overflow at ' + width);
        assert.equal(layout.navOverflow, false, 'Navigation overflow at ' + width);
        assert.equal(layout.logoVisible, true);
        assert.equal(layout.linkCount, 6);
        assert.equal(layout.active, '#' + page);
        assert.deepEqual(layout.escapedControls, [], page + ' controls outside viewport at ' +
          width);
        if (width > 380) assert.ok(layout.colorRows.every(row => row[0] === row[1]),
          'Ring and logo controls share a row');
        if (width <= 980)
        {
          assert.equal(layout.versionVisible, false);
          assert.ok(layout.navBoxes.every(box => box.x >= 0 && box.right <= width));
          assert.ok(new Set(layout.navBoxes.map(box => box.y)).size >= 2,
            'Navigation forms multiple rows');
        }
        if (width === 444 || (page === 'home' && [360, 800, 1100].includes(width)))
        {
          fs.writeFileSync(path.join(output, page + '-' + width + '.png'), (await dashboard
            .webContents.capturePage()).toPNG());
        }
      }
    }
    dashboard.setContentSize(444, 900);
    await evaluate("location.hash='home'");
    await wait(100);
    dashboard.webContents.sendInputEvent(
    {
      type: 'keyDown',
      keyCode: '3',
      modifiers: ['alt']
    });
    dashboard.webContents.sendInputEvent(
    {
      type: 'keyUp',
      keyCode: '3',
      modifiers: ['alt']
    });
    await wait(150);
    assert.equal(await evaluate('location.hash'), '#appearance');
    // Keyboard shortcuts must leave form editing untouched.
    await evaluate("document.querySelector('#appearance select').focus()");
    await evaluate(
      "document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'2',altKey:true,bubbles:true}))"
      );
    assert.equal(await evaluate('location.hash'), '#appearance');
    await evaluate("document.getElementById('skip-content').click()");
    assert.equal(await evaluate('document.activeElement.id'), 'main-content');
    report.keyboardNavigation = true;
    report.skipToContent = true;
    await evaluate(
      "(async()=>{let s=await quotaOrb.getSettings();s.appAppearance.theme='light';await quotaOrb.saveSettings(s);location.hash='home';})()"
      );
    await wait(200);
    fs.writeFileSync(path.join(output, 'home-light-444.png'), (await dashboard.webContents
      .capturePage()).toPNG());
    assert.deepEqual(errors, []);
    fs.writeFileSync(path.join(output, 'verification.json'), JSON.stringify(report, null, 2));
    console.log('Responsive dashboard: ' + report.layouts.length +
      ' route/width checks passed; keyboard and skip link passed.');
  }
  catch (error)
  {
    console.error(error.stack);
    process.exitCode = 1;
  }
  finally
  {
    app.exit(process.exitCode || 0);
  }
});
