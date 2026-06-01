import { EUserRole } from '@prisma/client';
import { AppTemgen } from '../../../temgen.config';
import { OfficeController } from './office.controller';
import { OfficeValidation } from './office.validation';

const router = AppTemgen.router({
  basePath: '/office',
  description: 'Office Management API',
});

router.post(
  {
    path: '/',
    inputValidation: OfficeValidation.createOfficeZodSchema,
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Create Office',
    description: 'Create a new office. Auto-creates a General public room and adds creator as OWNER.',
  },
  OfficeController.createOffice,
);

router.get(
  {
    path: '/my-offices',
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Get My Offices',
    description: 'Get all offices the current user belongs to',
  },
  OfficeController.getMyOffices,
);

router.get(
  {
    path: '/:id',
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Get Office Details',
    description: 'Get office details including members and rooms',
  },
  OfficeController.getOfficeById,
);

router.patch(
  {
    path: '/:id',
    inputValidation: OfficeValidation.updateOfficeZodSchema,
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Update Office',
    description: 'Update office name or logo (owner or admin only)',
  },
  OfficeController.updateOffice,
);

router.delete(
  {
    path: '/:id',
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Delete Office',
    description: 'Delete an office and all its rooms (owner only)',
  },
  OfficeController.deleteOffice,
);

// Members
router.get(
  {
    path: '/:id/members',
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Get Office Members',
    description: 'List all members of an office',
  },
  OfficeController.getOfficeMembers,
);

router.post(
  {
    path: '/:id/members',
    inputValidation: OfficeValidation.addMemberZodSchema,
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Add Member',
    description: 'Add a member to the office by email (owner or admin)',
  },
  OfficeController.addMember,
);

router.delete(
  {
    path: '/:id/members/:userId',
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Remove Member',
    description: 'Remove a member from the office (owner or admin)',
  },
  OfficeController.removeMember,
);

router.patch(
  {
    path: '/:id/members/:userId/role',
    inputValidation: OfficeValidation.updateMemberRoleZodSchema,
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Update Member Role',
    description: 'Update role of a member (owner only)',
  },
  OfficeController.updateMemberRole,
);

export const OfficeRoutes = router.router;
