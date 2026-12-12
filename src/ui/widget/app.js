(() =>
{
  'use strict';
  const detailsOnly = new URLSearchParams(location.search).has('details');
  if (detailsOnly)
  {
    document.body.classList.add('details-only', 'is-hiding');
    document.getElementById('details').removeAttribute('aria-hidden');
  }
  const R = 23,
    C = 2 * Math.PI * R;
  let settings,
    last,
    hoverTimer,
    pending = false,
    dragging = false;
  const pct = (v) =>
    Number.isFinite(Number(v)) ?
    Math.floor(Math.max(0, Math.min(100, Number(v))) * 10) / 10 :
    null;
  const es = () => settings?.behavior.language === 'es';
  const fmt = (value) =>
    QuotaUsage.resetText(value, settings?.behavior.language || 'en');
  const age = (t) =>
  {
    if (!t) return es() ? 'sin fecha' : 'unknown';
    const m = Math.max(0, Math.floor((Date.now() - t) / 60000));
    return m < 1 ?
      es() ?
      'ahora' :
      'just now' :
      m < 60 ?
      `${m} min` :
      m < 1440 ?
      `${Math.floor(m / 60)} h` :
      `${Math.floor(m / 1440)} d`;
  };

  function providerCard(p)
  {
    const u = QuotaUsage.metric(p),
      value = u.status === 'ok' ? pct(u.remaining) : null,
      raw = value == null ? 0 : value,
      off = C * (1 - raw / 100),
      stroke = QuotaUsage.providerColor(p, settings);
    const secondary = u.status === 'ok' ?
      '↻ ' + fmt(u.resetsAt) :
      (es() ? 'Esperando dato' : 'Waiting for data');
    const weekSummary = u.label !== 'week' && p.weekly?.status === 'ok' ?
      ' · ' + pct(p.weekly.remaining) + '% ' + (es() ? 'sem' : 'wk') :
      '';
    return `<article class="provider ${p.stale ? 'stale' : ''}" data-id="${p.id}" aria-label="${QuotaUsage.summary(p, settings.behavior.language)}"><div class="ring"><svg viewBox="0 0 52 52"><circle class="track" cx="26" cy="26" r="${R}"/><circle class="arc" cx="26" cy="26" r="${R}" transform="${QuotaUsage.ringTransform(settings.appearance.ringDirection)}" stroke="${stroke}" stroke-dasharray="${C}" stroke-dashoffset="${off}"/></svg><span class="logo">${QuotaLogos.svg(p.id, p.name)}</span></div><div class="pct">${value == null ? '—' : value + '%'}</div><div class="label">${QuotaUsage.windowLabel(u.label, settings.behavior.language)}${weekSummary}${u.status !== 'ok' ? (es() ? ' · esperando' : ' · waiting') : p.stale ? (es() ? ' · obsoleto' : ' · stale') : ''}</div><div class="weekly">${secondary}</div></article>`;
  }

  function detailCard(provider)
  {
    const rows = [
      ['5 h', provider.fiveHour],
      [es() ? 'Semana' : 'Week', provider.weekly],
    ].filter(([, window]) => window?.status === 'ok' && Number.isFinite(window.remaining));
    const details = rows.map(([label, window]) =>
      '<div class="detail-stat"><span>' + label + '</span><strong>' +
      pct(window.remaining) + '% · ' + QuotaUsage.resetText(window.resetsAt, settings.behavior
        .language, Date.now(), true) + '</strong></div>',
    ).join('');
    return `<article class="detail-provider" data-id="${provider.id}">
      <div class="detail-name"><span class="detail-logo">${QuotaLogos.svg(provider.id, provider.name)}</span><strong>${provider.name}</strong></div>
      ${details || '<span class="detail-empty">' + (es() ? 'Sin detalles de cuota' : 'No quota details') + '</span>'}
      <div class="detail-updated"><span>${es() ? 'Actualizado' : 'Updated'}</span><span>${age(provider.updatedAt)}${provider.stale ? (es() ? ' · pendiente' : ' · pending') : ''}</span></div>
    </article>`;
  }

  function paintLogos()
  {
    document.querySelectorAll('[data-id]').forEach((el) =>
    {
      const isLight = settings.appearance.theme === 'light';
      const c = QuotaUsage.readableColor(
        settings.appearance.providerLogoColors?.[el.dataset.id] || '#fff',
        isLight,
      );
      el.style.setProperty(
        '--provider-accent',
        QuotaUsage.providerColor(
          last.providers.find((provider) => provider.id === el.dataset.id),
          settings,
        ),
      );
      el.querySelectorAll('.logo,.detail-logo').forEach(
        (logo) => (logo.style.color = c),
      );
    });
  }

  function render(data)
  {
    if (!QuotaUsage.accepts(last, data)) return;
    last = data;
    if (!settings) return;
    const active = QuotaUsage.visibleProviders(data, settings);
    widget.classList.toggle('single-provider', active.length === 1);
    if (!detailsOnly) quotaOrb.widgetLayout(active.length || 1);
    document.getElementById('providers').innerHTML =
      active.map(providerCard).join('') ||
      `<div class="weekly">${es() ? 'Sin proveedores activos' : 'No active providers'}</div>`;
    document.getElementById('detail-list').innerHTML = active
      .map(detailCard)
      .join('');
    paintLogos();
  }

  function apply(s)
  {
    settings = s;
    QuotaLogos.setVariants(settings?.appearance.providerLogos);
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
      Math.max(5, Math.min(28, a.radius * a.widgetScale * 0.35)) /
      a.widgetScale +
      'px',
    );
    const closeSize = Math.max(26, Math.min(32, 26 * a.widgetScale));
    root.setProperty('--qo-close-size', closeSize / a.widgetScale + 'px');
    root.setProperty(
      '--qo-close-radius',
      Math.min(closeSize / 2, Math.max(0, a.radius * 0.4)) / a.widgetScale +
      'px',
    );
    root.setProperty('--qo-close-padding', 6 / a.widgetScale + 'px');
    const w = document.getElementById('widget');
    w.classList.remove('theme-light', 'theme-high-contrast', 'theme-minimal');
    if (a.theme === 'light') w.classList.add('theme-light');
    if (a.theme === 'high-contrast') w.classList.add('theme-high-contrast');
    if (a.theme === 'minimal') w.classList.add('theme-minimal');
    w.classList.toggle('vertical', a.orientation === 'vertical');
    document.documentElement.lang = s.behavior.language;
    w.dataset.orbEffect = a.orbEffect || 'none';
    w.style.setProperty('--orb-speed', a.orbSpeed + 's');
    w.style.setProperty('--orb-intensity', a.orbIntensity);
    w.style.setProperty('--orb-symbol', JSON.stringify((
    {
      star: '\u2b50',
      bolt: '\u26a1',
      ball: '\u26bd',
      car: '\ud83c\udfce\ufe0f',
      dragon: '\ud83d\udc09'
    })[a.orbSymbol] || '\u2b50'));
    if (last) render(last);
  }
  async function refresh()
  {
    if (pending) return;
    pending = true;
    try
    {
      const r = await fetch('/api/usage',
      {
        cache: 'no-store'
      });
      if (r.ok) render(await r.json());
    }
    finally
    {
      pending = false;
    }
  }
  const widget = document.getElementById('widget'),
    close = document.getElementById('widget-close');
  widget.addEventListener('mouseenter', () =>
  {
    widget.classList.add('close-visible');
    clearTimeout(hoverTimer);
    if (!dragging && !detailsOnly)
      hoverTimer = setTimeout(
        () =>
        quotaOrb.widgetHover(
          true,
          document.getElementById('details').scrollHeight + 2,
        ),
        900,
      );
  });
  widget.addEventListener('mouseleave', () =>
  {
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() =>
    {
      widget.classList.remove('close-visible');
      if (!detailsOnly) quotaOrb.widgetHover(false);
    }, 350);
  });
  close.addEventListener('pointerdown', (e) => e.stopPropagation());
  close.addEventListener('click', (e) =>
  {
    e.stopPropagation();
    // Close only the hover details. Hiding the widget is an explicit Dashboard action.
    clearTimeout(hoverTimer);
    quotaOrb.closeDetails();
  });
  const hide = document.getElementById('widget-hide');
  hide.addEventListener('pointerdown', (event) => event.stopPropagation());
  hide.addEventListener('click', () => quotaOrb.action('hideWidget'));
  quotaOrb.onWidgetVisibilityAnimation?.((visible) =>
  {
    // Auxiliary details use native opacity; the compact widget keeps its CSS fade.
    document.body.classList.toggle('is-hiding', !visible);
  });
  widget.addEventListener('pointerdown', (e) =>
  {
    if (detailsOnly || e.button !== 0 || e.target.closest('button')) return;
    dragging = true;
    clearTimeout(hoverTimer);
    quotaOrb.widgetHover(false);
    widget.classList.add('dragging');
    widget.setPointerCapture(e.pointerId);
    quotaOrb.dragStart(e.screenX, e.screenY);
  });
  widget.addEventListener('pointermove', (e) =>
  {
    if (dragging && widget.hasPointerCapture(e.pointerId))
      quotaOrb.dragMove(e.screenX, e.screenY);
  });
  widget.addEventListener('pointerup', (e) =>
  {
    if (widget.hasPointerCapture(e.pointerId))
      widget.releasePointerCapture(e.pointerId);
    dragging = false;
    widget.classList.remove('dragging');
    quotaOrb.dragEnd();
  });
  quotaOrb.onExpanded((value) =>
  {
    if (detailsOnly) return;
    widget.style.setProperty('--compact-height', value.compactHeight + 'px');
    widget.classList.remove('expanded', 'expand-up', 'prepared');
  });
  document.addEventListener('keydown', (event) =>
  {
    if (event.key === 'Escape' && detailsOnly) quotaOrb.closeDetails();
  });
  quotaOrb.onSettings(apply);
  quotaOrb.onUsage(render);
  quotaOrb.onUsageRefresh(refresh);
  // A local clock updates reset text without creating quota observations or network reads.
  const clock = setInterval(() =>
  {
    if (last && settings && !document.hidden)
    {
      if (detailsOnly)
      {
        document.getElementById('detail-list').innerHTML = QuotaUsage.visibleProviders(last,
          settings).map(detailCard).join('');
        paintLogos();
      }
      else if (new Date().getSeconds() === 0) render(last);
    }
  }, 1000);
  window.addEventListener('unload', () => clearInterval(clock));
  document.addEventListener('visibilitychange', () =>
  {
    document.body.classList.toggle('effects-paused', document.hidden);
    if (!document.hidden && last && settings) render(last);
  });
  quotaOrb
    .getSettings()
    .then(apply)
    .then(refresh)
    .then(() =>
    {
      document.getElementById('details-title').textContent = es() ?
        'Detalle de cuota' :
        'Quota details';
      close.title = es() ? 'Cerrar detalles' : 'Close details';
      hide.title = es() ? 'Ocultar widget' : 'Hide widget';
      if (detailsOnly)
        requestAnimationFrame(() =>
          requestAnimationFrame(() =>
            quotaOrb.detailsReady(
              matchMedia('(prefers-reduced-motion: reduce)').matches,
            ),
          ),
        );
    });
})();
