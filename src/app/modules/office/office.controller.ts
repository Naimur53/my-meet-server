import { Request, Response } from 'express';
import httpStatus from 'http-status';
import { JwtPayload } from 'jsonwebtoken';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import { OfficeService } from './office.service';
import { IOfficeResponse, IOfficeDetailResponse } from './office.interface';

const createOffice = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  const result = await OfficeService.createOffice(req.body, user.userId);
  sendResponse<IOfficeResponse>(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Office created successfully!',
    data: result,
  });
});

const getMyOffices = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  const result = await OfficeService.getMyOffices(user.userId);
  sendResponse<IOfficeResponse[]>(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Offices retrieved successfully!',
    data: result,
  });
});

const getOfficeById = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  const result = await OfficeService.getOfficeById(req.params.id, user.userId);
  sendResponse<IOfficeDetailResponse>(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Office details retrieved successfully!',
    data: result,
  });
});

const updateOffice = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  const result = await OfficeService.updateOffice(req.params.id, req.body, user.userId);
  sendResponse<IOfficeResponse>(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Office updated successfully!',
    data: result,
  });
});

const deleteOffice = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  await OfficeService.deleteOffice(req.params.id, user.userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Office deleted successfully!',
  });
});

const getOfficeMembers = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  const result = await OfficeService.getOfficeMembers(req.params.id, user.userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Members retrieved successfully!',
    data: result,
  });
});

const addMember = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  const result = await OfficeService.addMember(req.params.id, req.body, user.userId);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Member added successfully!',
    data: result,
  });
});

const removeMember = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  await OfficeService.removeMember(req.params.id, req.params.userId, user.userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Member removed successfully!',
  });
});

const updateMemberRole = catchAsync(async (req: Request, res: Response) => {
  const user = req.user as JwtPayload;
  const result = await OfficeService.updateMemberRole(req.params.id, req.params.userId, req.body, user.userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Member role updated successfully!',
    data: result,
  });
});

export const OfficeController = {
  createOffice,
  getMyOffices,
  getOfficeById,
  updateOffice,
  deleteOffice,
  getOfficeMembers,
  addMember,
  removeMember,
  updateMemberRole,
};
