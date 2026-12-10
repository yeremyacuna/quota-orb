(() => {
  'use strict';
  let settings,
    usage,
    widgetVisible = false,
    selectedHistory = '';
  const pct = (v) => Math.floor(Math.max(0, Math.min(100, Number(v) || 0)));
  const es = () => settings?.behavior.language === 'es';
  const fmt = (value) =>
    QuotaUsage.resetText(value, settings?.behavior.language || 'en');
  function summaryText(provider) {
    const selected = QuotaUsage.metric(provider);
    if (selected.status !== 'ok')
      return QuotaUsage.statusText(provider, settings.behavior.language);
    const stale = provider.stale ? (es() ? 'Obsoleto · ' : 'Stale · ') : '';
    return (
      stale +
      (selected.label === '5 h'
        ? es()
          ? 'Ventana de 5 h'
          : '5 h window'
        : selected.label || 'quota') +
      ' · ' +
      (es() ? 'reinicia en ' : 'resets in ') +
      fmt(selected.resetsAt)
    );
  }
  function labels() {
    const free = document.querySelector('[data-anchor="none"]');
    free.textContent = es() ? 'Libre' : 'Free';
    free.title = es()
      ? 'Sin anclaje: conserva la posición elegida al arrastrar.'
      : 'No anchor: keep the position chosen by dragging.';
    document.documentElement.lang = es() ? 'es' : 'en';
    document.getElementById('state').textContent = es()
      ? 'Activo · automático'
      : 'Live · automatic';
    document.getElementById('toggle').textContent = widgetVisible
      ? es()
        ? 'Ocultar widget'
        : 'Hide widget'
      : es()
        ? 'Mostrar widget'
        : 'Show widget';
    document.getElementById('recover').textContent = es()
      ? 'Recuperar posición'
      : 'Recover position';
    const lock = document.getElementById('lock');
    lock.textContent = settings.behavior.lockPosition
      ? es()
        ? 'Posición bloqueada'
        : 'Position locked'
      : es()
        ? 'Bloquear posición'
        : 'Lock position';
    lock.classList.toggle('active', settings.behavior.lockPosition);
    document.getElementById('opacity-label').textContent = es()
      ? 'Opacidad del widget'
      : 'Widget opacity';
    document.getElementById('anchor-label').textContent = es()
      ? 'Anclar'
      : 'Anchor';
    document.getElementById('history-title').textContent = es()
      ? 'Últimos 7 días'
      : 'Last 7 days';
    document.getElementById('history-source').textContent = es()
      ? 'Registros locales'
      : 'Local snapshots';
    document.getElementById('dashboard').textContent = es()
      ? 'Abrir configuración'
      : 'Open Dashboard';
  }
  function render() {
    if (!usage || !settings) return;
    document.documentElement.style.setProperty(
      '--qo-font-scale',
      settings.appearance.fontScale,
    );
    labels();
    const active = usage.providers.filter(
      (p) =>
        p.enabled &&
        p.status !== 'disabled' &&
        p.status !== 'noauth' &&
        !!p.metric,
    );
    document.getElementById('summaries').innerHTML =
      active
        .map(
          (p) =>
            `<article class="summary" data-id="${p.id}"><span class="logo">${QuotaLogos.svg(p.id, p.name)}</span><div><strong>${p.name}</strong><small>${summaryText(p)}</small></div><b>${QuotaUsage.percentage(p)}</b></article>`,
        )
        .join('') ||
      `<p>${es() ? 'No hay proveedores activos.' : 'No active providers.'}</p>`;
    document.querySelectorAll('.summary').forEach((el) => {
      const id = el.dataset.id,
        logo = el.querySelector('.logo');
      const provider = active.find((item) => item.id === id);
      const color = QuotaUsage.providerColor(provider, settings);
      logo.style.borderColor = color;
      el.querySelector('b').style.color = color;
      logo.style.color = settings.appearance.providerLogoColors?.[id] || '#fff';
    });
    document.getElementById('state').textContent = es()
      ? 'Cuotas observadas · actualización automática'
      : 'Observed quotas · automatic refresh';
    const select = document.getElementById('history-provider');
    select.innerHTML = active
      .map(
        (provider) =>
          '<option value="' + provider.id + '">' + provider.name + '</option>',
      )
      .join('');
    if (!active.some((provider) => provider.id === selectedHistory))
      selectedHistory = active[0]?.id || '';
    select.value = selectedHistory;
    const selected = active.find((provider) => provider.id === selectedHistory);
    draw(selected?.history || [], selected);
    document.getElementById('history-label').textContent = es()
      ? 'Cuota semanal restante'
      : 'Weekly quota remaining';
    document.getElementById('history-note').textContent = es()
      ? 'Observaciones guardadas mientras Quota Orb está abierto. Escala de 0 a 100%; sin predicciones.'
      : 'Observations saved while Quota Orb is running. Fixed 0–100% scale; no forecasts.';
    document.querySelectorAll('[data-anchor]').forEach((button) => {
      button.classList.toggle(
        'active',
        button.dataset.anchor === settings.behavior.anchor,
      );
      button.setAttribute(
        'aria-pressed',
        String(button.dataset.anchor === settings.behavior.anchor),
      );
    });
  }
  function draw(rows, provider) {
    const svg = document.getElementById('history');
    const now = Date.now();
    const first = now - 7 * 86400000;
    rows = rows
      .filter(
        (row) =>
          Number.isFinite(row.at) &&
          row.at >= first &&
          row.at <= now &&
          Number.isFinite(row.weeklyRemaining),
      )
      .sort((a, b) => a.at - b.at);
    let markup = [0, 50, 100]
      .map(
        (value) =>
          '<text x="2" y="' +
          (82 - value * 0.64) +
          '" fill="#9fb3c4" font-size="9">' +
          value +
          '</text>',
      )
      .join('');
    markup +=
      '<path d="M26 18H312M26 50H312M26 82H312" stroke="#ffffff15" fill="none"/>';
    markup +=
      '<text x="26" y="97" fill="#9fb3c4" font-size="9">' +
      (es() ? 'Hace 7 días' : '7 days ago') +
      '</text><text x="312" y="97" text-anchor="end" fill="#9fb3c4" font-size="9">' +
      (es() ? 'Ahora' : 'Now') +
      '</text>';
    if (!rows.length) {
      svg.innerHTML =
        markup +
        '<text x="168" y="52" text-anchor="middle" fill="#9fb3c4" font-size="10">' +
        (es() ? 'Aún no hay observaciones' : 'No observations yet') +
        '</text>';
      return;
    }
    const color = QuotaUsage.providerColor(provider, settings);
    let curve = '';
    rows.forEach((row, index) => {
      const x = 26 + ((row.at - first) / (now - first)) * 286;
      const y = 82 - Math.max(0, Math.min(100, row.weeklyRemaining)) * 0.64;
      const previous = rows[index - 1];
      const reset =
        previous &&
        (row.weeklyRemaining > previous.weeklyRemaining ||
          row.weeklyResetsAt !== previous.weeklyResetsAt);
      curve += (!index || reset ? 'M' : 'L') + x + ' ' + y;
      if (rows.length === 1)
        markup +=
          '<circle cx="' + x + '" cy="' + y + '" r="2" fill="' + color + '"/>';
    });
    svg.innerHTML =
      markup +
      '<path d="' +
      curve +
      '" fill="none" stroke="' +
      color +
      '" stroke-width="2" stroke-linecap="round"/>';
  }
  document.getElementById('history-provider').onchange = (event) => {
    selectedHistory = event.target.value;
    render();
  };
  async function save() {
    settings = await quotaOrb.saveSettings(settings);
    render();
  }
  document.getElementById('close').onclick = () =>
    quotaOrb.action('closeFlyout');
  quotaOrb.onFlyoutClosing?.(() => document.body.classList.add('is-closing'));
  document.getElementById('dashboard').onclick = () => {
    quotaOrb.action('openDashboard');
    quotaOrb.action('closeFlyout');
  };
  document.getElementById('toggle').onclick = async () => {
    const button = document.getElementById('toggle');
    button.disabled = true;
    try {
      widgetVisible = await quotaOrb.action(
        widgetVisible ? 'hideWidget' : 'showWidget',
      );
      labels();
    } finally {
      button.disabled = false;
    }
  };
  document.getElementById('recover').onclick = () =>
    quotaOrb.action('recoverWidget');
  quotaOrb.onWidgetVisible?.((visible) => {
    widgetVisible = visible;
    if (settings) labels();
  });
  quotaOrb.action('widgetState').then((visible) => {
    widgetVisible = !!visible;
    if (settings) labels();
  });
  document.getElementById('lock').onclick = () => {
    settings.behavior.lockPosition = !settings.behavior.lockPosition;
    save();
  };
  document.getElementById('opacity').oninput = (e) => {
    settings.appearance.backgroundOpacity = Number(e.target.value);
    save();
  };
  document
    .querySelectorAll('[data-anchor]')
    .forEach(
      (b) => (b.onclick = () => quotaOrb.action('anchor', b.dataset.anchor)),
    );
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') quotaOrb.action('closeFlyout');
  });
  quotaOrb.onFlyoutOpened?.(() => document.body.classList.remove('is-closing'));
  quotaOrb.onSettings((s) => {
    settings = s;
    document.getElementById('opacity').value = s.appearance.backgroundOpacity;
    render();
  });
  quotaOrb.onUsage((d) => {
    if (!QuotaUsage.accepts(usage, d)) return;
    usage = d;
    render();
  });
  quotaOrb.onUsageRefresh(async () => {
    const r = await fetch('/api/usage', { cache: 'no-store' });
    if (r.ok) {
      const next = await r.json();
      if (!QuotaUsage.accepts(usage, next)) return;
      usage = next;
      render();
    }
  });
  new ResizeObserver(() => {
    quotaOrb.flyoutLayout?.(document.querySelector('main').scrollHeight + 2);
  }).observe(document.querySelector('main'));
  Promise.all([
    quotaOrb.getSettings(),
    fetch('/api/usage').then((r) => r.json()),
  ]).then(([s, u]) => {
    settings = s;
    if (QuotaUsage.accepts(usage, u)) usage = u;
    document.getElementById('opacity').value = s.appearance.backgroundOpacity;
    render();
  });
})();
