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
    path: '/join',
    inputValidation: MeetingValidation.joinMeetingZodSchema,
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Join Meeting',
    description: 'Join a meeting in an office room. Creates a new meeting session if none is active.',
  },
  MeetingController.joinMeeting,
);

router.post(
  {
    path: '/leave',
    inputValidation: MeetingValidation.leaveMeetingZodSchema,
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Leave Meeting',
    description: 'Leave the current meeting session and record duration',
  },
  MeetingController.leaveMeeting,
);

router.post(
  {
    path: '/end',
    inputValidation: MeetingValidation.endMeetingZodSchema,
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'End Meeting',
    description: 'End a meeting session (creator, owner, or admin only)',
  },
  MeetingController.endMeeting,
);

router.get(
  {
    path: '/my-sessions',
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Get My Sessions',
    description: 'Get all meeting sessions the user participated in',
  },
  MeetingController.getMySessions,
);

router.get(
  {
    path: '/room/:officeRoomId/history',
    inputValidation: MeetingValidation.officeRoomIdParamZodSchema,
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Get Room History',
    description: 'Get all meeting sessions held in a specific office room',
  },
  MeetingController.getRoomHistory,
);

router.get(
  {
    path: '/:roomId',
    auth: [EUserRole.USER, EUserRole.ADMIN, EUserRole.MODERATOR],
    summary: 'Get Meeting by Room ID',
    description: 'Get meeting details by room ID (the unique session code)',
  },
  MeetingController.getMeetingByRoomId,
);

export const MeetingRoutes = router.router;
