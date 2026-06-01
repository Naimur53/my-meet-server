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
exports.MeetingService = void 0;
const client_1 = require("@prisma/client");
const http_status_1 = __importDefault(require("http-status"));
const ApiError_1 = __importDefault(require("../../../errors/ApiError"));
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const generateRoomId = () => {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < 10; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
};
const ensureUniqueRoomId = () => __awaiter(void 0, void 0, void 0, function* () {
    let roomId = generateRoomId();
    let existing = yield prisma_1.default.meeting.findUnique({ where: { roomId } });
    while (existing) {
        roomId = generateRoomId();
        existing = yield prisma_1.default.meeting.findUnique({ where: { roomId } });
    }
    return roomId;
});
const hasRoomAccess = (officeRoomId, userId) => __awaiter(void 0, void 0, void 0, function* () {
    const room = yield prisma_1.default.officeRoom.findUnique({
        where: { id: officeRoomId },
    });
    if (!room) {
        throw new ApiError_1.default(http_status_1.default.NOT_FOUND, 'Room not found');
    }
    const membership = yield prisma_1.default.officeMember.findUnique({
        where: { officeId_userId: { officeId: room.officeId, userId } },
    });
    if (!membership) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'You are not a member of this office');
    }
    // General and public rooms are accessible to all members
    if (room.type === client_1.EOfficeRoomType.GENERAL || room.isPublic) {
        return { officeId: room.officeId, canAccess: true, roomName: room.name };
    }
    // Check explicit access
    const access = yield prisma_1.default.officeRoomAccess.findUnique({
        where: { roomId_userId: { roomId: officeRoomId, userId } },
    });
    const isAdminOrOwner = membership.role === client_1.EOfficeMemberRole.OWNER || membership.role === client_1.EOfficeMemberRole.ADMIN;
    return {
        officeId: room.officeId,
        canAccess: isAdminOrOwner || !!access,
        roomName: room.name,
    };
});
const joinMeeting = (payload) => __awaiter(void 0, void 0, void 0, function* () {
    const { canAccess, officeId } = yield hasRoomAccess(payload.officeRoomId, payload.userId);
    if (!canAccess) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'You do not have access to this room');
    }
    // Find active meeting for this room, or create one
    let meeting = yield prisma_1.default.meeting.findFirst({
        where: { officeRoomId: payload.officeRoomId, isActive: true },
        include: {
            createdBy: { omit: { password: true } },
            participants: {
                include: { user: { omit: { password: true } } },
            },
            officeRoom: { select: { id: true, name: true, officeId: true } },
        },
    });
    if (!meeting) {
        const roomId = yield ensureUniqueRoomId();
        meeting = yield prisma_1.default.meeting.create({
            data: {
                roomId,
                officeRoomId: payload.officeRoomId,
                createdById: payload.userId,
                title: 'Meeting',
            },
            include: {
                createdBy: { omit: { password: true } },
                participants: {
                    include: { user: { omit: { password: true } } },
                },
                officeRoom: { select: { id: true, name: true, officeId: true } },
            },
        });
    }
    // Check if user already has an active participant record for this meeting
    const existingParticipant = meeting.participants.find((p) => p.userId === payload.userId && !p.leftAt);
    if (!existingParticipant) {
        yield prisma_1.default.meetingParticipant.create({
            data: {
                meetingId: meeting.id,
                userId: payload.userId,
            },
        });
    }
    // Re-fetch to include the new participant
    const updatedMeeting = yield prisma_1.default.meeting.findUnique({
        where: { id: meeting.id },
        include: {
            createdBy: { omit: { password: true } },
            participants: {
                include: { user: { omit: { password: true } } },
            },
            officeRoom: { select: { id: true, name: true, officeId: true } },
        },
    });
    if (!updatedMeeting) {
        throw new ApiError_1.default(http_status_1.default.NOT_FOUND, 'Meeting not found');
    }
    return updatedMeeting;
});
const leaveMeeting = (meetingId, userId) => __awaiter(void 0, void 0, void 0, function* () {
    const participant = yield prisma_1.default.meetingParticipant.findFirst({
        where: {
            meetingId,
            userId,
            leftAt: null,
        },
    });
    if (!participant)
        return;
    const joinedAt = participant.joinedAt;
    const leftAt = new Date();
    const durationSeconds = Math.floor((leftAt.getTime() - joinedAt.getTime()) / 1000);
    yield prisma_1.default.meetingParticipant.update({
        where: { id: participant.id },
        data: {
            leftAt,
            durationSeconds,
        },
    });
});
const getMeetingByRoomId = (roomId) => __awaiter(void 0, void 0, void 0, function* () {
    const meeting = yield prisma_1.default.meeting.findUnique({
        where: { roomId },
        include: {
            createdBy: { omit: { password: true } },
            participants: {
                include: { user: { omit: { password: true } } },
            },
            officeRoom: { select: { id: true, name: true, officeId: true } },
        },
    });
    if (!meeting) {
        throw new ApiError_1.default(http_status_1.default.NOT_FOUND, 'Meeting not found');
    }
    return meeting;
});
const getMySessions = (userId) => __awaiter(void 0, void 0, void 0, function* () {
    const meetings = yield prisma_1.default.meeting.findMany({
        where: {
            participants: {
                some: { userId },
            },
        },
        include: {
            createdBy: { omit: { password: true } },
            participants: {
                include: { user: { omit: { password: true } } },
            },
            officeRoom: { select: { id: true, name: true, officeId: true } },
        },
        orderBy: { createdAt: 'desc' },
    });
    return meetings;
});
const getRoomHistory = (officeRoomId, userId) => __awaiter(void 0, void 0, void 0, function* () {
    const { canAccess } = yield hasRoomAccess(officeRoomId, userId);
    if (!canAccess) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'You do not have access to this room');
    }
    const meetings = yield prisma_1.default.meeting.findMany({
        where: { officeRoomId },
        include: {
            createdBy: { omit: { password: true } },
            participants: {
                include: { user: { omit: { password: true } } },
            },
            officeRoom: { select: { id: true, name: true, officeId: true } },
        },
        orderBy: { createdAt: 'desc' },
    });
    return meetings;
});
const endMeeting = (meetingId, userId) => __awaiter(void 0, void 0, void 0, function* () {
    const meeting = yield prisma_1.default.meeting.findUnique({
        where: { id: meetingId },
        include: { officeRoom: true },
    });
    if (!meeting) {
        throw new ApiError_1.default(http_status_1.default.NOT_FOUND, 'Meeting not found');
    }
    // Allow creator, office owner, or office admin to end
    let canEnd = meeting.createdById === userId;
    if (!canEnd && meeting.officeRoom) {
        const membership = yield prisma_1.default.officeMember.findUnique({
            where: { officeId_userId: { officeId: meeting.officeRoom.officeId, userId } },
        });
        if (membership && (membership.role === client_1.EOfficeMemberRole.OWNER || membership.role === client_1.EOfficeMemberRole.ADMIN)) {
            canEnd = true;
        }
    }
    if (!canEnd) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'You are not allowed to end this meeting');
    }
    // Mark all active participants as left
    const activeParticipants = yield prisma_1.default.meetingParticipant.findMany({
        where: { meetingId, leftAt: null },
    });
    const now = new Date();
    for (const p of activeParticipants) {
        const durationSeconds = Math.floor((now.getTime() - p.joinedAt.getTime()) / 1000);
        yield prisma_1.default.meetingParticipant.update({
            where: { id: p.id },
            data: { leftAt: now, durationSeconds },
        });
    }
    yield prisma_1.default.meeting.update({
        where: { id: meetingId },
        data: { isActive: false },
    });
});
exports.MeetingService = {
    joinMeeting,
    leaveMeeting,
    getMeetingByRoomId,
    getMySessions,
    getRoomHistory,
    endMeeting,
    hasRoomAccess,
};
