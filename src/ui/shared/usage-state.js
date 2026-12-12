(function(root)
{
  'use strict';

  function metric(provider, now = Date.now())
  {
    const selected = provider.metric ||
    {
      status: provider.status || 'nodata'
    };
    if (selected.resetsAt && selected.resetsAt * 1000 <= now)
      return {
        ...selected,
        status: 'expired',
        remaining: null
      };
    if (selected.status === 'ok' && !Number.isFinite(selected.remaining))
      return {
        ...selected,
        status: 'nodata',
        remaining: null
      };
    return selected;
  }

  function percentage(provider)
  {
    const value = metric(provider);
    if (value.status !== 'ok') return '-';
    return (
      Math.floor(Math.max(0, Math.min(100, value.remaining)) * 10) / 10 + '%'
    );
  }

  function statusText(provider, language = 'en')
  {
    const es = language === 'es';
    if (provider.status === 'noauth')
      return es ? 'Sin conexión' : 'Not connected';
    if (provider.status === 'disabled') return es ? 'Desactivado' : 'Disabled';
    if (provider.status === 'missing-cli')
      return es ? 'Falta instalar el CLI' : 'CLI not installed';
    if (provider.status === 'unavailable')
      return es ? 'Consulta no disponible' : 'Query unavailable';
    const selected = metric(provider);
    if (selected.status === 'expired')
      return es ? 'Esperando dato nuevo' : 'Waiting for new data';
    if (provider.stale)
      return es ? 'Último dato; actualización pendiente' : 'Last quota; refresh pending';
    if (selected.status === 'ok')
      return es ? 'Dato observado' : 'Observed quota';
    if (
      selected.status === 'nodata' &&
      selected.label === '5 h' &&
      provider.weekly?.status === 'ok'
    )
      return es ? 'Ventana de 5 h no informada' : '5 h window not reported';
    if (provider.status === 'error')
      return es ? 'Error de actualización' : 'Update failed';
    return es ? 'Sin datos' : 'No data';
  }

  function resetText(seconds, language = 'en', now = Date.now(), showSeconds = false)
  {
    if (!Number.isFinite(seconds) || seconds * 1000 <= now) return '-';
    if (showSeconds)
    {
      const total = Math.max(0, Math.ceil(seconds - now / 1000));
      const days = Math.floor(total / 86400);
      const hours = Math.floor(total % 86400 / 3600);
      const minutes = Math.floor(total % 3600 / 60);
      return `${days ? days + ' d ' : ''}${days || hours ? hours + ' h ' : ''}${minutes} min ${total % 60} s`;
    }
    const minutes = Math.max(1, Math.floor((seconds * 1000 - now) / 60000));
    const days = Math.floor(minutes / 1440);
    const hours = Math.floor((minutes % 1440) / 60);
    if (days) return `${days} d ${hours} h ${minutes % 60} min`;
    if (hours) return `${hours} h ${minutes % 60} min`;
    return `${minutes} min`;
  }

  function windowLabel(label, language = 'en')
  {
    if (label === 'week' || label === 'weekly')
      return language === 'es' ? 'Semanal' : 'Weekly';
    if (label === 'credits') return language === 'es' ? 'Créditos' : 'Credits';
    if (label === '5 h' || label === 'fiveHour') return '5 h';
    return label || (language === 'es' ? 'Cuota' : 'Quota');
  }

  function summary(provider, language = 'en')
  {
    const es = language === 'es';
    const selected = metric(provider);
    const observed = Number.isFinite(provider.updatedAt) ?
      new Date(provider.updatedAt).toLocaleString(language) :
      es ?
      'fecha desconocida' :
      'unknown time';
    const reset =
      selected.status === 'ok' ? resetText(selected.resetsAt, language) : '-';
    return `${windowLabel(selected.label, language)} · ${percentage(provider)} · ${statusText(provider, language)} · ${es ? 'observado' : 'observed'} ${observed} · ${es ? 'reinicio' : 'reset'}: ${reset}`;
  }

  function accepts(previous, next)
  {
    if (!previous || !Number.isFinite(previous.updatedAt)) return true;
    return (
      Number.isFinite(next?.updatedAt) && next.updatedAt >= previous.updatedAt
    );
  }
  // Keep chosen colors when readable; fall back only when contrast is insufficient.
  function readableColor(color, lightTheme = false)
  {
    const background = lightTheme ? '#f4f9fa' : '#080d14';

    function luminance(hex)
    {
      const values = [1, 3, 5]
        .map((index) => parseInt(hex.slice(index, index + 2), 16) / 255)
        .map((value) =>
          value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
        );
      return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722;
    }
    if (!/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(color || ''))
      return lightTheme ? '#18313b' : '#e2edf5';
    const foreground = luminance(color),
      behind = luminance(background);
    const contrast =
      (Math.max(foreground, behind) + 0.05) /
      (Math.min(foreground, behind) + 0.05);
    return contrast >= 3 ? color : lightTheme ? '#18313b' : '#e2edf5';
  }

  function providerColor(provider, settings)
  {
    const selected = metric(provider ||
    {});
    if (selected.status !== 'ok') return '#8090a0';
    const appearance = settings.appearance;
    const value = selected.remaining;
    const chosen =
      value < appearance.thresholds.critical ?
      appearance.colors.critical :
      value <= appearance.thresholds.warning ?
      appearance.colors.warning :
      appearance.providerColors[provider.id] || appearance.colors.good;
    return readableColor(chosen, appearance.theme === 'light');
  }
  // A settings change wins over a snapshot collected before a provider was disabled.
  function visibleProviders(snapshot, settings)
  {
    const enabled = new Set(
      (settings?.providers || [])
      .filter((provider) => provider.enabled)
      .map((provider) => provider.id),
    );
    return (snapshot?.providers || []).filter(
      (provider) =>
      enabled.has(provider.id) &&
      provider.enabled &&
      ![
        'disabled',
        'noauth',
        'manual',
        'unsupported',
        'missing-cli',
        'unavailable',
        'nodata',
      ].includes(provider.status) &&
      (provider.metric || provider.id === 'codex'),
    );
  }
  const api = {
    ringTransform: (direction) => direction === 'counterclockwise' ?
      'rotate(-90 26 26)' :
      'rotate(-90 26 26) translate(0 52) scale(1 -1)',
    visibleProviders,
    windowLabel,
    providerColor,
    readableColor,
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
