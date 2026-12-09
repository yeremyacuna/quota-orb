(() => {
  'use strict';
  const R = 23,
    C = 2 * Math.PI * R;
  let settings,
    last,
    hoverTimer,
    pending = false,
    dragging = false;
  const pct = (v) =>
    Number.isFinite(Number(v))
      ? Math.floor(Math.max(0, Math.min(100, Number(v))))
      : null;
  const es = () => settings?.behavior.language === 'es';
  const fmt = (value) =>
    QuotaUsage.resetText(value, settings?.behavior.language || 'en');
  const age = (t) => {
    if (!t) return es() ? 'sin fecha' : 'unknown';
    const m = Math.max(0, Math.floor((Date.now() - t) / 60000));
    return m < 1
      ? es()
        ? 'ahora'
        : 'just now'
      : m < 60
        ? `${m} min`
        : m < 1440
          ? `${Math.floor(m / 60)} h`
          : `${Math.floor(m / 1440)} d`;
  };
  function color(value, id) {
    const a = settings.appearance;
    return value < a.thresholds.critical
      ? a.colors.critical
      : value <= a.thresholds.warning
        ? a.colors.warning
        : a.providerColors?.[id] || a.colors.good;
  }
  function providerCard(p) {
    const u = QuotaUsage.metric(p),
      value = u.status === 'ok' ? pct(u.remaining) : null,
      raw = value == null ? 0 : value,
      off = C * (1 - raw / 100),
      stroke = value == null ? '#6b7280' : color(value, p.id);
    return `<article class="provider ${p.stale ? 'stale' : ''}" data-id="${p.id}" title="${QuotaUsage.summary(p, settings.behavior.language)}"><div class="ring"><svg viewBox="0 0 52 52"><circle class="track" cx="26" cy="26" r="${R}"/><circle class="arc" cx="26" cy="26" r="${R}" transform="rotate(-90 26 26)" stroke="${stroke}" stroke-dasharray="${C}" stroke-dashoffset="${off}"/></svg><span class="logo">${QuotaLogos.svg(p.id, p.name)}</span></div><div class="pct">${value == null ? '—' : value + '%'}</div><div class="label">${u.label || 'quota'}${u.status !== 'ok' ? (es() ? ' · esperando' : ' · waiting') : p.stale ? (es() ? ' · obsoleto' : ' · stale') : ''}</div><div class="weekly">${p.weekly?.status === 'ok' ? pct(p.weekly.remaining) + '% ' + (es() ? 'sem' : 'wk') + ' · ' + fmt(p.weekly.resetsAt) : es() ? 'sin datos' : 'no data'}</div></article>`;
  }
  function detailCard(p) {
    return `<article class="detail-provider" data-id="${p.id}"><div class="detail-name"><span class="detail-logo">${QuotaLogos.svg(p.id, p.name)}</span><strong>${p.name}</strong></div><span>◷ ${es() ? 'Ventana 5 h' : '5 h window'} · ${p.fiveHour?.status === 'ok' ? pct(p.fiveHour.remaining) + '% · ' + fmt(p.fiveHour.resetsAt) : '—'}</span><span>◫ ${es() ? 'Semanal' : 'Weekly'} · ${p.weekly?.status === 'ok' ? pct(p.weekly.remaining) + '% · ' + fmt(p.weekly.resetsAt) : '—'}</span><span>↻ ${es() ? 'Actualizado hace' : 'Updated'} ${age(p.updatedAt)}${p.stale ? ' · ' + (es() ? 'obsoleto' : 'stale') : ''}</span></article>`;
  }
  function paintLogos() {
    document.querySelectorAll('[data-id]').forEach((el) => {
      const c =
        settings.appearance.providerLogoColors?.[el.dataset.id] || '#fff';
      el.querySelectorAll('.logo,.detail-logo').forEach(
        (logo) => (logo.style.color = c),
      );
    });
  }
  function render(data) {
    if (!QuotaUsage.accepts(last, data)) return;
    last = data;
    if (!settings) return;
    const active = data.providers.filter(
      (p) =>
        p.enabled &&
        p.status !== 'disabled' &&
        p.status !== 'noauth' &&
        (p.metric || p.id === 'codex'),
    );
    quotaOrb.widgetLayout(active.length || 1);
    document.getElementById('providers').innerHTML =
      active.map(providerCard).join('') ||
      `<div class="weekly">${es() ? 'Sin proveedores activos' : 'No active providers'}</div>`;
    document.getElementById('details').innerHTML = active
      .map(detailCard)
      .join('');
    paintLogos();
  }
  function apply(s) {
    settings = s;
    const a = s.appearance,
      root = document.documentElement.style;
    root.setProperty('--qo-good', a.colors.good);
    root.setProperty('--qo-warning', a.colors.warning);
    root.setProperty('--qo-critical', a.colors.critical);
    root.setProperty('--qo-bg-opacity', a.backgroundOpacity);
    root.setProperty('--qo-radius', a.radius + 'px');
    root.setProperty(
      '--qo-border',
      a.borderVisible ? a.borderColor : 'transparent',
    );
    root.setProperty('--qo-font-scale', a.fontScale);
    root.setProperty('--qo-widget-scale', a.widgetScale);
    root.setProperty(
      '--qo-close-inset',
      Math.max(6, a.radius * 0.36) / a.widgetScale + 'px',
    );
    root.setProperty('--qo-close-size', 22 / a.widgetScale + 'px');
    root.setProperty('--qo-close-font', 14 / a.widgetScale + 'px');
    const w = document.getElementById('widget');
    w.classList.remove('theme-light', 'theme-high-contrast', 'theme-minimal');
    if (a.theme === 'light') w.classList.add('theme-light');
    if (a.theme === 'high-contrast') w.classList.add('theme-high-contrast');
    if (a.theme === 'minimal') w.classList.add('theme-minimal');
    w.classList.toggle('vertical', a.orientation === 'vertical');
    document.documentElement.lang = s.behavior.language;
    if (last) render(last);
  }
  async function refresh() {
    if (pending) return;
    pending = true;
    try {
      const r = await fetch('/api/usage', { cache: 'no-store' });
      if (r.ok) render(await r.json());
    } finally {
      pending = false;
    }
  }
  const widget = document.getElementById('widget'),
    close = document.getElementById('widget-close');
  widget.addEventListener('mouseenter', () => {
    widget.classList.add('close-visible');
    clearTimeout(hoverTimer);
    if (!dragging)
      hoverTimer = setTimeout(() => quotaOrb.widgetHover(true), 650);
  });
  widget.addEventListener('mouseleave', () => {
    clearTimeout(hoverTimer);
    widget.classList.remove('close-visible');
    quotaOrb.widgetHover(false);
  });
  close.addEventListener('pointerdown', (e) => e.stopPropagation());
  close.addEventListener('click', (e) => {
    e.stopPropagation();
    quotaOrb.action('toggleWidget');
  });
  widget.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('button')) return;
    dragging = true;
    clearTimeout(hoverTimer);
    quotaOrb.widgetHover(false);
    widget.classList.add('dragging');
    widget.setPointerCapture(e.pointerId);
    quotaOrb.dragStart(e.screenX, e.screenY);
  });
  widget.addEventListener('pointermove', (e) => {
    if (dragging && widget.hasPointerCapture(e.pointerId))
      quotaOrb.dragMove(e.screenX, e.screenY);
  });
  widget.addEventListener('pointerup', (e) => {
    if (widget.hasPointerCapture(e.pointerId))
      widget.releasePointerCapture(e.pointerId);
    dragging = false;
    widget.classList.remove('dragging');
    quotaOrb.dragEnd();
  });
  quotaOrb.onExpanded((v) => {
    widget.classList.toggle('expanded', v);
    document.getElementById('details').setAttribute('aria-hidden', String(!v));
  });
  quotaOrb.onSettings(apply);
  quotaOrb.onUsage(render);
  quotaOrb.onUsageRefresh(refresh);
  quotaOrb.getSettings().then(apply).then(refresh);
})();
