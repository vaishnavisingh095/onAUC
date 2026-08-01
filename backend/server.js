const http = require('http');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { Server } = require('socket.io');

dotenv.config();

const authRoutes = require('./routes/auth');
const itemRoutes = require('./routes/items');
const createBidsRouter = require('./routes/bids');
const { checkExpiredAuctions } = require('./jobs/expireAuctions');

const app = express();
const server = http.createServer(app);
const clientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:3000';

const io = new Server(server, {
  cors: {
    origin: clientOrigin,
    methods: ['GET', 'POST'],
  },
});

io.on('connection', (socket) => {
  socket.on('join_item', (itemId) => {
    if (itemId) socket.join(`item:${itemId}`);
  });
  socket.on('leave_item', (itemId) => {
    if (itemId) socket.leave(`item:${itemId}`);
  });
});

app.use(cors({ origin: clientOrigin }));
app.use(express.json());

app.get('/', (req, res) => {
  return res.status(200).json({ message: 'Server up and running' });
});

app.use('/api', authRoutes);
app.use('/api', itemRoutes);
app.use('/api', createBidsRouter(io));

const PORT = process.env.PORT || 3001;

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
  setInterval(checkExpiredAuctions, 60000);
}

module.exports = { app, server, io };
