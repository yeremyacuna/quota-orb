(() =>
{
  'use strict';
  const bridge = window.quotaOrb;
  document.addEventListener('pointerdown', event =>
  {
    for (const wrapper of document.querySelectorAll('.ai-help'))
      if (!wrapper.contains(event.target)) wrapper.querySelector('[role=tooltip]').hidden =
        true;
  });
  let sharedPaths = new Set();
  const selectedModels = {};
  const selectedEfforts = {};
  let settings,
    state = {
      paused: true,
      jobs: []
    },
    capabilities = [],
    selection = null,
    parentId = null,
    dragId;
  const $ = (id) => document.getElementById(id);
  const text = (en, es) => (settings?.behavior.language === 'es' ? es : en);
  const escape = (value) =>
    String(value ?? '').replace(
      /[&<>"']/g,
      (character) =>
      (
      {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[character],
    );
  const icons = {
    ask: '<path d="M4 4h16v12H9l-5 4z"/><path d="M8 8h8M8 12h5"/>',
    review: '<rect x="4" y="3" width="13" height="17" rx="2"/><circle cx="16" cy="15" r="4"/><path d="m19 18 3 3M7 7h7M7 10h5"/>',
    generate: '<path d="M5 3h9l5 5v13H5zM14 3v6h5M8 14h8M12 10v8"/>',
    send: '<path d="m3 3 19 9-19 9 4-9zM7 12h15"/>',
  };
  const svg = (name) =>
    '<svg viewBox="0 0 24 24" aria-hidden="true">' + icons[name] + '</svg>';

  function draft()
  {
    const result = {};
    for (const id of [
        'job-title',
        'job-prompt',
        'job-minimum',
        'job-timeout',
        'ai-provider',
        'ai-mode',
        'ai-read',
        'ai-create',
        'ai-web',
        'ai-images',
        'ai-gate',
        'ai-drop',
        'ai-model',
        'ai-effort',
        'ai-format',
      ])
    {
      const input = $(id);
      if (input)
        result[id] = input.type === 'checkbox' ? input.checked : input.value;
    }
    return result;
  }

  function proposal(result)
  {
    try
    {
      const match = result.match(/```json\s*([\s\S]*?)```/i);
      const value = JSON.parse(match ? match[1] : result);
      return Array.isArray(value.files) ? value : null;
    }
    catch
    {
      return null;
    }
  }

  function showMessage(message)
  {
    $('ai-feedback').textContent = message;
  }
  async function updateJobs(next)
  {
    if (next?.jobs) state = next;
    renderJobs();
  }
  async function loadCapabilities()
  {
    capabilities = (await bridge.workspaceAction('capabilities')) || [];
    const selected = $('ai-provider')?.value;
    $('ai-provider').innerHTML = ['codex', 'antigravity', 'claude']
      .map(
        (id) =>
        '<option value="' +
        id +
        '" ' +
        (!capabilities.find((item) => item.id === id)?.available ?
          'disabled' :
          '') +
        '>' +
        {
          codex: 'Codex',
          antigravity: 'Antigravity',
          claude: 'Claude'
        } [id] +
        (!capabilities.find((item) => item.id === id)?.available ?
          ' · ' + text('CLI missing', 'Falta CLI') :
          '') +
        '</option>',
      )
      .join('');
    if (capabilities.some((item) => item.id === selected && item.available))
      $('ai-provider').value = selected;

    paintMode();
  }

  function help(id, label, explanation)
  {
    return `<span class="ai-help"><button type="button" class="ai-help-button" aria-label="${escape(text('Help: ', 'Ayuda: ') + label)}" aria-describedby="help-${id}">?</button><span role="tooltip" class="ai-tooltip" id="help-${id}" hidden>${escape(explanation)}</span></span>`;
  }

  function bindHelp()
  {
    for (const wrapper of document.querySelectorAll('.ai-help'))
    {
      const button = wrapper.querySelector('button');
      const tooltip = wrapper.querySelector('[role=tooltip]');
      const hide = () =>
      {
        tooltip.hidden = true;
      };
      const show = () =>
      {
        tooltip.hidden = false;
        tooltip.style.width = Math.min(320, innerWidth - 32) + 'px';
        const box = button.getBoundingClientRect();
        tooltip.style.left = Math.max(16, Math.min(box.left, innerWidth - tooltip.offsetWidth -
          16)) + 'px';
        tooltip.style.top = Math.max(8, box.bottom + 8 + tooltip.offsetHeight > innerHeight ?
          box.top - tooltip.offsetHeight - 8 : box.bottom + 8) + 'px';
      };
      wrapper.onmouseenter = show;
      wrapper.onmouseleave = hide;
      button.onfocus = show;
      button.onblur = hide;
      button.onclick = show;
      button.onkeydown = event =>
      {
        if (event.key === 'Escape')
        {
          hide();
          event.preventDefault();
        }
      };
    }
  }

  function paintModels()
  {
    const provider = $('ai-provider').value;
    const models = capabilities.find(item => item.id === provider)?.models || [];
    const previous = selectedModels[provider] || '';
    $('ai-model-name').textContent = provider === 'codex' ? text('Codex model', 'Modelo Codex') :
      text('Gemini model', 'Modelo Gemini');
    $('ai-model-label').hidden = !['codex', 'antigravity'].includes(provider);
    $('ai-model').innerHTML = (provider === 'codex' ?
        `<option value="">${text('Official client default', 'Predeterminado del cliente oficial')}</option>` :
        '') +
      models.map(name => `<option value="${escape(name)}">${escape(name)}</option>`).join('');
    $('ai-model').value = models.includes(previous) ? previous : provider === 'codex' ? '' :
      models.find(name => name.endsWith('-low')) || models[0] || '';
    selectedModels[provider] = $('ai-model').value;
    paintEfforts();
  }

  function effortLabel(value)
  {
    return (
    {
      low: text('Low', 'Bajo'),
      medium: text('Medium', 'Medio'),
      high: text('High', 'Alto'),
      xhigh: text('Extra high', 'Muy alto'),
      minimal: text('Minimal', 'Mínimo'),
      none: text('None', 'Sin razonamiento'),
      max: text('Maximum', 'Máximo'),
      ultra: 'Ultra',
      persistent: text('Persistent', 'Persistente')
    })[value] || value;
  }

  function paintEfforts()
  {
    const codex = $('ai-provider').value === 'codex';
    const modelName = $('ai-model').value;
    const details = capabilities.find(item => item.id === 'codex')?.modelDetails || [];
    const model = modelName ? details.find(item => item.model === modelName) : details.find(
      item => item.isDefault);
    const options = model?.reasoningEfforts || [];
    const previous = selectedEfforts[modelName] || '';
    $('ai-effort-label').hidden = !codex;
    $('ai-effort').disabled = !codex || !options.length;
    $('ai-effort').innerHTML = '<option value="">' + text('Model default',
        'Predeterminado del modelo') +
      (model?.defaultReasoningEffort ? ' (' + escape(effortLabel(model.defaultReasoningEffort)) +
        ')' : '') + '</option>' +
      options.map(item => '<option value="' + escape(item.value) + '">' + escape(effortLabel(item
        .value)) + '</option>').join('');
    $('ai-effort').value = options.some(item => item.value === previous) ? previous : '';
  }

  function updateLimits()
  {
    const seconds = Number($('job-timeout').value);
    $('ai-minutes').textContent = Number.isFinite(seconds) ? (seconds / 60).toFixed(1) + ' min' :
      '';
    $('ai-limit-note').textContent = text('The client stops after ',
        'El cliente se detiene al llegar a ') + seconds +
      text(
        ' seconds. This does not guarantee a complete response or file. Only received text can be kept. The observed quota stop is approximate, not an exact token budget.',
        ' segundos. Esto no garantiza una respuesta o archivo completo. Solo se puede conservar el texto recibido. El freno por cuota observada es aproximado; no es un presupuesto exacto de tokens.'
      );
    const enabled = $('ai-gate').checked;
    $('job-minimum').disabled = !enabled;
    $('ai-drop').disabled = !enabled;
    if (!enabled) $('ai-drop').value = '0';
  }

  function stopExplanation(job)
  {
    const received = !!job.result?.trim();
    const reason = job.stopReason === 'timeout' ? text('Time limit reached: ',
        'Tiempo máximo alcanzado: ') + job.timeoutSeconds + ' s. ' :
      job.stopReason === 'quota' ? text('Stopped after the observed quota drop. ',
        'Detenida por la caída observada de cuota. ') : text('Task stopped. ',
        'Tarea detenida. ');
    return reason + (received ? text('Received text was preserved and may be incomplete.',
        'Se conservó el texto recibido; puede estar incompleto.') :
      text(
        'The client sent no response text. There is no document to save. Prepare a shorter request or review the time limit; nothing is retried automatically.',
        'El cliente no envió texto de respuesta. No hay documento para guardar. Prepara una solicitud más breve o revisa el tiempo máximo; no se reintenta automáticamente.'
      ));
  }

  function mount(nextSettings)
  {
    settings = nextSettings;
    if (!$('jobs')) return;
    const saved = draft();
    $('jobs').innerHTML =
      `<div class="ai-heading"><div><span class="ai-eyebrow">${text('YOUR CONNECTED ASSISTANTS', 'TUS ASISTENTES CONECTADOS')}</span><h2>${text('What shall we do today?', '¿Qué hacemos hoy?')}</h2><p>${text('Ask, understand code and turn ideas into files. You decide what is shared and saved.', 'Pregunta, comprende código y convierte ideas en archivos. Tú decides qué se comparte y qué se guarda.')}</p></div><span class="ai-private">${text('Local history · official CLIs', 'Historial local · clientes oficiales')}</span></div>
      <div class="ai-steps">${[
        [
          'ask',
          '1',
          text('Choose', 'Elige'),
          text('Provider and task', 'Proveedor y tarea'),
        ],
        [
          'review',
          '2',
          text('Permissions', 'Permisos'),
          text('Share only what you choose', 'Comparte solo lo elegido'),
        ],
        [
          'send',
          '3',
          text('Confirm', 'Confirma'),
          text('Quota and time controls', 'Controla cuota y tiempo'),
        ],
        [
          'generate',
          '4',
          text('Review output', 'Revisa la salida'),
          text('Save files after preview', 'Guarda tras la vista previa'),
        ],
      ]
        .map(
          ([icon, n, title, description]) =>
            `<div>${svg(icon)}<span><b>${n}. ${title}</b><small>${description}</small></span></div>`,
        )
        .join('')}</div>
      <p class="ai-context ai-storage-note">${text('Messages, paths, responses and images are stored locally without encryption. Official clients may also retain their own history. Delete local records when no longer needed.', 'Los mensajes, rutas, respuestas e imágenes se guardan localmente sin cifrar. Los clientes oficiales también pueden conservar su propio historial. Elimina los registros locales cuando ya no los necesites.')}</p><div class="ai-layout"><div class="ai-compose"><header class="ai-compose-heading"><h3>${text('New task', 'Nueva tarea')}</h3><p>${text('Choose your assistant, output and permissions.', 'Elige asistente, salida y permisos.')}</p></header><label>${text('Official provider', 'Proveedor oficial')}<select id="ai-provider"><option value="codex">Codex</option><option value="antigravity">Antigravity</option><option value="claude">Claude</option></select></label>
      <label id="ai-model-label"><span id="ai-model-name">${text('Model', 'Modelo')}</span><select id="ai-model"></select></label><label id="ai-effort-label"><span>${text('Reasoning level', 'Nivel de razonamiento')}</span><select id="ai-effort"></select><small>${text('Options come from the official client. Greater depth may take longer; it does not guarantee accuracy.', 'Las opciones provienen del cliente oficial. Una mayor profundidad puede tardar más; no garantiza exactitud.')}</small></label><div class="ai-modes" role="group" aria-label="${text('Task type', 'Tipo de tarea')}">${['ask', 'review', 'generate'].map((mode) => `<button type="button" data-ai-mode="${mode}">${svg(mode)}${{ ask: text('Ask', 'Preguntar'), review: text('Review', 'Revisar'), generate: text('Generate', 'Generar') }[mode]}</button>`).join('')}</div>
      <select id="ai-mode" hidden><option value="ask">ask</option><option value="review">review</option><option value="generate">generate</option></select>
      <label id="ai-format-label">${text('Output format', 'Formato de salida')}<select id="ai-format"><option value="text-files">${text('Text / code files', 'Archivos de texto / código')}</option><option value="pdf">${text('Document with images (PDF)', 'Documento con imágenes (PDF)')}</option></select><small id="ai-format-note">${text('PDF includes the received document and verified images when the relevant task tools are permitted. Review before saving.', 'El PDF incluye el documento recibido y las imágenes verificadas cuando permites las herramientas correspondientes. Revisa antes de guardar.')}</small></label>
      <label>${text('Task title', 'Título de la tarea')}<input id="job-title" maxlength="100" placeholder="${text('My next idea', 'Mi próxima idea')}"></label>
      <label>${text('Your message', 'Tu mensaje')}<textarea id="job-prompt" rows="7" maxlength="12000" placeholder="${text('What would you like to do?', '¿Qué quieres hacer?')}"></textarea></label>
      <div class="ai-examples">${['ask', 'review', 'generate'].map((mode) => `<button data-example="${mode}" type="button">${text('Example: ', 'Ejemplo: ') + { ask: text('explain', 'explicar'), review: text('find errors', 'buscar errores'), generate: text('HTML + CSS', 'HTML + CSS') }[mode]}</button>`).join('')}</div>
      <p id="ai-context" class="ai-context"></p>
      <details class="ai-permissions" open><summary>${text('Files and permissions', 'Archivos y permisos')}</summary><label class="check"><input type="checkbox" id="ai-web"><span>${text('Allow official web search and public image downloads', 'Permitir búsqueda web oficial y descarga de imágenes públicas')}</span></label><label class="check"><input type="checkbox" id="ai-images"><span>${text('Allow the official image-generation tool', 'Permitir la herramienta oficial de generación de imágenes')}</span></label><small id="ai-tools-note"></small><label class="check"><input type="checkbox" id="ai-read">${text('Share selected text files with this provider', 'Compartir archivos de texto seleccionados con este proveedor')}</label><button id="job-folder">${text('Choose folder', 'Elegir carpeta')}</button><p id="job-folder-label"></p><div id="ai-files"></div><label class="check"><input type="checkbox" id="ai-create">${text('Allow saving generated file proposals after another confirmation', 'Permitir guardar propuestas generadas tras otra confirmación')}</label><small>${text('No shell access. No edits to existing files. Up to 30 text files; 32 KiB each and 128 KiB total. Hidden folders and sensitive filenames are excluded. Check the selection yourself.', 'Sin acceso a terminal. No se editan archivos existentes. Hasta 30 archivos de texto, 32 KiB cada uno y 128 KiB en total. Se excluyen carpetas ocultas y nombres sensibles. Revisa tú también la selección.')}</small></details>
      <details class="ai-limits" open><summary>${text('Time and quota', 'Tiempo y cuota')}</summary><div class="workspace-grid"><label><span>${text('Time limit (seconds)', 'Tiempo máximo (segundos)')} ${help('time', text('Time limit', 'Tiempo máximo'), text('Stops the official client after the configured duration (30–600 seconds). Waiting for quota happens before execution. A timeout can occur before any answer arrives; it does not guarantee a finished file.', 'Detiene el cliente oficial tras el tiempo configurado (30–600 segundos). La espera de cuota ocurre antes de ejecutar. El tiempo puede agotarse antes de recibir respuesta; no garantiza un archivo terminado.'))}</span><input id="job-timeout" type="number" min="30" max="600" value="120"><small id="ai-minutes"></small></label><label><span>${text('Minimum remaining quota (%)', 'Cuota restante mínima (%)')} ${help('minimum', text('Minimum remaining quota', 'Cuota restante mínima'), text('A start condition, not a spending budget. With 15, the task waits until at least 15% remains. Codex uses the official five-hour window; other providers use their reported window.', 'Es una condición para empezar, no un presupuesto de gasto. Con 15, la tarea espera a que quede al menos 15 %. Codex usa la ventana oficial de cinco horas; los otros proveedores usan su ventana informada.'))}</span><input id="job-minimum" type="number" min="15" max="100" value="30"></label></div><label class="check"><input id="ai-gate" type="checkbox" checked><span>${text('Check fresh official quota before starting', 'Comprobar cuota oficial reciente antes de iniciar')} ${help('gate', text('Fresh quota check', 'Comprobación de cuota reciente'), text('Waits for an official observation from the last 60 seconds that satisfies the minimum. Missing or stale data keeps the task waiting. Turning this off allows execution without checking remaining quota; usage is still charged by the provider.', 'Espera una lectura oficial de los últimos 60 segundos que cumpla el mínimo. Si falta o está obsoleta, la tarea espera. Desactivarlo permite ejecutar sin comprobar la cuota restante; el proveedor sigue contabilizando el uso.'))}</span></label><label><span>${text('Stop after observed quota drop (points; 0 = off)', 'Detener tras caída observada de cuota (puntos; 0 = apagado)')} ${help('drop', text('Observed quota drop', 'Caída observada de cuota'), text('With 2, requests stopping after official readings in the same reset cycle fall from 80% to 78%. Requires the fresh-quota check. Refresh delays, other tasks and in-flight work can exceed this target; it is not an exact token cap.', 'Con 2, solicita detener al observar que la cuota del mismo ciclo baja, por ejemplo, de 80 % a 78 %. Requiere comprobar cuota reciente. El retraso de consultas, otras tareas y trabajo en curso pueden superar ese valor; no es un límite exacto de tokens.'))}</span><input id="ai-drop" type="number" min="0" max="20" step="1" value="0"></label><p id="ai-limit-note"></p></details>
      <div class="actions"><button id="job-preview">${text('Preview', 'Vista previa')}</button><button id="job-add" class="primary">${svg('send')}${text('Prepare task', 'Preparar tarea')}</button><button id="ai-new">${text('New conversation', 'Nueva conversación')}</button></div><pre id="ai-preview" hidden></pre><p id="ai-feedback" role="status"></p></div>
      <div class="ai-conversations"><div class="ai-history-heading"><div><h3>${text('Conversations and tasks', 'Conversaciones y tareas')}</h3><p>${text('Drag cards to set pending-task order. Nothing sends without confirmation.', 'Arrastra tarjetas para ordenar tareas pendientes. Nada se envía sin confirmación.')}</p></div><button id="job-pause">${text('Pause starts', 'Pausar inicios')}</button></div><p id="job-status" role="status"></p><div id="ai-activity"></div><div id="job-list"></div></div></div>`;
    for (const [id, value] of Object.entries(saved))
    {
      if (!$(id)) continue;
      if ($(id).type === 'checkbox') $(id).checked = value;
      else $(id).value = value;
    }
    for (const button of document.querySelectorAll('[data-ai-mode]'))
      button.onclick = () =>
      {
        $('ai-mode').value = button.dataset.aiMode;
        paintMode();
      };
    $('ai-model').onchange = () =>
    {
      selectedModels[$('ai-provider').value] = $('ai-model').value;
      paintEfforts();
    };
    $('ai-effort').onchange = () =>
    {
      selectedEfforts[$('ai-model').value] = $('ai-effort').value;
    };
    $('ai-provider').onchange = () =>
    {
      parentId = null;
      paintMode();
    };
    $('ai-create').onchange = paintMode;
    $('ai-web').onchange = paintMode;
    $('ai-images').onchange = paintMode;
    $('job-timeout').oninput = updateLimits;
    $('ai-gate').onchange = updateLimits;
    $('ai-format').onchange = paintMode;
    updateLimits();
    bindHelp();
    for (const button of document.querySelectorAll('[data-example]'))
      button.onclick = () =>
      {
        $('ai-mode').value = button.dataset.example;
        $('job-prompt').value = {
          ask: text(
            'Explain how an HTML page, CSS and JavaScript work together, with a short example.',
            'Explícame cómo trabajan juntos HTML, CSS y JavaScript, con un ejemplo corto.',
          ),
          review: text(
            'Review only the shared files. Identify likely errors and suggest fixes; do not modify files.',
            'Revisa solo los archivos compartidos. Identifica posibles errores y sugiere correcciones; no modifiques archivos.',
          ),
          generate: text(
            'Create a small responsive portfolio with index.html and styles.css. Include a navigation bar and three project cards.',
            'Crea un portafolio responsive sencillo con index.html y styles.css. Incluye navegación y tres tarjetas de proyectos.',
          ),
        } [button.dataset.example];
        paintMode();
      };
    $('job-folder').onclick = async () =>
    {
      const result = await bridge.workspaceAction('folder');
      if (result?.folder)
      {
        selection = result;
        sharedPaths.clear();
        paintFiles();
      }
    };
    $('ai-read').onchange = paintFiles;
    $('job-preview').onclick = () =>
    {
      const job = readForm();
      $('ai-preview').hidden = false;
      $('ai-preview').textContent = JSON.stringify(
        {
          ...job,
          inputFiles: job.inputFiles.map(
            (file) => selection?.files.find((item) => item.path === file)?.name,
          ),
        },
        null,
        2,
      );
    };
    $('job-add').onclick = async () =>
    {
      if (!$('job-timeout').reportValidity() || !$('job-minimum').reportValidity() || !$(
          'ai-drop').reportValidity()) return;
      const next = await bridge.workspaceAction('add',
      {
        job: readForm()
      });
      if (next?.error) showMessage(next.error);
      else if (next?.jobs)
      {
        state = next;
        $('job-title').value = '';
        $('job-prompt').value = '';
        renderJobs();
        showMessage(
          text(
            'Prepared locally. Confirm the task card to send.',
            'Preparada localmente. Confirma su tarjeta para enviarla.',
          ),
        );
      }
      else
        showMessage(
          text(
            'Choose valid permissions and enter a message.',
            'Elige permisos válidos y escribe un mensaje.',
          ),
        );
    };
    $('ai-new').onclick = () =>
    {
      parentId = null;
      $('job-prompt').value = '';
      $('ai-read').checked = false;
      paintMode();
      paintFiles();
    };
    $('job-pause').onclick = async () =>
      updateJobs(await bridge.jobsAction('pause'));
    paintFiles();
    paintMode();
    renderJobs();
    loadCapabilities().catch(() =>
      showMessage(
        text(
          'Could not detect clients.',
          'No se pudieron detectar los clientes.',
        ),
      ),
    );
  }

  function readForm()
  {
    return {
      workspace: true,
      provider: $('ai-provider').value,
      model: ['codex', 'antigravity'].includes($('ai-provider').value) ? $('ai-model').value : '',
      reasoningEffort: $('ai-provider').value === 'codex' ? $('ai-effort').value : '',
      mode: $('ai-mode').value,
      outputFormat: $('ai-mode').value === 'generate' ? $('ai-format').value : 'text-files',
      title: $('job-title').value || $('job-prompt').value.slice(0, 60),
      prompt: $('job-prompt').value,
      minimum: Number($('job-minimum').value),
      timeoutSeconds: Number($('job-timeout').value),
      maximumDrop: Number($('ai-drop').value),
      requireQuota: $('ai-gate').checked,
      readFiles: $('ai-read').checked,
      allowCreate: $('ai-create').checked,
      allowWeb: $('ai-web').checked,
      allowImages: $('ai-images').checked,
      folder: selection?.folder || '',
      inputFiles: [...document.querySelectorAll('[data-ai-file]:checked')].map(
        (input) => input.value,
      ),
      parentId,
    };
  }

  function paintFiles()
  {
    if (!$('ai-files')) return;
    const checked = sharedPaths;
    $('job-folder-label').textContent =
      selection?.folder ||
      text(
        'No folder shared. Questions need no folder.',
        'Ninguna carpeta compartida. Para preguntar no necesitas una carpeta.',
      );
    $('ai-files').innerHTML =
      selection && $('ai-read').checked ?
      selection.files
      .map(
        (file) =>
        `<label class="check"><input data-ai-file type="checkbox" value="${escape(file.path)}" ${checked.has(file.path) ? 'checked' : ''}>${escape(file.name)} <small>${Math.ceil(file.size / 1024)} KiB</small></label>`,
      )
      .join('') :
      '';
    for (const input of document.querySelectorAll('[data-ai-file]'))
      input.onchange = () =>
      {
        sharedPaths = new Set(
          [...document.querySelectorAll('[data-ai-file]:checked')].map(
            (item) => item.value,
          ),
        );
      };
  }

  function paintMode()
  {
    if (!$('ai-mode')) return;
    for (const button of document.querySelectorAll('[data-ai-mode]'))
      button.setAttribute(
        'aria-pressed',
        String(button.dataset.aiMode === $('ai-mode').value),
      );
    paintModels();
    const tools = capabilities.find(item => item.id === $('ai-provider').value)?.tools ||
    {};
    $('ai-web').disabled = !tools.webSearch;
    $('ai-images').disabled = !tools.imageGeneration || $('ai-mode').value !== 'generate';
    if ($('ai-web').disabled) $('ai-web').checked = false;
    if ($('ai-images').disabled) $('ai-images').checked = false;
    $('ai-tools-note').textContent = tools.webSearch || tools.imageGeneration ?
      text(
        'Only enabled tools are authorized. Image generation may use additional provider quota and save outputs in the official client cache. These tools may need a longer time limit.',
        'Solo se autorizan las herramientas activadas. Generar imágenes puede consumir cuota adicional y guardar salidas en la caché del cliente oficial. Estas herramientas pueden necesitar más tiempo.'
      ) :
      text('This integration does not currently report web or image-generation tools.',
        'Esta integración no anuncia actualmente herramientas web o de generación de imágenes.');
    $('ai-format-label').hidden = $('ai-mode').value !== 'generate';
    $('ai-format-note').hidden = $('ai-format').value !== 'pdf';
    $('ai-create').disabled = $('ai-mode').value !== 'generate';
    if ($('ai-create').disabled) $('ai-create').checked = false;
    $('ai-context').textContent = parentId ?
      text(
        'Follow-up: recent messages from this provider will be included.',
        'Seguimiento: se incluirán mensajes recientes de este proveedor.',
      ) :
      text(
        'Independent task. No previous conversation is shared.',
        'Tarea independiente. No se comparte ninguna conversación anterior.',
      );
  }

  function percent(value)
  {
    return Number(value).toLocaleString(settings.behavior.language,
    {
      maximumFractionDigits: 2,
    });
  }

  function renderJobs()
  {
    if (!$('job-list')) return;
    $('job-status').textContent = state.paused ?
      text(
        'Starts paused. Restart never resumes tasks automatically.',
        'Inicios pausados. Reiniciar nunca reanuda tareas automáticamente.',
      ) :
      text(
        'Authorized task waiting or running.',
        'Tarea autorizada esperando o en curso.',
      );
    const states = {
      queued: text('Ready to authorize', 'Lista para autorizar'),
      waiting: text('Waiting for quota', 'Esperando cuota'),
      running: text('Working', 'Procesando'),
      completed: text('Response received', 'Respuesta recibida'),
      partial: text(
        'Stopped · partial response',
        'Detenida · respuesta parcial',
      ),
      cancelled: text('Cancelled', 'Cancelada'),
      failed: text(
        'Client failed · check official login',
        'Falló el cliente · revisa la sesión oficial',
      ),
      interrupted: text('Interrupted by restart', 'Interrumpida al reiniciar'),
    };
    if ($('ai-activity'))
    {
      const days = Array.from(
      {
        length: 7
      }, (_, index) =>
      {
        const day = new Date();
        day.setHours(0, 0, 0, 0);
        day.setDate(day.getDate() - 6 + index);
        return day;
      });
      $('ai-activity').innerHTML =
        '<small>' +
        text(
          'Activity · tasks prepared in the last 7 days (not token cost)',
          'Actividad · tareas preparadas en los últimos 7 días (no es coste en tokens)',
        ) +
        '</small><div class="ai-calendar">' +
        days
        .map((day) =>
        {
          const count = state.jobs.filter((job) =>
          {
            const created = new Date(job.createdAt);
            return created.toDateString() === day.toDateString();
          }).length;
          return (
            '<div><b>' +
            count +
            '</b><span>' +
            day.toLocaleDateString(settings.behavior.language,
            {
              weekday: 'short',
            }) +
            '</span></div>'
          );
        })
        .join('') +
        '</div>';
    }
    $('job-list').innerHTML =
      state.jobs
      .map((job) =>
      {
        const files =
          job.mode === 'generate' ? proposal(job.result || '') : null;
        const mediaHTML = (job.media?.length ?
            `<details class="ai-image-gallery" data-images="${escape(job.id)}"><summary>${text('Images', 'Imágenes')} (${job.media.length})</summary><div></div></details>` :
            '') +
          (job.mediaWarnings?.length ?
            `<p class="ai-warning">${text('Some images could not be retrieved: ', 'No se pudieron obtener algunas imágenes: ')}${escape(job.mediaWarnings.join('; '))}</p>` :
            '');
        return `<article class="job-card ai-task" data-job="${escape(job.id)}" draggable="${!state.active}"><div class="ai-task-heading"><span class="ai-task-provider">${escape(job.provider || 'codex')}</span><time>${new Date(job.createdAt).toLocaleDateString(settings.behavior.language)}</time><span aria-hidden="true">⠿</span></div><strong>${escape(job.title)}</strong><p class="ai-context">${escape(job.model || text('Client default', 'Predeterminado del cliente'))}${job.reasoningEffort ? ' · ' + escape(effortLabel(job.reasoningEffort)) : ''}</p><p>${escape(job.partial && !job.result?.trim() ? text('Stopped — no response received', 'Detenida — sin respuesta recibida') : states[job.status] || job.status)} · ${job.workspace && !job.requireQuota ? text('No quota gate', 'Sin espera de cuota') : text('Minimum ', 'Mínimo ') + job.minimum + '%'}</p>${job.quotaBefore ? `<p class="ai-context">${text('Observed quota: ', 'Cuota observada: ') + percent(job.quotaBefore.remaining) + '% → ' + (job.quotaAfter ? percent(job.quotaAfter.remaining) + '%' : text('pending', 'pendiente'))}. ${text('Shared account activity; not exact task cost.', 'Actividad de la cuenta compartida; no es el coste exacto de la tarea.')}</p>` : ''}<details><summary>${text('Your message', 'Tu mensaje')}</summary><pre>${escape(job.prompt)}</pre></details>${job.result ? `<div class="ai-answer"><span>${text('Assistant', 'Asistente')}</span><pre>${escape(files ? files.message : job.result)}</pre></div>` : ''}${job.partial ? `<p class="ai-warning">${escape(stopExplanation(job))}</p>` : ''}${files ? files.files.map((file) => `<details class="ai-file-proposal"><summary>${svg('generate')}${escape(file.path)}</summary><pre>${escape(file.content)}</pre></details>`).join('') : ''}${mediaHTML}<div class="actions">${['queued', 'waiting'].includes(job.status) ? `<button data-send="${escape(job.id)}" class="primary">${text('Confirm and send', 'Confirmar y enviar')}</button>` : ''}${['queued', 'waiting', 'running'].includes(job.status) ? `<button data-cancel="${escape(job.id)}">${text('Cancel', 'Cancelar')}</button>` : `<button data-export="${escape(job.id)}" ${!job.result?.trim() ? 'disabled' : ''}>Markdown</button><button data-remove="${escape(job.id)}">${text('Delete local record', 'Eliminar registro local')}</button>`}${job.workspace && job.result ? `<button data-follow="${escape(job.id)}">${text('Follow up', 'Continuar conversación')}</button>` : ''}${job.workspace && job.mode === 'generate' && job.allowCreate && job.result?.trim() && ['completed', 'partial'].includes(job.status) ? `<button data-pdf="${escape(job.id)}">${text('Review and save PDF', 'Revisar y guardar PDF')}</button>` : ''}${['partial', 'failed', 'interrupted'].includes(job.status) ? `<button data-retry="${escape(job.id)}">${text('Prepare again', 'Preparar de nuevo')}</button>` : ''}${files?.files.length && job.allowCreate ? `<button data-create="${escape(job.id)}">${text('Create proposed files…', 'Crear archivos propuestos…')}</button>` : ''}<button data-up="${escape(job.id)}" aria-label="${text('Move up', 'Subir')}">↑</button><button data-down="${escape(job.id)}" aria-label="${text('Move down', 'Bajar')}">↓</button></div></article>`;
      })
      .join('') ||
      `<div class="ai-empty">${svg('ask')}<h3>${text('Your next idea starts here', 'Tu próxima idea empieza aquí')}</h3><p>${text('Try an example, choose a provider and prepare a task.', 'Prueba un ejemplo, elige un proveedor y prepara una tarea.')}</p></div>`;
    for (const gallery of document.querySelectorAll('[data-images]'))
      gallery.ontoggle = async () =>
      {
        if (!gallery.open || gallery.dataset.loaded) return;
        gallery.dataset.loaded = '1';
        const images = await bridge.workspaceAction('media',
        {
          id: gallery.dataset.images
        });
        gallery.querySelector('div').innerHTML = (images || []).map(image =>
          `<figure><img src="${escape(image.data)}" alt="${escape(image.caption)}"><figcaption>${escape(image.caption)}<small>${image.kind === 'web' ? escape(image.source) : text('AI-generated illustration', 'Ilustración generada por IA')}</small></figcaption></figure>`
        ).join('');
      };
    for (const button of document.querySelectorAll('[data-send]'))
      button.onclick = async () =>
      {
        button.disabled = true;
        const job = state.jobs.find((item) => item.id === button.dataset.send);
        const next = await (job.workspace ?
          bridge.workspaceAction('approve',
          {
            id: job.id
          }) :
          bridge.jobsAction('approve',
          {
            id: job.id
          }));
        if (next?.error) showMessage(next.error);
        else updateJobs(next);
      };
    for (const [attribute, action] of [
        ['cancel', 'cancel'],
        ['remove', 'remove'],
        ['export', 'export'],
      ])
      for (const button of document.querySelectorAll(
          '[data-' + attribute + ']',
        ))
        button.onclick = async () =>
        {
          const next = await bridge.jobsAction(action,
          {
            id: button.dataset[attribute],
          });
          if (action === 'export')
            showMessage(
              next?.exported ?
              text('Report saved.', 'Informe guardado.') :
              text('Export cancelled.', 'Exportación cancelada.'),
            );
          else updateJobs(next);
        };
    for (const button of document.querySelectorAll('[data-follow]'))
      button.onclick = () =>
      {
        const job = state.jobs.find(
          (item) => item.id === button.dataset.follow,
        );
        parentId = job.id;
        $('ai-provider').value = job.provider;
        $('ai-mode').value = 'ask';
        $('ai-read').checked = false;
        paintMode();
        paintFiles();
        $('job-prompt').focus();
      };
    for (const button of document.querySelectorAll('[data-pdf]'))
      button.onclick = async () =>
      {
        button.disabled = true;
        try
        {
          const next = await bridge.workspaceAction('pdf',
          {
            id: button.dataset.pdf
          });
          showMessage(next?.error || (next?.exported ? text('PDF saved.', 'PDF guardado.') :
            text('PDF export cancelled.', 'Exportación PDF cancelada.')));
        }
        finally
        {
          button.disabled = false;
        }
      };
    for (const button of document.querySelectorAll('[data-retry]'))
      button.onclick = () =>
      {
        const job = state.jobs.find(item => item.id === button.dataset.retry);
        parentId = null;
        selection = null;
        sharedPaths.clear();
        $('ai-provider').value = job.provider || 'codex';
        selectedModels[job.provider] = job.model || '';
        selectedEfforts[job.model || ''] = job.reasoningEffort || '';
        $('ai-mode').value = job.mode || 'ask';
        $('ai-format').value = job.outputFormat || 'text-files';
        $('job-title').value = job.title;
        $('job-prompt').value = job.prompt;
        $('job-timeout').value = job.timeoutSeconds;
        $('job-minimum').value = job.minimum;
        $('ai-gate').checked = job.requireQuota !== false;
        $('ai-drop').value = job.maximumDrop || 0;
        $('ai-read').checked = false;
        $('ai-create').checked = !!job.allowCreate;
        $('ai-web').checked = !!job.allowWeb;
        $('ai-images').checked = !!job.allowImages;
        paintMode();
        paintFiles();
        updateLimits();
        showMessage(text('Draft restored. Review time and permissions; nothing was sent.',
          'Borrador recuperado. Revisa tiempo y permisos; no se ha enviado nada.'));
        $('job-prompt').focus();
      };
    for (const button of document.querySelectorAll('[data-create]'))
      button.onclick = async () =>
      {
        const next = await bridge.workspaceAction('create',
        {
          id: button.dataset.create,
        });
        showMessage(
          next?.created ?
          text('Created in: ', 'Creado en: ') + next.directory :
          next?.error || text('Creation cancelled.', 'Creación cancelada.'),
        );
      };
    async function move(id, direction)
    {
      const ids = state.jobs.map((job) => job.id),
        index = ids.indexOf(id),
        target = index + direction;
      if (target < 0 || target >= ids.length) return;
      [ids[index], ids[target]] = [ids[target], ids[index]];
      updateJobs(await bridge.workspaceAction('reorder',
      {
        ids
      }));
    }
    for (const button of document.querySelectorAll('[data-up]'))
      button.onclick = () => move(button.dataset.up, -1);
    for (const button of document.querySelectorAll('[data-down]'))
      button.onclick = () => move(button.dataset.down, 1);
    for (const card of document.querySelectorAll('[data-job]'))
    {
      card.ondragstart = () =>
      {
        dragId = card.dataset.job;
      };
      card.ondragover = (event) => event.preventDefault();
      card.ondrop = async (event) =>
      {
        event.preventDefault();
        if (!dragId || dragId === card.dataset.job) return;
        const ids = state.jobs
          .map((job) => job.id)
          .filter((id) => id !== dragId);
        ids.splice(ids.indexOf(card.dataset.job), 0, dragId);
        updateJobs(await bridge.workspaceAction('reorder',
        {
          ids
        }));
      };
    }
  }
  window.QuotaAISpace = {
    mount,
    updateJobs
  };
  bridge.getSettings().then(mount);
  bridge.onSettings(mount);
  bridge.onJobs(updateJobs);
  bridge.jobsAction('state').then(updateJobs);
})();
