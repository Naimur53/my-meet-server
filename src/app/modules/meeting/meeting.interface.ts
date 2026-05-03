import { Meeting, MeetingParticipant, User } from '@prisma/client';

export type IMeeting = Meeting;
export type IMeetingParticipant = MeetingParticipant;

export type ICreateMeeting = {
  title?: string;
  createdById: string;
};

export type IJoinMeeting = {
  roomId: string;
  userId: string;
};

export type IMeetingResponse = Meeting & {
  participants: (MeetingParticipant & { user: Omit<User, 'password'> })[];
  createdBy: Omit<User, 'password'>;
};
