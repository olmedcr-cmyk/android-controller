const socket = io();
let wakeLock = null;
let tabletName = localStorage.getItem('tabletName') || '';

async function requestWakeLock() {
  try {
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLock.addEventListener('release', () => {
      document.getElementById('wake-lock-status').textContent = 'Wake lock liberado';
    });
    document.getElementById('wake-lock-status').textContent = 'Wake lock activo';
    document.getElementById('state-label').textContent = 'Pantalla encendida';
    document.querySelector('.dot').classList.remove('off');
  } catch (e) {
    document.getElementById('wake-lock-status').textContent = `Error: ${e.message}`;
  }
}

async function releaseWakeLock() {
  if (wakeLock) {
    await wakeLock.release();
    wakeLock = null;
  }
  document.getElementById('state-label').textContent = 'Pantalla apagándose...';
  document.querySelector('.dot').classList.add('off');
}

function startSession(name) {
  tabletName = name;
  localStorage.setItem('tabletName', name);
  socket.emit('register', name);
  document.getElementById('setup').style.display = 'none';
  document.getElementById('status').style.display = 'flex';
  document.getElementById('tablet-name-display').textContent = name;
  requestWakeLock();
}

// Si ya tiene nombre guardado, conecta directo
if (tabletName) {
  startSession(tabletName);
}

document.getElementById('register-btn').addEventListener('click', () => {
  const name = document.getElementById('name-input').value.trim();
  if (!name) return;
  startSession(name);
});

socket.on('command', async action => {
  if (action === 'sleep') await releaseWakeLock();
  if (action === 'wake')  await requestWakeLock();
});

socket.on('disconnect', () => {
  document.getElementById('conn-dot').classList.add('off');
});

socket.on('connect', () => {
  document.getElementById('conn-dot').classList.remove('off');
  if (tabletName) socket.emit('register', tabletName);
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && tabletName && !wakeLock) {
    requestWakeLock();
  }
});
