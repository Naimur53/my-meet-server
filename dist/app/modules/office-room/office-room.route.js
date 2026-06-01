"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OfficeRoomRoutes = void 0;
const client_1 = require("@prisma/client");
const temgen_config_1 = require("../../../temgen.config");
const office_room_controller_1 = require("./office-room.controller");
const office_room_validation_1 = require("./office-room.validation");
const router = temgen_config_1.AppTemgen.router({
    basePath: '/office-room',
    description: 'Office Room Management API',
});
router.post({
    path: '/',
    inputValidation: office_room_validation_1.OfficeRoomValidation.createRoomZodSchema,
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Create Room',
    description: 'Create a new room in an office (owner or admin only)',
}, office_room_controller_1.OfficeRoomController.createRoom);
router.get({
    path: '/office/:officeId',
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Get Office Rooms',
    description: 'List all rooms in an office that the user has access to',
}, office_room_controller_1.OfficeRoomController.getOfficeRooms);
router.get({
    path: '/:id',
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Get Room Details',
    description: 'Get room details including active meeting and participants',
}, office_room_controller_1.OfficeRoomController.getRoomById);
router.patch({
    path: '/:id',
    inputValidation: office_room_validation_1.OfficeRoomValidation.updateRoomZodSchema,
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Update Room',
    description: 'Update room name or public/private status (owner or admin only)',
}, office_room_controller_1.OfficeRoomController.updateRoom);
router.delete({
    path: '/:id',
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Delete Room',
    description: 'Delete a room (owner or admin only). General room cannot be deleted.',
}, office_room_controller_1.OfficeRoomController.deleteRoom);
router.post({
    path: '/:id/access',
    inputValidation: office_room_validation_1.OfficeRoomValidation.grantAccessZodSchema,
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Grant Room Access',
    description: 'Grant a specific office member access to a private room (owner or admin only)',
}, office_room_controller_1.OfficeRoomController.grantAccess);
router.delete({
    path: '/:id/access/:userId',
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Revoke Room Access',
    description: 'Revoke a user\'s access to a private room (owner or admin only)',
}, office_room_controller_1.OfficeRoomController.revokeAccess);
router.post({
    path: '/:id/client-link',
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Generate Client Link',
    description: 'Generate a shareable client link for a client-meet room (owner or admin only)',
}, office_room_controller_1.OfficeRoomController.generateClientLink);
router.delete({
    path: '/:id/client-link',
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Remove Client Link',
    description: 'Remove/disable the client link for a room (owner or admin only)',
}, office_room_controller_1.OfficeRoomController.removeClientLink);
router.get({
    path: '/join/client-link',
    inputValidation: office_room_validation_1.OfficeRoomValidation.clientLinkTokenZodSchema,
    auth: [client_1.EUserRole.USER, client_1.EUserRole.ADMIN, client_1.EUserRole.MODERATOR],
    summary: 'Join Room via Client Link',
    description: 'Join a room using a client link token. Automatically grants room access.',
}, office_room_controller_1.OfficeRoomController.joinByClientLink);
exports.OfficeRoomRoutes = router.router;
