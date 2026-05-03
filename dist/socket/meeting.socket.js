"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initializeSocket = void 0;
const socket_io_1 = require("socket.io");
const jwtHelpers_1 = require("../helpers/jwtHelpers");
const config_1 = __importDefault(require("../config"));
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
        socket.on('join-room', ({ roomId, user }) => {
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
            };
            room.set(socket.id, participant);
            // Notify other participants about the new user
            socket.to(roomId).emit('user-joined', {
                socketId: socket.id,
                user,
            });
            // Send list of existing participants to the new user
            const existingParticipants = Array.from(room.values()).filter((p) => p.socketId !== socket.id);
            socket.emit('existing-participants', existingParticipants);
            console.log(`User ${user.name} joined room ${roomId}`);
        });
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
        });
    });
    return io;
};
exports.initializeSocket = initializeSocket;
