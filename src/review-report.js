'use strict';

function quotaObservation(snapshot) {
  const provider = snapshot?.providers?.find((item) => item.id === 'codex');
  const window = provider?.fiveHour;
  if (provider?.source !== 'Codex account (official CLI)' || provider.stale ||
      window?.status !== 'ok' || !Number.isFinite(window.remaining) ||
      !Number.isFinite(window.resetsAt) || !Number.isFinite(provider.updatedAt)) return null;
  return { remaining: window.remaining, resetsAt: window.resetsAt, observedAt: provider.updatedAt };
}

function reviewMarkdown(job) {
  const date = (value) => Number.isFinite(value) ? new Date(value).toISOString() : 'No disponible';
  const fence = (value) => {
    const text = String(value || '');
    const length = Math.max(3, ...[...text.matchAll(/`+/g)].map((match) => match[0].length + 1));
    const marker = '`'.repeat(length);
    return marker + 'text\n' + text + '\n' + marker;
  };
  const quota = (value) => value
    ? value.remaining + '% · observada ' + date(value.observedAt) + ' · reinicio ' + date(value.resetsAt * 1000)
    : 'Sin observación oficial posterior disponible';
  const duration = Number.isFinite(job.startedAt) && Number.isFinite(job.finishedAt)
    ? Math.max(0, Math.round((job.finishedAt - job.startedAt) / 1000)) + ' s'
    : 'No disponible';
  return [
    '# Informe de revisión · Quota Orb', '',
    'Título: ' + String(job.title || 'Revisión').replace(/[\r\n]/g, ' '),
    'Proveedor: Codex · modo de solo lectura',
    'Estado: ' + job.status, 'Creada: ' + date(job.createdAt),
    'Inicio: ' + date(job.startedAt), 'Final: ' + date(job.finishedAt),
    'Duración: ' + duration, 'Cuota mínima para iniciar: ' + job.minimum + '%', '',
    '## Carpeta', fence(job.folder), '', '## Solicitud', fence(job.prompt), '',
    '## Cuota observada', '', 'Antes: ' + quota(job.quotaBefore),
    'Después: ' + quota(job.quotaAfter), '',
    'Las observaciones no miden el coste exacto de esta revisión. Puede haber otro consumo o un reinicio entre ellas.', '',
    '## Resultado', fence(job.result || 'Sin resultado guardado.'), '',
  ].join('\n');
}
module.exports = { quotaObservation, reviewMarkdown };
