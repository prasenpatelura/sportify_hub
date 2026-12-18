const http = require('http');
const { Server } = require('socket.io');

const app = require('./app');
const { seedIfEmpty } = require('./seed');
const Message = require('./models/Message');
const Game = require('./models/Game');
const { userFromToken } = require('./middleware/auth');

const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST', 'PUT', 'DELETE'] },
});

// ── Socket.io chat ───────────────────────────────────────────────────────────
// Needs a persistent process — this file is for local dev or an always-on host
// (Render/Railway/Fly.io). It is NOT used by the Vercel serverless deployment
// (see api/index.js), which can't hold a websocket open between requests.
io.use(async (socket, next) => {
  const user = await userFromToken(socket.handshake.auth?.token).catch(() => null);
  if (!user) return next(new Error('Please log in again.'));
  socket.userId = user._id;
  next();
});

const isPlayer = async (gameId, userId) => !!(await Game.findById(gameId))?.players.includes(userId);

io.on('connection', (socket) => {
  socket.on('joinRoom', async (roomId) => {
    try {
      if (await isPlayer(roomId, socket.userId)) socket.join(roomId);
    } catch (err) {
      console.error('Socket error:', err);
    }
  });
  socket.on('sendMessage', async (data) => {
    try {
      const body = String(data?.text || '').trim().slice(0, 1000);
      if (!body || !(await isPlayer(data.gameId, socket.userId))) return;
      const msg = await Message.create({ gameId: data.gameId, senderId: socket.userId, text: body });
      io.to(data.gameId).emit('receiveMessage', msg);
    } catch (err) {
      console.error('Socket error:', err);
    }
  });
});
const PORT = process.env.PORT || 5000;

seedIfEmpty()
  .then(() => {
    server.listen(PORT, () =>
      console.log(`Sportify Hub API running → http://localhost:${PORT}`)
    );
  })
  .catch((err) => console.error('Fatal DB error:', err));
