"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TrackingRoutes = void 0;
const client_1 = require("@prisma/client");
const temgen_config_1 = require("../../../temgen.config");
const tracking_controller_1 = require("./tracking.controller");
const router = temgen_config_1.AppTemgen.router({
    basePath: '/tracking',
    description: 'User Activity Tracking API',
});
router.get({
    path: '/my-activity',
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Get My Activity',
    description: 'Get daily time spent across all offices and rooms',
}, tracking_controller_1.TrackingController.getMyActivity);
router.get({
    path: '/office/:officeId',
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Get Office Activity',
    description: 'Get daily time spent in a specific office',
}, tracking_controller_1.TrackingController.getOfficeActivity);
router.get({
    path: '/room/:roomId',
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Get Room Activity',
    description: 'Get daily time spent in a specific room',
}, tracking_controller_1.TrackingController.getRoomActivity);
router.get({
    path: '/office/:officeId/members',
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Get Members Activity',
    description: 'Get activity data for all members in an office (owner/admin only)',
}, tracking_controller_1.TrackingController.getOfficeMembersActivity);
exports.TrackingRoutes = router.router;
