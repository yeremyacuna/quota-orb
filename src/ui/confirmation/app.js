(() =>
{
  'use strict';
  const bridge = window.quotaConfirmation;
  const answer = accepted => bridge.answer(accepted);
  document.getElementById('close').onclick = () => answer(false);
  document.getElementById('cancel').onclick = () => answer(false);
  document.getElementById('confirm').onclick = () => answer(true);
  window.addEventListener('keydown', event =>
  {
    if (event.key === 'Escape') answer(false);
  });
  bridge.load().then(value =>
  {
    if (!value) return;
    const es = value.language === 'es';
    document.documentElement.lang = es ? 'es' : 'en';
    const light = value.appearance?.theme === 'light';
    const custom = value.appearance?.theme === 'custom';
    const colors = {
      background: light ? '#eef2f7' : '#0b1018',
      surface: light ? '#ffffff' : '#111c2b',
      text: light ? '#172132' : '#f8fafc',
      accent: '#34d399'
    };
    for (const key of Object.keys(colors))
    {
      const color = custom && /^#[a-f0-9]{6}$/i.test(value.appearance[key] || '') ? value
        .appearance[key] : colors[key];
      document.documentElement.style.setProperty('--' + key, color);
    }
    document.documentElement.style.colorScheme = light ? 'light' : 'dark';
    document.getElementById('eyebrow').textContent = es ? 'TU CONFIRMACIÓN' :
      'YOUR CONFIRMATION';
    document.getElementById('message').textContent = value.message;
    document.getElementById('detail').textContent = value.detail;
    document.getElementById('cancel').textContent = value.cancel;
    document.getElementById('confirm').textContent = value.confirm;
    document.getElementById('close').setAttribute('aria-label', es ? 'Cerrar' : 'Close');
    document.getElementById('cancel').focus();
  });
})();
