const socket = io();
const container = document.getElementById('tablets-container');
const toastEl = document.getElementById('toast');
let toastTimer;

function showToast(msg) {
  clearTimeout(toastTimer);
  toastEl.textContent = msg;
  toastEl.className = 'toast';
  toastTimer = setTimeout(() => { toastEl.className = 'toast hidden'; }, 2500);
}

function sendCommand(tabletId, action) {
  socket.emit('command', { tabletId, action });
}

function renderTablets(tablets) {
  if (!tablets.length) {
    container.innerHTML = '<p class="empty">Esperando tablets...</p>';
    return;
  }
  container.innerHTML = '';
  tablets.forEach(({ id, name }) => {
    const card = document.createElement('div');
    card.className = 'tablet-card';
    card.innerHTML = `
      <div class="card-header">
        <span class="status-dot connected"></span>
        <h2>${name}</h2>
      </div>
      <div class="card-actions">
        <button class="btn btn-success" data-id="${id}" data-action="wake">Encender</button>
        <button class="btn btn-warning" data-id="${id}" data-action="sleep">Apagar</button>
      </div>
    `;
    container.appendChild(card);
  });
}

container.addEventListener('click', e => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  sendCommand(btn.dataset.id, btn.dataset.action);
  showToast(`${btn.dataset.action === 'sleep' ? 'Apagando' : 'Encendiendo'} pantalla...`);
});

document.getElementById('sleep-all').addEventListener('click', () => {
  socket.emit('command-all', 'sleep');
  showToast('Apagando todas las pantallas...');
});

document.getElementById('wake-all').addEventListener('click', () => {
  socket.emit('command-all', 'wake');
  showToast('Encendiendo todas las pantallas...');
});

socket.on('experience-state', state => {
  const badge = document.getElementById('experience-badge');
  if (state === 'start') {
    badge.textContent = 'Experiencia activa';
    badge.className = 'badge badge-active';
  } else {
    badge.textContent = 'Sin experiencia';
    badge.className = 'badge badge-idle';
  }
});

socket.emit('list');
socket.on('tablets', renderTablets);
