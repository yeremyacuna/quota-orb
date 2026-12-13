(() =>
{
  'use strict';
  document.getElementById('open-support').addEventListener('click', () => quotaOrb.action(
    'openSupport'));
  let settings,
    catalog = [],
    usage = null,
    saveTimer;
  let providerStates = [];
  const canConnect = (provider) =>
    provider?.canConnect ?? ['supported', 'experimental'].includes(provider?.availability);
  const providerState = (id) => providerStates.find((state) => state.id === id);
  let setupTools = [],
    updateState = {
      phase: 'idle'
    };
  const T = {
    en:
    {
      providers: 'Providers',
      appearance: 'Appearance',
      behavior: 'Behavior',
      accounts: 'Accounts',
      about: 'About',
      configuration: 'Configuration',
      instantChanges: 'Changes appear in the widget immediately.',
      reset: 'Reset defaults',
      showWidget: 'Show widget',
      hideWidget: 'Hide widget',
      recoverWidget: 'Recover position',
      quotaSource: 'Quota source',

      openAntigravity: 'Open Antigravity',
      antigravityConnection: 'Official CLI quota for the Gemini group, without a model turn.',
      sourceLive: 'Current account · official CLI',
      sourceLocal: 'Last local observation · offline',
      providersIntro: 'Choose which quota sources appear and how they are ordered.',
      mainMetric: 'Main metric',
      metricFive: '5 h window (real)',
      metricToday: 'Today consumption (derived)',
      metricBudget: 'Daily budget (derived)',
      metricWeekly: 'Weekly',
      addProvider: 'Add another provider',
      providerAccuracy: 'Only sources with a verified quota are shown as automatic.',
      appearanceIntro: 'Customize each provider and preview changes live.',
      theme: 'Theme',
      darkGlass: 'Dark glass',
      light: 'Light',
      highContrast: 'High contrast',
      minimal: 'Minimal',
      custom: 'Custom (your settings)',
      warningColor: 'Warning color',
      criticalColor: 'Critical color',
      warningThreshold: 'Warning threshold',
      criticalThreshold: 'Critical threshold',
      backgroundOpacity: 'Background opacity',
      cornerRadius: 'Corner radius',
      widgetScale: 'Widget scale',
      textScale: 'Text scale',
      orientation: 'Orientation',
      ringDirection: 'Ring consumption',
      orbEffect: 'Orb animation',
      effectDragon: 'Dragon aura',
      effectAnime: 'Anime spark',
      effectRacing: 'Racing',
      effectCustom: 'Your animation',
      orbSpeed: 'Animation duration (seconds)',
      orbIntensity: 'Effect intensity',
      orbSymbol: 'Animation symbol',
      supportProject: 'Support Quota Orb on Ko-fi',
      supportNote: 'Visit the creator page. Contributions will be available once payment setup is complete.',
      effectNone: 'Static',
      effectTurbo: 'Turbo',
      effectEnergy: 'Energy',
      effectOrbit: 'Orbit',
      effectFootball: 'Football',
      clockwise: 'Clockwise',
      counterclockwise: 'Counterclockwise',
      horizontal: 'Horizontal',
      vertical: 'Vertical',
      showBorder: 'Show border',
      weeklyShort: 'week',
      behaviorIntro: 'Quota refresh, window placement, startup and alerts. This does not install app updates.',
      refreshInterval: 'Quota check interval (seconds)',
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
      liveUpdateInfo: 'Codex queries your account through its official CLI. The interval schedules refreshes; repeated calls share a 30-second cache. Local observations are a separate offline source. No model turn is started.',
      accountsConnections: 'Accounts and connections',
      accountsIntro: 'Quota Orb never displays or copies your tokens.',
      checkNow: 'Check now',
      codexConnection: 'Current official account quota or the last local observation.',
      claudeConnection: 'Connect the official Claude Code CLI to read its usage.',
      claudeRefresh: 'Automatic CLI renewal (may consume Haiku tokens; frequency varies)',
      connectClaude: 'Connect Claude',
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
    es:
    {
      providers: 'Proveedores',
      appearance: 'Apariencia',
      behavior: 'Comportamiento',
      accounts: 'Cuentas',
      about: 'Información',
      configuration: 'Configuración',
      instantChanges: 'Los cambios aparecen inmediatamente en el widget.',
      reset: 'Restablecer',
      showWidget: 'Mostrar widget',
      hideWidget: 'Ocultar widget',
      recoverWidget: 'Recuperar posición',
      quotaSource: 'Fuente de cuota',

      openAntigravity: 'Abrir Antigravity',
      antigravityConnection: 'Cuota oficial del grupo Gemini, sin iniciar un turno del modelo.',
      sourceLive: 'Cuenta actual · CLI oficial',
      sourceLocal: 'Última observación local · sin conexión',
      providersIntro: 'Activa, ordena y elige la ventana de cada proveedor. Configuración general usa la métrica principal.',
      mainMetric: 'Métrica principal',
      metricFive: 'Ventana de 5 h (real)',
      metricToday: 'Consumo de hoy (derivado)',
      metricBudget: 'Presupuesto diario (derivado)',
      metricWeekly: 'Semanal',
      addProvider: 'Añadir otro proveedor',
      providerAccuracy: 'Solo las fuentes con una cuota verificada se muestran como automáticas.',
      appearanceIntro: 'Personaliza cada proveedor y comprueba los cambios en vivo.',
      theme: 'Tema',
      darkGlass: 'Cristal oscuro',
      light: 'Claro',
      highContrast: 'Alto contraste',
      minimal: 'Minimalista',
      custom: 'Personalizado (tus ajustes)',
      warningColor: 'Color de advertencia',
      criticalColor: 'Color crítico',
      warningThreshold: 'Umbral de advertencia',
      criticalThreshold: 'Umbral crítico',
      backgroundOpacity: 'Opacidad del fondo',
      cornerRadius: 'Radio de esquinas',
      widgetScale: 'Tamaño del widget',
      textScale: 'Tamaño del texto',
      orientation: 'Orientación',
      ringDirection: 'Consumo del aro',
      orbEffect: 'Animación del orbe',
      effectDragon: 'Aura de dragón',
      effectAnime: 'Destello anime',
      effectRacing: 'Carrera',
      effectCustom: 'Tu animación',
      orbSpeed: 'Duración de animación (segundos)',
      orbIntensity: 'Intensidad del efecto',
      orbSymbol: 'Símbolo de animación',
      supportProject: 'Apoya Quota Orb en Ko-fi',
      supportNote: 'Visita la página del creador. Los aportes estarán disponibles cuando se configure el método de cobro.',
      effectNone: 'Estático',
      effectTurbo: 'Turbo',
      effectEnergy: 'Energía',
      effectOrbit: 'Órbita',
      effectFootball: 'Fútbol',
      clockwise: 'Horario',
      counterclockwise: 'Antihorario',
      horizontal: 'Horizontal',
      vertical: 'Vertical',
      showBorder: 'Mostrar borde',
      weeklyShort: 'semanal',
      behaviorIntro: 'Consulta de cuota, posición, inicio y alertas. No instala actualizaciones de la aplicación.',
      refreshInterval: 'Intervalo de consulta de cuota (segundos)',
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
      liveUpdateInfo: 'Codex consulta tu cuenta mediante el CLI oficial. El intervalo programa consultas; las repetidas comparten una caché de 30 segundos. La observación local es una fuente opcional sin conexión. No se inicia una respuesta del modelo.',
      accountsConnections: 'Cuentas y conexiones',
      accountsIntro: 'Quota Orb nunca muestra ni copia tus tokens.',
      checkNow: 'Comprobar ahora',
      codexConnection: 'Consulta la cuenta oficial para la cuota actual, o elige observación local sin conexión.',
      claudeConnection: 'Conecta el CLI oficial de Claude Code para consultar su uso.',
      claudeRefresh: 'Renovación automática por CLI (puede consumir tokens Haiku; frecuencia variable)',
      connectClaude: 'Conectar Claude',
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
  const set = (obj, path, value) =>
  {
    const parts = path.split('.');
    let p = obj;
    for (const k of parts.slice(0, -1)) p = p[k];
    p[parts.at(-1)] = value;
  };
  const tr = (k) =>
    T[settings?.behavior.language === 'es' ? 'es' : 'en'][k] || k;
  const toast = (m) =>
  {
    const e = document.getElementById('toast');
    e.textContent = m;
    setTimeout(() =>
    {
      if (e.textContent === m) e.textContent = '';
    }, 2500);
  };

  function translate()
  {
    document.documentElement.lang = settings.behavior.language;
    document.querySelectorAll('[data-i18n]').forEach((el) =>
    {
      el.textContent = tr(el.dataset.i18n);
    });
  }

  function rangeFill(el)
  {
    const min = Number(el.min) || 0,
      max = Number(el.max) || 100,
      value = Number(el.value);
    el.style.setProperty(
      '--range-value',
      `${Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100))}%`,
    );
  }

  function bind()
  {
    document.querySelectorAll('[data-path]').forEach((el) =>
    {
      const value = get(settings, el.dataset.path);
      if (el.type === 'checkbox') el.checked = !!value;
      else el.value = value;
      if (el.type === 'range') rangeFill(el);
      el.oninput = () =>
      {
        const value =
          el.type === 'checkbox' ?
          el.checked :
          el.type === 'number' || el.type === 'range' ?
          Number(el.value) :
          el.value;
        set(settings, el.dataset.path, value);
        if (el.type === 'range') rangeFill(el);
        if (el.dataset.path === 'behavior.language')
        {
          translate();
          renderProviders();
          renderProviderColors();
          statuses();
        }
        if (el.type !== 'color') scheduleSave();
        preview();
      };
      if (el.type === 'color') el.onchange = scheduleSave;
    });
    document.getElementById('metric').value = settings.primaryMetric;
    document.getElementById('metric').onchange = (e) =>
    {
      settings.primaryMetric = e.target.value;
      scheduleSave();
    };
  }

  function scheduleSave()
  {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () =>
    {
      settings = await quotaOrb.saveSettings(settings);
      render();
      toast(tr('saved'));
    }, 180);
  }
  const arrow = (direction) =>
    `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 ${direction === 'up' ? 12 : 8}l5 ${direction === 'up' ? -5 : 5} 5 ${direction === 'up' ? 5 : -5}"/></svg>`;

  function friendlyStatus(p, status)
  {
    if (status === 'noauth') return tr('disconnected');
    if (status === 'disabled')
      return settings.behavior.language === 'es' ? 'Desactivado' : 'Disabled';
    if (p.metric && (p.stale || p.metric.status !== 'ok'))
      return QuotaUsage.statusText(p, settings.behavior.language);
    if (status === 'expired')
      return QuotaUsage.statusText(p, settings.behavior.language);
    if (status === 'ok') return tr('connected');
    if (status === 'supported') return words('Not checked', 'Sin comprobar');
    if (status === 'noauth') return tr('disconnected');
    if (status === 'missing-cli') return tr('missingCli');
    if (status === 'manual' && p.connected) return tr('manual');
    if (status === 'manual') return tr('viewInApp');
    if (status === 'experimental') return tr('preview');
    return tr('unavailable');
  }

  function localizedHint(p)
  {
    const es = settings.behavior.language === 'es';
    if (!canConnect(p))
      return words(
        'Quota Orb does not implement quota reading for this provider yet. Tracking cannot be enabled.',
        'Quota Orb aún no implementa la lectura de cuota de este proveedor. No se puede activar el seguimiento.',
      );
    const current = usage?.providers.find((provider) => provider.id === p.id);
    if (
      p.id === 'antigravity' &&
      current?.weekly?.status === 'ok' &&
      current?.fiveHour?.status !== 'ok'
    )
      return es ?
        'El CLI informa cuota semanal. La ventana de 5 h no está disponible en esta observación; puedes elegir Semanal abajo.' :
        'The CLI reports weekly quota. No 5 h window is available in this observation; you can select Weekly below.';
    const hints = {
      codex: es ?
        'Elige cuenta oficial para la cuota actual, o la última observación local sin conexión.' :
        'Choose the official account for current quota, or the last local observation offline.',
      claude: es ?
        'Requiere una sesión del CLI oficial; consulta Anthropic solo cuando está habilitado.' :
        'Requires an official CLI session; queries Anthropic only when enabled.',
      antigravity: es ?
        'Cuota real del grupo Gemini mediante agy usage --json. No inicia turnos del modelo.' :
        'Live Gemini-group quota through agy usage --json. No model turn is started.',
      openrouter: es ?
        'Lee créditos restantes mediante la API oficial; no equivalen a una ventana semanal.' :
        'Reads remaining credits through the official API; this is not a weekly window.',
      grok: es ?
        'xAI documenta consumo de equipos, pero no una cuota semanal personal.' :
        'xAI documents team usage, but not a personal weekly quota.',
      opencode: es ?
        'OpenCode muestra sus límites en la consola; no documenta una API de uso.' :
        'OpenCode shows limits in its console; no usage API is documented.',
      deepseek: es ?
        'La API devuelve saldo, pero no un máximo ni una fecha de reinicio.' :
        'The API returns balance without a maximum or reset date.',
      mistral: es ?
        'La API de administración muestra consumo de organización, no una cuota personal.' :
        'The Admin API shows organization usage, not a personal quota.',
    };
    return hints[p.id] || p.hint || '';
  }

  function requestProviderKey()
  {
    return new Promise((resolve) =>
    {
      const dialog = document.createElement('dialog');
      dialog.className = 'key-dialog';
      dialog.innerHTML =
        '<form><h2>OpenRouter</h2><p>' +
        words(
          'Enter a management key. It will be encrypted on this computer.',
          'Introduce una clave de administración. Se cifrará en este equipo.',
        ) +
        '</p><label>' +
        words('Key', 'Clave') +
        '<input type="password" autocomplete="off" minlength="8" maxlength="4096" required></label><div class="actions"><button type="button" data-cancel>' +
        words('Cancel', 'Cancelar') +
        '</button><button type="submit">' +
        words('Save and check', 'Guardar y comprobar') +
        '</button></div></form>';
      const finish = (value) =>
      {
        dialog.querySelector('input').value = '';
        dialog.close();
        dialog.remove();
        resolve(value);
      };
      dialog.querySelector('form').onsubmit = (event) =>
      {
        event.preventDefault();
        finish(dialog.querySelector('input').value);
      };
      dialog.querySelector('[data-cancel]').onclick = () => finish(null);
      dialog.addEventListener('cancel', (event) =>
      {
        event.preventDefault();
        finish(null);
      });
      document.body.append(dialog);
      dialog.showModal();
      dialog.querySelector('input').focus();
    });
  }

  function providerRow(p, configured)
  {
    const current = usage?.providers?.find((x) => x.id === p.id),
      status = current?.status || p.availability,
      key = p.requiresKey ?
      `<button class="secondary" data-key="${p.id}">${settings.behavior.language === 'es' ? 'Configurar clave' : 'Set key'}</button><button class="icon-btn" data-forget="${p.id}" title="Forget">×</button>` :
      '';
    const state = providerState(p.id);
    const supported = canConnect(p);
    const checked = configured?.enabled && supported;
    const blocked = !supported || (!checked && !state?.ready);
    const check =
      supported && !state?.ready ?
      '<button data-check-provider="' +
      p.id +
      '">' +
      words('Check connection', 'Comprobar conexión') +
      '</button>' :
      '';
    const metricControl = ['codex', 'claude', 'antigravity'].includes(p.id) ?
      `<label class="provider-metric"><span>${settings.behavior.language === 'es' ? 'Ventana' : 'Window'}</span><select data-provider-metric="${p.id}" aria-label="${p.name} quota window"><option value="default">${settings.behavior.language === 'es' ? 'Configuración general' : 'Global setting'}</option><option value="fiveHour">5 h</option><option value="weekly">${settings.behavior.language === 'es' ? 'Semanal' : 'Weekly'}</option></select></label>` :
      '';
    return `<article class="provider-row" data-id="${p.id}"><label class="switch ${checked && !state?.ready ? 'waiting' : ''}"><input type="checkbox" data-provider="${p.id}" ${checked ? 'checked' : ''} ${blocked ? 'disabled' : ''} title="${!supported ? words('Integration unavailable', 'Integración no disponible') : words('Configure and check the connection first', 'Configura y comprueba la conexión primero')}" aria-label="Enable ${p.name}"><span></span></label><div class="provider-name"><span class="logo">${QuotaLogos.svg(p.id, p.name)}</span><strong>${p.name}</strong></div><div class="provider-meta"><span class="status ${status}">${friendlyStatus(current || p, status)}</span><p>${localizedHint(p)}${supported && configured?.enabled && current?.metric ? '<br>' + QuotaUsage.summary(current, settings.behavior.language) : ''}</p>${metricControl}</div><div class="actions">${key}${check}<button class="icon-btn move" data-move="up" aria-label="${tr('up')}" title="${tr('up')}">${arrow('up')}</button><button class="icon-btn move" data-move="down" aria-label="${tr('down')}" title="${tr('down')}">${arrow('down')}</button></div></article>`;
  }

  function paintProviderLogos()
  {
    document.querySelectorAll('[data-id]').forEach((row) =>
    {
      const logo = row.querySelector('.logo');
      if (logo)
        logo.style.color =
        settings.appearance.providerLogoColors?.[row.dataset.id] || '#fff';
    });
  }

  function renderProviders()
  {
    const configured = settings.providers
      .map((c) => (
      {
        p: catalog.find((p) => p.id === c.id),
        c
      }))
      .filter((x) => x.p);
    document.getElementById('provider-list').innerHTML = configured
      .map((x) => providerRow(x.p, x.c))
      .join('');
    const existing = new Set(settings.providers.map((p) => p.id));
    document.getElementById('catalog').innerHTML =
      catalog
      .filter((p) => !existing.has(p.id))
      .map((p) =>
      {
        const supported = canConnect(p);
        const ready = supported && providerState(p.id)?.ready;
        const check = supported ?
          `<button data-check-provider="${p.id}">${words('Check connection', 'Comprobar conexión')}</button>` :
          '';
        const key = p.requiresKey ?
          `<button data-key="${p.id}">${words('Set key', 'Configurar clave')}</button>` :
          '';
        return `<article class="catalog-card" data-id="${p.id}"><span class="logo">${QuotaLogos.svg(p.id, p.name)}</span><div><strong>${p.name}</strong><span class="status ${ready ? 'ok' : p.availability}">${ready ? tr('connected') : friendlyStatus(p, p.availability)}</span><p>${localizedHint(p)}</p></div><div class="actions">${key}${check}<button class="primary add" data-add="${p.id}" ${ready ? '' : 'disabled'} title="${words('Verify the connection before adding', 'Verifica la conexión antes de añadir')}">${supported ? tr('add') : words('No integration', 'Sin integración')}</button></div></article>`;
      })
      .join('') ||
      `<p>${settings.behavior.language === 'es' ? 'Todos los proveedores ya están en la lista.' : 'All providers are already listed.'}</p>`;
    document.querySelectorAll('[data-provider]').forEach(
      (el) =>
      (el.onchange = () =>
      {
        settings.providers.find((p) => p.id === el.dataset.provider).enabled =
          el.checked;
        scheduleSave();
      }),
    );
    document.querySelectorAll('[data-check-provider]').forEach(
      (button) =>
      (button.onclick = async () =>
      {
        button.disabled = true;
        const result = await quotaOrb.checkProvider(
          button.dataset.checkProvider,
        );
        providerStates = await quotaOrb.getProviderState();
        renderProviders();
        toast(
          result?.ready ?
          words(
            'Connection verified. You can enable tracking.',
            'Conexión verificada. Ya puedes activar el seguimiento.',
          ) :
          words(
            'Configure the official client or key, then retry.',
            'Configura el cliente oficial o la clave y vuelve a comprobar.',
          ),
        );
      }),
    );
    document.querySelectorAll('[data-provider-metric]').forEach((control) =>
    {
      control.value =
        settings.providerMetrics?.[control.dataset.providerMetric] || 'default';
      control.onchange = () =>
      {
        settings.providerMetrics = settings.providerMetrics ||
        {};
        if (control.value === 'default')
          delete settings.providerMetrics[control.dataset.providerMetric];
        else
          settings.providerMetrics[control.dataset.providerMetric] =
          control.value;
        scheduleSave();
      };
    });
    document.querySelectorAll('[data-key]').forEach(
      (el) =>
      (el.onclick = async () =>
      {
        const value = await requestProviderKey();
        if (
          value &&
          (await quotaOrb.saveProviderSecret(el.dataset.key, value))
        )
        {
          toast(
            settings.behavior.language === 'es' ?
            'Clave cifrada' :
            'Key encrypted',
          );
          await quotaOrb.checkProvider(el.dataset.key);
          providerStates = await quotaOrb.getProviderState();
          renderProviders();
          refresh();
        }
      }),
    );
    document.querySelectorAll('[data-forget]').forEach(
      (el) =>
      (el.onclick = async () =>
      {
        await quotaOrb.forgetProviderSecret(el.dataset.forget);
        refresh();
      }),
    );
    document.querySelectorAll('[data-add]').forEach(
      (el) =>
      (el.onclick = async () =>
      {
        el.disabled = true;
        const result = await quotaOrb.checkProvider(el.dataset.add);
        if (!result?.ready)
        {
          toast(words('Connect the provider first.', 'Conecta primero el proveedor.'));
          providerStates = await quotaOrb.getProviderState();
          renderProviders();
          return;
        }
        if (!settings.providers.some((p) => p.id === el.dataset.add))
          settings.providers.push(
          {
            id: el.dataset.add,
            enabled: false
          });
        settings = await quotaOrb.saveSettings(settings);
        render();
      }),
    );
    document.querySelectorAll('[data-move]').forEach(
      (el) =>
      (el.onclick = () =>
      {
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

  function renderConnectionLogo()
  {
    const root = document.getElementById('connection-logo');
    const id = document.getElementById('setup-provider').value || 'codex';
    const names = {
      codex: 'Codex',
      claude: 'Claude',
      antigravity: 'Antigravity'
    };
    const options = QuotaLogos.options(id);
    const current = options.find((option) => option.id === settings.appearance.providerLogos[
      id]) || options[0];
    const expanded = root.querySelector('details')?.open;
    const buttons = options.map((option) =>
    {
      const active = option.id === current.id;
      return '<button type="button" data-logo-provider="' + id +
        '" data-logo-variant="' + option.id + '" aria-pressed="' + active + '">' +
        QuotaLogos.svg(id, option.label, option.id) + '<span>' + option.label +
        '</span></button>';
    }).join('');

    root.innerHTML = '<details class="connection-logo-picker"' + (expanded ? ' open' : '') +
      '><summary><span class="connection-logo-mark">' + QuotaLogos.svg(id, names[id]) +
      '</span><span>' + words('Logo for ', 'Logo de ') + names[id] +
      '<small>' + current.label + ' · ' + words('Choose drawing', 'Elegir dibujo') +
      '</small></span></summary><p>' + words(
        'Visual identity only. Your connection and quota source stay the same.',
        'Solo cambia el dibujo. La conexión y la fuente de cuota se mantienen.') +
      '</p><div class="logo-variant-options">' + buttons + '</div>' +
      (options.length === 1 ? '<p>' + words('This provider currently has one bundled drawing.',
        'Este proveedor tiene un solo dibujo disponible actualmente.') + '</p>' : '') +
      '</details>';

    root.querySelector('.connection-logo-mark').style.color = settings.appearance
      .providerLogoColors[id];
    for (const button of root.querySelectorAll('[data-logo-variant]'))
    {
      button.onclick = () =>
      {
        settings.appearance.providerLogos[id] = button.dataset.logoVariant;
        root.querySelector('details').open = false;
        render();
        scheduleSave();
      };
    }
  }

  function renderProviderColors()
  {
    const configured = settings.providers
      .map((item) => catalog.find((provider) => provider.id === item.id))
      .filter(Boolean);
    const root = document.getElementById('provider-colors');
    root.innerHTML =
      '<strong>' +
      tr('providerColors') +
      '</strong><p class="color-help">' +
      words(
        'Ring is the normal color; warning and critical thresholds override it. Logo color is independent.',
        'Aro es el color normal; los umbrales de aviso y crítico lo sustituyen. El color del logotipo es independiente.',
      ) +
      '</p><div class="color-grid">' +
      configured
      .map(
        (provider) =>
        '<article class="color-card" data-id="' +
        provider.id +
        '"><div class="color-card-heading"><span class="color-logo">' +
        QuotaLogos.svg(provider.id, provider.name) +
        '</span><strong>' +
        provider.name +
        '</strong></div><div class="color-card-controls"><label><span>' +
        tr('ringColor') +
        '</span><input type="color" data-provider-color="' +
        provider.id +
        '" value="' +
        settings.appearance.providerColors[provider.id] +
        '"></label><label><span>' +
        tr('logoColor') +
        '</span><input type="color" data-logo-color="' +
        provider.id +
        '" value="' +
        settings.appearance.providerLogoColors[provider.id] +
        '"></label></div></article>',
      )
      .join('') +
      '</div>';
    for (const input of root.querySelectorAll('input[type=color]'))
    {
      input.oninput = () =>
      {
        const id = input.dataset.providerColor || input.dataset.logoColor;
        const colors = input.dataset.providerColor ?
          settings.appearance.providerColors :
          settings.appearance.providerLogoColors;
        colors[id] = input.value;
        const card = input.closest('.color-card');
        card.querySelector('.color-logo').style.color =
          settings.appearance.providerLogoColors[id];
        paintProviderLogos();
        preview();
      };
      // Persist when the native picker commits; rebuilding it during input closes the picker.
      input.onchange = scheduleSave;
    }
    for (const card of root.querySelectorAll('.color-card'))
      card.querySelector('.color-logo').style.color =
      settings.appearance.providerLogoColors[card.dataset.id];
  }

  function preview()
  {
    const appearance = settings.appearance;
    const panel = document.getElementById('preview');
    panel.dataset.orbEffect = appearance.orbEffect || 'none';
    panel.style.setProperty('--orb-speed', appearance.orbSpeed + 's');
    panel.style.setProperty('--orb-intensity', appearance.orbIntensity);
    panel.style.setProperty('--orb-symbol', JSON.stringify((
    {
      star: '\u2b50',
      bolt: '\u26a1',
      ball: '\u26bd',
      car: '\ud83c\udfce\ufe0f',
      dragon: '\ud83d\udc09'
    })[appearance.orbSymbol] || '\u2b50'));
    const sample = panel.querySelector('.preview-sample');
    const light = appearance.theme === 'light';
    panel.style.background = light ?
      '#f4f9fa' :
      appearance.theme === 'minimal' ?
      'transparent' :
      'rgba(8,13,20,' + appearance.backgroundOpacity + ')';
    panel.style.borderRadius = appearance.radius + 'px';
    sample.style.fontSize = appearance.fontScale * 14 + 'px';
    sample.style.zoom = Math.min(1.35, appearance.widgetScale);
    sample.classList.toggle('vertical', appearance.orientation === 'vertical');
    const providers = QuotaUsage.visibleProviders(usage, settings);
    const circumference = 2 * Math.PI * 23;
    sample.innerHTML =
      providers
      .map((provider) =>
      {
        const metric = QuotaUsage.metric(provider);
        const value = metric.status === 'ok' ? metric.remaining : 0;
        const color = QuotaUsage.providerColor(provider, settings);
        return (
          '<article class="preview-provider" data-id="' +
          provider.id +
          '"><div class="preview-orb"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="23" fill="none" stroke="' +
          (light ? '#18313b25' : '#ffffff20') +
          '" stroke-width="5"/><circle cx="26" cy="26" r="23" fill="none" stroke="' +
          color +
          '" stroke-width="5" stroke-linecap="round" transform="' + QuotaUsage.ringTransform(
            settings.appearance.ringDirection) + '" stroke-dasharray="' +
          circumference +
          '" stroke-dashoffset="' +
          circumference * (1 - value / 100) +
          '"/></svg><span class="preview-logo">' +
          QuotaLogos.svg(provider.id, provider.name) +
          '</span></div><strong class="preview-value">' +
          QuotaUsage.percentage(provider) +
          '</strong><small>' +
          QuotaUsage.windowLabel(metric.label, settings.behavior.language) +
          '</small><span class="preview-name">' +
          provider.name +
          '</span><small>' +
          QuotaUsage.resetText(metric.resetsAt, settings.behavior.language) +
          '</small></article>'
        );
      })
      .join('') ||
      '<small>' +
      (settings.behavior.language === 'es' ?
        'Sin proveedores activos' :
        'No active providers') +
      '</small>';
    for (const card of sample.querySelectorAll('.preview-provider'))
    {
      const provider = providers.find(
        (provider) => provider.id === card.dataset.id,
      );
      card.style.setProperty('--provider-accent', QuotaUsage.providerColor(provider, settings));
      card.querySelector('.preview-logo').style.color =
        QuotaUsage.readableColor(
          appearance.providerLogoColors[provider.id] || '#ffffff',
          light,
        );
      card.querySelector('.preview-value').style.color =
        QuotaUsage.providerColor(provider, settings);
    }
    sample.style.color = light ? '#18313b' : '#deebf5';
  }

  function setState(id, p)
  {
    const el = document.getElementById(id + '-state');
    if (!el) return;
    const status = p?.status || 'unavailable';
    el.title = p?.metric ?
      QuotaUsage.summary(p, settings.behavior.language) :
      '';
    el.textContent = friendlyStatus(p ||
    {}, status);
    el.className = 'status ' + status;
  }

  function statuses()
  {
    if (!usage || !settings) return;
    const c = usage.providers.find((p) => p.id === 'codex'),
      cl = usage.providers.find((p) => p.id === 'claude');
    setState('codex', c);
    setState('claude', cl);
    const antigravity = usage.providers.find(
      (provider) => provider.id === 'antigravity',
    );
    setState('antigravity', antigravity);
    if (antigravity?.hint)
      document.getElementById('antigravity-hint').textContent =
      settings.behavior.language === 'es' ?
      antigravity.status === 'missing-cli' ?
      'Instala el CLI oficial agy desde la guía de conexión.' :
      'Abre el CLI oficial de Antigravity, comprueba su sesión y vuelve a consultar.' :
      antigravity.hint;
    if (cl?.hint)
      document.getElementById('claude-hint').textContent =
      settings.behavior.language === 'es' ?
      cl.status === 'noauth' ?
      'Abre el inicio de sesión oficial de Claude Code y completa el navegador.' :
      cl.status === 'ok' ?
      'Claude está conectado mediante su CLI oficial.' :
      cl.status === 'disabled' ?
      'Seguimiento desactivado.' :
      'No se pudo consultar Claude. Comprueba el CLI oficial y su sesión.' :
      cl.hint;
  }

  function accountLogos()
  {
    document.querySelectorAll('[data-account-logo]').forEach((el) =>
    {
      const id = el.dataset.accountLogo;
      el.innerHTML = QuotaLogos.svg(id, id);
      el.style.color = settings.appearance.providerLogoColors[id] || '#fff';
    });
  }

  function explainTheme()
  {
    const control = document.querySelector('[data-path="appearance.theme"]');
    let help = document.getElementById('theme-help');
    if (!help)
    {
      help = document.createElement('small');
      help.id = 'theme-help';
      control.closest('.form-grid').append(help);
    }
    help.textContent =
      settings.behavior.language === 'es' ?
      'Personalizado conserva tus colores, opacidad y bordes sobre una base oscura. Claro ajusta el contraste de los logos; Minimal elimina el panel de fondo.' :
      'Custom keeps your colors, opacity and borders on a dark base. Light adjusts logo contrast; Minimal removes the background panel.';
  }

  function render()
  {
    QuotaLogos.setVariants(settings?.appearance.providerLogos);
    document.getElementById('support-logo').innerHTML = QuotaLogos.svg('kofi', 'Ko-fi');
    explainTheme();
    translate();
    bind();
    renderProviders();
    renderProviderColors();
    preview();
    statuses();
    accountLogos();
    window.dispatchEvent(
      new CustomEvent('quota:settings',
      {
        detail: settings
      }),
    );
    renderGuide();
    renderUpdates();
  }
  async function refresh()
  {
    const r = await fetch('/api/usage',
    {
      cache: 'no-store'
    });
    if (r.ok)
    {
      const next = await r.json();
      if (!QuotaUsage.accepts(usage, next)) return;
      usage = next;
      renderProviders();
      statuses();
      preview();
      renderGuide();
    }
  }
  document.getElementById('reset').onclick = async () =>
  {
    settings = await quotaOrb.resetSettings();
    render();
    toast(tr('defaults'));
  };

  function visibility(visible)
  {
    document.getElementById('show-widget').disabled = visible;
    document.getElementById('hide-widget').disabled = !visible;
  }
  for (const [id, action] of [
      ['show-widget', 'showWidget'],
      ['hide-widget', 'hideWidget'],
      ['recover-widget', 'recoverWidget'],
    ])
  {
    document.getElementById(id).onclick = async () =>
      visibility(await quotaOrb.action(action));
  }
  quotaOrb.onWidgetVisible?.(visibility);
  document.getElementById('refresh').onclick = async () =>
  {
    usage = await quotaOrb.action('refresh');
    renderProviders();
    statuses();
    toast(tr('updated'));
  };
  document.getElementById('connect-claude').onclick = async () =>
  {
    const r = await quotaOrb.connectClaude();
    toast(r.launched ? tr('loginOpened') : r.reason || tr('unavailable'));
  };
  document.getElementById('open-antigravity').onclick = async () =>
  {
    const result = await quotaOrb.openAntigravity();
    if (!result.launched) toast(result.reason || tr('unavailable'));
  };
  quotaOrb.onSettings((s) =>
  {
    settings = s;
    render();
  });
  quotaOrb.onUsage((d) =>
  {
    if (!QuotaUsage.accepts(usage, d)) return;
    usage = d;
    window.dispatchEvent(new CustomEvent('quota:usage',
    {
      detail: usage
    }));
    if (!settings) return;
    renderProviders();
    statuses();
    preview();
    renderGuide();
  });

  function words(english, spanish)
  {
    return settings?.behavior.language === 'es' ? spanish : english;
  }

  function label(id, english, spanish)
  {
    document.getElementById(id).textContent = words(english, spanish);
  }

  function renderGuide()
  {
    renderConnectionLogo();
    label('setup-nav', 'Connection guide', 'Guía de conexión');
    label('setup-title', 'Connect your providers', 'Conecta tus proveedores');
    label(
      'setup-intro',
      'Install → sign in → enable → verify the quota. Your existing preferences are kept.',
      'Instala → inicia sesión → activa → verifica la cuota. Se conservan tus preferencias existentes.',
    );
    label(
      'setup-recheck',
      'Detect installed tools',
      'Detectar herramientas instaladas',
    );
    label(
      'setup-privacy',
      'Signing in happens in the official tool. Codex and Antigravity quota checks do not generate prompts. Claude CLI renewal can consume tokens and stays off unless enabled separately in Accounts.',
      'El inicio de sesión ocurre en la herramienta oficial. Consultar cuotas de Codex y Antigravity no genera prompts. La renovación del CLI de Claude puede consumir tokens y permanece apagada salvo que la actives en Cuentas.',
    );
    label(
      'copy-diagnostic',
      'Copy safe diagnostic',
      'Copiar diagnóstico seguro',
    );
    label(
      'diagnostic-help',
      'Copies versions, source status and observation times. No credentials, conversations or personal paths.',
      'Copia versiones, estado de fuentes y fechas de observación. Sin credenciales, conversaciones ni rutas personales.',
    );
    const names = {
      codex: 'Codex',
      claude: 'Claude',
      antigravity: 'Antigravity',
    };
    const descriptions = {
      codex: words(
        'Use the official Codex app or CLI and sign in with ChatGPT. Select “Current account” in Accounts for live quota. API billing is a different quota.',
        'Usa la app o CLI oficial de Codex e inicia sesión con ChatGPT. Elige “Cuenta actual” en Cuentas para consultar la cuota. La facturación API es una cuota distinta.',
      ),
      claude: words(
        'Install Claude Code CLI and sign in. The desktop chat app alone is insufficient. Enable quota reading only when you want it.',
        'Instala el CLI de Claude Code e inicia sesión. La app de chat de escritorio por sí sola no basta. Activa la lectura de cuota solo cuando la necesites.',
      ),
      antigravity: words(
        'Install the official agy CLI. Run agy and finish its sign-in flow. Quota Orb reads the Gemini group through agy usage --json; it does not send a prompt.',
        'Instala el CLI oficial agy. Ejecuta agy y completa su inicio de sesión. Quota Orb consulta el grupo Gemini con agy usage --json; no envía un prompt.',
      ),
    };
    document.getElementById('setup-cards').innerHTML = Object.keys(names)
      .filter(
        (id) =>
        id === (document.getElementById('setup-provider').value || 'codex'),
      )
      .map((id) =>
      {
        const enabled = settings.providers.some(
          (provider) => provider.id === id && provider.enabled,
        );
        const tool = setupTools.find((tool) => tool.id === id);
        const provider = usage?.providers.find(
          (provider) => provider.id === id,
        );
        const installed = tool ?
          words(
            tool.installed ? 'Tool detected' : 'Tool not detected',
            tool.installed ?
            'Herramienta detectada' :
            'Herramienta no detectada',
          ) :
          words('Not checked', 'Sin comprobar');
        const status = provider ?
          friendlyStatus(provider, provider.status) :
          words('No quota observation', 'Sin observación de cuota');
        return (
          '<article class="setup-card"><div class="setup-heading"><span class="logo">' +
          QuotaLogos.svg(id, names[id]) +
          '</span><h3>' +
          names[id] +
          '</h3></div><p>' +
          descriptions[id] +
          '</p><small>' +
          installed +
          ' · ' +
          status +
          '</small><ol><li>' +
          words(
          {
            codex: 'Install Codex CLI or the Codex desktop app.',
            claude: 'Install Claude Code CLI; Claude desktop alone cannot provide this quota.',
            antigravity: 'Install the official agy CLI and open Antigravity.',
          } [id],
          {
            codex: 'Instala el CLI de Codex o la app oficial de Codex.',
            claude: 'Instala Claude Code CLI; la app de chat por sí sola no proporciona esta cuota.',
            antigravity: 'Instala el CLI oficial agy y abre Antigravity.',
          } [id], ) +
          '</li><li>' +
          words(
          {
            codex: 'Run codex login and select your ChatGPT account.',
            claude: 'Run claude auth login and finish the browser sign-in.',
            antigravity: 'Run agy and finish the official sign-in.',
          } [id],
          {
            codex: 'Ejecuta codex login y elige tu cuenta de ChatGPT.',
            claude: 'Ejecuta claude auth login y completa el acceso en el navegador.',
            antigravity: 'Ejecuta agy y completa su inicio de sesión oficial.',
          } [id], ) +
          '</li><li>' +
          words(
            'Enable, then check the quota below.',
            'Activa y luego comprueba la cuota.',
          ) +
          '</li></ol><div class="actions"><button data-guide-docs="' +
          id +
          '">' +
          words('1. Install guide', '1. Guía de instalación') +
          '</button><button data-guide-copy="' +
          id +
          '">' +
          words('2. Copy sign-in command', '2. Copiar comando de acceso') +
          '</button><button data-guide-enable="' +
          id +
          '" class="' +
          (enabled ? '' : 'primary') +
          '">' +
          (enabled ?
            words('Disable', 'Desactivar') :
            words('3. Enable', '3. Activar')) +
          '</button><button data-guide-check="' +
          id +
          '">' +
          words('4. Check quota', '4. Comprobar cuota') +
          '</button></div></article>'
        );
      })
      .join('');
    for (const button of document.querySelectorAll('[data-guide-docs]'))
      button.onclick = () =>
      quotaOrb
      .setupAction(button.dataset.guideDocs, 'docs')
      .catch(() =>
        toast(
          words(
            'Could not open the official guide.',
            'No se pudo abrir la guía oficial.',
          ),
        ),
      );
    for (const button of document.querySelectorAll('[data-guide-copy]'))
      button.onclick = async () =>
      {
        await quotaOrb.setupAction(button.dataset.guideCopy, 'copy');
        toast(
          words(
            'Command copied. Paste it into your terminal and complete sign-in.',
            'Comando copiado. Pégalo en tu terminal y completa el acceso.',
          ),
        );
      };
    for (const button of document.querySelectorAll('[data-guide-enable]'))
      button.onclick = async () =>
      {
        const id = button.dataset.guideEnable;
        let provider = settings.providers.find(
          (provider) => provider.id === id,
        );
        if (!provider)
        {
          provider = {
            id,
            enabled: false
          };
          settings.providers.push(provider);
        }
        if (!provider.enabled)
        {
          const result = await quotaOrb.checkProvider(id);
          providerStates = await quotaOrb.getProviderState();
          if (!result?.ready)
          {
            toast(
              words(
                'Configure the official client first.',
                'Configura primero el cliente oficial.',
              ),
            );
            render();
            return;
          }
        }
        provider.enabled = !provider.enabled;
        settings = await quotaOrb.saveSettings(settings);
        render();
      };
    for (const button of document.querySelectorAll('[data-guide-check]'))
      button.onclick = async () =>
      {
        button.disabled = true;
        try
        {
          // Disabled providers are excluded from refresh; probe this connection first.
          const result = await quotaOrb.checkProvider(button.dataset.guideCheck);
          providerStates = await quotaOrb.getProviderState();
          usage = await quotaOrb.action('refresh');
          renderProviders();
          statuses();
          preview();
          renderGuide();
          toast(result?.ready ?
            words('Connection verified. You can enable tracking.',
              'Conexión verificada. Ya puedes activar el seguimiento.') :
            words('Configure the official client or key, then retry.',
              'Configura el cliente oficial o la clave y vuelve a comprobar.'));
        }
        catch
        {
          button.disabled = false;
          toast(
            words(
              'Quota check failed. Try again.',
              'Falló la consulta. Inténtalo de nuevo.',
            ),
          );
        }
      };
  }
  async function detectTools()
  {
    try
    {
      setupTools = await quotaOrb.getSetupState();
      renderGuide();
    }
    catch
    {
      toast(
        words(
          'Could not detect tools.',
          'No se pudieron detectar las herramientas.',
        ),
      );
    }
  }

  function renderUpdates()
  {
    const phase = updateState.phase;
    const busy = [
      'checking',
      'downloading',
      'verifying',
      'installing',
    ].includes(phase);
    label('updates-nav', 'Updates', 'Actualizaciones');
    label('updates-title', 'App updates', 'Actualizaciones de la app');
    label(
      'updates-intro',
      'Stable Windows x64 releases from yeremyacuna/quota-orb on GitHub.',
      'Versiones estables para Windows x64 de yeremyacuna/quota-orb en GitHub.',
    );
    label('update-check', 'Check GitHub', 'Comprobar GitHub');
    label('update-download', 'Download update', 'Descargar actualización');
    label(
      'update-install',
      'Open verified installer',
      'Abrir instalador verificado',
    );
    label('update-cancel', 'Cancel download', 'Cancelar descarga');
    label(
      'update-auto-label',
      'Check on startup and every 6 hours',
      'Comprobar al iniciar y cada 6 horas',
    );
    label(
      'update-privacy',
      'Checks send the app version and normal network metadata to GitHub. No provider data is sent. Downloads are checked against the release SHA-256. Installation needs your click and Windows confirmation; settings are kept. An older app without this feature must be updated manually once.',
      'Las consultas envían la versión de la app y metadatos normales de red a GitHub. No se envían datos de proveedores. La descarga se verifica con el SHA-256 de la release. Instalar requiere tu clic y la confirmación de Windows; se conservan los ajustes. Una app antigua sin esta función necesita una primera actualización manual.',
    );
    const steps = words(
      [
        'Check the published version',
        'Download and verify the installer',
        'Open installer and confirm in Windows',
        'Reopen and check the installed version',
      ],
      [
        'Comprobar la versión publicada',
        'Descargar y verificar el instalador',
        'Abrir el instalador y confirmar en Windows',
        'Reabrir y comprobar la versión instalada',
      ],
    );
    document.getElementById('update-steps').innerHTML = steps
      .map((step) => '<li>' + step + '</li>')
      .join('');
    const messages = {
      idle: words('Ready to check GitHub.', 'Listo para consultar GitHub.'),
      checking: words(
        'Checking the official release…',
        'Consultando la release oficial…',
      ),
      available: words(
        'Version ' + updateState.version + ' is available.',
        'Está disponible la versión ' + updateState.version + '.',
      ),
      downloading: words('Downloading: ', 'Descargando: ') + updateState.percent + '%',
      verifying: words(
        'Verifying SHA-256 and file size…',
        'Verificando SHA-256 y tamaño…',
      ),
      downloaded: words(
        'Verified download. You can open the installer.',
        'Descarga verificada. Ya puedes abrir el instalador.',
      ),
      installing: words('Opening the installer…', 'Abriendo el instalador…'),
      'installer-opened': words(
        'Installer opened. Confirm in Windows, then reopen the app to verify the version. If cancelled, use Check GitHub to retry.',
        'Instalador abierto. Confirma en Windows y reabre la app para verificar la versión. Si lo cancelaste, usa Comprobar GitHub para reintentar.',
      ),
      'up-to-date': words(
        'You have the latest published version.',
        'Tienes la última versión publicada.',
      ),
      'local-newer': words(
        'This installation is newer than the public GitHub release (' +
        updateState.version +
        ').',
        'Esta instalación es más reciente que la release pública de GitHub (' +
        updateState.version +
        ').',
      ),
      'no-release': words(
        'There is no public stable release yet.',
        'Todavía no hay una release estable pública.',
      ),
      disabled: words(
        'Update installation is available in the packaged Windows x64 app.',
        'La instalación de actualizaciones está disponible en la app empaquetada de Windows x64.',
      ),
      error: words(
        'Could not ' +
        (updateState.error === 'install' ?
          'open or verify the installer' :
          updateState.error === 'download' ?
          'download and verify the file' :
          'check the release') +
        '. Check your connection and retry.',
        'No se pudo ' +
        (updateState.error === 'install' ?
          'abrir o verificar el instalador' :
          updateState.error === 'download' ?
          'descargar y verificar el archivo' :
          'consultar la release') +
        '. Revisa tu conexión e inténtalo de nuevo.',
      ),
    };
    document.getElementById('update-status').textContent =
      (messages[phase] || messages.idle) + (updateState.notice === 'release-changed' ?
        words(
          ' The published release changed. Review the version and confirm its download again.',
          ' La versión publicada cambió. Revisa la versión y confirma de nuevo su descarga.') : ''
      );
    document.getElementById('update-check').disabled = busy;
    document.getElementById('update-download').hidden = !(
      ['available', 'error'].includes(phase) && updateState.version
    );
    document.getElementById('update-install').hidden = phase !== 'downloaded';
    document.getElementById('update-cancel').hidden = phase !== 'downloading';
    const progress = document.getElementById('update-progress');
    progress.hidden = !['downloading', 'verifying', 'downloaded'].includes(
      phase,
    );
    progress.value = updateState.percent || 0;
    document.getElementById('update-banner').hidden = ![
      'available',
      'downloaded',
    ].includes(phase);
    label(
      'update-banner-text',
      'Quota Orb ' + updateState.version + ' is available. View update steps →',
      'Quota Orb ' + updateState.version + ' está disponible. Ver pasos →',
    );
  }
  for (const action of ['check', 'download', 'cancel', 'install'])
  {
    document.getElementById('update-' + action).onclick = async () =>
    {
      try
      {
        updateState = await quotaOrb.updateAction(action);
        renderUpdates();
      }
      catch
      {
        toast(
          words(
            'Update action failed. Try again.',
            'Falló la actualización. Inténtalo de nuevo.',
          ),
        );
      }
    };
  }
  document.getElementById('setup-provider').onchange = () =>
  {
    renderGuide();
    window.dispatchEvent(new Event('quota:connection'));
  };
  document.getElementById('setup-recheck').onclick = detectTools;
  document.getElementById('copy-diagnostic').onclick = async () =>
  {
    await quotaOrb.action('copyDiagnostic');
    toast(words('Safe diagnostic copied.', 'Diagnóstico seguro copiado.'));
  };
  quotaOrb.onProviderState?.((states) =>
  {
    providerStates = states;
    if (settings && catalog.length) renderProviders();
  });
  quotaOrb.onUpdate?.((state) =>
  {
    updateState = state;
    if (settings) renderUpdates();
  });

  Promise.all([
    quotaOrb.getSettings(),
    fetch('/api/providers').then((r) => r.json()),
    quotaOrb.getAppInfo(),
    quotaOrb.getProviderState(),
  ]).then(([s, c, info, states]) =>
  {
    providerStates = states;
    settings = s;
    catalog = c;
    visibility(!!info.widgetVisible);
    document.getElementById('version').textContent = 'v' + info.version;
    document.getElementById('app-version').textContent = info.version;
    document.getElementById('encryption').textContent = info.encryptionAvailable ?
      tr('available') :
      tr('unavailable');
    render();
    refresh();
    detectTools();
    quotaOrb.getUpdateState().then((state) =>
    {
      updateState = state;
      renderUpdates();
    });
    if (!settings.providers.some((provider) => provider.enabled))
      location.hash = 'setup';
  });
})();
