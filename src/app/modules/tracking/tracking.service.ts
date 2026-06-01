import { EOfficeMemberRole } from '@prisma/client';
import httpStatus from 'http-status';
import ApiError from '../../../errors/ApiError';
import prisma from '../../../shared/prisma';

const getMyActivity = async (userId: string) => {
  // Group by office and room with dates
  const activities = await prisma.userDailyActivity.findMany({
    where: { userId },
    include: {
      room: { select: { id: true, name: true, officeId: true } },
    },
    orderBy: { date: 'desc' },
  });

  // Aggregate per office
  const officeMap = new Map<string, { officeId: string; totalSeconds: number; dates: any[] }>();
  const roomMap = new Map<string, { roomId: string; roomName: string; officeId: string; totalSeconds: number; dates: any[] }>();

  for (const a of activities) {
    const officeId = a.officeId;
    const roomId = a.roomId;

    if (!officeMap.has(officeId)) {
      officeMap.set(officeId, { officeId, totalSeconds: 0, dates: [] });
    }
    officeMap.get(officeId)!.totalSeconds += a.totalSeconds;
    officeMap.get(officeId)!.dates.push({
      date: a.date,
      totalSeconds: a.totalSeconds,
      roomId: a.roomId,
      roomName: a.room?.name,
    });

    if (roomId) {
      if (!roomMap.has(roomId)) {
        roomMap.set(roomId, {
          roomId,
          roomName: a.room?.name || '',
          officeId,
          totalSeconds: 0,
          dates: [],
        });
      }
      roomMap.get(roomId)!.totalSeconds += a.totalSeconds;
      roomMap.get(roomId)!.dates.push({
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
};

const getOfficeActivity = async (officeId: string, userId: string) => {
  const membership = await prisma.officeMember.findUnique({
    where: { officeId_userId: { officeId, userId } },
  });

  if (!membership) {
    throw new ApiError(httpStatus.FORBIDDEN, 'You are not a member of this office');
  }

  const activities = await prisma.userDailyActivity.findMany({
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
};

const getRoomActivity = async (roomId: string, userId: string) => {
  const room = await prisma.officeRoom.findUnique({
    where: { id: roomId },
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

  const hasRoomAccess =
    room.isPublic ||
    room.type === 'GENERAL' ||
    (await prisma.officeRoomAccess.findUnique({
      where: { roomId_userId: { roomId, userId } },
    }));

  const isAdminOrOwner =
    membership.role === EOfficeMemberRole.OWNER || membership.role === EOfficeMemberRole.ADMIN;

  if (!isAdminOrOwner && !hasRoomAccess) {
    throw new ApiError(httpStatus.FORBIDDEN, 'You do not have access to this room');
  }

  const activities = await prisma.userDailyActivity.findMany({
    where: { roomId, userId },
    orderBy: { date: 'desc' },
  });

  const totalSeconds = activities.reduce((sum, a) => sum + a.totalSeconds, 0);

  return {
    totalSeconds,
    activities,
  };
};

const getOfficeMembersActivity = async (officeId: string, requesterId: string) => {
  const requester = await prisma.officeMember.findUnique({
    where: { officeId_userId: { officeId, userId: requesterId } },
  });

  if (!requester || (requester.role !== EOfficeMemberRole.OWNER && requester.role !== EOfficeMemberRole.ADMIN)) {
    throw new ApiError(httpStatus.FORBIDDEN, 'Only owner or admin can view members activity');
  }

  const members = await prisma.officeMember.findMany({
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
};

export const TrackingService = {
  getMyActivity,
  getOfficeActivity,
  getRoomActivity,
  getOfficeMembersActivity,
};
