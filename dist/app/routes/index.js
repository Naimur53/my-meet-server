"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const auth_route_1 = require("../modules/auth/auth.route");
const fileUpload_route_1 = require("../modules/fileUpload/fileUpload.route");
const profile_router_1 = require("../modules/profile/profile.router");
const user_router_1 = require("../modules/user/user.router");
const meeting_route_1 = require("../modules/meeting/meeting.route");
const office_route_1 = require("../modules/office/office.route");
const office_room_route_1 = require("../modules/office-room/office-room.route");
const tracking_route_1 = require("../modules/tracking/tracking.route");
const router = express_1.default.Router();
const moduleRoutes = [
    {
        path: '/auth',
        route: auth_route_1.AuthRoutes,
    },
    {
        path: '/user',
        route: user_router_1.UserRoutes,
    },
    {
        path: '/file-upload',
        route: fileUpload_route_1.fileUploadRoutes,
    },
    {
        path: '/profile',
        route: profile_router_1.ProfileRoutes,
    },
    {
        path: '/office',
        route: office_route_1.OfficeRoutes,
    },
    {
        path: '/office-room',
        route: office_room_route_1.OfficeRoomRoutes,
    },
    {
        path: '/meeting',
        route: meeting_route_1.MeetingRoutes,
    },
    {
        path: '/tracking',
        route: tracking_route_1.TrackingRoutes,
    },
];
moduleRoutes.forEach(route => router.use(route.path, route.route));
exports.default = router;
