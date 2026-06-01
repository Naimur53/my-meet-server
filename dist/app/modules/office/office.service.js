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
exports.OfficeService = void 0;
const client_1 = require("@prisma/client");
const http_status_1 = __importDefault(require("http-status"));
const ApiError_1 = __importDefault(require("../../../errors/ApiError"));
const prisma_1 = __importDefault(require("../../../shared/prisma"));
const createOffice = (payload, ownerId) => __awaiter(void 0, void 0, void 0, function* () {
    const office = yield prisma_1.default.office.create({
        data: {
            name: payload.name,
            logoUrl: payload.logoUrl,
            ownerId,
        },
        include: {
            owner: { omit: { password: true } },
            _count: { select: { members: true, rooms: true } },
        },
    });
    // Add owner as member with OWNER role
    yield prisma_1.default.officeMember.create({
        data: {
            officeId: office.id,
            userId: ownerId,
            role: client_1.EOfficeMemberRole.OWNER,
        },
    });
    // Create General public room
    yield prisma_1.default.officeRoom.create({
        data: {
            officeId: office.id,
            name: 'General',
            type: client_1.EOfficeRoomType.GENERAL,
            isPublic: true,
        },
    });
    return office;
});
const getMyOffices = (userId) => __awaiter(void 0, void 0, void 0, function* () {
    const offices = yield prisma_1.default.office.findMany({
        where: {
            members: {
                some: { userId },
            },
        },
        include: {
            owner: { omit: { password: true } },
            _count: { select: { members: true, rooms: true } },
        },
        orderBy: { createdAt: 'desc' },
    });
    return offices;
});
const getOfficeById = (officeId, userId) => __awaiter(void 0, void 0, void 0, function* () {
    const membership = yield prisma_1.default.officeMember.findUnique({
        where: { officeId_userId: { officeId, userId } },
    });
    if (!membership) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'You are not a member of this office');
    }
    const office = yield prisma_1.default.office.findUnique({
        where: { id: officeId },
        include: {
            owner: { omit: { password: true } },
            members: {
                include: {
                    user: { omit: { password: true } },
                },
            },
            rooms: {
                include: {
                    _count: { select: { accesses: true } },
                },
                orderBy: { createdAt: 'asc' },
            },
        },
    });
    if (!office) {
        throw new ApiError_1.default(http_status_1.default.NOT_FOUND, 'Office not found');
    }
    return office;
});
const updateOffice = (officeId, payload, userId) => __awaiter(void 0, void 0, void 0, function* () {
    const membership = yield prisma_1.default.officeMember.findUnique({
        where: { officeId_userId: { officeId, userId } },
    });
    if (!membership || (membership.role !== client_1.EOfficeMemberRole.OWNER && membership.role !== client_1.EOfficeMemberRole.ADMIN)) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'Only owner or admin can update office');
    }
    const office = yield prisma_1.default.office.update({
        where: { id: officeId },
        data: payload,
        include: {
            owner: { omit: { password: true } },
            _count: { select: { members: true, rooms: true } },
        },
    });
    return office;
});
const deleteOffice = (officeId, userId) => __awaiter(void 0, void 0, void 0, function* () {
    const membership = yield prisma_1.default.officeMember.findUnique({
        where: { officeId_userId: { officeId, userId } },
    });
    if (!membership || membership.role !== client_1.EOfficeMemberRole.OWNER) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'Only owner can delete office');
    }
    yield prisma_1.default.office.delete({ where: { id: officeId } });
});
// Members
const getOfficeMembers = (officeId, userId) => __awaiter(void 0, void 0, void 0, function* () {
    const membership = yield prisma_1.default.officeMember.findUnique({
        where: { officeId_userId: { officeId, userId } },
    });
    if (!membership) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'You are not a member of this office');
    }
    const members = yield prisma_1.default.officeMember.findMany({
        where: { officeId },
        include: {
            user: { omit: { password: true } },
        },
    });
    return members;
});
const addMember = (officeId, payload, requesterId) => __awaiter(void 0, void 0, void 0, function* () {
    const requester = yield prisma_1.default.officeMember.findUnique({
        where: { officeId_userId: { officeId, userId: requesterId } },
    });
    if (!requester || (requester.role !== client_1.EOfficeMemberRole.OWNER && requester.role !== client_1.EOfficeMemberRole.ADMIN)) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'Only owner or admin can add members');
    }
    const userToAdd = yield prisma_1.default.user.findUnique({
        where: { email: payload.email },
    });
    if (!userToAdd) {
        throw new ApiError_1.default(http_status_1.default.NOT_FOUND, 'User with this email not found');
    }
    const existing = yield prisma_1.default.officeMember.findUnique({
        where: { officeId_userId: { officeId, userId: userToAdd.id } },
    });
    if (existing) {
        throw new ApiError_1.default(http_status_1.default.CONFLICT, 'User is already a member of this office');
    }
    const member = yield prisma_1.default.officeMember.create({
        data: {
            officeId,
            userId: userToAdd.id,
            role: payload.role || client_1.EOfficeMemberRole.MEMBER,
        },
        include: {
            user: { omit: { password: true } },
        },
    });
    return member;
});
const removeMember = (officeId, targetUserId, requesterId) => __awaiter(void 0, void 0, void 0, function* () {
    const requester = yield prisma_1.default.officeMember.findUnique({
        where: { officeId_userId: { officeId, userId: requesterId } },
    });
    if (!requester || (requester.role !== client_1.EOfficeMemberRole.OWNER && requester.role !== client_1.EOfficeMemberRole.ADMIN)) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'Only owner or admin can remove members');
    }
    const target = yield prisma_1.default.officeMember.findUnique({
        where: { officeId_userId: { officeId, userId: targetUserId } },
    });
    if (!target) {
        throw new ApiError_1.default(http_status_1.default.NOT_FOUND, 'Member not found');
    }
    if (target.role === client_1.EOfficeMemberRole.OWNER) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'Cannot remove office owner');
    }
    // Prevent admin from removing another admin unless owner
    if (target.role === client_1.EOfficeMemberRole.ADMIN && requester.role !== client_1.EOfficeMemberRole.OWNER) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'Only owner can remove admin');
    }
    yield prisma_1.default.officeMember.delete({
        where: { officeId_userId: { officeId, userId: targetUserId } },
    });
    // Also remove any private room accesses for this user
    yield prisma_1.default.officeRoomAccess.deleteMany({
        where: {
            userId: targetUserId,
            room: { officeId },
        },
    });
});
const updateMemberRole = (officeId, targetUserId, payload, requesterId) => __awaiter(void 0, void 0, void 0, function* () {
    const requester = yield prisma_1.default.officeMember.findUnique({
        where: { officeId_userId: { officeId, userId: requesterId } },
    });
    if (!requester || requester.role !== client_1.EOfficeMemberRole.OWNER) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'Only owner can change roles');
    }
    const target = yield prisma_1.default.officeMember.findUnique({
        where: { officeId_userId: { officeId, userId: targetUserId } },
    });
    if (!target) {
        throw new ApiError_1.default(http_status_1.default.NOT_FOUND, 'Member not found');
    }
    if (target.role === client_1.EOfficeMemberRole.OWNER) {
        throw new ApiError_1.default(http_status_1.default.FORBIDDEN, 'Cannot change owner role');
    }
    const updated = yield prisma_1.default.officeMember.update({
        where: { officeId_userId: { officeId, userId: targetUserId } },
        data: { role: payload.role },
        include: { user: { omit: { password: true } } },
    });
    return updated;
});
exports.OfficeService = {
    createOffice,
    getMyOffices,
    getOfficeById,
    updateOffice,
    deleteOffice,
    getOfficeMembers,
    addMember,
    removeMember,
    updateMemberRole,
};
