import { EUserRole } from '@prisma/client';
import { AppTemgen } from '../../../temgen.config';
import { TrackingController } from './tracking.controller';

const router = AppTemgen.router({
  basePath: '/tracking',
  description: 'User Activity Tracking API',
});

router.get(
  {
    path: '/my-activity',
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Get My Activity',
    description: 'Get daily time spent across all offices and rooms',
  },
  TrackingController.getMyActivity,
);

router.get(
  {
    path: '/office/:officeId',
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Get Office Activity',
    description: 'Get daily time spent in a specific office',
  },
  TrackingController.getOfficeActivity,
);

router.get(
  {
    path: '/room/:roomId',
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Get Room Activity',
    description: 'Get daily time spent in a specific room',
  },
  TrackingController.getRoomActivity,
);

router.get(
  {
    path: '/office/:officeId/members',
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Get Members Activity',
    description: 'Get activity data for all members in an office (owner/admin only)',
  },
  TrackingController.getOfficeMembersActivity,
);

export const TrackingRoutes = router.router;
