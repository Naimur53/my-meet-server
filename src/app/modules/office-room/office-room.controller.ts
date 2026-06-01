import { Request, Response } from 'express';
import httpStatus from 'http-status';
import { JwtPayload } from 'jsonwebtoken';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import { OfficeRoomService } from './office-room.service';

const createRoom = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  const { officeId, name, isPublic, type } = req.body;
  const result = await OfficeRoomService.createRoom(officeId, name, isPublic, type, user.userId);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Room created successfully!',
    data: result,
  });
});

const getOfficeRooms = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  const result = await OfficeRoomService.getOfficeRooms(req.params.officeId, user.userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Rooms retrieved successfully!',
    data: result,
  });
});

const getRoomById = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  const result = await OfficeRoomService.getRoomById(req.params.id, user.userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Room details retrieved successfully!',
    data: result,
  });
});

const updateRoom = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  const result = await OfficeRoomService.updateRoom(req.params.id, req.body, user.userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Room updated successfully!',
    data: result,
  });
});

const deleteRoom = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  await OfficeRoomService.deleteRoom(req.params.id, user.userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Room deleted successfully!',
  });
});

const grantAccess = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  const result = await OfficeRoomService.grantAccess(req.params.id, req.body.userId, user.userId);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Access granted successfully!',
    data: result,
  });
});

const revokeAccess = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  await OfficeRoomService.revokeAccess(req.params.id, req.params.userId, user.userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Access revoked successfully!',
  });
});

const generateClientLink = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  const result = await OfficeRoomService.generateClientLink(req.params.id, user.userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Client link generated successfully!',
    data: result,
  });
});

const removeClientLink = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  await OfficeRoomService.removeClientLink(req.params.id, user.userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Client link removed successfully!',
  });
});

const joinByClientLink = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  const { token } = req.query as { token: string };
  const result = await OfficeRoomService.validateClientLinkAndJoin(token, user.userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Joined room via client link successfully!',
    data: result,
  });
});

export const OfficeRoomController = {
  createRoom,
  getOfficeRooms,
  getRoomById,
  updateRoom,
  deleteRoom,
  grantAccess,
  revokeAccess,
  generateClientLink,
  removeClientLink,
  joinByClientLink,
};
