'use strict';

function escapeHTML(value)
{
  return String(value ?? '').replace(/[&<>"']/g, character =>
    (
    {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[character]);
}

function pdfHTML(job)
{
  let content = String(job.result || '');
  try
  {
    const match = content.match(/```json\s*([\s\S]*?)```/i);
    const proposal = JSON.parse(match ? match[1] : content);
    if (typeof proposal.message === 'string') content = proposal.message;
  }
  catch
  {}
  if (!content.trim()) throw Error('No response to export');
  const es = job.language === 'es';
  return '<!doctype html><html lang="' + (es ? 'es' : 'en') + '"><head>' +
    '<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'">' +
    '<title>' + escapeHTML(job.title) + '</title><style>' +
    'body{font:11pt/1.6 Arial,sans-serif;color:#183344;margin:0}h1{font-size:22pt;color:#087f78}header{border-bottom:1px solid #bacdd5;margin-bottom:20px;padding-bottom:12px}pre{font:inherit;white-space:pre-wrap;overflow-wrap:anywhere}.partial{padding:12px;background:#fff3d6}footer{margin-top:25px;font-size:9pt;color:#526875}' +
    '</style></head><body><header><h1>' + escapeHTML(job.title) + '</h1><p>Quota Orb · ' +
    escapeHTML(job.provider) + (job.model ? ' · ' + escapeHTML(job.model) : '') + '</p></header>' +
    (job.partial ? '<p class="partial">' + (es ?
        'Respuesta incompleta: la tarea fue detenida. Este documento contiene únicamente el texto recibido.' :
        'Incomplete response: the task stopped. This document contains only received text.') +
      '</p>' : '') +
    '<pre>' + escapeHTML(content) + '</pre><footer>' +
    (es ?
      'Contenido generado por IA. Revisa su exactitud. Este PDF de texto no descarga imágenes ni consulta fuentes externas.' :
      'AI-generated content. Check its accuracy. This text PDF does not download images or query external sources.'
    ) + '</footer></body></html>';
}

async function renderJobPdf(job)
{
  const html = pdfHTML(job);
  const
  {
    BrowserWindow
  } = require('electron');
  const window = new BrowserWindow(
  {
    show: false,
    webPreferences:
    {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      partition: 'quota-orb-pdf'
    },
  });
  let timer;
  try
  {
    window.webContents.setWindowOpenHandler(() => (
    {
      action: 'deny'
    }));
    window.webContents.on('will-navigate', event => event.preventDefault());
    return await Promise.race([
      (async () =>
      {
        await window.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
        return window.webContents.printToPDF(
        {
          pageSize: 'A4',
          printBackground: true,
          margins:
          {
            top: 0.6,
            bottom: 0.6,
            left: 0.6,
            right: 0.6
          }
        });
      })(),
      new Promise((_, reject) =>
      {
        timer = setTimeout(() => reject(Error('PDF rendering timed out')), 30000);
      }),
    ]);
  }
  finally
  {
    clearTimeout(timer);
    if (!window.isDestroyed()) window.destroy();
  }
}

module.exports = {
  pdfHTML,
  renderJobPdf
};
