(() => {
  'use strict';
  const profileSymbols = {circle:'\u25cf',star:'\u2b50',bolt:'\u26a1',moon:'\ud83c\udf19',ball:'\u26bd',car:'\ud83c\udfce\ufe0f',dragon:'\ud83d\udc09'};
  const bridge = window.quotaOrb;
  let settings;
  let usage;
  let folder = '';
  let jobs = { paused: true, jobs: [] };
  const byId = (id) => document.getElementById(id);
  const words = (english, spanish) =>
    settings?.behavior.language === 'es' ? spanish : english;
  const escape = (value) =>
    String(value ?? '').replace(
      /[&<>"']/g,
      (character) =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        })[character],
    );
  const routes = {
    home: ['overview', 'providers'],
    setup: ['setup', 'accounts'],
    appearance: ['appearance', 'personalization'],
    behavior: ['behavior', 'application'],
    jobs: ['jobs'],
    about: ['updates', 'about'],
  };
  const labels = () => ({
    home: words('Overview', 'Inicio'),
    setup: words('Connections', 'Conexiones'),
    appearance: words('Customize', 'Personalizar'),
    behavior: words('App settings', 'Ajustes'),
    jobs: words('Review queue', 'Cola de revisiones'),
    about: words('Help and updates', 'Ayuda y actualizaciones'),
  });
  const navigationIcons = {
    home: '<path d="m3 10 9-7 9 7v10H3Z"/><path d="M9 20v-7h6v7"/>',
    setup: '<path d="m9 15 6-6m-8 4-2 2a4 4 0 0 0 6 6l2-2M11 5l2-2a4 4 0 0 1 6 6l-2 2"/>',
    appearance: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h9"/>',
    behavior: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>',
    jobs: '<path d="M9 5h11M9 12h11M9 19h11m-16-1 1 1 2-3M4 5h1M4 12h1"/>',
    about: '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5m0 3h.01"/>',
  };
  function route(scroll = true) {
    let selected = location.hash.slice(1) || 'home';
    selected =
      { providers: 'home', accounts: 'setup', updates: 'about' }[selected] ||
      selected;
    if (!routes[selected]) selected = 'home';
    for (const section of document.querySelectorAll('main > section'))
      section.hidden = !routes[selected].includes(section.id);
    for (const link of document.querySelectorAll('nav a')) {
      link.classList.toggle('active', link.hash === '#' + selected);
      if (link.hash === '#' + selected)
        link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    byId('page-title').textContent = labels()[selected];
    document.querySelector('.widget-actions').hidden = selected !== 'home';
    if (scroll) window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function section(id, before) {
    const element = document.createElement('section');
    element.id = id;
    document.querySelector('main').insertBefore(element, before || null);
    return element;
  }
  section('overview', byId('setup'));
  section('personalization', byId('behavior'));
  section('application', byId('accounts'));
  section('jobs');
  document.querySelector('header h1').id = 'page-title';
  document.querySelector('header h1').removeAttribute('data-i18n');
  // Existing translation hooks remain present but offscreen; navigation owns page labels.
  document.querySelector('nav').hidden = true;
  const navigation = document.createElement('nav');
  navigation.className = 'page-navigation';
  document
    .querySelector('aside')
    .insertBefore(navigation, document.querySelector('.sidebar-footer'));
  function connectSelection() {
    const selected = byId('setup-provider').value;
    for (const account of document.querySelectorAll('#accounts .account'))
      account.hidden =
        account.querySelector('[data-account-logo]')?.dataset.accountLogo !==
        selected;
  }
  async function save(change) {
    const next = structuredClone(settings);
    change(next);
    settings = await bridge.saveSettings(next);
    renderSettings();
  }
  function renderSettings() {
    if (!settings) return;
    navigation.innerHTML = Object.entries(labels())
      .map(([id, label], index) =>
        '<a href="#' + id + '" aria-keyshortcuts="Alt+' + (index + 1) +
        '" title="' + escape(label) + ' · Alt+' + (index + 1) +
        '"><svg viewBox="0 0 24 24" aria-hidden="true">' +
        navigationIcons[id] + '</svg><span>' + escape(label) + '</span></a>',
      )
      .join('');
    navigation.setAttribute('aria-label', words('Main navigation', 'Navegación principal'));
    byId('skip-content').textContent = words('Skip to content', 'Ir al contenido');
    byId('connection-choice-label').textContent = words(
      'Provider to connect',
      'Proveedor que conectar',
    );
    const palette = settings.appAppearance;
    const colors =
      palette.theme === 'light'
        ? {
            background: '#eef2f7',
            surface: '#ffffff',
            text: '#172132',
            accent: '#08775c',
          }
        : palette.theme === 'custom'
          ? palette
          : {
              background: '#0b1018',
              surface: '#111c2b',
              text: '#f8fafc',
              accent: '#34d399',
            };
    for (const [key, value] of Object.entries(colors))
      document.documentElement.style.setProperty('--app-' + key, value);
    document.body.dataset.appTheme = palette.theme;
    byId('personalization').innerHTML =
      '<h2>' +
      words('Application appearance', 'Apariencia de la aplicación') +
      '</h2><p>' +
      words(
        'Independent from the floating widget.',
        'Independiente del widget flotante.',
      ) +
      '</p><div class="workspace-grid"><label>' +
      words('App theme', 'Tema de la aplicación') +
      '<select id="app-theme"><option value="dark">' +
      words('Dark', 'Oscuro') +
      '</option><option value="light">' +
      words('Light', 'Claro') +
      '</option><option value="custom">' +
      words('Custom', 'Personalizado') +
      '</option></select></label>' +
      ['background', 'surface', 'text', 'accent']
        .map(
          (key, index) =>
            '<label>' +
            [
              words('Background', 'Fondo'),
              words('Panels', 'Paneles'),
              words('Text', 'Texto'),
              words('Accent', 'Acento'),
            ][index] +
            '<input type="color" data-app-color="' +
            key +
            '" value="' +
            palette[key].slice(0, 7) +
            '"></label>',
        )
        .join('') +
      '</div><h3>' +
      words('Appearance profiles', 'Perfiles de apariencia') +
      '</h3><div class="actions"><input id="profile-name" maxlength="40" placeholder="' +
      words('Profile name', 'Nombre del perfil') +
      '"><select id="profile-symbol" aria-label="Profile symbol">' + Object.entries(profileSymbols).map(([key, symbol]) => '<option value="' + key + '">' + symbol + '</option>').join('') + '</select><button id="profile-save">' +
      words('Save current', 'Guardar actual') +
      '</button><select id="profile-select" aria-label="Profiles">' +
      settings.appearanceProfiles
        .map(
          (profile, index) =>
            '<option value="' +
            index +
            '">' +
            (profileSymbols[profile.symbol] || '●') + ' ' + escape(profile.name) +
            '</option>',
        )
        .join('') +
      '</select><button id="profile-load">' +
      words('Apply', 'Aplicar') +
      '</button><button id="profile-delete">' +
      words('Delete', 'Eliminar') +
      '</button></div>';
    byId('app-theme').value = palette.theme;
    byId('app-theme').onchange = (event) =>
      save((next) => {
        next.appAppearance.theme = event.target.value;
      });
    for (const input of document.querySelectorAll('[data-app-color]'))
      input.onchange = () =>
        save((next) => {
          next.appAppearance[input.dataset.appColor] = input.value;
          next.appAppearance.theme = 'custom';
        });
    byId('profile-save').onclick = () => {
      const name = byId('profile-name').value.trim();
      const symbol = byId('profile-symbol').value;
      if (!name || settings.appearanceProfiles.length >= 8) return;
      save((next) =>
        next.appearanceProfiles.push({
          name,
          symbol,
          appearance: next.appearance,
          appAppearance: next.appAppearance,
        }),
      );
    };
    byId('profile-load').onclick = () => {
      const profile =
        settings.appearanceProfiles[Number(byId('profile-select').value)];
      if (profile)
        save((next) => {
          next.appearance = profile.appearance;
          next.appAppearance = profile.appAppearance;
        });
    };
    byId('profile-delete').onclick = () => {
      if (settings.appearanceProfiles.length)
        save((next) =>
          next.appearanceProfiles.splice(
            Number(byId('profile-select').value),
            1,
          ),
        );
    };
    byId('application').innerHTML =
      '<h2>' +
      words('Quick panel, shortcuts and preferences', 'Panel rápido, atajos y preferencias') +
      '</h2><p>' + words('These settings control the tray panel and local preferences. They do not grant file access to Codex.', 'Estas opciones controlan el panel de la bandeja y las preferencias locales. No conceden acceso a archivos a Codex.') + '</p><div class="workspace-grid"><label class="check"><input type="checkbox" id="auto-dismiss">' +
      words(
        'Close after the pointer leaves',
        'Cerrar después de retirar el puntero',
      ) +
      '</label><label>' +
      words('Wait in seconds', 'Espera en segundos') +
      '<input id="dismiss-seconds" type="number" min="1" max="30" step="0.5"></label><label class="check"><input id="shortcuts-enabled" type="checkbox">' +
      words('Enable keyboard shortcuts', 'Activar atajos de teclado') +
      '</label></div><p>Ctrl + Alt + O: ' +
      words('widget', 'widget') +
      ' · Ctrl + Alt + D: dashboard · Ctrl + Alt + Q: ' +
      words('quick panel', 'panel rápido') +
      '</p><p id="shortcut-status"></p><h3>' +
      words('Alerts by provider', 'Avisos por proveedor') +
      '</h3><p>' + words('Requires the main Threshold notifications switch. Enter percentages separated by commas, for example 15, 5. Alerts fire when quota crosses a level downward.', 'Requiere activar Notificaciones por umbral en Comportamiento. Separa los porcentajes con comas; por ejemplo: 15, 5. Se avisa cuando la cuota cruza un umbral al bajar.') + '</p><div id="provider-alerts"></div><h3>' +
      words('Portable preferences', 'Preferencias portables') +
      '</h3><p>' +
      words(
        'Appearance, language and alerts only. Accounts, folders, prompts and startup permissions are excluded.',
        'Solo apariencia, idioma y avisos. Se excluyen cuentas, carpetas, solicitudes y permisos de inicio.',
      ) +
      '</p><div class="actions"><button id="export-preferences">' +
      words('Export', 'Exportar') +
      '</button><button id="import-preferences">' +
      words('Import', 'Importar') +
      '</button></div><p id="preferences-status" role="status"></p>';
    byId('auto-dismiss').checked = settings.behavior.flyoutAutoDismiss;
    byId('dismiss-seconds').value = settings.behavior.flyoutCloseSeconds;
    byId('shortcuts-enabled').checked = settings.behavior.shortcutsEnabled;
    byId('auto-dismiss').onchange = (event) =>
      save((next) => {
        next.behavior.flyoutAutoDismiss = event.target.checked;
      });
    byId('dismiss-seconds').onchange = (event) =>
      save((next) => {
        next.behavior.flyoutCloseSeconds = Number(event.target.value);
      });
    byId('shortcuts-enabled').onchange = (event) =>
      save((next) => {
        next.behavior.shortcutsEnabled = event.target.checked;
      });
    bridge.getAppInfo().then((info) => {
      byId('shortcut-status').textContent = Object.values(
        info.shortcuts || {},
      ).some((value) => !value)
        ? words(
            'A shortcut is used by another application.',
            'Otro programa ya utiliza uno de los atajos.',
          )
        : '';
    });
    byId('provider-alerts').innerHTML = settings.providers
      .map((provider) => {
        const rule = settings.behavior.notifications.providers?.[provider.id];
        return (
          '<div class="alert-rule"><label class="check"><input type="checkbox" data-alert="' +
          provider.id +
          '" ' +
          ((rule?.enabled ?? settings.behavior.notifications.enabled)
            ? 'checked'
            : '') +
          '>' +
          escape(provider.id) +
          '</label><label>' +
          words('Thresholds (%)', 'Umbrales (%)') +
          '<input data-levels="' +
          provider.id +
          '" value="' +
          (rule?.levels || settings.behavior.notifications.levels).join(', ') +
          '"></label></div>'
        );
      })
      .join('');
    for (const provider of settings.providers) {
      const enabled = document.querySelector(
        '[data-alert="' + provider.id + '"]',
      );
      const levels = document.querySelector(
        '[data-levels="' + provider.id + '"]',
      );
      enabled.onchange = levels.onchange = () =>
        save((next) => {
          next.behavior.notifications.providers ||= {};
          next.behavior.notifications.providers[provider.id] = {
            enabled: enabled.checked,
            levels: levels.value
              .split(',')
              .map(Number)
              .filter((value) => value > 0 && value < 100),
          };
        });
    }
    for (const action of ['export', 'import'])
      byId(action + '-preferences').onclick = async () => {
        const success = await bridge.preferencesAction(action);
        byId('preferences-status').textContent = success
          ? words('Done.', 'Completado.')
          : words(
              'Cancelled or invalid file.',
              'Cancelado o archivo no válido.',
            );
      };
    connectSelection();
    renderOverview();
    renderJobsForm();
    route(false);
  }
  function renderOverview() {
    if (!settings) return;
    const active = QuotaUsage.visibleProviders(usage, settings);
    byId('overview').innerHTML =
      '<h2>' +
      words('Your observed quota', 'Tu cuota observada') +
      '</h2><p>' +
      words(
        'Percentages belong to the displayed window. They are not exact token counts.',
        'Los porcentajes corresponden a la ventana indicada. No son un contador exacto de tokens.',
      ) +
      '</p><div class="workspace-grid">' +
      active
        .map((provider) => {
          const metric = QuotaUsage.metric(provider);
          const current =
            !provider.stale &&
            metric?.status === 'ok' &&
            (metric.label === 'credits' || metric.resetsAt * 1000 > Date.now());
          return (
            '<article class="quota-card" data-id="' +
            provider.id +
            '"><div class="overview-provider">' +
            QuotaLogos.svg(provider.id, provider.name) +
            '<strong>' +
            escape(provider.name) +
            '</strong></div><b class="quota-value">' +
            (current
              ? escape(Math.round(metric.remaining * 100) / 100) + '%'
              : '—') +
            '</b><p>' +
            QuotaUsage.windowLabel(metric?.label, settings.behavior.language) +
            ' · ' +
            (current
              ? words('Observed', 'Observada')
              : words('Unavailable or stale', 'No disponible o antigua')) +
            '</p><p>' +
            escape(
              provider.source ||
                words('Source unavailable', 'Fuente no disponible'),
            ) +
            '</p><small>' +
            (provider.updatedAt
              ? new Date(provider.updatedAt).toLocaleString(
                  settings.behavior.language,
                )
              : words('No observation', 'Sin observación')) +
            '</small></article>'
          );
        })
        .join('') +
      '</div>' +
      (!active.length
        ? '<p>' +
          words(
            'Connect a provider to begin.',
            'Conecta un proveedor para comenzar.',
          ) +
          '</p>'
        : '');
    for (const card of byId('overview').querySelectorAll('.quota-card')) {
      const provider = active.find((item) => item.id === card.dataset.id);
      card.style.setProperty(
        '--quota-color',
        QuotaUsage.providerColor(provider, settings),
      );
    }
  }
  function renderJobsForm() {
    // Settings broadcasts rebuild the view, but must not erase an unsent request.
    const draft = {};
    for (const id of [
      'job-title',
      'job-prompt',
      'job-minimum',
      'job-timeout',
    ]) {
      const input = byId(id);
      if (input) draft[id] = input.value;
    }
    byId('jobs').innerHTML =
      '<h2>' +
      words('Quota-aware reviews', 'Revisiones según tu cuota') +
      '</h2><p>' +
      words(
        'Codex only · read-only · approve one review or an explicit batch. The next task waits for a fresh official 5 h quota. A threshold cannot cap the cost of a running task.',
        'Solo Codex · solo lectura · autoriza una revisión o un lote concreto. Espera una cuota oficial reciente de 5 h. El umbral no limita el coste de una tarea ya iniciada.',
      ) +
      '</p><div class="workspace-grid"><label>' +
      words('Title', 'Título') +
      '<input id="job-title" maxlength="100"></label><label>' +
      words('Minimum quota (%)', 'Cuota mínima (%)') +
      '<input id="job-minimum" type="number" min="15" max="100" value="30"></label><label>' +
      words('Time limit (seconds)', 'Tiempo máximo (segundos)') +
      '<input id="job-timeout" type="number" min="30" max="600" value="120"></label></div><div class="actions"><button id="job-folder">' +
      words('Choose review folder', 'Elegir carpeta que revisar') +
      '</button><span id="job-folder-label"></span></div><label>' +
      words('Review request', 'Solicitud de revisión') +
      '<textarea id="job-prompt" rows="4" maxlength="12000" placeholder="' +
      words(
        'Find possible errors and explain them. Do not modify files.',
        'Busca posibles errores y explícalos. No modifiques archivos.',
      ) +
      '"></textarea></label><div class="actions"><button id="job-add">' +
      words('Add to queue', 'Añadir a la cola') +
      '</button><button id="job-pause">' +
      words('Pause', 'Pausar') +
      '</button></div><p id="job-status" role="status"></p><div id="job-list"></div>';
    for (const [id, value] of Object.entries(draft)) byId(id).value = value;
    byId('job-folder-label').textContent = folder;
    const engine = document.createElement('p');
    engine.className = 'review-engine';
    engine.textContent = words(
      'Review engine: Codex. Claude and Antigravity quota connections do not enable review execution.',
      'Motor de revisión: Codex. Conectar la cuota de Claude o Antigravity no habilita revisiones con esos proveedores.',
    );
    byId('job-add').parentElement.before(engine);
    const guide = document.createElement('details');
    guide.id = 'review-help';
    const guideTitle = document.createElement('summary');
    guideTitle.textContent = words('How to use this queue', 'Cómo usar esta cola');
    const guideText = document.createElement('p');
    guideText.textContent = words(
      '1. Choose a folder and describe a read-only review. 2. Preview the request locally. 3. Add it to the queue; this does not use a model. 4. Authorize and start that card and confirm the native dialog. 5. Read the response and export Markdown if needed. The minimum is remaining official Codex 5 h quota, not a spending limit. Pause blocks future starts; Cancel on a running card stops its process. A batch covers only queued tasks present when approved, runs one at a time and waits for a fresh observation between tasks. Restart always pauses the queue.',
      '1. Elige una carpeta y describe una revisión de solo lectura. 2. Comprueba la vista previa local. 3. Añade la tarea a la cola; esto no usa un modelo. 4. Pulsa Autorizar e iniciar en esa tarjeta y confirma el diálogo de Windows. 5. Lee la respuesta y exporta Markdown si lo necesitas. El mínimo corresponde a la cuota oficial restante de Codex de 5 h; no es un límite de gasto. Pausar impide los siguientes inicios; Cancelar en una tarjeta en curso detiene su proceso. Un lote incluye solo las tareas pendientes al autorizarlo, ejecuta una a la vez y espera una observación reciente entre tareas. Reiniciar siempre pausa la cola.',
    );
    guide.append(guideTitle, guideText);
    engine.after(guide);

    const previewButton = document.createElement('button');
    previewButton.id = 'job-preview';
    previewButton.textContent = words('Preview request', 'Vista previa de la solicitud');
    byId('job-add').before(previewButton);
    const preview = document.createElement('details');
    preview.id = 'job-preview-panel';
    preview.hidden = true;
    const heading = document.createElement('summary');
    heading.textContent = words('Local preview — no tokens used', 'Vista previa local — no consume tokens');
    const previewText = document.createElement('pre');
    preview.append(heading, previewText);
    byId('job-status').before(preview);
    previewButton.onclick = () => {
      preview.hidden = false;
      preview.open = true;
      previewText.textContent = [
        'Codex · ' + words('Read-only review', 'Revisión de solo lectura'),
        words('Folder: ', 'Carpeta: ') + (folder || words('Choose a folder', 'Elige una carpeta')),
        words('Minimum quota: ', 'Cuota mínima: ') + byId('job-minimum').value + '%',
        words('Time limit: ', 'Tiempo máximo: ') + byId('job-timeout').value + ' s',
        '', byId('job-prompt').value || words('Enter a request', 'Escribe una solicitud'),
        '', words('Adding to the queue does not start a model. Execution requires approval.',
          'Añadir a la cola no inicia el modelo. Ejecutar requiere autorización.'),
      ].join('\n');
    };
    byId('job-folder').onclick = async () => {
      folder = (await bridge.jobsAction('folder')) || folder;
      byId('job-folder-label').textContent = folder;
    };
    byId('job-add').onclick = async () => {
      const next = await bridge.jobsAction('add', {
        job: {
          title: byId('job-title').value,
          folder,
          prompt: byId('job-prompt').value,
          minimum: Number(byId('job-minimum').value),
          timeoutSeconds: Number(byId('job-timeout').value),
        },
      });
      if (next) {
        jobs = next;
        byId('job-prompt').value = '';
        renderJobs();
      } else
        byId('job-status').textContent = words(
          'Choose a folder and enter a valid request.',
          'Elige una carpeta e introduce una solicitud válida.',
        );
    };
    const batch = document.createElement('button');
    batch.textContent = words(
      'Authorize automatic batch',
      'Autorizar lote automático',
    );
    byId('job-pause').parentElement.append(batch);
    batch.onclick = async () => {
      const next = await bridge.jobsAction('batch');
      if (next) {
        jobs = next;
        renderJobs();
      }
    };
    byId('job-pause').onclick = async () => {
      jobs = await bridge.jobsAction('pause');
      renderJobs();
    };
    renderJobs();
  }
  function renderJobs() {
    if (!byId('job-list') || !jobs) return;
    const status = {
      queued: words('Queued', 'En cola'),
      waiting: words('Waiting for quota', 'Esperando cuota'),
      running: words('Running', 'En curso'),
      completed: words('Response received', 'Respuesta recibida'),
      cancelled: words('Cancelled', 'Cancelada'),
      failed: words(
        'Failed — check the official CLI and create a new review.',
        'Falló: comprueba el CLI oficial y crea una nueva revisión.',
      ),
      interrupted: words(
        'Interrupted — create a new review to retry.',
        'Interrumpida: crea una revisión nueva para reintentar.',
      ),
    };
    byId('job-list').innerHTML = jobs.jobs
      .map(
        (job) =>
          '<article class="job-card"><strong>' +
          escape(job.title) +
          '</strong><p>' +
          escape(status[job.status] || job.status) +
          ' · ' +
          words('Minimum to start: ', 'Mínimo para iniciar: ') + job.minimum +
          '%</p><p class="job-folder">' +
          escape(job.folder) +
          '</p><div class="actions">' +
          (['queued', 'waiting'].includes(job.status)
            ? '<button data-start-job="' +
              escape(job.id) +
              '">' +
              words('Authorize and start', 'Autorizar e iniciar') +
              '</button>'
            : '') +
          (['queued', 'waiting', 'running'].includes(job.status)
            ? '<button data-cancel-job="' +
              escape(job.id) +
              '">' +
              words('Cancel', 'Cancelar') +
              '</button>'
            : '') +
          '</div>' +
          (job.result
            ? '<details><summary>' +
              words('Read result', 'Leer resultado') +
              '</summary><p class="setup-note">' + words('A received response does not guarantee that files were read. Check for access errors or limitations in the result.', 'Recibir una respuesta no garantiza que se hayan leído los archivos. Comprueba si el resultado informa errores de acceso o limitaciones.') + '</p><pre>' +
              escape(job.result) +
              '</pre></details>'
            : '') +
          '</article>',
      )
      .join('');
    for (const button of document.querySelectorAll('[data-start-job]'))
      button.onclick = async () => {
        button.disabled = true;
        const next = await bridge.jobsAction('approve', {
          id: button.dataset.startJob,
        });
        if (next) jobs = next;
        renderJobs();
      };
    for (const button of document.querySelectorAll('[data-cancel-job]'))
      button.onclick = async () => {
        jobs = await bridge.jobsAction('cancel', {
          id: button.dataset.cancelJob,
        });
        renderJobs();
      };
    for (const job of jobs.jobs.filter(
      (job) => !['queued', 'waiting', 'running'].includes(job.status),
    )) {
      const button = document.createElement('button');
      button.textContent = words(
        'Delete saved result',
        'Eliminar resultado guardado',
      );
      button.onclick = async () => {
        jobs = await bridge.jobsAction('remove', { id: job.id });
        renderJobs();
      };
      const index = jobs.jobs.findIndex((item) => item.id === job.id);
      byId('job-list').children[index].append(button);
      const exportButton = document.createElement('button');
      exportButton.textContent = words('Export Markdown', 'Exportar Markdown');
      exportButton.dataset.exportJob = job.id;
      exportButton.onclick = async () => {
        const result = await bridge.jobsAction('export', { id: job.id });
        byId('job-status').textContent = result?.exported
          ? words('Report exported.', 'Informe exportado.')
          : words('Export cancelled or unavailable.', 'Exportación cancelada o no disponible.');
      };
      byId('job-list').children[index].append(exportButton);
    }
    byId('job-status').textContent = jobs.paused
      ? words(
          'Paused. No automatic execution after restart.',
          'Pausada. No se ejecuta automáticamente al reiniciar.',
        )
      : words(
          'Authorized review is waiting or running.',
          'La revisión autorizada está esperando o en curso.',
        );
  }
  bridge.onDashboardFullscreen?.((fullscreen) =>
    document.body.classList.toggle('is-fullscreen', fullscreen),
  );
  byId('fullscreen-toggle').onclick = () => bridge.action('toggleFullscreen');
  window.addEventListener('hashchange', route);
  // Avoid intercepting typing or assistive-technology modifier combinations.
  window.addEventListener('keydown', (event) => {
    if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
      event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    const page = Object.keys(routes)[Number(event.key) - 1];
    if (!page) return;
    event.preventDefault();
    location.hash = page;
    navigation.querySelector('a[href="#' + page + '"]').focus();
  });
  byId('skip-content').onclick = (event) => {
    event.preventDefault();
    document.querySelector('main').focus();
    document.querySelector('main').scrollIntoView({ block: 'start' });
  };
  window.addEventListener('quota:connection', connectSelection);
  window.addEventListener('quota:settings', (event) => {
    settings = event.detail;
    renderSettings();
  });
  window.addEventListener('quota:usage', (event) => {
    if (QuotaUsage.accepts(usage, event.detail)) {
      usage = event.detail;
      renderOverview();
    }
  });
  bridge.onJobs((state) => {
    jobs = state;
    renderJobs();
  });
  bridge.jobsAction('state').then((state) => {
    jobs = state;
    renderJobs();
  });
  bridge.getSettings().then((value) => {
    settings = value;
    renderSettings();
  });
  fetch('/api/usage')
    .then((response) => response.json())
    .then((value) => {
      if (QuotaUsage.accepts(usage, value)) usage = value;
      renderOverview();
    });
})();
