(() => {
  'use strict';
  let settings, usage;
  const pct = (v) => Math.floor(Math.max(0, Math.min(100, Number(v) || 0)));
  const es = () => settings?.behavior.language === 'es';
  const fmt = (value) =>
    QuotaUsage.resetText(value, settings?.behavior.language || 'en');
  function labels() {
    document.documentElement.lang = es() ? 'es' : 'en';
    document.getElementById('state').textContent = es()
      ? 'Activo · automático'
      : 'Live · automatic';
    document.getElementById('toggle').textContent = es()
      ? 'Mostrar u ocultar widget'
      : 'Show or hide widget';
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
    labels();
    const source = usage.providers.find((p) => p.enabled && p.metric);
    document.getElementById('state').textContent = source
      ? QuotaUsage.summary(source, settings.behavior.language)
      : es()
        ? 'Sin datos'
        : 'No data';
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
            `<article class="summary" data-id="${p.id}"><span class="logo">${QuotaLogos.svg(p.id, p.name)}</span><div><strong>${p.name}</strong><small>${QuotaUsage.statusText(p, settings.behavior.language)} · ${p.metric?.label || 'quota'} · ${es() ? 'reinicia en' : 'resets in'} ${fmt(QuotaUsage.metric(p).resetsAt)}</small></div><b>${QuotaUsage.percentage(p)}</b></article>`,
        )
        .join('') ||
      `<p>${es() ? 'No hay proveedores activos.' : 'No active providers.'}</p>`;
    document.querySelectorAll('.summary').forEach((el) => {
      const id = el.dataset.id,
        logo = el.querySelector('.logo');
      logo.style.borderColor =
        settings.appearance.providerColors?.[id] ||
        settings.appearance.colors.good;
      logo.style.color = settings.appearance.providerLogoColors?.[id] || '#fff';
    });
    const primary = active[0];
    draw(primary?.history || []);
    document.getElementById('projection').textContent = primary?.projectionAt
      ? (es() ? 'A este ritmo: ' : 'At this pace: ') +
        new Date(primary.projectionAt).toLocaleString()
      : es()
        ? 'Proyección no disponible'
        : 'Projection unavailable';
  }
  function draw(rows) {
    const svg = document.getElementById('history');
    if (rows.length < 2) {
      svg.innerHTML = `<text x="160" y="40" text-anchor="middle" fill="#9ca3af" font-size="11">${es() ? 'Aún no hay historial suficiente' : 'Not enough history yet'}</text>`;
      return;
    }
    rows = rows
      .filter(
        (row) =>
          Number.isFinite(row.at) &&
          row.at >= Date.now() - 7 * 86400000 &&
          row.at <= Date.now(),
      )
      .sort((a, b) => a.at - b.at);
    if (rows.length < 2) {
      svg.innerHTML = '';
      return;
    }
    const firstAt = Date.now() - 7 * 86400000;
    const timeSpan = 7 * 86400000;
    const min = Math.min(...rows.map((r) => r.weeklyRemaining)),
      max = Math.max(...rows.map((r) => r.weeklyRemaining)),
      span = Math.max(1, max - min);
    const pts = rows
      .map(
        (r, i) =>
          `${8 + ((r.at - firstAt) / timeSpan) * 304},${62 - ((r.weeklyRemaining - min) / span) * 50}`,
      )
      .join(' ');
    svg.innerHTML = `<polyline points="${pts}" fill="none" stroke="#34d399" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  async function save() {
    settings = await quotaOrb.saveSettings(settings);
    render();
  }
  document.getElementById('close').onclick = () =>
    quotaOrb.action('closeFlyout');
  document.getElementById('dashboard').onclick = () => {
    quotaOrb.action('openDashboard');
    quotaOrb.action('closeFlyout');
  };
  document.getElementById('toggle').onclick = () =>
    quotaOrb.action('toggleWidget');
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
