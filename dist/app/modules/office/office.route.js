"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OfficeRoutes = void 0;
const client_1 = require("@prisma/client");
const temgen_config_1 = require("../../../temgen.config");
const office_controller_1 = require("./office.controller");
const office_validation_1 = require("./office.validation");
const router = temgen_config_1.AppTemgen.router({
    basePath: '/office',
    description: 'Office Management API',
});
router.post({
    path: '/',
    inputValidation: office_validation_1.OfficeValidation.createOfficeZodSchema,
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Create Office',
    description: 'Create a new office. Auto-creates a General public room and adds creator as OWNER.',
}, office_controller_1.OfficeController.createOffice);
router.get({
    path: '/my-offices',
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Get My Offices',
    description: 'Get all offices the current user belongs to',
}, office_controller_1.OfficeController.getMyOffices);
router.get({
    path: '/:id',
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Get Office Details',
    description: 'Get office details including members and rooms',
}, office_controller_1.OfficeController.getOfficeById);
router.patch({
    path: '/:id',
    inputValidation: office_validation_1.OfficeValidation.updateOfficeZodSchema,
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Update Office',
    description: 'Update office name or logo (owner or admin only)',
}, office_controller_1.OfficeController.updateOffice);
router.delete({
    path: '/:id',
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Delete Office',
    description: 'Delete an office and all its rooms (owner only)',
}, office_controller_1.OfficeController.deleteOffice);
// Members
router.get({
    path: '/:id/members',
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Get Office Members',
    description: 'List all members of an office',
}, office_controller_1.OfficeController.getOfficeMembers);
router.post({
    path: '/:id/members',
    inputValidation: office_validation_1.OfficeValidation.addMemberZodSchema,
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Add Member',
    description: 'Add a member to the office by email (owner or admin)',
}, office_controller_1.OfficeController.addMember);
router.delete({
    path: '/:id/members/:userId',
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Remove Member',
    description: 'Remove a member from the office (owner or admin)',
}, office_controller_1.OfficeController.removeMember);
router.patch({
    path: '/:id/members/:userId/role',
    inputValidation: office_validation_1.OfficeValidation.updateMemberRoleZodSchema,
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Update Member Role',
    description: 'Update role of a member (owner only)',
}, office_controller_1.OfficeController.updateMemberRole);
exports.OfficeRoutes = router.router;
