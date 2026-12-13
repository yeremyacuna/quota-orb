'use strict';
const
{
  app,
  BrowserWindow
} = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const
{
  showConfirmation
} = require('../../src/windows/confirmation');
const output = path.resolve(__dirname, '../../.local/confirmation-test');
fs.mkdirSync(output,
{
  recursive: true
});
app.setPath('userData', path.join(output, 'profile'));
app.disableHardwareAcceleration();
const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));
app.whenReady().then(async () =>
{
  try
  {
    const parent = new BrowserWindow(
    {
      show: false,
      webPreferences:
      {
        preload: path.resolve(__dirname, '../../src/preload-confirmation.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true
      }
    });
    await parent.loadURL('about:blank');
    const checks = [];
    for (const theme of ['dark', 'light', 'custom'])
    {
      const appearance = {
        theme,
        background: '#202939',
        surface: '#29374b',
        text: '#f6f1e8',
        accent: '#f2bd62'
      };
      const decision = showConfirmation(parent,
      {
        message: '¿Guardar el documento recibido como PDF?',
        detail: '<script>window.injected = true</script>\n\n' +
          'Detalle de prueba, permisos y carpeta. '.repeat(50),
        buttons: ['Cancelar', 'Guardar PDF']
      }, appearance, 'es');
      assert.equal(await parent.webContents.executeJavaScript('quotaConfirmation.load()'),
        null);
      let child;
      for (let i = 0; i < 60; i++)
      {
        child = BrowserWindow.getAllWindows().find(window => window !== parent);
        if (child && !child.webContents.isLoading() &&
          await child.webContents.executeJavaScript(
            "document.querySelector('#message').textContent.length > 0")) break;
        await wait(50);
      }
      assert.ok(child);
      assert.equal(await child.webContents.executeJavaScript('window.injected'), undefined);
      assert.equal(await child.webContents.executeJavaScript('document.activeElement.id'),
        'cancel');
      assert.equal(await parent.webContents.executeJavaScript(
        'quotaConfirmation.answer(true)'), false);
      assert.equal((await showConfirmation(parent,
      {
        message: 'Duplicate'
      })).response, 0);
      for (const width of [360, 580])
      {
        child.setSize(width, 460);
        await wait(70);
        const geometry = await child.webContents.executeJavaScript(`(() => {
          const footer = document.querySelector('footer').getBoundingClientRect();
          return { overflow: document.documentElement.scrollWidth > innerWidth, bottom: footer.bottom,
            height: innerHeight, accent: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() };
        })()`);
        assert.equal(geometry.overflow, false);
        assert.ok(geometry.bottom <= geometry.height + 1);
        if (theme === 'custom') assert.equal(geometry.accent, appearance.accent);
        checks.push(
        {
          theme,
          width,
          overflow: false
        });
      }
      fs.writeFileSync(path.join(output, theme + '.png'), (await child.webContents
        .capturePage()).toPNG());
      await child.webContents.executeJavaScript("document.querySelector('#confirm').click()");
      assert.equal((await decision).response, 1);
    }
    const preview = showConfirmation(parent,
    {
      message: '¿Guardar el documento como PDF?',
      detail: 'Vista de diseño con datos de prueba.\n\nDocumento: Historia del Real Madrid\nImágenes: una fotografía web y una ilustración de IA\n\nRevisa el contenido y las fuentes antes de guardar. Este ejemplo visual no crea ningún archivo.',
      buttons: ['Cancelar', 'Guardar PDF']
    },
    {
      theme: 'dark'
    }, 'es');
    await wait(200);
    const previewWindow = BrowserWindow.getAllWindows().find(window => window !== parent);
    fs.writeFileSync(path.join(output, 'preview.png'), (await previewWindow.webContents
      .capturePage()).toPNG());
    await previewWindow.webContents.executeJavaScript(
      "document.querySelector('#cancel').click()");
    assert.equal((await preview).response, 0);
    const cancelled = showConfirmation(parent,
    {
      message: 'Cancel safely',
      buttons: ['Cancel', 'Confirm']
    });
    await wait(200);
    const child = BrowserWindow.getAllWindows().find(window => window !== parent);
    await child.webContents.executeJavaScript(
      "dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))");
    assert.equal((await cancelled).response, 0);
    const closed = showConfirmation(parent,
    {
      message: 'Close safely'
    });
    await wait(200);
    BrowserWindow.getAllWindows().find(window => window !== parent).close();
    assert.equal((await closed).response, 0);
    parent.destroy();
    const report = {
      synthetic: true,
      themes: checks,
      defaultCancel: true,
      literalText: true,
      wrongSenderRejected: true,
      duplicateRejected: true,
      escapeCancels: true,
      closeCancels: true
    };
    fs.writeFileSync(path.join(output, 'result.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report));
    app.exit(0);
  }
  catch (error)
  {
    console.error(error.stack);
    app.exit(1);
  }
});
