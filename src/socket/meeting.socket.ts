import { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { jwtHelpers } from '../helpers/jwtHelpers';
import config from '../config';
import { Secret } from 'jsonwebtoken';
import prisma from '../shared/prisma';
import { EOfficeMemberRole, EOfficeRoomType } from '@prisma/client';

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
  meetingId?: string;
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

    socket.on('join-room', async ({ roomId, user }: { roomId: string; user: SocketUser }) => {
      try {
        // Find the meeting by its unique roomId (session code)
        const meeting = await prisma.meeting.findUnique({
          where: { roomId },
          include: { officeRoom: true },
        });

        if (!meeting) {
          socket.emit('join-error', { message: 'Meeting not found' });
          return;
        }

        if (!meeting.isActive) {
          socket.emit('join-error', { message: 'Meeting has ended' });
          return;
        }

        // Validate access to the office room
        if (meeting.officeRoom) {
          const membership = await prisma.officeMember.findUnique({
            where: {
              officeId_userId: {
                officeId: meeting.officeRoom.officeId,
                userId: user.userId,
              },
            },
          });

          if (!membership) {
            socket.emit('join-error', { message: 'You are not a member of this office' });
            return;
          }

          const isAdminOrOwner =
            membership.role === EOfficeMemberRole.OWNER ||
            membership.role === EOfficeMemberRole.ADMIN;

          const room = meeting.officeRoom;
          const isPublic = room.type === EOfficeRoomType.GENERAL || room.isPublic;

          if (!isPublic && !isAdminOrOwner) {
            const access = await prisma.officeRoomAccess.findUnique({
              where: {
                roomId_userId: {
                  roomId: room.id,
                  userId: user.userId,
                },
              },
            });

            if (!access) {
              socket.emit('join-error', { message: 'You do not have access to this room' });
              return;
            }
          }
        }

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
          meetingId: meeting.id,
        };

        room.set(socket.id, participant);

        // Upsert MeetingParticipant record for tracking
        const existingParticipant = await prisma.meetingParticipant.findFirst({
          where: {
            meetingId: meeting.id,
            userId: user.userId,
            leftAt: null,
          },
        });

        if (!existingParticipant) {
          await prisma.meetingParticipant.create({
            data: {
              meetingId: meeting.id,
              userId: user.userId,
              joinedAt: new Date(),
            },
          });
        } else {
          // Update joinedAt to now since they reconnected
          await prisma.meetingParticipant.update({
            where: { id: existingParticipant.id },
            data: { joinedAt: new Date() },
          });
        }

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
      } catch (error) {
        console.error('Error in join-room:', error);
        socket.emit('join-error', { message: 'Failed to join room' });
      }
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
      handleLeave(socket);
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
      handleLeave(socket, roomId);
    });
  });

  async function handleLeave(socket: Socket, specificRoomId?: string) {
    const socketUser = socket.data.user as SocketUser;
    if (!socketUser) return;

    const roomIdsToCheck = specificRoomId ? [specificRoomId] : Array.from(rooms.keys());

    for (const roomId of roomIdsToCheck) {
      const room = rooms.get(roomId);
      if (!room) continue;
      const participant = room.get(socket.id);
      if (!participant || !participant.meetingId) continue;

      const meetingId = participant.meetingId;
      const userId = socketUser.userId;

      try {
        // Find active participant record and mark as left
        const activeParticipant = await prisma.meetingParticipant.findFirst({
          where: {
            meetingId,
            userId,
            leftAt: null,
          },
        });

        if (activeParticipant) {
          const leftAt = new Date();
          const durationSeconds = Math.floor(
            (leftAt.getTime() - activeParticipant.joinedAt.getTime()) / 1000
          );

          await prisma.meetingParticipant.update({
            where: { id: activeParticipant.id },
            data: {
              leftAt,
              durationSeconds,
            },
          });

          // Update daily activity
          const meeting = await prisma.meeting.findUnique({
            where: { id: meetingId },
            include: { officeRoom: true },
          });

          if (meeting?.officeRoom) {
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            await prisma.userDailyActivity.upsert({
              where: {
                userId_officeId_roomId_date: {
                  userId,
                  officeId: meeting.officeRoom.officeId,
                  roomId: meeting.officeRoom.id,
                  date: today,
                },
              },
              update: {
                totalSeconds: {
                  increment: durationSeconds,
                },
              },
              create: {
                userId,
                officeId: meeting.officeRoom.officeId,
                roomId: meeting.officeRoom.id,
                date: today,
                totalSeconds: durationSeconds,
              },
            });

            // Also update office-level total (roomId = null)
            await prisma.userDailyActivity.upsert({
              where: {
                userId_officeId_roomId_date: {
                  userId,
                  officeId: meeting.officeRoom.officeId,
                  roomId: null as any,
                  date: today,
                },
              },
              update: {
                totalSeconds: {
                  increment: durationSeconds,
                },
              },
              create: {
                userId,
                officeId: meeting.officeRoom.officeId,
                roomId: null as any,
                date: today,
                totalSeconds: durationSeconds,
              },
            });
          }
        }

        // Check if any active participants remain in this meeting
        const remainingActive = await prisma.meetingParticipant.count({
          where: {
            meetingId,
            leftAt: null,
          },
        });

        if (remainingActive === 0) {
          await prisma.meeting.update({
            where: { id: meetingId },
            data: { isActive: false },
          });
        }
      } catch (error) {
        console.error('Error handling leave/disconnect:', error);
      }

      // Clean up in-memory state
      if (room.has(socket.id)) {
        room.delete(socket.id);
        socket.to(roomId).emit('user-left', { socketId: socket.id });
        if (room.size === 0) {
          rooms.delete(roomId);
        }
      }
    }
  }

  return io;
};
