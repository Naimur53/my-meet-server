"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProfileRoutes = void 0;
const client_1 = require("@prisma/client");
const temgen_config_1 = require("../../../temgen.config");
const profile_controller_1 = require("./profile.controller");
const router = temgen_config_1.AppTemgen.router({
    basePath: '/profile',
    description: 'User Profile API',
});
router.get({
    path: '/',
    auth: [
        client_1.EUserRole.ADMIN,
        client_1.EUserRole.USER,
    ],
    summary: 'Get user profile',
    description: 'Retrieve the profile details of the authenticated user',
}, profile_controller_1.ProfileController.getProfile);
exports.ProfileRoutes = router.router;
