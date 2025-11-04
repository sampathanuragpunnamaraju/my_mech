const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');

// Socket.io initialization and event handlers
module.exports = (server) => {
  const io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:3000',
      methods: ['GET', 'POST'],
      credentials: true
    }
  });

  // Authentication middleware for socket connections
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    
    if (!token) {
      return next(new Error('Authentication error'));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = decoded;
      next();
    } catch (err) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    if (!socket.user) return;
    
    console.log(`User connected: ${socket.user.id} (${socket.user.role})`);

    // Join role-specific rooms as per requirements
    if (socket.user.role === 'admin') {
      socket.join('admin-room');
    } else if (socket.user.role === 'customer') {
      socket.join(`customer-${socket.user.id}`);
    } else if (socket.user.role === 'garage') {
      socket.join(`garage-${socket.user.id}`);
    }

    // Also join general user room
    socket.join(`user:${socket.user.id}`);

    console.log(`User ${socket.user.id} joined rooms for role: ${socket.user.role}`);

    // Handle disconnection
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.user.id}`);
    });

    // Custom events can be added here
    socket.on('join-request-room', (requestId) => {
      socket.join(`request:${requestId}`);
    });

    socket.on('leave-request-room', (requestId) => {
      socket.leave(`request:${requestId}`);
    });

    // Handle dynamic room joining for garage assignment
    socket.on('joinRoom', ({ role, id }) => {
      if (role && id) {
        const roomName = `${role}-${id}`;
        socket.join(roomName);
        console.log(`User ${socket.user.id} joined room: ${roomName}`);
      }
    });
  });

  return io;
};

// Helper functions to emit events (to be used in controllers)
const emitToUser = (io, userId, event, data) => {
  io.to(`user:${userId}`).emit(event, data);
};

const emitToRole = (io, role, event, data) => {
  io.to(role).emit(event, data);
};

const emitToRequest = (io, requestId, event, data) => {
  io.to(`request:${requestId}`).emit(event, data);
};

module.exports.emitToUser = emitToUser;
module.exports.emitToRole = emitToRole;
module.exports.emitToRequest = emitToRequest;
