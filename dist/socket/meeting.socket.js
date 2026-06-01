"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initializeSocket = void 0;
const socket_io_1 = require("socket.io");
const jwtHelpers_1 = require("../helpers/jwtHelpers");
const config_1 = __importDefault(require("../config"));
const prisma_1 = __importDefault(require("../shared/prisma"));
const client_1 = require("@prisma/client");
const rooms = new Map();
const initializeSocket = (server) => {
    const io = new socket_io_1.Server(server, {
        cors: {
            origin: '*',
            methods: ['GET', 'POST'],
        },
    });
    io.use((socket, next) => {
        try {
            const token = socket.handshake.auth.token;
            if (!token) {
                return next(new Error('Authentication error: Token not provided'));
            }
            const decoded = jwtHelpers_1.jwtHelpers.verifyToken(token, config_1.default.jwt.secret);
            socket.data.user = decoded;
            next();
        }
        catch (error) {
            next(new Error('Authentication error: Invalid token'));
        }
    });
    io.on('connection', (socket) => {
        console.log(`User connected: ${socket.id}`);
        socket.on('join-room', (_a) => __awaiter(void 0, [_a], void 0, function* ({ roomId, user }) {
            try {
                // Find the meeting by its unique roomId (session code)
                const meeting = yield prisma_1.default.meeting.findUnique({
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
                    const membership = yield prisma_1.default.officeMember.findUnique({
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
                    const isAdminOrOwner = membership.role === client_1.EOfficeMemberRole.OWNER ||
                        membership.role === client_1.EOfficeMemberRole.ADMIN;
                    const room = meeting.officeRoom;
                    const isPublic = room.type === client_1.EOfficeRoomType.GENERAL || room.isPublic;
                    if (!isPublic && !isAdminOrOwner) {
                        const access = yield prisma_1.default.officeRoomAccess.findUnique({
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
                const room = rooms.get(roomId);
                const participant = {
                    socketId: socket.id,
                    user,
                    isCameraOn: true,
                    isMicOn: true,
                    isScreenSharing: false,
                    meetingId: meeting.id,
                };
                room.set(socket.id, participant);
                // Upsert MeetingParticipant record for tracking
                const existingParticipant = yield prisma_1.default.meetingParticipant.findFirst({
                    where: {
                        meetingId: meeting.id,
                        userId: user.userId,
                        leftAt: null,
                    },
                });
                if (!existingParticipant) {
                    yield prisma_1.default.meetingParticipant.create({
                        data: {
                            meetingId: meeting.id,
                            userId: user.userId,
                            joinedAt: new Date(),
                        },
                    });
                }
                else {
                    // Update joinedAt to now since they reconnected
                    yield prisma_1.default.meetingParticipant.update({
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
                const existingParticipants = Array.from(room.values()).filter((p) => p.socketId !== socket.id);
                socket.emit('existing-participants', existingParticipants);
                console.log(`User ${user.name} joined room ${roomId}`);
            }
            catch (error) {
                console.error('Error in join-room:', error);
                socket.emit('join-error', { message: 'Failed to join room' });
            }
        }));
        // WebRTC signaling events
        socket.on('offer', ({ targetId, offer }) => {
            io.to(targetId).emit('offer', {
                senderId: socket.id,
                offer,
            });
        });
        socket.on('answer', ({ targetId, answer }) => {
            io.to(targetId).emit('answer', {
                senderId: socket.id,
                answer,
            });
        });
        socket.on('ice-candidate', ({ targetId, candidate }) => {
            io.to(targetId).emit('ice-candidate', {
                senderId: socket.id,
                candidate,
            });
        });
        // Media control events
        socket.on('toggle-camera', ({ roomId, isCameraOn }) => {
            const room = rooms.get(roomId);
            if (room && room.has(socket.id)) {
                const participant = room.get(socket.id);
                participant.isCameraOn = isCameraOn;
                socket.to(roomId).emit('participant-updated', {
                    socketId: socket.id,
                    isCameraOn,
                });
            }
        });
        socket.on('toggle-mic', ({ roomId, isMicOn }) => {
            const room = rooms.get(roomId);
            if (room && room.has(socket.id)) {
                const participant = room.get(socket.id);
                participant.isMicOn = isMicOn;
                socket.to(roomId).emit('participant-updated', {
                    socketId: socket.id,
                    isMicOn,
                });
            }
        });
        socket.on('start-screen-share', ({ roomId }) => {
            const room = rooms.get(roomId);
            if (room && room.has(socket.id)) {
                const participant = room.get(socket.id);
                participant.isScreenSharing = true;
                socket.to(roomId).emit('participant-updated', {
                    socketId: socket.id,
                    isScreenSharing: true,
                });
            }
        });
        socket.on('stop-screen-share', ({ roomId }) => {
            const room = rooms.get(roomId);
            if (room && room.has(socket.id)) {
                const participant = room.get(socket.id);
                participant.isScreenSharing = false;
                socket.to(roomId).emit('participant-updated', {
                    socketId: socket.id,
                    isScreenSharing: false,
                });
            }
        });
        // Chat messages
        socket.on('send-message', ({ roomId, message }) => {
            io.to(roomId).emit('new-message', Object.assign(Object.assign({}, message), { timestamp: new Date().toISOString() }));
        });
        // Handle disconnection
        socket.on('disconnect', () => {
            console.log(`User disconnected: ${socket.id}`);
            handleLeave(socket);
        });
        socket.on('leave-room', ({ roomId }) => {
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
    function handleLeave(socket, specificRoomId) {
        return __awaiter(this, void 0, void 0, function* () {
            const socketUser = socket.data.user;
            if (!socketUser)
                return;
            const roomIdsToCheck = specificRoomId ? [specificRoomId] : Array.from(rooms.keys());
            for (const roomId of roomIdsToCheck) {
                const room = rooms.get(roomId);
                if (!room)
                    continue;
                const participant = room.get(socket.id);
                if (!participant || !participant.meetingId)
                    continue;
                const meetingId = participant.meetingId;
                const userId = socketUser.userId;
                try {
                    // Find active participant record and mark as left
                    const activeParticipant = yield prisma_1.default.meetingParticipant.findFirst({
                        where: {
                            meetingId,
                            userId,
                            leftAt: null,
                        },
                    });
                    if (activeParticipant) {
                        const leftAt = new Date();
                        const durationSeconds = Math.floor((leftAt.getTime() - activeParticipant.joinedAt.getTime()) / 1000);
                        yield prisma_1.default.meetingParticipant.update({
                            where: { id: activeParticipant.id },
                            data: {
                                leftAt,
                                durationSeconds,
                            },
                        });
                        // Update daily activity
                        const meeting = yield prisma_1.default.meeting.findUnique({
                            where: { id: meetingId },
                            include: { officeRoom: true },
                        });
                        if (meeting === null || meeting === void 0 ? void 0 : meeting.officeRoom) {
                            const today = new Date();
                            today.setHours(0, 0, 0, 0);
                            yield prisma_1.default.userDailyActivity.upsert({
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
                            yield prisma_1.default.userDailyActivity.upsert({
                                where: {
                                    userId_officeId_roomId_date: {
                                        userId,
                                        officeId: meeting.officeRoom.officeId,
                                        roomId: null,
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
                                    roomId: null,
                                    date: today,
                                    totalSeconds: durationSeconds,
                                },
                            });
                        }
                    }
                    // Check if any active participants remain in this meeting
                    const remainingActive = yield prisma_1.default.meetingParticipant.count({
                        where: {
                            meetingId,
                            leftAt: null,
                        },
                    });
                    if (remainingActive === 0) {
                        yield prisma_1.default.meeting.update({
                            where: { id: meetingId },
                            data: { isActive: false },
                        });
                    }
                }
                catch (error) {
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
        });
    }
    return io;
};
exports.initializeSocket = initializeSocket;
