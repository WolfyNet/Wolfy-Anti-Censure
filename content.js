(() => {
  const KEY = 'wa_enabled';

  let enabled = true;
  try { enabled = localStorage.getItem(KEY) !== 'false'; } catch (_) {}

  const push = () =>
    window.dispatchEvent(new CustomEvent('WA_ENABLED', { detail: String(enabled) }));

  const btn = document.createElement('button');
  btn.id = 'wa-toggle';
  btn.type = 'button';
  btn.setAttribute('role', 'switch');

  const knob = document.createElement('span');
  knob.className = 'wa-knob';

  const label = document.createElement('span');
  label.className = 'wa-label';
  label.textContent = 'Activer le traitement des messages';

  btn.append(knob, label);

  const render = () => {
    btn.setAttribute('aria-checked', String(enabled));
    btn.dataset.on = String(enabled);
  };

  btn.addEventListener('click', () => {
    enabled = !enabled;
    try { localStorage.setItem(KEY, String(enabled)); } catch (_) {}
    render();
    push();
  });

  document.body.appendChild(btn);
  render();
  push(); // l'interceptor est déjà chargé (document_start)
})();