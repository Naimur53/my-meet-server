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
    path: '/join',
    inputValidation: meeting_validation_1.MeetingValidation.joinMeetingZodSchema,
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Join Meeting',
    description: 'Join a meeting in an office room. Creates a new meeting session if none is active.',
}, meeting_controller_1.MeetingController.joinMeeting);
router.post({
    path: '/leave',
    inputValidation: meeting_validation_1.MeetingValidation.leaveMeetingZodSchema,
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Leave Meeting',
    description: 'Leave the current meeting session and record duration',
}, meeting_controller_1.MeetingController.leaveMeeting);
router.post({
    path: '/end',
    inputValidation: meeting_validation_1.MeetingValidation.endMeetingZodSchema,
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'End Meeting',
    description: 'End a meeting session (creator, owner, or admin only)',
}, meeting_controller_1.MeetingController.endMeeting);
router.get({
    path: '/my-sessions',
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Get My Sessions',
    description: 'Get all meeting sessions the user participated in',
}, meeting_controller_1.MeetingController.getMySessions);
router.get({
    path: '/room/:officeRoomId/history',
    inputValidation: meeting_validation_1.MeetingValidation.officeRoomIdParamZodSchema,
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Get Room History',
    description: 'Get all meeting sessions held in a specific office room',
}, meeting_controller_1.MeetingController.getRoomHistory);
router.get({
    path: '/:roomId',
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Get Meeting by Room ID',
    description: 'Get meeting details by room ID (the unique session code)',
}, meeting_controller_1.MeetingController.getMeetingByRoomId);
exports.MeetingRoutes = router.router;
