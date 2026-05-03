"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MeetingValidation = void 0;
const zod_1 = require("zod");
const createMeetingZodSchema = zod_1.z.object({
    body: zod_1.z.object({
        title: zod_1.z.string().optional(),
    }),
});
const joinMeetingZodSchema = zod_1.z.object({
    body: zod_1.z.object({
        roomId: zod_1.z.string({ required_error: 'Room ID is required' }),
    }),
});
const getMeetingByRoomIdZodSchema = zod_1.z.object({
    params: zod_1.z.object({
        roomId: zod_1.z.string({ required_error: 'Room ID is required' }),
    }),
});
exports.MeetingValidation = {
    createMeetingZodSchema,
    joinMeetingZodSchema,
    getMeetingByRoomIdZodSchema,
};
