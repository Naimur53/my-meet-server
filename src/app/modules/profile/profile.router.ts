import { EUserRole } from '@prisma/client';
import { AppTemgen } from '../../../temgen.config';
import { ProfileController } from './profile.controller';

const router = AppTemgen.router({
  basePath: '/profile',
  description: 'User Profile API',
});

router.get(
  {
    path: '/',
    auth: [
      EUserRole.ADMIN,
      EUserRole.USER,
    ],
    summary: 'Get user profile',
    description: 'Retrieve the profile details of the authenticated user',
  },
  ProfileController.getProfile,
);

export const ProfileRoutes = router.router;
