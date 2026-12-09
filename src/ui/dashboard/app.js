(() => {
  'use strict';
  let settings,
    catalog = [],
    usage = null,
    saveTimer;
  const T = {
    en: {
      providers: 'Providers',
      appearance: 'Appearance',
      behavior: 'Behavior',
      accounts: 'Accounts',
      about: 'About',
      configuration: 'Configuration',
      instantChanges: 'Changes appear in the widget immediately.',
      reset: 'Reset defaults',
      providersIntro:
        'Choose which quota sources appear and how they are ordered.',
      mainMetric: 'Main metric',
      metricFive: '5 h window (real)',
      metricToday: 'Today consumption (derived)',
      metricBudget: 'Daily budget (derived)',
      metricWeekly: 'Weekly',
      addProvider: 'Add another provider',
      providerAccuracy:
        'Only sources with a verified quota are shown as automatic.',
      appearanceIntro: 'Customize each provider and preview changes live.',
      theme: 'Theme',
      darkGlass: 'Dark glass',
      light: 'Light',
      highContrast: 'High contrast',
      minimal: 'Minimal',
      custom: 'Custom',
      warningColor: 'Warning color',
      criticalColor: 'Critical color',
      warningThreshold: 'Warning threshold',
      criticalThreshold: 'Critical threshold',
      backgroundOpacity: 'Background opacity',
      cornerRadius: 'Corner radius',
      widgetScale: 'Widget scale',
      textScale: 'Text scale',
      orientation: 'Orientation',
      horizontal: 'Horizontal',
      vertical: 'Vertical',
      showBorder: 'Show border',
      weeklyShort: 'week',
      behaviorIntro: 'Automatic updates, placement, startup and alerts.',
      refreshInterval: 'Backup refresh interval (seconds)',
      staleAfter: 'Mark data stale after (minutes)',
      language: 'Language',
      anchor: 'Anchor',
      none: 'None',
      topLeft: 'Top left',
      topRight: 'Top right',
      bottomLeft: 'Bottom left',
      bottomRight: 'Bottom right',
      alwaysOnTop: 'Always on top',
      lockPosition: 'Lock position',
      clickThrough: 'Click through',
      rememberPosition: 'Remember position',
      startWindows: 'Start with Windows',
      notifications: 'Threshold notifications',
      liveUpdateInfo:
        'Codex updates immediately when its local session file changes. The interval above is a backup check.',
      accountsConnections: 'Accounts and connections',
      accountsIntro: 'Quota Orb never displays or copies your tokens.',
      checkNow: 'Check now',
      codexConnection:
        'Official Codex account query, with local snapshot fallback.',
      claudeConnection:
        'Connect the official Claude Code CLI to read its usage.',
      claudeRefresh:
        'Automatic CLI renewal (may consume Haiku tokens; frequency varies)',
      connectClaude: 'Connect Claude',
      geminiConnection:
        'Connect the official Gemini CLI. Quota details remain available through /stats model.',
      connectGemini: 'Connect Gemini',
      openGemini: 'Open Gemini CLI',
      aboutIntro: 'Application information and local privacy.',
      version: 'Version',
      license: 'License',
      localEncryption: 'Local encryption',
      ringColor: 'Ring',
      logoColor: 'Logo',
      providerColors: 'Provider colors',
      add: '+ Add',
      connected: 'Connected',
      disconnected: 'Not connected',
      manual: 'Connected · view quota in CLI',
      missingCli: 'CLI not installed',
      unavailable: 'Not available',
      preview: 'Preview',
      automatic: 'Automatic',
      viewInApp: 'View in provider app',
      saved: 'Saved',
      defaults: 'Defaults restored',
      loginOpened: 'Login opened in a terminal',
      updated: 'Status updated',
      available: 'Available',
      up: 'Move up',
      down: 'Move down',
    },
    es: {
      providers: 'Proveedores',
      appearance: 'Apariencia',
      behavior: 'Comportamiento',
      accounts: 'Cuentas',
      about: 'Información',
      configuration: 'Configuración',
      instantChanges: 'Los cambios aparecen inmediatamente en el widget.',
      reset: 'Restablecer',
      providersIntro: 'Elige las fuentes de cuota, su orden y cuáles aparecen.',
      mainMetric: 'Métrica principal',
      metricFive: 'Ventana de 5 h (real)',
      metricToday: 'Consumo de hoy (derivado)',
      metricBudget: 'Presupuesto diario (derivado)',
      metricWeekly: 'Semanal',
      addProvider: 'Añadir otro proveedor',
      providerAccuracy:
        'Solo las fuentes con una cuota verificada se muestran como automáticas.',
      appearanceIntro:
        'Personaliza cada proveedor y comprueba los cambios en vivo.',
      theme: 'Tema',
      darkGlass: 'Cristal oscuro',
      light: 'Claro',
      highContrast: 'Alto contraste',
      minimal: 'Minimalista',
      custom: 'Personalizado',
      warningColor: 'Color de advertencia',
      criticalColor: 'Color crítico',
      warningThreshold: 'Umbral de advertencia',
      criticalThreshold: 'Umbral crítico',
      backgroundOpacity: 'Opacidad del fondo',
      cornerRadius: 'Radio de esquinas',
      widgetScale: 'Tamaño del widget',
      textScale: 'Tamaño del texto',
      orientation: 'Orientación',
      horizontal: 'Horizontal',
      vertical: 'Vertical',
      showBorder: 'Mostrar borde',
      weeklyShort: 'semanal',
      behaviorIntro: 'Actualización automática, posición, inicio y alertas.',
      refreshInterval: 'Comprobación de respaldo (segundos)',
      staleAfter: 'Marcar dato obsoleto después de (minutos)',
      language: 'Idioma',
      anchor: 'Anclaje',
      none: 'Ninguno',
      topLeft: 'Arriba izquierda',
      topRight: 'Arriba derecha',
      bottomLeft: 'Abajo izquierda',
      bottomRight: 'Abajo derecha',
      alwaysOnTop: 'Siempre encima',
      lockPosition: 'Bloquear posición',
      clickThrough: 'Permitir clic a través',
      rememberPosition: 'Recordar posición',
      startWindows: 'Iniciar con Windows',
      notifications: 'Notificaciones por umbral',
      liveUpdateInfo:
        'Codex se actualiza inmediatamente cuando cambia su archivo de sesión local. El intervalo anterior es una comprobación de respaldo.',
      accountsConnections: 'Cuentas y conexiones',
      accountsIntro: 'Quota Orb nunca muestra ni copia tus tokens.',
      checkNow: 'Comprobar ahora',
      codexConnection:
        'Conexión local automática mediante registros de límites.',
      claudeConnection:
        'Conecta el CLI oficial de Claude Code para consultar su uso.',
      claudeRefresh:
        'Renovación automática por CLI (puede consumir tokens Haiku; frecuencia variable)',
      connectClaude: 'Conectar Claude',
      geminiConnection:
        'Conecta el CLI oficial de Gemini. La cuota detallada se consulta con /stats model.',
      connectGemini: 'Conectar Gemini',
      openGemini: 'Abrir Gemini CLI',
      aboutIntro: 'Información de la aplicación y privacidad local.',
      version: 'Versión',
      license: 'Licencia',
      localEncryption: 'Cifrado local',
      ringColor: 'Aro',
      logoColor: 'Logotipo',
      providerColors: 'Colores por proveedor',
      add: '+ Añadir',
      connected: 'Conectado',
      disconnected: 'Sin conexión',
      manual: 'Conectado · cuota en CLI',
      missingCli: 'CLI no instalado',
      unavailable: 'No disponible',
      preview: 'Vista previa',
      automatic: 'Automático',
      viewInApp: 'Ver en la aplicación',
      saved: 'Guardado',
      defaults: 'Valores restablecidos',
      loginOpened: 'Inicio de sesión abierto en una terminal',
      updated: 'Estado actualizado',
      available: 'Disponible',
      up: 'Subir',
      down: 'Bajar',
    },
  };
  const get = (obj, path) => path.split('.').reduce((v, k) => v?.[k], obj);
  const set = (obj, path, value) => {
    const parts = path.split('.');
    let p = obj;
    for (const k of parts.slice(0, -1)) p = p[k];
    p[parts.at(-1)] = value;
  };
  const tr = (k) =>
    T[settings?.behavior.language === 'es' ? 'es' : 'en'][k] || k;
  const toast = (m) => {
    const e = document.getElementById('toast');
    e.textContent = m;
    setTimeout(() => {
      if (e.textContent === m) e.textContent = '';
    }, 2500);
  };
  function translate() {
    document.documentElement.lang = settings.behavior.language;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = tr(el.dataset.i18n);
    });
  }
  function rangeFill(el) {
    const min = Number(el.min) || 0,
      max = Number(el.max) || 100,
      value = Number(el.value);
    el.style.setProperty(
      '--range-value',
      `${Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100))}%`,
    );
  }
  function bind() {
    document.querySelectorAll('[data-path]').forEach((el) => {
      const value = get(settings, el.dataset.path);
      if (el.type === 'checkbox') el.checked = !!value;
      else el.value = value;
      if (el.type === 'range') rangeFill(el);
      el.oninput = () => {
        const value =
          el.type === 'checkbox'
            ? el.checked
            : el.type === 'number' || el.type === 'range'
              ? Number(el.value)
              : el.value;
        set(settings, el.dataset.path, value);
        if (el.type === 'range') rangeFill(el);
        if (el.dataset.path === 'behavior.language') {
          translate();
          renderProviders();
          renderProviderColors();
          statuses();
        }
        scheduleSave();
        preview();
      };
    });
    document.getElementById('metric').value = settings.primaryMetric;
    document.getElementById('metric').onchange = (e) => {
      settings.primaryMetric = e.target.value;
      scheduleSave();
    };
  }
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      settings = await quotaOrb.saveSettings(settings);
      render();
      toast(tr('saved'));
    }, 180);
  }
  const arrow = (direction) =>
    `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 ${direction === 'up' ? 12 : 8}l5 ${direction === 'up' ? -5 : 5} 5 ${direction === 'up' ? 5 : -5}"/></svg>`;
  function friendlyStatus(p, status) {
    if (p.metric && (p.stale || p.metric.status !== 'ok'))
      return QuotaUsage.statusText(p, settings.behavior.language);
    if (status === 'expired')
      return QuotaUsage.statusText(p, settings.behavior.language);
    if (status === 'ok' || status === 'supported') return tr('connected');
    if (status === 'noauth') return tr('disconnected');
    if (status === 'missing-cli') return tr('missingCli');
    if (status === 'manual' && p.connected) return tr('manual');
    if (status === 'manual') return tr('viewInApp');
    if (status === 'experimental') return tr('preview');
    return tr('unavailable');
  }
  function localizedHint(p) {
    const es = settings.behavior.language === 'es';
    const hints = {
      codex: es
        ? 'Consulta la cuota actual mediante el CLI oficial de Codex; usa registros locales como respaldo.'
        : 'Reads current account limits through the official Codex CLI; uses local snapshots if unavailable.',
      claude: es
        ? 'Requiere una sesión del CLI oficial; consulta Anthropic solo cuando está habilitado.'
        : 'Requires an official CLI session; queries Anthropic only when enabled.',
      gemini: es
        ? 'El inicio de sesión es oficial. Google muestra la cuota con /stats model dentro del CLI.'
        : 'Official sign-in. Google shows quota through /stats model inside the CLI.',
      openrouter: es
        ? 'Lee créditos restantes mediante la API oficial; no equivalen a una ventana semanal.'
        : 'Reads remaining credits through the official API; this is not a weekly window.',
      grok: es
        ? 'xAI documenta consumo de equipos, pero no una cuota semanal personal.'
        : 'xAI documents team usage, but not a personal weekly quota.',
      opencode: es
        ? 'OpenCode muestra sus límites en la consola; no documenta una API de uso.'
        : 'OpenCode shows limits in its console; no usage API is documented.',
      deepseek: es
        ? 'La API devuelve saldo, pero no un máximo ni una fecha de reinicio.'
        : 'The API returns balance without a maximum or reset date.',
      mistral: es
        ? 'La API de administración muestra consumo de organización, no una cuota personal.'
        : 'The Admin API shows organization usage, not a personal quota.',
    };
    return hints[p.id] || p.hint || '';
  }
  function providerRow(p, configured) {
    const current = usage?.providers?.find((x) => x.id === p.id),
      status = current?.status || p.availability,
      key = p.requiresKey
        ? `<button class="secondary" data-key="${p.id}">${settings.behavior.language === 'es' ? 'Configurar clave' : 'Set key'}</button><button class="icon-btn" data-forget="${p.id}" title="Forget">×</button>`
        : '';
    return `<article class="provider-row" data-id="${p.id}"><label class="switch"><input type="checkbox" data-provider="${p.id}" ${configured?.enabled ? 'checked' : ''} aria-label="Enable ${p.name}"><span></span></label><div class="provider-name"><span class="logo">${QuotaLogos.svg(p.id, p.name)}</span><strong>${p.name}</strong></div><div class="provider-meta"><span class="status ${status}">${friendlyStatus(current || p, status)}</span><p>${localizedHint(p)}${current?.metric ? '<br>' + QuotaUsage.summary(current, settings.behavior.language) : ''}</p></div><div class="actions">${key}<button class="icon-btn move" data-move="up" aria-label="${tr('up')}" title="${tr('up')}">${arrow('up')}</button><button class="icon-btn move" data-move="down" aria-label="${tr('down')}" title="${tr('down')}">${arrow('down')}</button></div></article>`;
  }
  function paintProviderLogos() {
    document.querySelectorAll('[data-id]').forEach((row) => {
      const logo = row.querySelector('.logo');
      if (logo)
        logo.style.color =
          settings.appearance.providerLogoColors?.[row.dataset.id] || '#fff';
    });
  }
  function renderProviders() {
    const configured = settings.providers
      .map((c) => ({ p: catalog.find((p) => p.id === c.id), c }))
      .filter((x) => x.p);
    document.getElementById('provider-list').innerHTML = configured
      .map((x) => providerRow(x.p, x.c))
      .join('');
    const existing = new Set(settings.providers.map((p) => p.id));
    document.getElementById('catalog').innerHTML =
      catalog
        .filter((p) => !existing.has(p.id))
        .map(
          (p) =>
            `<article class="catalog-card" data-id="${p.id}"><span class="logo">${QuotaLogos.svg(p.id, p.name)}</span><div><strong>${p.name}</strong><span class="status ${p.availability}">${friendlyStatus(p, p.availability)}</span><p>${localizedHint(p)}</p></div><button class="primary add" data-add="${p.id}">${tr('add')}</button></article>`,
        )
        .join('') ||
      `<p>${settings.behavior.language === 'es' ? 'Todos los proveedores ya están en la lista.' : 'All providers are already listed.'}</p>`;
    document.querySelectorAll('[data-provider]').forEach(
      (el) =>
        (el.onchange = () => {
          settings.providers.find((p) => p.id === el.dataset.provider).enabled =
            el.checked;
          scheduleSave();
        }),
    );
    document.querySelectorAll('[data-key]').forEach(
      (el) =>
        (el.onclick = async () => {
          const value = window.prompt(
            settings.behavior.language === 'es'
              ? 'Pega la clave. Windows la cifrará y no se guardará en settings.json.'
              : 'Paste the key. Windows will encrypt it outside settings.json.',
          );
          if (
            value &&
            (await quotaOrb.saveProviderSecret(el.dataset.key, value))
          ) {
            toast(
              settings.behavior.language === 'es'
                ? 'Clave cifrada'
                : 'Key encrypted',
            );
            refresh();
          }
        }),
    );
    document.querySelectorAll('[data-forget]').forEach(
      (el) =>
        (el.onclick = async () => {
          await quotaOrb.forgetProviderSecret(el.dataset.forget);
          refresh();
        }),
    );
    document.querySelectorAll('[data-add]').forEach(
      (el) =>
        (el.onclick = () => {
          settings.providers.push({ id: el.dataset.add, enabled: false });
          scheduleSave();
        }),
    );
    document.querySelectorAll('[data-move]').forEach(
      (el) =>
        (el.onclick = () => {
          const row = el.closest('[data-id]'),
            i = settings.providers.findIndex((p) => p.id === row.dataset.id),
            to = el.dataset.move === 'up' ? i - 1 : i + 1;
          if (to < 0 || to >= settings.providers.length) return;
          [settings.providers[i], settings.providers[to]] = [
            settings.providers[to],
            settings.providers[i],
          ];
          scheduleSave();
        }),
    );
    paintProviderLogos();
  }
  function renderProviderColors() {
    const configured = settings.providers
      .map((c) => catalog.find((p) => p.id === c.id))
      .filter(Boolean);
    const root = document.getElementById('provider-colors');
    root.innerHTML = `<strong>${tr('providerColors')}</strong><div class="color-grid">${configured.map((p) => `<article class="color-card" data-id="${p.id}"><span class="color-logo">${QuotaLogos.svg(p.id, p.name)}</span><strong>${p.name}</strong><label><span>${tr('ringColor')}</span><input type="color" data-provider-color="${p.id}" value="${settings.appearance.providerColors[p.id]}"></label><label><span>${tr('logoColor')}</span><input type="color" data-logo-color="${p.id}" value="${settings.appearance.providerLogoColors[p.id]}"></label></article>`).join('')}</div>`;
    root.querySelectorAll('[data-provider-color]').forEach(
      (el) =>
        (el.oninput = () => {
          settings.appearance.providerColors[el.dataset.providerColor] =
            el.value;
          scheduleSave();
          preview();
        }),
    );
    root.querySelectorAll('[data-logo-color]').forEach(
      (el) =>
        (el.oninput = () => {
          settings.appearance.providerLogoColors[el.dataset.logoColor] =
            el.value;
          scheduleSave();
          renderProviderColors();
        }),
    );
    root
      .querySelectorAll('.color-card')
      .forEach(
        (card) =>
          (card.querySelector('.color-logo').style.color =
            settings.appearance.providerLogoColors[card.dataset.id]),
      );
  }
  function preview() {
    const a = settings.appearance,
      e = document.getElementById('preview'),
      sample = e.querySelector('.preview-sample'),
      ring = e.querySelector('.preview-ring');
    e.style.background = `rgba(0,0,0,${a.backgroundOpacity})`;
    e.style.borderRadius = a.radius + 'px';
    const value = 74,
      ringColor =
        value < a.thresholds.critical
          ? a.colors.critical
          : value <= a.thresholds.warning
            ? a.colors.warning
            : a.providerColors.codex;
    ring.style.borderColor = ringColor;
    sample.style.fontSize = a.fontScale * 14 + 'px';
    sample.style.transform = `scale(${Math.min(1.35, a.widgetScale)})`;
  }
  function setState(id, p) {
    const el = document.getElementById(id + '-state');
    if (!el) return;
    const status = p?.status || 'unavailable';
    el.title = p?.metric
      ? QuotaUsage.summary(p, settings.behavior.language)
      : '';
    el.textContent = friendlyStatus(p || {}, status);
    el.className = 'status ' + status;
  }
  function statuses() {
    if (!usage || !settings) return;
    const c = usage.providers.find((p) => p.id === 'codex'),
      cl = usage.providers.find((p) => p.id === 'claude'),
      g = usage.providers.find((p) => p.id === 'gemini');
    setState('codex', c);
    setState('claude', cl);
    setState('gemini', g);
    if (cl?.hint)
      document.getElementById('claude-hint').textContent =
        settings.behavior.language === 'es'
          ? cl.status === 'noauth'
            ? 'Abre el inicio de sesión oficial de Claude Code y completa el navegador.'
            : 'Claude está conectado mediante su CLI oficial.'
          : cl.hint;
    const geminiButton = document.getElementById('connect-gemini');
    geminiButton.textContent = g?.connected
      ? tr('openGemini')
      : tr('connectGemini');
    if (g?.hint)
      document.getElementById('gemini-hint').textContent =
        settings.behavior.language === 'es'
          ? g.connected
            ? 'Gemini está conectado; abre /stats model en su CLI para ver la cuota.'
            : 'Abre Gemini CLI y elige Iniciar sesión con Google.'
          : g.hint;
  }
  function accountLogos() {
    document.querySelectorAll('[data-account-logo]').forEach((el) => {
      const id = el.dataset.accountLogo;
      el.innerHTML = QuotaLogos.svg(id, id);
      el.style.color = settings.appearance.providerLogoColors[id] || '#fff';
    });
  }
  function render() {
    translate();
    bind();
    renderProviders();
    renderProviderColors();
    preview();
    statuses();
    accountLogos();
  }
  async function refresh() {
    const r = await fetch('/api/usage', { cache: 'no-store' });
    if (r.ok) {
      const next = await r.json();
      if (!QuotaUsage.accepts(usage, next)) return;
      usage = next;
      renderProviders();
      statuses();
    }
  }
  document.getElementById('reset').onclick = async () => {
    settings = await quotaOrb.resetSettings();
    render();
    toast(tr('defaults'));
  };
  document.getElementById('refresh').onclick = async () => {
    usage = await quotaOrb.action('refresh');
    renderProviders();
    statuses();
    toast(tr('updated'));
  };
  document.getElementById('connect-claude').onclick = async () => {
    const r = await quotaOrb.connectClaude();
    toast(r.launched ? tr('loginOpened') : r.reason || tr('unavailable'));
  };
  document.getElementById('connect-gemini').onclick = async () => {
    const r = await quotaOrb.connectGemini();
    toast(r.launched ? tr('loginOpened') : r.reason || tr('unavailable'));
  };
  quotaOrb.onSettings((s) => {
    settings = s;
    render();
  });
  quotaOrb.onUsage((d) => {
    if (!QuotaUsage.accepts(usage, d)) return;
    usage = d;
    if (!settings) return;
    renderProviders();
    statuses();
  });
  Promise.all([
    quotaOrb.getSettings(),
    fetch('/api/providers').then((r) => r.json()),
    quotaOrb.getAppInfo(),
  ]).then(([s, c, info]) => {
    settings = s;
    catalog = c;
    document.getElementById('version').textContent = 'v' + info.version;
    document.getElementById('app-version').textContent = info.version;
    document.getElementById('encryption').textContent = info.encryptionAvailable
      ? tr('available')
      : tr('unavailable');
    render();
    refresh();
  });
})();
