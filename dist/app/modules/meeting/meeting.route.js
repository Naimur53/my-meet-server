"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MeetingRoutes = void 0;
const client_1 = require("@prisma/client");
const temgen_config_1 = require("../../../temgen.config");
const meeting_controller_1 = require("./meeting.controller");
const meeting_validation_1 = require("./meeting.validation");
const router = temgen_config_1.AppTemgen.router({
    basePath: '/meeting',
    description: 'Video Meeting API',
});
router.post({
    path: '/create',
    inputValidation: meeting_validation_1.MeetingValidation.createMeetingZodSchema,
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Create Meeting',
    description: 'Create a new video meeting room',
}, meeting_controller_1.MeetingController.createMeeting);
router.post({
    path: '/join',
    inputValidation: meeting_validation_1.MeetingValidation.joinMeetingZodSchema,
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Join Meeting',
    description: 'Join an existing meeting by room ID',
}, meeting_controller_1.MeetingController.joinMeeting);
router.get({
    path: '/my-meetings',
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Get My Meetings',
    description: 'Get all meetings created or joined by the current user',
}, meeting_controller_1.MeetingController.getMyMeetings);
router.get({
    path: '/:roomId',
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Get Meeting by Room ID',
    description: 'Get meeting details by room ID',
}, meeting_controller_1.MeetingController.getMeetingByRoomId);
exports.MeetingRoutes = router.router;
