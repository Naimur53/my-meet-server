"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OfficeRoomValidation = void 0;
const zod_1 = require("zod");
const createRoomZodSchema = zod_1.z.object({
    body: zod_1.z.object({
        officeId: zod_1.z.string({ required_error: 'Office ID is required' }),
        name: zod_1.z.string({ required_error: 'Room name is required' }).min(1),
        isPublic: zod_1.z.boolean().optional(),
        type: zod_1.z.enum(['CUSTOM', 'CLIENT_MEET']).optional(),
    }),
});
const updateRoomZodSchema = zod_1.z.object({
    body: zod_1.z.object({
        name: zod_1.z.string().min(1).optional(),
        isPublic: zod_1.z.boolean().optional(),
    }),
});
const roomIdParamZodSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string({ required_error: 'Room ID is required' }),
    }),
});
const grantAccessZodSchema = zod_1.z.object({
    body: zod_1.z.object({
        userId: zod_1.z.string({ required_error: 'User ID is required' }),
    }),
});
const clientLinkTokenZodSchema = zod_1.z.object({
    query: zod_1.z.object({
        token: zod_1.z.string({ required_error: 'Client link token is required' }),
    }),
});
exports.OfficeRoomValidation = {
    createRoomZodSchema,
    updateRoomZodSchema,
    roomIdParamZodSchema,
    grantAccessZodSchema,
    clientLinkTokenZodSchema,
};
