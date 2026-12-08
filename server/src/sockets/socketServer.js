import { Server } from 'socket.io';
import { corsOptions } from '../config/cors.js';
import { env } from '../config/env.js';
import { verifyAccessTokenAndUser } from '../middleware/auth.middleware.js';

let ioInstance = null;

function parseCookieHeader(cookieHeader = '') {
  const cookies = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        cookies[key] = decodeURIComponent(val);
      } catch {
        cookies[key] = val;
      }
    }
  }
  return cookies;
}

export function initializeSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: corsOptions,
  });

  io.use(async (socket, next) => {
    try {
      const authToken = socket.handshake.auth?.token;
      const headerAuth = socket.handshake.headers?.authorization;
      const bearerToken =
        typeof headerAuth === 'string' && headerAuth.startsWith('Bearer ')
          ? headerAuth.slice(7).trim()
          : null;
      const cookies = parseCookieHeader(socket.handshake.headers?.cookie || '');
      const cookieToken = cookies[env.COOKIE_NAME];

      const token = authToken || bearerToken || cookieToken;
      if (!token) {
        return next(new Error('UNAUTHENTICATED'));
      }

      const user = await verifyAccessTokenAndUser(token);
      socket.user = {
        id: user._id.toString(),
        role: user.role,
        name: user.name,
      };
      return next();
    } catch {
      return next(new Error('UNAUTHENTICATED'));
    }
  });

  io.on('connection', (socket) => {
    const userRoom = `user:${socket.user.id}`;
    socket.join(userRoom);

    // Explicitly ignore any client attempt to join another room
    socket.on('join', () => {});
  });

  ioInstance = io;
  return io;
}

export function getSocketServer() {
  return ioInstance;
}

export function emitToUser(userId, eventName, payload) {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${String(userId)}`).emit(eventName, payload);
}
