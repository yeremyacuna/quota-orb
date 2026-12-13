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
  const images = (job.images || []).filter(image =>
    /^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(image.data || ''));
  const figures = images.map(image => '<figure><img src="' + image.data + '" alt="' + escapeHTML(
      image.caption) + '"><figcaption>' +
    escapeHTML(image.caption) + '<br><small>' + (image.kind === 'web' ? (es ? 'Fuente: ' :
        'Source: ') + escapeHTML(image.source) :
      (es ? 'Ilustración generada por IA' : 'AI-generated illustration')) +
    '</small></figcaption></figure>');
  const used = new Set();
  const documentContent = content.split(/\[\[image:(\d{1,2})\]\]/g).map((part, index) =>
  {
    if (index % 2 === 0) return '<pre>' + escapeHTML(part) + '</pre>';
    const image = Number(part) - 1;
    if (!figures[image]) return '<p class="partial">' + (es ? 'Imagen no disponible' :
      'Image unavailable') + '</p>';
    used.add(image);
    return figures[image];
  }).join('');
  return '<!doctype html><html lang="' + (es ? 'es' : 'en') + '"><head>' +
    '<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'">' +
    '<title>' + escapeHTML(job.title) + '</title><style>' +
    'body{font:11pt/1.6 Arial,sans-serif;color:#183344;margin:0}h1{font-size:22pt;color:#087f78}header{border-bottom:1px solid #bacdd5;margin-bottom:20px;padding-bottom:12px}pre{font:inherit;white-space:pre-wrap;overflow-wrap:anywhere}.partial{padding:12px;background:#fff3d6}footer{margin-top:25px;font-size:9pt;color:#526875}' +
    'figure{margin:24px 0;break-inside:avoid}figure img{display:block;max-width:100%;max-height:210mm;object-fit:contain;margin:auto}figcaption{font-size:10pt;color:#526875;margin-top:8px}figcaption small{overflow-wrap:anywhere}' +
    '</style></head><body><header><h1>' + escapeHTML(job.title) + '</h1><p>Quota Orb · ' +
    escapeHTML(job.provider) + (job.model ? ' · ' + escapeHTML(job.model) : '') + '</p></header>' +
    (job.partial ? '<p class="partial">' + (es ?
        'Respuesta incompleta: la tarea fue detenida. Este documento contiene únicamente el texto recibido.' :
        'Incomplete response: the task stopped. This document contains only received text.') +
      '</p>' : '') +
    documentContent + figures.filter((_figure, index) => !used.has(index)).join('') +
    (job.mediaWarnings?.length ? '<p class="partial">' + (es ?
        'No se pudieron incorporar algunas imágenes: ' : 'Some images could not be included: ') +
      escapeHTML(job.mediaWarnings.join('; ')) + '</p>' : '') + '<footer>' +
    (es ?
      'Contenido generado por IA. Revisa su exactitud y las fuentes. Las imágenes se incorporan únicamente con los permisos de la tarea.' :
      'AI-generated content. Check accuracy and sources. Images are included only with the task permissions.'
    ) + '</footer></body></html>';
}

async function renderJobPdf(job)
{
  const html = pdfHTML(job);
  const
  {
    BrowserWindow,
    app
  } = require('electron');
  const fs = require('node:fs');
  const path = require('node:path');
  const temporaryRoot = app.getPath('temp');
  const working = fs.mkdtempSync(path.join(temporaryRoot, 'quota-orb-pdf-'));
  const document = path.join(working, 'document.html');
  fs.writeFileSync(document, html,
  {
    mode: 0o600
  });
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
        await window.loadFile(document);
        await window.webContents.executeJavaScript(
          'Promise.all([...document.images].map(image => image.decode().catch(() => null)))'
        );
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
    if (path.dirname(path.resolve(working)) === path.resolve(temporaryRoot) && path.basename(
        working).startsWith('quota-orb-pdf-'))
      fs.rmSync(working,
      {
        recursive: true,
        force: true
      });
  }
}

module.exports = {
  pdfHTML,
  renderJobPdf
};
