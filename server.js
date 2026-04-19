const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

const PORT = process.env.PORT || 3000;

// tablets conectadas: id -> { id, name, socketId, connectedAt }
const tablets = new Map();

app.use(express.static(path.join(__dirname, 'public')));

io.on('connection', socket => {
  // tablet se registra
  socket.on('register', name => {
    const tablet = { id: socket.id, name: name || `Tablet ${tablets.size + 1}`, socketId: socket.id, connectedAt: Date.now() };
    tablets.set(socket.id, tablet);
    console.log(`Tablet conectada: ${tablet.name}`);
    io.emit('tablets', getTabletList());
  });

  // admin pide lista
  socket.on('list', () => {
    socket.emit('tablets', getTabletList());
  });

  // admin envía comando a una tablet
  socket.on('command', ({ tabletId, action }) => {
    io.to(tabletId).emit('command', action);
    console.log(`Comando "${action}" → ${tablets.get(tabletId)?.name}`);
  });

  // admin envía comando a todas
  socket.on('command-all', action => {
    tablets.forEach(t => io.to(t.socketId).emit('command', action));
    console.log(`Comando "${action}" → todas las tablets`);
  });

  // app de experiencia avisa inicio/fin
  socket.on('experience', state => {
    const action = state === 'start' ? 'wake' : 'sleep';
    tablets.forEach(t => io.to(t.socketId).emit('command', action));
    io.emit('experience-state', state);
    console.log(`Experiencia "${state}" → ${action} todas las tablets`);
  });

  socket.on('disconnect', () => {
    const tablet = tablets.get(socket.id);
    if (tablet) {
      console.log(`Tablet desconectada: ${tablet.name}`);
      tablets.delete(socket.id);
      io.emit('tablets', getTabletList());
    }
  });
});

function getTabletList() {
  return [...tablets.values()].map(({ id, name, connectedAt }) => ({ id, name, connectedAt }));
}

server.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
