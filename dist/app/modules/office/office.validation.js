"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OfficeValidation = void 0;
const zod_1 = require("zod");
const createOfficeZodSchema = zod_1.z.object({
    body: zod_1.z.object({
        name: zod_1.z.string({ required_error: 'Office name is required' }).min(1),
        logoUrl: zod_1.z.string().optional(),
    }),
});
const updateOfficeZodSchema = zod_1.z.object({
    body: zod_1.z.object({
        name: zod_1.z.string().min(1).optional(),
        logoUrl: zod_1.z.string().optional(),
    }),
});
const addMemberZodSchema = zod_1.z.object({
    body: zod_1.z.object({
        email: zod_1.z.string({ required_error: 'Email is required' }).email(),
        role: zod_1.z.enum(['ADMIN', 'MEMBER']).optional(),
    }),
});
const updateMemberRoleZodSchema = zod_1.z.object({
    body: zod_1.z.object({
        role: zod_1.z.enum(['ADMIN', 'MEMBER', 'OWNER']),
    }),
});
const officeIdParamZodSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string({ required_error: 'Office ID is required' }),
    }),
});
const userIdParamZodSchema = zod_1.z.object({
    params: zod_1.z.object({
        userId: zod_1.z.string({ required_error: 'User ID is required' }),
    }),
});
exports.OfficeValidation = {
    createOfficeZodSchema,
    updateOfficeZodSchema,
    addMemberZodSchema,
    updateMemberRoleZodSchema,
    officeIdParamZodSchema,
    userIdParamZodSchema,
};
