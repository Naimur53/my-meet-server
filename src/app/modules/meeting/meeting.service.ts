import httpStatus from 'http-status';
import ApiError from '../../../errors/ApiError';
import prisma from '../../../shared/prisma';
import { ICreateMeeting, IJoinMeeting, IMeetingResponse } from './meeting.interface';

const generateRoomId = (): string => {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 10; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

const createMeeting = async (payload: ICreateMeeting): Promise<IMeetingResponse> => {
  const roomId = generateRoomId();
  const meeting = await prisma.meeting.create({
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
};

const joinMeeting = async (payload: IJoinMeeting): Promise<IMeetingResponse> => {
  const meeting = await prisma.meeting.findUnique({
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
    throw new ApiError(httpStatus.NOT_FOUND, 'Meeting not found');
  }

  if (!meeting.isActive) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'Meeting has ended');
  }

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

  const updatedMeeting = await prisma.meeting.findUnique({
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
    throw new ApiError(httpStatus.NOT_FOUND, 'Meeting not found');
  }

  return updatedMeeting;
};

const getMeetingByRoomId = async (roomId: string): Promise<IMeetingResponse> => {
  const meeting = await prisma.meeting.findUnique({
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
    throw new ApiError(httpStatus.NOT_FOUND, 'Meeting not found');
  }

  return meeting;
};

const getMyMeetings = async (userId: string): Promise<IMeetingResponse[]> => {
  const meetings = await prisma.meeting.findMany({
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
};

const leaveMeeting = async (roomId: string, userId: string): Promise<void> => {
  const meeting = await prisma.meeting.findUnique({
    where: { roomId },
  });

  if (!meeting) return;

  await prisma.meetingParticipant.updateMany({
    where: {
      meetingId: meeting.id,
      userId,
      leftAt: null,
    },
    data: {
      leftAt: new Date(),
    },
  });
};

const endMeeting = async (roomId: string, userId: string): Promise<void> => {
  const meeting = await prisma.meeting.findUnique({
    where: { roomId },
  });

  if (!meeting) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Meeting not found');
  }

  if (meeting.createdById !== userId) {
    throw new ApiError(httpStatus.FORBIDDEN, 'Only the host can end the meeting');
  }

  await prisma.meeting.update({
    where: { roomId },
    data: { isActive: false },
  });
};

export const MeetingService = {
  createMeeting,
  joinMeeting,
  getMeetingByRoomId,
  getMyMeetings,
  leaveMeeting,
  endMeeting,
};
