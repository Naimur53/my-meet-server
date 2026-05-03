import { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { jwtHelpers } from '../helpers/jwtHelpers';
import config from '../config';
import { Secret } from 'jsonwebtoken';

interface SocketUser {
  userId: string;
  name: string;
  email: string;
  photoUrl?: string;
}

interface RoomParticipant {
  socketId: string;
  user: SocketUser;
  isCameraOn: boolean;
  isMicOn: boolean;
  isScreenSharing: boolean;
}

const rooms = new Map<string, Map<string, RoomParticipant>>();

export const initializeSocket = (server: HttpServer): SocketIOServer => {
  const io = new SocketIOServer(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  io.use((socket: Socket, next) => {
    try {
      const token = socket.handshake.auth.token as string;
      if (!token) {
        return next(new Error('Authentication error: Token not provided'));
      }
      const decoded = jwtHelpers.verifyToken(token, config.jwt.secret as Secret);
      socket.data.user = decoded as SocketUser;
      next();
    } catch (error) {
      next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    console.log(`User connected: ${socket.id}`);

    socket.on('join-room', ({ roomId, user }: { roomId: string; user: SocketUser }) => {
      socket.join(roomId);

      if (!rooms.has(roomId)) {
        rooms.set(roomId, new Map());
      }

      const room = rooms.get(roomId)!;
      const participant: RoomParticipant = {
        socketId: socket.id,
        user,
        isCameraOn: true,
        isMicOn: true,
        isScreenSharing: false,
      };

      room.set(socket.id, participant);

      // Notify other participants about the new user
      socket.to(roomId).emit('user-joined', {
        socketId: socket.id,
        user,
      });

      // Send list of existing participants to the new user
      const existingParticipants = Array.from(room.values()).filter(
        (p) => p.socketId !== socket.id
      );
      socket.emit('existing-participants', existingParticipants);

      console.log(`User ${user.name} joined room ${roomId}`);
    });

    // WebRTC signaling events
    socket.on('offer', ({ targetId, offer }: { targetId: string; offer: RTCSessionDescriptionInit }) => {
      io.to(targetId).emit('offer', {
        senderId: socket.id,
        offer,
      });
    });

    socket.on('answer', ({ targetId, answer }: { targetId: string; answer: RTCSessionDescriptionInit }) => {
      io.to(targetId).emit('answer', {
        senderId: socket.id,
        answer,
      });
    });

    socket.on('ice-candidate', ({ targetId, candidate }: { targetId: string; candidate: RTCIceCandidateInit }) => {
      io.to(targetId).emit('ice-candidate', {
        senderId: socket.id,
        candidate,
      });
    });

    // Media control events
    socket.on('toggle-camera', ({ roomId, isCameraOn }: { roomId: string; isCameraOn: boolean }) => {
      const room = rooms.get(roomId);
      if (room && room.has(socket.id)) {
        const participant = room.get(socket.id)!;
        participant.isCameraOn = isCameraOn;
        socket.to(roomId).emit('participant-updated', {
          socketId: socket.id,
          isCameraOn,
        });
      }
    });

    socket.on('toggle-mic', ({ roomId, isMicOn }: { roomId: string; isMicOn: boolean }) => {
      const room = rooms.get(roomId);
      if (room && room.has(socket.id)) {
        const participant = room.get(socket.id)!;
        participant.isMicOn = isMicOn;
        socket.to(roomId).emit('participant-updated', {
          socketId: socket.id,
          isMicOn,
        });
      }
    });

    socket.on('start-screen-share', ({ roomId }: { roomId: string }) => {
      const room = rooms.get(roomId);
      if (room && room.has(socket.id)) {
        const participant = room.get(socket.id)!;
        participant.isScreenSharing = true;
        socket.to(roomId).emit('participant-updated', {
          socketId: socket.id,
          isScreenSharing: true,
        });
      }
    });

    socket.on('stop-screen-share', ({ roomId }: { roomId: string }) => {
      const room = rooms.get(roomId);
      if (room && room.has(socket.id)) {
        const participant = room.get(socket.id)!;
        participant.isScreenSharing = false;
        socket.to(roomId).emit('participant-updated', {
          socketId: socket.id,
          isScreenSharing: false,
        });
      }
    });

    // Chat messages
    socket.on('send-message', ({ roomId, message }: { roomId: string; message: { text: string; sender: SocketUser } }) => {
      io.to(roomId).emit('new-message', {
        ...message,
        timestamp: new Date().toISOString(),
      });
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.id}`);

      rooms.forEach((room, roomId) => {
        if (room.has(socket.id)) {
          room.delete(socket.id);
          socket.to(roomId).emit('user-left', { socketId: socket.id });

          if (room.size === 0) {
            rooms.delete(roomId);
          }
        }
      });
    });

    socket.on('leave-room', ({ roomId }: { roomId: string }) => {
      const room = rooms.get(roomId);
      if (room && room.has(socket.id)) {
        room.delete(socket.id);
        socket.leave(roomId);
        socket.to(roomId).emit('user-left', { socketId: socket.id });

        if (room.size === 0) {
          rooms.delete(roomId);
        }
      }
    });
  });

  return io;
};
