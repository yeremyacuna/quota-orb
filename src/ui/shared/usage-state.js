(function (root) {
  'use strict';
  function metric(provider, now = Date.now()) {
    const selected = provider.metric || { status: provider.status || 'nodata' };
    if (selected.resetsAt && selected.resetsAt * 1000 <= now)
      return { ...selected, status: 'expired', remaining: null };
    if (selected.status === 'ok' && !Number.isFinite(selected.remaining))
      return { ...selected, status: 'nodata', remaining: null };
    return selected;
  }
  function percentage(provider) {
    const value = metric(provider);
    if (value.status !== 'ok') return '-';
    return Math.floor(Math.max(0, Math.min(100, value.remaining))) + '%';
  }
  function statusText(provider, language = 'en') {
    const es = language === 'es';
    const selected = metric(provider);
    if (selected.status === 'expired')
      return es ? 'Esperando dato nuevo' : 'Waiting for new data';
    if (provider.stale) return es ? 'Dato obsoleto' : 'Stale observation';
    if (selected.status === 'ok')
      return es ? 'Dato observado' : 'Observed quota';
    if (provider.status === 'noauth')
      return es ? 'Sin conexión' : 'Not connected';
    if (provider.status === 'error')
      return es ? 'Error de actualización' : 'Update failed';
    return es ? 'Sin datos' : 'No data';
  }
  function resetText(seconds, language = 'en', now = Date.now()) {
    if (!Number.isFinite(seconds) || seconds * 1000 <= now) return '-';
    const minutes = Math.max(1, Math.floor((seconds * 1000 - now) / 60000));
    const days = Math.floor(minutes / 1440);
    const hours = Math.floor((minutes % 1440) / 60);
    if (days) return `${days} d ${hours} h`;
    if (hours) return `${hours} h ${minutes % 60} min`;
    return `${minutes} min`;
  }
  function summary(provider, language = 'en') {
    const es = language === 'es';
    const selected = metric(provider);
    const observed = Number.isFinite(provider.updatedAt)
      ? new Date(provider.updatedAt).toLocaleString(language)
      : es
        ? 'fecha desconocida'
        : 'unknown time';
    const reset =
      selected.status === 'ok' ? resetText(selected.resetsAt, language) : '-';
    return `${selected.label || 'quota'} · ${percentage(provider)} · ${statusText(provider, language)} · ${es ? 'observado' : 'observed'} ${observed} · ${es ? 'reinicio' : 'reset'}: ${reset}`;
  }
  function accepts(previous, next) {
    if (!previous || !Number.isFinite(previous.updatedAt)) return true;
    return (
      Number.isFinite(next?.updatedAt) && next.updatedAt >= previous.updatedAt
    );
  }
  const api = {
    accepts,
    metric,
    percentage,
    statusText,
    resetText,
    summary,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.QuotaUsage = api;
})(typeof window !== 'undefined' ? window : globalThis);
