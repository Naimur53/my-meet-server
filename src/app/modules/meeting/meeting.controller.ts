import { Request, Response } from 'express';
import httpStatus from 'http-status';
import { JwtPayload } from 'jsonwebtoken';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import { MeetingService } from './meeting.service';
import { IMeetingResponse } from './meeting.interface';

const joinMeeting = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  const result = await MeetingService.joinMeeting({
    officeRoomId: req.body.officeRoomId,
    userId: user.userId,
  });
  sendResponse<IMeetingResponse>(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Joined meeting successfully!',
    data: result,
  });
});

const leaveMeeting = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  await MeetingService.leaveMeeting(req.body.meetingId, user.userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Left meeting successfully!',
  });
});

const getMeetingByRoomId = catchAsync(async (req: Request, res: Response) => {
  const result = await MeetingService.getMeetingByRoomId(req.params.roomId);
  sendResponse<IMeetingResponse>(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Meeting retrieved successfully!',
    data: result,
  });
});

const getMySessions = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  const result = await MeetingService.getMySessions(user.userId);
  sendResponse<IMeetingResponse[]>(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Sessions retrieved successfully!',
    data: result,
  });
});

const getRoomHistory = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  const result = await MeetingService.getRoomHistory(req.params.officeRoomId, user.userId);
  sendResponse<IMeetingResponse[]>(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Room history retrieved successfully!',
    data: result,
  });
});

const endMeeting = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  await MeetingService.endMeeting(req.body.meetingId, user.userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Meeting ended successfully!',
  });
});

export const MeetingController = {
  joinMeeting,
  leaveMeeting,
  getMeetingByRoomId,
  getMySessions,
  getRoomHistory,
  endMeeting,
};
