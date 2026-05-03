import { z } from 'zod';

const createMeetingZodSchema = z.object({
  body: z.object({
    title: z.string().optional(),
  }),
});

const joinMeetingZodSchema = z.object({
  body: z.object({
    roomId: z.string({ required_error: 'Room ID is required' }),
  }),
});

const getMeetingByRoomIdZodSchema = z.object({
  params: z.object({
    roomId: z.string({ required_error: 'Room ID is required' }),
  }),
});

export const MeetingValidation = {
  createMeetingZodSchema,
  joinMeetingZodSchema,
  getMeetingByRoomIdZodSchema,
};
