import { z } from 'zod';

const createRoomZodSchema = z.object({
  body: z.object({
    officeId: z.string({ required_error: 'Office ID is required' }),
    name: z.string({ required_error: 'Room name is required' }).min(1),
    isPublic: z.boolean().optional(),
    type: z.enum(['CUSTOM', 'CLIENT_MEET']).optional(),
  }),
});

const updateRoomZodSchema = z.object({
  body: z.object({
    name: z.string().min(1).optional(),
    isPublic: z.boolean().optional(),
  }),
});

const roomIdParamZodSchema = z.object({
  params: z.object({
    id: z.string({ required_error: 'Room ID is required' }),
  }),
});

const grantAccessZodSchema = z.object({
  body: z.object({
    userId: z.string({ required_error: 'User ID is required' }),
  }),
});

const clientLinkTokenZodSchema = z.object({
  query: z.object({
    token: z.string({ required_error: 'Client link token is required' }),
  }),
});

export const OfficeRoomValidation = {
  createRoomZodSchema,
  updateRoomZodSchema,
  roomIdParamZodSchema,
  grantAccessZodSchema,
  clientLinkTokenZodSchema,
};
