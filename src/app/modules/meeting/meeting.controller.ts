import { Request, Response } from 'express';
import httpStatus from 'http-status';
import { JwtPayload } from 'jsonwebtoken';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import { MeetingService } from './meeting.service';
import { IMeetingResponse } from './meeting.interface';

const createMeeting = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  const result = await MeetingService.createMeeting({
    ...req.body,
    createdById: user.userId,
  });
  sendResponse<IMeetingResponse>(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Meeting created successfully!',
    data: result,
  });
});

const joinMeeting = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  const result = await MeetingService.joinMeeting({
    roomId: req.body.roomId,
    userId: user.userId,
  });
  sendResponse<IMeetingResponse>(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Joined meeting successfully!',
    data: result,
  });
});

const getMeetingByRoomId = catchAsync(async (req: Request, res: Response) => {
  const { roomId } = req.params;
  const result = await MeetingService.getMeetingByRoomId(roomId);
  sendResponse<IMeetingResponse>(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Meeting retrieved successfully!',
    data: result,
  });
});

const getMyMeetings = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  const result = await MeetingService.getMyMeetings(user.userId);
  sendResponse<IMeetingResponse[]>(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Meetings retrieved successfully!',
    data: result,
  });
});

export const MeetingController = {
  createMeeting,
  joinMeeting,
  getMeetingByRoomId,
  getMyMeetings,
};
