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
exports.OfficeRoomService = void 0;
const client_1 = require("@prisma/client");
const http_status_1 = __importDefault(require("http-status"));
const crypto_1 = require("crypto");
const ApiError_1 = __importDefault(require("../../../errors/ApiError"));
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const generateClientLinkToken = () => {
    return (0, crypto_1.randomBytes)(32).toString('hex');
};
const createRoom = (officeId_1, name_1, ...args_1) => __awaiter(void 0, [officeId_1, name_1, ...args_1], void 0, function* (officeId, name, isPublic = false, type = client_1.EOfficeRoomType.CUSTOM, requesterId) {
    const requester = yield prisma_1.default.officeMember.findUnique({
        where: { officeId_userId: { officeId, userId: requesterId } },
    });
    if (!requester || (requester.role !== client_1.EOfficeMemberRole.OWNER && requester.role !== client_1.EOfficeMemberRole.ADMIN)) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'Only owner or admin can create rooms');
    }
    const room = yield prisma_1.default.officeRoom.create({
        data: {
            officeId,
            name,
            isPublic,
            type,
        },
        include: {
            office: true,
            _count: { select: { accesses: true } },
        },
    });
    return room;
});
const getOfficeRooms = (officeId, userId) => __awaiter(void 0, void 0, void 0, function* () {
    const membership = yield prisma_1.default.officeMember.findUnique({
        where: { officeId_userId: { officeId, userId } },
    });
    if (!membership) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'You are not a member of this office');
    }
    const rooms = yield prisma_1.default.officeRoom.findMany({
        where: { officeId },
        include: {
            _count: { select: { accesses: true } },
            accesses: {
                where: { userId },
                select: { id: true },
            },
        },
        orderBy: { createdAt: 'asc' },
    });
    // Filter: show public rooms and private rooms the user has access to
    // Admins/owners see all rooms
    const isAdminOrOwner = membership.role === client_1.EOfficeMemberRole.OWNER || membership.role === client_1.EOfficeMemberRole.ADMIN;
    return rooms.map((room) => (Object.assign(Object.assign({}, room), { hasAccess: isAdminOrOwner || room.isPublic || room.type === 'GENERAL' || room.accesses.length > 0 })));
});
const getRoomById = (roomId, userId) => __awaiter(void 0, void 0, void 0, function* () {
    const room = yield prisma_1.default.officeRoom.findUnique({
        where: { id: roomId },
        include: {
            office: true,
            accesses: {
                include: {
                    user: { omit: { password: true } },
                },
            },
        },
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
    const isAdminOrOwner = membership.role === client_1.EOfficeMemberRole.OWNER || membership.role === client_1.EOfficeMemberRole.ADMIN;
    const hasRoomAccess = room.isPublic || room.type === 'GENERAL' || room.accesses.some((a) => a.userId === userId);
    if (!isAdminOrOwner && !hasRoomAccess) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'You do not have access to this room');
    }
    // Get active meeting if any
    const activeMeeting = yield prisma_1.default.meeting.findFirst({
        where: { officeRoomId: roomId, isActive: true },
        include: {
            participants: {
                where: { leftAt: null },
                include: {
                    user: { omit: { password: true } },
                },
            },
        },
    });
    return Object.assign(Object.assign({}, room), { activeMeeting, hasAccess: true });
});
const updateRoom = (roomId, payload, requesterId) => __awaiter(void 0, void 0, void 0, function* () {
    const room = yield prisma_1.default.officeRoom.findUnique({
        where: { id: roomId },
    });
    if (!room) {
        throw new ApiError_1.default(http_status_1.default.NOT_FOUND, 'Room not found');
    }
    const requester = yield prisma_1.default.officeMember.findUnique({
        where: { officeId_userId: { officeId: room.officeId, userId: requesterId } },
    });
    if (!requester || (requester.role !== client_1.EOfficeMemberRole.OWNER && requester.role !== client_1.EOfficeMemberRole.ADMIN)) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'Only owner or admin can update rooms');
    }
    if (room.type === client_1.EOfficeRoomType.GENERAL && payload.name) {
        throw new ApiError_1.default(http_status_1.default.BAD_REQUEST, 'Cannot rename General room');
    }
    const updated = yield prisma_1.default.officeRoom.update({
        where: { id: roomId },
        data: payload,
        include: {
            _count: { select: { accesses: true } },
        },
    });
    return updated;
});
const deleteRoom = (roomId, requesterId) => __awaiter(void 0, void 0, void 0, function* () {
    const room = yield prisma_1.default.officeRoom.findUnique({
        where: { id: roomId },
    });
    if (!room) {
        throw new ApiError_1.default(http_status_1.default.NOT_FOUND, 'Room not found');
    }
    if (room.type === client_1.EOfficeRoomType.GENERAL) {
        throw new ApiError_1.default(http_status_1.default.BAD_REQUEST, 'Cannot delete General room');
    }
    const requester = yield prisma_1.default.officeMember.findUnique({
        where: { officeId_userId: { officeId: room.officeId, userId: requesterId } },
    });
    if (!requester || (requester.role !== client_1.EOfficeMemberRole.OWNER && requester.role !== client_1.EOfficeMemberRole.ADMIN)) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'Only owner or admin can delete rooms');
    }
    yield prisma_1.default.officeRoom.delete({ where: { id: roomId } });
});
// Room access management
const grantAccess = (roomId, targetUserId, requesterId) => __awaiter(void 0, void 0, void 0, function* () {
    const room = yield prisma_1.default.officeRoom.findUnique({
        where: { id: roomId },
    });
    if (!room) {
        throw new ApiError_1.default(http_status_1.default.NOT_FOUND, 'Room not found');
    }
    const requester = yield prisma_1.default.officeMember.findUnique({
        where: { officeId_userId: { officeId: room.officeId, userId: requesterId } },
    });
    if (!requester || (requester.role !== client_1.EOfficeMemberRole.OWNER && requester.role !== client_1.EOfficeMemberRole.ADMIN)) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'Only owner or admin can manage room access');
    }
    const targetMembership = yield prisma_1.default.officeMember.findUnique({
        where: { officeId_userId: { officeId: room.officeId, userId: targetUserId } },
    });
    if (!targetMembership) {
        throw new ApiError_1.default(http_status_1.default.BAD_REQUEST, 'Target user is not a member of this office');
    }
    const existing = yield prisma_1.default.officeRoomAccess.findUnique({
        where: { roomId_userId: { roomId, userId: targetUserId } },
    });
    if (existing) {
        throw new ApiError_1.default(http_status_1.default.CONFLICT, 'User already has access to this room');
    }
    const access = yield prisma_1.default.officeRoomAccess.create({
        data: {
            roomId,
            userId: targetUserId,
        },
        include: {
            user: { omit: { password: true } },
        },
    });
    return access;
});
const revokeAccess = (roomId, targetUserId, requesterId) => __awaiter(void 0, void 0, void 0, function* () {
    const room = yield prisma_1.default.officeRoom.findUnique({
        where: { id: roomId },
    });
    if (!room) {
        throw new ApiError_1.default(http_status_1.default.NOT_FOUND, 'Room not found');
    }
    const requester = yield prisma_1.default.officeMember.findUnique({
        where: { officeId_userId: { officeId: room.officeId, userId: requesterId } },
    });
    if (!requester || (requester.role !== client_1.EOfficeMemberRole.OWNER && requester.role !== client_1.EOfficeMemberRole.ADMIN)) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'Only owner or admin can manage room access');
    }
    yield prisma_1.default.officeRoomAccess.deleteMany({
        where: { roomId, userId: targetUserId },
    });
});
// Client link
const generateClientLink = (roomId, requesterId) => __awaiter(void 0, void 0, void 0, function* () {
    const room = yield prisma_1.default.officeRoom.findUnique({
        where: { id: roomId },
    });
    if (!room) {
        throw new ApiError_1.default(http_status_1.default.NOT_FOUND, 'Room not found');
    }
    const requester = yield prisma_1.default.officeMember.findUnique({
        where: { officeId_userId: { officeId: room.officeId, userId: requesterId } },
    });
    if (!requester || (requester.role !== client_1.EOfficeMemberRole.OWNER && requester.role !== client_1.EOfficeMemberRole.ADMIN)) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'Only owner or admin can generate client link');
    }
    const token = generateClientLinkToken();
    const updated = yield prisma_1.default.officeRoom.update({
        where: { id: roomId },
        data: { clientLinkToken: token },
    });
    return { clientLinkToken: updated.clientLinkToken };
});
const removeClientLink = (roomId, requesterId) => __awaiter(void 0, void 0, void 0, function* () {
    const room = yield prisma_1.default.officeRoom.findUnique({
        where: { id: roomId },
    });
    if (!room) {
        throw new ApiError_1.default(http_status_1.default.NOT_FOUND, 'Room not found');
    }
    const requester = yield prisma_1.default.officeMember.findUnique({
        where: { officeId_userId: { officeId: room.officeId, userId: requesterId } },
    });
    if (!requester || (requester.role !== client_1.EOfficeMemberRole.OWNER && requester.role !== client_1.EOfficeMemberRole.ADMIN)) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'Only owner or admin can remove client link');
    }
    yield prisma_1.default.officeRoom.update({
        where: { id: roomId },
        data: { clientLinkToken: null },
    });
});
const validateClientLinkAndJoin = (token, userId) => __awaiter(void 0, void 0, void 0, function* () {
    const room = yield prisma_1.default.officeRoom.findUnique({
        where: { clientLinkToken: token },
    });
    if (!room) {
        throw new ApiError_1.default(http_status_1.default.NOT_FOUND, 'Invalid client link');
    }
    // Ensure user is already an office member (since they signed up)
    const membership = yield prisma_1.default.officeMember.findUnique({
        where: { officeId_userId: { officeId: room.officeId, userId } },
    });
    if (!membership) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'You must be an office member to join via client link');
    }
    // Grant access to the room if not already granted
    const existingAccess = yield prisma_1.default.officeRoomAccess.findUnique({
        where: { roomId_userId: { roomId: room.id, userId } },
    });
    if (!existingAccess) {
        yield prisma_1.default.officeRoomAccess.create({
            data: {
                roomId: room.id,
                userId,
            },
        });
    }
    return room;
});
exports.OfficeRoomService = {
    createRoom,
    getOfficeRooms,
    getRoomById,
    updateRoom,
    deleteRoom,
    grantAccess,
    revokeAccess,
    generateClientLink,
    removeClientLink,
    validateClientLinkAndJoin,
};
