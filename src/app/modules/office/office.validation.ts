import { z } from 'zod';
import { EUserRole } from '@prisma/client';

const createOfficeZodSchema = z.object({
  body: z.object({
    name: z.string({ required_error: 'Office name is required' }).min(1),
    logoUrl: z.string().optional(),
  }),
});

const updateOfficeZodSchema = z.object({
  body: z.object({
    name: z.string().min(1).optional(),
    logoUrl: z.string().optional(),
  }),
});

const addMemberZodSchema = z.object({
  body: z.object({
    email: z.string({ required_error: 'Email is required' }).email(),
    role: z.enum(['ADMIN', 'MEMBER']).optional(),
  }),
});

const updateMemberRoleZodSchema = z.object({
  body: z.object({
    role: z.enum(['ADMIN', 'MEMBER', 'OWNER']),
  }),
});

const officeIdParamZodSchema = z.object({
  params: z.object({
    id: z.string({ required_error: 'Office ID is required' }),
  }),
});

const userIdParamZodSchema = z.object({
  params: z.object({
    userId: z.string({ required_error: 'User ID is required' }),
  }),
});

export const OfficeValidation = {
  createOfficeZodSchema,
  updateOfficeZodSchema,
  addMemberZodSchema,
  updateMemberRoleZodSchema,
  officeIdParamZodSchema,
  userIdParamZodSchema,
};
