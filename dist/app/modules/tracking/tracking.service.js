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
exports.TrackingService = void 0;
const client_1 = require("@prisma/client");
const http_status_1 = __importDefault(require("http-status"));
const ApiError_1 = __importDefault(require("../../../errors/ApiError"));
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const getMyActivity = (userId) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b;
    // Group by office and room with dates
    const activities = yield prisma_1.default.userDailyActivity.findMany({
        where: { userId },
        include: {
            room: { select: { id: true, name: true, officeId: true } },
        },
        orderBy: { date: 'desc' },
    });
    // Aggregate per office
    const officeMap = new Map();
    const roomMap = new Map();
    for (const a of activities) {
        const officeId = a.officeId;
        const roomId = a.roomId;
        if (!officeMap.has(officeId)) {
            officeMap.set(officeId, { officeId, totalSeconds: 0, dates: [] });
        }
        officeMap.get(officeId).totalSeconds += a.totalSeconds;
        officeMap.get(officeId).dates.push({
            date: a.date,
            totalSeconds: a.totalSeconds,
            roomId: a.roomId,
            roomName: (_a = a.room) === null || _a === void 0 ? void 0 : _a.name,
        });
        if (roomId) {
            if (!roomMap.has(roomId)) {
                roomMap.set(roomId, {
                    roomId,
                    roomName: ((_b = a.room) === null || _b === void 0 ? void 0 : _b.name) || '',
                    officeId,
                    totalSeconds: 0,
                    dates: [],
                });
            }
            roomMap.get(roomId).totalSeconds += a.totalSeconds;
            roomMap.get(roomId).dates.push({
                date: a.date,
                totalSeconds: a.totalSeconds,
            });
        }
    }
    return {
        byOffice: Array.from(officeMap.values()),
        byRoom: Array.from(roomMap.values()),
        raw: activities,
    };
});
const getOfficeActivity = (officeId, userId) => __awaiter(void 0, void 0, void 0, function* () {
    const membership = yield prisma_1.default.officeMember.findUnique({
        where: { officeId_userId: { officeId, userId } },
    });
    if (!membership) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'You are not a member of this office');
    }
    const activities = yield prisma_1.default.userDailyActivity.findMany({
        where: { officeId, userId },
        include: {
            room: { select: { id: true, name: true } },
        },
        orderBy: { date: 'desc' },
    });
    const totalSeconds = activities.reduce((sum, a) => sum + a.totalSeconds, 0);
    return {
        totalSeconds,
        activities,
    };
});
const getRoomActivity = (roomId, userId) => __awaiter(void 0, void 0, void 0, function* () {
    const room = yield prisma_1.default.officeRoom.findUnique({
        where: { id: roomId },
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
    const hasRoomAccess = room.isPublic ||
        room.type === 'GENERAL' ||
        (yield prisma_1.default.officeRoomAccess.findUnique({
            where: { roomId_userId: { roomId, userId } },
        }));
    const isAdminOrOwner = membership.role === client_1.EOfficeMemberRole.OWNER || membership.role === client_1.EOfficeMemberRole.ADMIN;
    if (!isAdminOrOwner && !hasRoomAccess) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'You do not have access to this room');
    }
    const activities = yield prisma_1.default.userDailyActivity.findMany({
        where: { roomId, userId },
        orderBy: { date: 'desc' },
    });
    const totalSeconds = activities.reduce((sum, a) => sum + a.totalSeconds, 0);
    return {
        totalSeconds,
        activities,
    };
});
const getOfficeMembersActivity = (officeId, requesterId) => __awaiter(void 0, void 0, void 0, function* () {
    const requester = yield prisma_1.default.officeMember.findUnique({
        where: { officeId_userId: { officeId, userId: requesterId } },
    });
    if (!requester || (requester.role !== client_1.EOfficeMemberRole.OWNER && requester.role !== client_1.EOfficeMemberRole.ADMIN)) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'Only owner or admin can view members activity');
    }
    const members = yield prisma_1.default.officeMember.findMany({
        where: { officeId },
        include: {
            user: {
                omit: { password: true },
                include: {
                    dailyActivities: {
                        where: { officeId },
                        orderBy: { date: 'desc' },
                    },
                },
            },
        },
    });
    return members.map((m) => ({
        userId: m.userId,
        name: m.user.name,
        email: m.user.email,
        photoUrl: m.user.photoUrl,
        role: m.role,
        totalSeconds: m.user.dailyActivities.reduce((sum, a) => sum + a.totalSeconds, 0),
        dailyActivities: m.user.dailyActivities,
    }));
});
exports.TrackingService = {
    getMyActivity,
    getOfficeActivity,
    getRoomActivity,
    getOfficeMembersActivity,
};
