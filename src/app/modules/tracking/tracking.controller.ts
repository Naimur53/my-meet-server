import { Request, Response } from 'express';
import httpStatus from 'http-status';
import { JwtPayload } from 'jsonwebtoken';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import { TrackingService } from './tracking.service';

const getMyActivity = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  const result = await TrackingService.getMyActivity(user.userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Activity retrieved successfully!',
    data: result,
  });
});

const getOfficeActivity = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  const result = await TrackingService.getOfficeActivity(req.params.officeId, user.userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Office activity retrieved successfully!',
    data: result,
  });
});

const getRoomActivity = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  const result = await TrackingService.getRoomActivity(req.params.roomId, user.userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Room activity retrieved successfully!',
    data: result,
  });
});

const getOfficeMembersActivity = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  const result = await TrackingService.getOfficeMembersActivity(req.params.officeId, user.userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Members activity retrieved successfully!',
    data: result,
  });
});

export const TrackingController = {
  getMyActivity,
  getOfficeActivity,
  getRoomActivity,
  getOfficeMembersActivity,
};
