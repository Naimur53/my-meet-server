import { z } from 'zod';

const joinMeetingZodSchema = z.object({
  body: z.object({
    officeRoomId: z.string({ required_error: 'Office Room ID is required' }),
  }),
});

const leaveMeetingZodSchema = z.object({
  body: z.object({
    meetingId: z.string({ required_error: 'Meeting ID is required' }),
  }),
});

const endMeetingZodSchema = z.object({
  body: z.object({
    meetingId: z.string({ required_error: 'Meeting ID is required' }),
  }),
});

const officeRoomIdParamZodSchema = z.object({
  params: z.object({
    officeRoomId: z.string({ required_error: 'Office Room ID is required' }),
  }),
});

export const MeetingValidation = {
  joinMeetingZodSchema,
  leaveMeetingZodSchema,
  endMeetingZodSchema,
  officeRoomIdParamZodSchema,
};
