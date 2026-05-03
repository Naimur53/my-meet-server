import { EUserRole } from '@prisma/client';
import { AppTemgen } from '../../../temgen.config';
import { MeetingController } from './meeting.controller';
import { MeetingValidation } from './meeting.validation';

const router = AppTemgen.router({
  basePath: '/meeting',
  description: 'Video Meeting API',
});

router.post(
  {
    path: '/create',
    inputValidation: MeetingValidation.createMeetingZodSchema,
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Create Meeting',
    description: 'Create a new video meeting room',
  },
  MeetingController.createMeeting,
);

router.post(
  {
    path: '/join',
    inputValidation: MeetingValidation.joinMeetingZodSchema,
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Join Meeting',
    description: 'Join an existing meeting by room ID',
  },
  MeetingController.joinMeeting,
);

router.get(
  {
    path: '/my-meetings',
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Get My Meetings',
    description: 'Get all meetings created or joined by the current user',
  },
  MeetingController.getMyMeetings,
);

router.get(
  {
    path: '/:roomId',
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Get Meeting by Room ID',
    description: 'Get meeting details by room ID',
  },
  MeetingController.getMeetingByRoomId,
);

export const MeetingRoutes = router.router;
