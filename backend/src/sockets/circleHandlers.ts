import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { isMember } from '../models/circles';

interface SocketUser {
  id: string;
  email: string;
  username: string;
}

export function registerCircleHandlers(io: Server): void {
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Authentication error'));
    }
    try {
      const user = jwt.verify(token, process.env.JWT_SECRET!) as SocketUser;
      (socket as any).user = user;
      next();
    } catch {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const user = (socket as any).user as SocketUser;
    console.log(`Socket connected: ${user.username} (${socket.id})`);

    // Join personal room for DMs
    socket.join(`user:${user.id}`);

    // Join a circle room
    socket.on('join_circle', async (circleId: string) => {
      try {
        const member = await isMember(circleId, user.id);
        if (!member) {
          socket.emit('error', { message: 'Not a member of this circle' });
          return;
        }
        socket.join(`circle:${circleId}`);
        socket.emit('joined_circle', { circleId });
        console.log(`${user.username} joined circle:${circleId}`);
      } catch (err) {
        console.error('join_circle error:', err);
      }
    });

    // Leave a circle room
    socket.on('leave_circle', (circleId: string) => {
      socket.leave(`circle:${circleId}`);
      socket.emit('left_circle', { circleId });
    });

    // Typing indicator for chat (future feature)
    socket.on('typing', ({ circleId, slotId }: { circleId: string; slotId: string }) => {
      socket.to(`circle:${circleId}`).emit('user_typing', {
        userId: user.id,
        username: user.username,
        slotId,
      });
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${user.username}`);
    });
  });
}
