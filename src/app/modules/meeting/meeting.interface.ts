import { Meeting, MeetingParticipant, User } from '@prisma/client';

export type IMeeting = Meeting;
export type IMeetingParticipant = MeetingParticipant;

export type ICreateMeeting = {
  officeRoomId: string;
};

export type IJoinMeeting = {
  officeRoomId: string;
  userId: string;
};

export type IMeetingResponse = Meeting & {
  participants: (MeetingParticipant & { user: Omit<User, 'password'> })[];
  createdBy: Omit<User, 'password'>;
  officeRoom?: {
    id: string;
    name: string;
    officeId: string;
  } | null;
};
