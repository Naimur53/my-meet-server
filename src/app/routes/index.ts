
import express from 'express';
import { AuthRoutes } from '../modules/auth/auth.route';
import { fileUploadRoutes } from '../modules/fileUpload/fileUpload.route';
import { ProfileRoutes } from '../modules/profile/profile.router';
import { UserRoutes } from '../modules/user/user.router';
import { MeetingRoutes } from '../modules/meeting/meeting.route';
const router = express.Router();

const moduleRoutes = [
  {
    path: '/auth',
    route: AuthRoutes,
  },
  {
    path: '/user',
    route: UserRoutes,
  },

  {
    path: '/file-upload',
    route: fileUploadRoutes,
  },
  {
    path: '/profile',
    route: ProfileRoutes,
  },

  {
    path: '/meeting',
    route: MeetingRoutes,
  },
];

moduleRoutes.forEach(route => router.use(route.path, route.route));
export default router;
