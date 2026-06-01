"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MeetingValidation = void 0;
const zod_1 = require("zod");
const joinMeetingZodSchema = zod_1.z.object({
    body: zod_1.z.object({
        officeRoomId: zod_1.z.string({ required_error: 'Office Room ID is required' }),
    }),
});
const leaveMeetingZodSchema = zod_1.z.object({
    body: zod_1.z.object({
        meetingId: zod_1.z.string({ required_error: 'Meeting ID is required' }),
    }),
});
const endMeetingZodSchema = zod_1.z.object({
    body: zod_1.z.object({
        meetingId: zod_1.z.string({ required_error: 'Meeting ID is required' }),
    }),
});
const officeRoomIdParamZodSchema = zod_1.z.object({
    params: zod_1.z.object({
        officeRoomId: zod_1.z.string({ required_error: 'Office Room ID is required' }),
    }),
});
exports.MeetingValidation = {
    joinMeetingZodSchema,
    leaveMeetingZodSchema,
    endMeetingZodSchema,
    officeRoomIdParamZodSchema,
};
