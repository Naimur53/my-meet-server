import { EUserRole } from '@prisma/client';
import { AppTemgen } from '../../../temgen.config';
import { OfficeRoomController } from './office-room.controller';
import { OfficeRoomValidation } from './office-room.validation';

const router = AppTemgen.router({
  basePath: '/office-room',
  description: 'Office Room Management API',
});

router.post(
  {
    path: '/',
    inputValidation: OfficeRoomValidation.createRoomZodSchema,
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Create Room',
    description: 'Create a new room in an office (owner or admin only)',
  },
  OfficeRoomController.createRoom,
);

router.get(
  {
    path: '/office/:officeId',
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Get Office Rooms',
    description: 'List all rooms in an office that the user has access to',
  },
  OfficeRoomController.getOfficeRooms,
);

router.get(
  {
    path: '/:id',
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Get Room Details',
    description: 'Get room details including active meeting and participants',
  },
  OfficeRoomController.getRoomById,
);

router.patch(
  {
    path: '/:id',
    inputValidation: OfficeRoomValidation.updateRoomZodSchema,
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Update Room',
    description: 'Update room name or public/private status (owner or admin only)',
  },
  OfficeRoomController.updateRoom,
);

router.delete(
  {
    path: '/:id',
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Delete Room',
    description: 'Delete a room (owner or admin only). General room cannot be deleted.',
  },
  OfficeRoomController.deleteRoom,
);

router.post(
  {
    path: '/:id/access',
    inputValidation: OfficeRoomValidation.grantAccessZodSchema,
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Grant Room Access',
    description: 'Grant a specific office member access to a private room (owner or admin only)',
  },
  OfficeRoomController.grantAccess,
);

router.delete(
  {
    path: '/:id/access/:userId',
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Revoke Room Access',
    description: 'Revoke a user\'s access to a private room (owner or admin only)',
  },
  OfficeRoomController.revokeAccess,
);

router.post(
  {
    path: '/:id/client-link',
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Generate Client Link',
    description: 'Generate a shareable client link for a client-meet room (owner or admin only)',
  },
  OfficeRoomController.generateClientLink,
);

router.delete(
  {
    path: '/:id/client-link',
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Remove Client Link',
    description: 'Remove/disable the client link for a room (owner or admin only)',
  },
  OfficeRoomController.removeClientLink,
);

router.get(
  {
    path: '/join/client-link',
    inputValidation: OfficeRoomValidation.clientLinkTokenZodSchema,
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Join Room via Client Link',
    description: 'Join a room using a client link token. Automatically grants room access.',
  },
  OfficeRoomController.joinByClientLink,
);

export const OfficeRoomRoutes = router.router;
