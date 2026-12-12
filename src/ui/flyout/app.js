(() =>
{
  'use strict';
  let settings,
    usage,
    selectedHistory = '',
    widgetVisible = false,
    pending = false,
    messageTimer,
    opacityTimer;
  let providerStates = [];
  const es = () => settings?.behavior.language === 'es';
  const words = (english, spanish) => (es() ? spanish : english);
  const text = (id, english, spanish) =>
  {
    document.getElementById(id).textContent = words(english, spanish);
  };

  function message(english, spanish)
  {
    const element = document.getElementById('message');
    clearTimeout(messageTimer);
    element.hidden = false;
    element.textContent = words(english, spanish);
    messageTimer = setTimeout(() =>
    {
      element.hidden = true;
    }, 5000);
  }

  function labels()
  {
    document.documentElement.lang = es() ? 'es' : 'en';
    text('state', 'Observed quotas', 'Cuotas observadas');
    document
      .getElementById('summaries')
      .setAttribute('aria-label', words('Providers', 'Proveedores'));
    text(
      'toggle',
      widgetVisible ? 'Hide widget' : 'Show widget',
      widgetVisible ? 'Ocultar widget' : 'Mostrar widget',
    );
    document
      .getElementById('toggle')
      .setAttribute('aria-pressed', String(widgetVisible));
    document.getElementById('toggle').classList.toggle('active', widgetVisible);
    text('placement-label', 'Position and appearance', 'Posición y apariencia');
    text('recover', 'Recover position', 'Recuperar posición');
    text(
      'lock',
      settings.behavior.lockPosition ? 'Unlock' : 'Lock position',
      settings.behavior.lockPosition ? 'Desbloquear' : 'Bloquear posición',
    );
    document
      .getElementById('lock')
      .setAttribute('aria-pressed', String(settings.behavior.lockPosition));
    text('opacity-label', 'Opacity', 'Opacidad');
    text('anchor-label', 'Anchor', 'Anclar');
    text('history-title', 'Last 7 days', 'Historial de 7 días');
    text('history-label', 'Quota remaining', 'Cuota restante');
    text(
      'history-note',
      'Local observations, 0–100%. Empty periods are not estimated.',
      'Observaciones locales, 0–100%. Los períodos vacíos no se estiman.',
    );
    text('dashboard', 'Open dashboard', 'Abrir configuración');
    document.getElementById('refresh').title = words(
      'Check quota now',
      'Consultar cuota ahora',
    );
    document.getElementById('close').title = words(
      'Close panel',
      'Cerrar panel',
    );
    for (const id of ['close', 'refresh'])
      document
      .getElementById(id)
      .setAttribute('aria-label', document.getElementById(id).title);
    const anchors = {
      'top-left': ['Top left', 'Arriba izquierda'],
      'top-right': ['Top right', 'Arriba derecha'],
      'bottom-left': ['Bottom left', 'Abajo izquierda'],
      'bottom-right': ['Bottom right', 'Abajo derecha'],
      none: ['Free', 'Libre'],
    };
    document.querySelectorAll('[data-anchor]').forEach((button) =>
    {
      const names = anchors[button.dataset.anchor];
      button.setAttribute('aria-label', words(...names));
      button.title = words(...names);
      button.classList.toggle(
        'active',
        button.dataset.anchor === settings.behavior.anchor,
      );
      button.setAttribute(
        'aria-pressed',
        String(button.dataset.anchor === settings.behavior.anchor),
      );
    });
    const free = document.querySelector('[data-anchor="none"]');
    free.textContent = words('Free', 'Libre');
    free.title = words(
      'No anchor: keep the manually chosen position.',
      'Sin anclaje: conserva la posición manual.',
    );
  }

  function summaryText(provider)
  {
    const metric = QuotaUsage.metric(provider);
    if (metric.status !== 'ok')
      return QuotaUsage.statusText(provider, es() ? 'es' : 'en');
    return (
      (provider.stale ? words('Stale · ', 'Obsoleto · ') : '') +
      QuotaUsage.windowLabel(metric.label, settings.behavior.language) +
      ' · ' +
      QuotaUsage.resetText(metric.resetsAt, settings.behavior.language)
    );
  }

  function providerRow(configured)
  {
    const current = usage.providers.find(
      (provider) => provider.id === configured.id,
    );
    const provider = configured.enabled ?
      current ||
      {
        id: configured.id,
        status: 'unavailable'
      } :
      {
        id: configured.id,
        status: 'disabled'
      };
    const name = current?.name || configured.id;
    const state = providerStates.find((item) => item.id === configured.id);
    const blocked = !state?.supported;
    const checked = configured.enabled && state?.supported;
    return `<article class="summary ${configured.enabled ? '' : 'disabled'}" data-id="${configured.id}">
      <span class="logo">${QuotaLogos.svg(configured.id, name)}</span>
      <div><strong>${name}</strong><small>${summaryText(provider)}</small></div>
      <b>${configured.enabled ? QuotaUsage.percentage(provider) : '-'}</b>
      <label class="provider-switch ${checked && !state?.ready ? 'waiting' : ''}"><input type="checkbox" role="switch" data-provider="${configured.id}" ${checked ? 'checked' : ''} ${blocked ? 'disabled' : ''} aria-label="${words('Enable ', 'Activar ') + name}"><span></span></label>
    </article>`;
  }

  function render()
  {
    QuotaLogos.setVariants(settings?.appearance.providerLogos);
    if (!settings || !usage) return;
    document.documentElement.style.setProperty(
      '--qo-font-scale',
      settings.appearance.fontScale,
    );
    const palette = settings.appAppearance;
    const light = palette?.theme === 'light';
    const colors = light ?
      {
        background: '#eef2f7',
        surface: '#ffffff',
        text: '#172132'
      } :
      palette?.theme === 'custom' ?
      palette :
      {
        background: '#0b1018',
        surface: '#111c2b',
        text: '#f8fafc'
      };
    document.body.dataset.appTheme = palette?.theme || 'dark';
    for (const key of ['background', 'surface', 'text'])
      document.documentElement.style.setProperty('--app-' + key, colors[key]);
    labels();
    document.getElementById('summaries').innerHTML = settings.providers
      .map(providerRow)
      .join('');
    document.querySelectorAll('.summary').forEach((row) =>
    {
      const provider = usage.providers.find(
        (provider) => provider.id === row.dataset.id,
      );
      const configured = settings.providers.find(
        (provider) => provider.id === row.dataset.id,
      );
      const color = configured.enabled ?
        QuotaUsage.providerColor(provider ||
        {}, settings) :
        '#6f8292';
      row.querySelector('.logo').style.borderColor = color;
      row.querySelector('b').style.color = color;
      row.querySelector('.logo').style.color = QuotaUsage.readableColor(
        settings.appearance.providerLogoColors?.[row.dataset.id] || '#fff',
        light,
      );
    });
    document.querySelectorAll('[data-provider]').forEach((control) =>
    {
      control.onchange = async () =>
      {
        const requested = control.checked;
        // Keep the switch off until the main process verifies the connection.
        control.checked = settings.providers.find(
          (provider) => provider.id === control.dataset.provider,
        )?.enabled || false;
        control.disabled = true;
        try
        {
          const next = await quotaOrb.toggleProvider(
            control.dataset.provider,
            requested,
          );
          if (!next) throw new Error('Toggle rejected');
          settings = next;
          render();
          if (requested && !next.providers.find(
              (provider) => provider.id === control.dataset.provider,
            )?.enabled)
            message('Connect the provider in Connections first.',
              'Conecta primero el proveedor en Conexiones.');
        }
        catch
        {
          message(
            'Could not change provider. Try again.',
            'No se pudo cambiar el proveedor. Inténtalo de nuevo.',
          );
          control.disabled = false;
        }
      };
    });
    const active = usage.providers.filter((provider) =>
      settings.providers.some(
        (item) => item.id === provider.id && item.enabled,
      ),
    );
    const select = document.getElementById('history-provider');
    select.innerHTML = active
      .map(
        (provider) =>
        '<option value="' + provider.id + '">' + provider.name + '</option>',
      )
      .join('');
    if (!active.some((provider) => provider.id === selectedHistory))
      selectedHistory =
      active.find((provider) => provider.weekly?.status === 'ok')?.id ||
      active[0]?.id ||
      '';
    select.value = selectedHistory;
    select.disabled = !active.length;
    const selected = active.find((provider) => provider.id === selectedHistory);
    draw(selected?.history || [], selected);
    document.getElementById('opacity').value =
      settings.appearance.backgroundOpacity;
  }

  function draw(rows, provider)
  {
    const short =
      document.getElementById('history-window').value === 'fiveHour';
    const remaining = short ? 'shortRemaining' : 'weeklyRemaining';
    const resets = short ? 'shortResetsAt' : 'weeklyResetsAt';
    const svg = document.getElementById('history');
    const now = Date.now();
    const first = now - 7 * 86400000;
    rows = rows
      .filter(
        (row) =>
        Number.isFinite(row.at) &&
        row.at >= first &&
        row.at <= now &&
        Number.isFinite(row[remaining]),
      )
      .sort((a, b) => a.at - b.at);
    let markup = [0, 50, 100]
      .map(
        (value) =>
        '<text x="2" y="' +
        (82 - value * 0.64) +
        '" fill="#9fb3c4" font-size="10">' +
        value +
        '</text>',
      )
      .join('');
    markup +=
      '<path d="M26 18H312M26 50H312M26 82H312" stroke="#ffffff15" fill="none"/>';
    markup +=
      '<text x="26" y="97" fill="#9fb3c4" font-size="10">' +
      (es() ? 'Hace 7 días' : '7 days ago') +
      '</text><text x="312" y="97" text-anchor="end" fill="#9fb3c4" font-size="10">' +
      (es() ? 'Ahora' : 'Now') +
      '</text>';
    if (!rows.length)
    {
      svg.innerHTML =
        markup +
        '<text x="168" y="52" text-anchor="middle" fill="#9fb3c4" font-size="10">' +
        (es() ? 'Aún no hay observaciones' : 'No observations yet') +
        '</text>';
      return;
    }
    const color = QuotaUsage.providerColor(provider, settings);
    let curve = '';
    rows.forEach((row, index) =>
    {
      const x = 26 + ((row.at - first) / (now - first)) * 286;
      const y = 82 - Math.max(0, Math.min(100, row[remaining])) * 0.64;
      const previous = rows[index - 1];
      const reset =
        previous &&
        (row[remaining] > previous[remaining] ||
          row[resets] !== previous[resets]);
      curve += (!index || reset ? 'M' : 'L') + x + ' ' + y;
      // A new cycle may have only one sample; keep that point visible.
      if (!index || reset)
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

  function accept(next)
  {
    if (!QuotaUsage.accepts(usage, next)) return;
    usage = next;
    render();
  }
  async function loadUsage()
  {
    if (pending) return;
    pending = true;
    try
    {
      const response = await fetch('/api/usage',
      {
        cache: 'no-store'
      });
      if (!response.ok) throw new Error('Quota request failed');
      accept(await response.json());
    }
    catch
    {
      message(
        'Could not read quota. Last observation kept.',
        'No se pudo consultar la cuota. Se conserva la última observación.',
      );
    }
    finally
    {
      pending = false;
    }
  }
  document.getElementById('history-window').onchange = () => render();
  document.getElementById('history-provider').onchange = (event) =>
  {
    selectedHistory = event.target.value;
    render();
  };
  document.getElementById('close').onclick = () =>
    quotaOrb.action('closeFlyout');
  document.getElementById('dashboard').onclick = () =>
  {
    quotaOrb.action('openDashboard');
    quotaOrb.action('closeFlyout');
  };
  document.getElementById('toggle').onclick = async () =>
  {
    const button = document.getElementById('toggle');
    button.disabled = true;
    try
    {
      widgetVisible = await quotaOrb.action(
        widgetVisible ? 'hideWidget' : 'showWidget',
      );
      labels();
    }
    finally
    {
      button.disabled = false;
    }
  };
  document.getElementById('refresh').onclick = async () =>
  {
    const button = document.getElementById('refresh');
    button.disabled = true;
    button.classList.add('refreshing');
    try
    {
      accept(await quotaOrb.action('refresh'));
      message('Quota checked.', 'Cuota consultada.');
    }
    catch
    {
      message('Could not refresh quota.', 'No se pudo actualizar la cuota.');
    }
    finally
    {
      button.disabled = false;
      button.classList.remove('refreshing');
    }
  };
  document.getElementById('lock').onclick = async () =>
  {
    settings = await quotaOrb.action('toggleLockPosition');
    render();
  };
  document.getElementById('recover').onclick = () =>
    quotaOrb.action('recoverWidget');
  document.getElementById('opacity').oninput = (event) =>
  {
    const value = Number(event.target.value);
    clearTimeout(opacityTimer);
    opacityTimer = setTimeout(async () =>
    {
      settings = await quotaOrb.action('setWidgetOpacity', value);
      render();
    }, 120);
  };
  document.querySelectorAll('[data-anchor]').forEach((button) =>
  {
    button.onclick = () => quotaOrb.action('anchor', button.dataset.anchor);
  });
  document.addEventListener('keydown', (event) =>
  {
    if (event.key === 'Escape') quotaOrb.action('closeFlyout');
  });
  quotaOrb.onFlyoutClosing?.(() => document.body.classList.add('is-closing'));
  quotaOrb.onFlyoutOpened?.(() => document.body.classList.remove('is-closing'));
  quotaOrb.onWidgetVisible?.((visible) =>
  {
    widgetVisible = visible;
    if (settings) labels();
  });
  quotaOrb.onProviderState?.((states) =>
  {
    providerStates = states;
    render();
  });
  quotaOrb.onSettings((next) =>
  {
    settings = next;
    render();
  });
  quotaOrb.onUsage(accept);
  quotaOrb.onUsageRefresh(loadUsage);
  new ResizeObserver(() =>
    quotaOrb.flyoutLayout?.(
      Math.ceil(document.querySelector('main').getBoundingClientRect().height),
    ),
  ).observe(document.querySelector('main'));
  Promise.all([
      quotaOrb.getSettings(),
      fetch('/api/usage').then((response) => response.json()),
      quotaOrb.action('widgetState'),
      quotaOrb.getProviderState(),
    ])
    .then(([next, data, visible, states]) =>
    {
      providerStates = states;
      settings = next;
      widgetVisible = !!visible;
      accept(data);
    })
    .catch(() =>
      message(
        'Could not load panel. Reopen it to retry.',
        'No se pudo cargar el panel. Vuelve a abrirlo.',
      ),
    );
})();
