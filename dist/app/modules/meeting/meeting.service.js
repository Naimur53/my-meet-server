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
const createMeeting = (payload) => __awaiter(void 0, void 0, void 0, function* () {
    const roomId = generateRoomId();
    const meeting = yield prisma_1.default.meeting.create({
        data: {
            roomId,
            title: payload.title || 'Untitled Meeting',
            createdById: payload.createdById,
        },
        include: {
            createdBy: true,
            participants: {
                include: {
                    user: true,
                },
            },
        },
    });
    return meeting;
});
const joinMeeting = (payload) => __awaiter(void 0, void 0, void 0, function* () {
    const meeting = yield prisma_1.default.meeting.findUnique({
        where: { roomId: payload.roomId },
        include: {
            createdBy: true,
            participants: {
                include: {
                    user: true,
                },
            },
        },
    });
    if (!meeting) {
        throw new ApiError_1.default(http_status_1.default.NOT_FOUND, 'Meeting not found');
    }
    if (!meeting.isActive) {
        throw new ApiError_1.default(http_status_1.default.BAD_REQUEST, 'Meeting has ended');
    }
    const existingParticipant = meeting.participants.find((p) => p.userId === payload.userId && !p.leftAt);
    if (!existingParticipant) {
        yield prisma_1.default.meetingParticipant.create({
            data: {
                meetingId: meeting.id,
                userId: payload.userId,
            },
        });
    }
    const updatedMeeting = yield prisma_1.default.meeting.findUnique({
        where: { roomId: payload.roomId },
        include: {
            createdBy: true,
            participants: {
                include: {
                    user: true,
                },
            },
        },
    });
    if (!updatedMeeting) {
        throw new ApiError_1.default(http_status_1.default.NOT_FOUND, 'Meeting not found');
    }
    return updatedMeeting;
});
const getMeetingByRoomId = (roomId) => __awaiter(void 0, void 0, void 0, function* () {
    const meeting = yield prisma_1.default.meeting.findUnique({
        where: { roomId },
        include: {
            createdBy: true,
            participants: {
                include: {
                    user: true,
                },
            },
        },
    });
    if (!meeting) {
        throw new ApiError_1.default(http_status_1.default.NOT_FOUND, 'Meeting not found');
    }
    return meeting;
});
const getMyMeetings = (userId) => __awaiter(void 0, void 0, void 0, function* () {
    const meetings = yield prisma_1.default.meeting.findMany({
        where: {
            OR: [
                { createdById: userId },
                {
                    participants: {
                        some: {
                            userId,
                        },
                    },
                },
            ],
        },
        include: {
            createdBy: true,
            participants: {
                include: {
                    user: true,
                },
            },
        },
        orderBy: {
            createdAt: 'desc',
        },
    });
    return meetings;
});
const leaveMeeting = (roomId, userId) => __awaiter(void 0, void 0, void 0, function* () {
    const meeting = yield prisma_1.default.meeting.findUnique({
        where: { roomId },
    });
    if (!meeting)
        return;
    yield prisma_1.default.meetingParticipant.updateMany({
        where: {
            meetingId: meeting.id,
            userId,
            leftAt: null,
        },
        data: {
            leftAt: new Date(),
        },
    });
});
const endMeeting = (roomId, userId) => __awaiter(void 0, void 0, void 0, function* () {
    const meeting = yield prisma_1.default.meeting.findUnique({
        where: { roomId },
    });
    if (!meeting) {
        throw new ApiError_1.default(http_status_1.default.NOT_FOUND, 'Meeting not found');
    }
    if (meeting.createdById !== userId) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'Only the host can end the meeting');
    }
    yield prisma_1.default.meeting.update({
        where: { roomId },
        data: { isActive: false },
    });
});
exports.MeetingService = {
    createMeeting,
    joinMeeting,
    getMeetingByRoomId,
    getMyMeetings,
    leaveMeeting,
    endMeeting,
};
