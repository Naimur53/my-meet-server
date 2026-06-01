import { EOfficeMemberRole, EOfficeRoomType, Meeting } from '@prisma/client';
import httpStatus from 'http-status';
import ApiError from '../../../errors/ApiError';
import prisma from '../../../shared/prisma';
import { IJoinMeeting, IMeetingResponse } from './meeting.interface';

const generateRoomId = (): string => {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 10; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

const ensureUniqueRoomId = async (): Promise<string> => {
  let roomId = generateRoomId();
  let existing = await prisma.meeting.findUnique({ where: { roomId } });
  while (existing) {
    roomId = generateRoomId();
    existing = await prisma.meeting.findUnique({ where: { roomId } });
  }
  return roomId;
};

const hasRoomAccess = async (
  officeRoomId: string,
  userId: string,
): Promise<{ officeId: string; canAccess: boolean; roomName: string }> => {
  const room = await prisma.officeRoom.findUnique({
    where: { id: officeRoomId },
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

  // General and public rooms are accessible to all members
  if (room.type === EOfficeRoomType.GENERAL || room.isPublic) {
    return { officeId: room.officeId, canAccess: true, roomName: room.name };
  }

  // Check explicit access
  const access = await prisma.officeRoomAccess.findUnique({
    where: { roomId_userId: { roomId: officeRoomId, userId } },
  });

  const isAdminOrOwner =
    membership.role === EOfficeMemberRole.OWNER || membership.role === EOfficeMemberRole.ADMIN;

  return {
    officeId: room.officeId,
    canAccess: isAdminOrOwner || !!access,
    roomName: room.name,
  };
};

const joinMeeting = async (payload: IJoinMeeting): Promise<IMeetingResponse> => {
  const { canAccess, officeId } = await hasRoomAccess(payload.officeRoomId, payload.userId);

  if (!canAccess) {
    throw new ApiError(httpStatus.FORBIDDEN, 'You do not have access to this room');
  }

  // Find active meeting for this room, or create one
  let meeting = await prisma.meeting.findFirst({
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
    const roomId = await ensureUniqueRoomId();
    meeting = await prisma.meeting.create({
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
  const existingParticipant = meeting.participants.find(
    (p) => p.userId === payload.userId && !p.leftAt,
  );

  if (!existingParticipant) {
    await prisma.meetingParticipant.create({
      data: {
        meetingId: meeting.id,
        userId: payload.userId,
      },
    });
  }

  // Re-fetch to include the new participant
  const updatedMeeting = await prisma.meeting.findUnique({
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
    throw new ApiError(httpStatus.NOT_FOUND, 'Meeting not found');
  }

  return updatedMeeting;
};

const leaveMeeting = async (meetingId: string, userId: string): Promise<void> => {
  const participant = await prisma.meetingParticipant.findFirst({
    where: {
      meetingId,
      userId,
      leftAt: null,
    },
  });

  if (!participant) return;

  const joinedAt = participant.joinedAt;
  const leftAt = new Date();
  const durationSeconds = Math.floor((leftAt.getTime() - joinedAt.getTime()) / 1000);

  await prisma.meetingParticipant.update({
    where: { id: participant.id },
    data: {
      leftAt,
      durationSeconds,
    },
  });
};

const getMeetingByRoomId = async (roomId: string): Promise<IMeetingResponse> => {
  const meeting = await prisma.meeting.findUnique({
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
    throw new ApiError(httpStatus.NOT_FOUND, 'Meeting not found');
  }

  return meeting;
};

const getMySessions = async (userId: string): Promise<IMeetingResponse[]> => {
  const meetings = await prisma.meeting.findMany({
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
};

const getRoomHistory = async (
  officeRoomId: string,
  userId: string,
): Promise<IMeetingResponse[]> => {
  const { canAccess } = await hasRoomAccess(officeRoomId, userId);

  if (!canAccess) {
    throw new ApiError(httpStatus.FORBIDDEN, 'You do not have access to this room');
  }

  const meetings = await prisma.meeting.findMany({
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
};

const endMeeting = async (meetingId: string, userId: string): Promise<void> => {
  const meeting = await prisma.meeting.findUnique({
    where: { id: meetingId },
    include: { officeRoom: true },
  });

  if (!meeting) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Meeting not found');
  }

  // Allow creator, office owner, or office admin to end
  let canEnd = meeting.createdById === userId;

  if (!canEnd && meeting.officeRoom) {
    const membership = await prisma.officeMember.findUnique({
      where: { officeId_userId: { officeId: meeting.officeRoom.officeId, userId } },
    });
    if (membership && (membership.role === EOfficeMemberRole.OWNER || membership.role === EOfficeMemberRole.ADMIN)) {
      canEnd = true;
    }
  }

  if (!canEnd) {
    throw new ApiError(httpStatus.FORBIDDEN, 'You are not allowed to end this meeting');
  }

  // Mark all active participants as left
  const activeParticipants = await prisma.meetingParticipant.findMany({
    where: { meetingId, leftAt: null },
  });

  const now = new Date();
  for (const p of activeParticipants) {
    const durationSeconds = Math.floor((now.getTime() - p.joinedAt.getTime()) / 1000);
    await prisma.meetingParticipant.update({
      where: { id: p.id },
      data: { leftAt: now, durationSeconds },
    });
  }

  await prisma.meeting.update({
    where: { id: meetingId },
    data: { isActive: false },
  });
};

export const MeetingService = {
  joinMeeting,
  leaveMeeting,
  getMeetingByRoomId,
  getMySessions,
  getRoomHistory,
  endMeeting,
  hasRoomAccess,
};
