import { EOfficeMemberRole, EOfficeRoomType, OfficeRoom, OfficeRoomAccess, User } from '@prisma/client';
import httpStatus from 'http-status';
import { randomBytes } from 'crypto';
import ApiError from '../../../errors/ApiError';
import prisma from '../../../shared/prisma';

const generateClientLinkToken = (): string => {
  return randomBytes(32).toString('hex');
};

const createRoom = async (
  officeId: string,
  name: string,
  isPublic: boolean = false,
  type: EOfficeRoomType = EOfficeRoomType.CUSTOM,
  requesterId: string,
) => {
  const requester = await prisma.officeMember.findUnique({
    where: { officeId_userId: { officeId, userId: requesterId } },
  });

  if (!requester || (requester.role !== EOfficeMemberRole.OWNER && requester.role !== EOfficeMemberRole.ADMIN)) {
    throw new ApiError(httpStatus.FORBIDDEN, 'Only owner or admin can create rooms');
  }

  const room = await prisma.officeRoom.create({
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
};

const getOfficeRooms = async (officeId: string, userId: string) => {
  const membership = await prisma.officeMember.findUnique({
    where: { officeId_userId: { officeId, userId } },
  });

  if (!membership) {
    throw new ApiError(httpStatus.FORBIDDEN, 'You are not a member of this office');
  }

  const rooms = await prisma.officeRoom.findMany({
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
  const isAdminOrOwner = membership.role === EOfficeMemberRole.OWNER || membership.role === EOfficeMemberRole.ADMIN;

  return rooms.map((room) => ({
    ...room,
    hasAccess: isAdminOrOwner || room.isPublic || room.type === 'GENERAL' || room.accesses.length > 0,
  }));
};

const getRoomById = async (roomId: string, userId: string) => {
  const room = await prisma.officeRoom.findUnique({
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
    throw new ApiError(httpStatus.NOT_FOUND, 'Room not found');
  }

  const membership = await prisma.officeMember.findUnique({
    where: { officeId_userId: { officeId: room.officeId, userId } },
  });

  if (!membership) {
    throw new ApiError(httpStatus.FORBIDDEN, 'You are not a member of this office');
  }

  const isAdminOrOwner = membership.role === EOfficeMemberRole.OWNER || membership.role === EOfficeMemberRole.ADMIN;
  const hasRoomAccess = room.isPublic || room.type === 'GENERAL' || room.accesses.some((a) => a.userId === userId);

  if (!isAdminOrOwner && !hasRoomAccess) {
    throw new ApiError(httpStatus.FORBIDDEN, 'You do not have access to this room');
  }

  // Get active meeting if any
  const activeMeeting = await prisma.meeting.findFirst({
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

  return {
    ...room,
    activeMeeting,
    hasAccess: true,
  };
};

const updateRoom = async (
  roomId: string,
  payload: { name?: string; isPublic?: boolean },
  requesterId: string,
) => {
  const room = await prisma.officeRoom.findUnique({
    where: { id: roomId },
  });

  if (!room) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Room not found');
  }

  const requester = await prisma.officeMember.findUnique({
    where: { officeId_userId: { officeId: room.officeId, userId: requesterId } },
  });

  if (!requester || (requester.role !== EOfficeMemberRole.OWNER && requester.role !== EOfficeMemberRole.ADMIN)) {
    throw new ApiError(httpStatus.FORBIDDEN, 'Only owner or admin can update rooms');
  }

  if (room.type === EOfficeRoomType.GENERAL && payload.name) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'Cannot rename General room');
  }

  const updated = await prisma.officeRoom.update({
    where: { id: roomId },
    data: payload,
    include: {
      _count: { select: { accesses: true } },
    },
  });

  return updated;
};

const deleteRoom = async (roomId: string, requesterId: string) => {
  const room = await prisma.officeRoom.findUnique({
    where: { id: roomId },
  });

  if (!room) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Room not found');
  }

  if (room.type === EOfficeRoomType.GENERAL) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'Cannot delete General room');
  }

  const requester = await prisma.officeMember.findUnique({
    where: { officeId_userId: { officeId: room.officeId, userId: requesterId } },
  });

  if (!requester || (requester.role !== EOfficeMemberRole.OWNER && requester.role !== EOfficeMemberRole.ADMIN)) {
    throw new ApiError(httpStatus.FORBIDDEN, 'Only owner or admin can delete rooms');
  }

  await prisma.officeRoom.delete({ where: { id: roomId } });
};

// Room access management
const grantAccess = async (roomId: string, targetUserId: string, requesterId: string) => {
  const room = await prisma.officeRoom.findUnique({
    where: { id: roomId },
  });

  if (!room) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Room not found');
  }

  const requester = await prisma.officeMember.findUnique({
    where: { officeId_userId: { officeId: room.officeId, userId: requesterId } },
  });

  if (!requester || (requester.role !== EOfficeMemberRole.OWNER && requester.role !== EOfficeMemberRole.ADMIN)) {
    throw new ApiError(httpStatus.FORBIDDEN, 'Only owner or admin can manage room access');
  }

  const targetMembership = await prisma.officeMember.findUnique({
    where: { officeId_userId: { officeId: room.officeId, userId: targetUserId } },
  });

  if (!targetMembership) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'Target user is not a member of this office');
  }

  const existing = await prisma.officeRoomAccess.findUnique({
    where: { roomId_userId: { roomId, userId: targetUserId } },
  });

  if (existing) {
    throw new ApiError(httpStatus.CONFLICT, 'User already has access to this room');
  }

  const access = await prisma.officeRoomAccess.create({
    data: {
      roomId,
      userId: targetUserId,
    },
    include: {
      user: { omit: { password: true } },
    },
  });

  return access;
};

const revokeAccess = async (roomId: string, targetUserId: string, requesterId: string) => {
  const room = await prisma.officeRoom.findUnique({
    where: { id: roomId },
  });

  if (!room) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Room not found');
  }

  const requester = await prisma.officeMember.findUnique({
    where: { officeId_userId: { officeId: room.officeId, userId: requesterId } },
  });

  if (!requester || (requester.role !== EOfficeMemberRole.OWNER && requester.role !== EOfficeMemberRole.ADMIN)) {
    throw new ApiError(httpStatus.FORBIDDEN, 'Only owner or admin can manage room access');
  }

  await prisma.officeRoomAccess.deleteMany({
    where: { roomId, userId: targetUserId },
  });
};

// Client link
const generateClientLink = async (roomId: string, requesterId: string) => {
  const room = await prisma.officeRoom.findUnique({
    where: { id: roomId },
  });

  if (!room) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Room not found');
  }

  const requester = await prisma.officeMember.findUnique({
    where: { officeId_userId: { officeId: room.officeId, userId: requesterId } },
  });

  if (!requester || (requester.role !== EOfficeMemberRole.OWNER && requester.role !== EOfficeMemberRole.ADMIN)) {
    throw new ApiError(httpStatus.FORBIDDEN, 'Only owner or admin can generate client link');
  }

  const token = generateClientLinkToken();
  const updated = await prisma.officeRoom.update({
    where: { id: roomId },
    data: { clientLinkToken: token },
  });

  return { clientLinkToken: updated.clientLinkToken };
};

const removeClientLink = async (roomId: string, requesterId: string) => {
  const room = await prisma.officeRoom.findUnique({
    where: { id: roomId },
  });

  if (!room) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Room not found');
  }

  const requester = await prisma.officeMember.findUnique({
    where: { officeId_userId: { officeId: room.officeId, userId: requesterId } },
  });

  if (!requester || (requester.role !== EOfficeMemberRole.OWNER && requester.role !== EOfficeMemberRole.ADMIN)) {
    throw new ApiError(httpStatus.FORBIDDEN, 'Only owner or admin can remove client link');
  }

  await prisma.officeRoom.update({
    where: { id: roomId },
    data: { clientLinkToken: null },
  });
};

const validateClientLinkAndJoin = async (
  token: string,
  userId: string,
) => {
  const room = await prisma.officeRoom.findUnique({
    where: { clientLinkToken: token },
  });

  if (!room) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Invalid client link');
  }

  // Ensure user is already an office member (since they signed up)
  const membership = await prisma.officeMember.findUnique({
    where: { officeId_userId: { officeId: room.officeId, userId } },
  });

  if (!membership) {
    throw new ApiError(httpStatus.FORBIDDEN, 'You must be an office member to join via client link');
  }

  // Grant access to the room if not already granted
  const existingAccess = await prisma.officeRoomAccess.findUnique({
    where: { roomId_userId: { roomId: room.id, userId } },
  });

  if (!existingAccess) {
    await prisma.officeRoomAccess.create({
      data: {
        roomId: room.id,
        userId,
      },
    });
  }

  return room;
};

export const OfficeRoomService = {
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
