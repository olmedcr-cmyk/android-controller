const container = document.getElementById('tablets-container');
const toastEl   = document.getElementById('toast');
let toastTimer;

function showToast(msg, type = '') {
  clearTimeout(toastTimer);
  toastEl.textContent = msg;
  toastEl.className = `toast ${type}`;
  toastTimer = setTimeout(() => { toastEl.className = 'toast hidden'; }, 3000);
}

async function api(method, path, body) {
  try {
    const opts = { method };
    if (body) { opts.headers = { 'Content-Type': 'application/json' }; opts.body = JSON.stringify(body); }
    const res = await fetch(path, opts);
    return await res.json();
  } catch {
    return { success: false, message: 'Error de red' };
  }
}

function setStatus(card, state) {
  const dot = card.querySelector('.status-dot');
  dot.className = `status-dot ${state}`;
  const buttons = card.querySelectorAll('button.action');
  buttons.forEach(b => { b.disabled = state !== 'connected'; });
}

async function checkStatus(card, id) {
  setStatus(card, 'checking');
  const data = await api('GET', `/api/status/${id}`);
  setStatus(card, data.connected ? 'connected' : 'disconnected');
}

function makeCard({ id, label, ip, hasApp }) {
  const card = document.createElement('div');
  card.className = 'tablet-card';
  card.dataset.id = id;

  card.innerHTML = `
    <div class="card-header">
      <span class="status-dot checking"></span>
      <h2>${label}</h2>
    </div>
    <p class="tablet-ip">${ip}:5555</p>
    <div class="card-actions">
      <button class="btn btn-primary" data-action="connect">Conectar</button>
      <button class="btn btn-success action" data-action="wake" disabled>Encender</button>
      <button class="btn btn-warning action" data-action="sleep" disabled>Apagar</button>
      ${hasApp ? `<button class="btn btn-purple action" data-action="launch" disabled>Lanzar app</button>` : ''}
    </div>
  `;

  card.addEventListener('click', async e => {
    const btn = e.target.closest('button[data-action]');
    if (!btn || btn.disabled) return;
    const action = btn.dataset.action;

    btn.disabled = true;
    const original = btn.textContent;
    btn.textContent = '...';

    let data;
    if (action === 'connect') {
      data = await api('POST', `/api/connect/${id}`);
      await checkStatus(card, id);
    } else {
      data = await api('POST', `/api/${action}/${id}`);
    }

    btn.textContent = original;
    if (action !== 'connect') btn.disabled = false;

    showToast(data.message || (data.success ? 'OK' : 'Error'), data.success ? 'success' : 'error');
  });

  return card;
}

async function init() {
  const tablets = await api('GET', '/api/tablets');
  if (!tablets || !tablets.length) {
    container.innerHTML = '<p class="loading">No hay tablets configuradas. Edita el archivo .env</p>';
    return;
  }

  container.innerHTML = '';
  const cards = tablets.map(t => {
    const card = makeCard(t);
    container.appendChild(card);
    return { card, id: t.id };
  });

  cards.forEach(({ card, id }) => checkStatus(card, id));

  setInterval(() => {
    cards.forEach(({ card, id }) => checkStatus(card, id));
  }, 10000);
}

document.getElementById('connect-all').addEventListener('click', async e => {
  e.target.disabled = true;
  e.target.textContent = '...';
  await api('POST', '/api/connect-all');
  const cards = document.querySelectorAll('.tablet-card');
  await Promise.all([...cards].map(card => checkStatus(card, card.dataset.id)));
  e.target.disabled = false;
  e.target.textContent = 'Conectar todo';
  showToast('Conexión completada', 'success');
});

init();

document.getElementById('pair-btn').addEventListener('click', async () => {
  const address = document.getElementById('pair-address').value.trim();
  const code    = document.getElementById('pair-code').value.trim();
  const result  = document.getElementById('pair-result');
  const btn     = document.getElementById('pair-btn');

  if (!address || !code) { showToast('Ingresa dirección y código', 'error'); return; }

  btn.disabled = true;
  btn.textContent = 'Vinculando...';
  result.className = 'pair-result hidden';

  const data = await api('POST', '/api/pair', { address, code });

  result.textContent = data.message;
  result.className = `pair-result ${data.success ? 'success' : 'error'}`;
  btn.disabled = false;
  btn.textContent = 'Vincular';

  if (data.success) {
    document.getElementById('pair-address').value = '';
    document.getElementById('pair-code').value = '';
  }
});
