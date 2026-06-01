import { EOfficeMemberRole, EOfficeRoomType, EUserRole } from '@prisma/client';
import httpStatus from 'http-status';
import ApiError from '../../../errors/ApiError';
import prisma from '../../../shared/prisma';
import {
  IAddMember,
  ICreateOffice,
  IOfficeDetailResponse,
  IOfficeResponse,
  IUpdateMemberRole,
  IUpdateOffice,
} from './office.interface';

const createOffice = async (
  payload: ICreateOffice,
  ownerId: string,
): Promise<IOfficeResponse> => {
  const office = await prisma.office.create({
    data: {
      name: payload.name,
      logoUrl: payload.logoUrl,
      ownerId,
    },
    include: {
      owner: { omit: { password: true } },
      _count: { select: { members: true, rooms: true } },
    },
  });

  // Add owner as member with OWNER role
  await prisma.officeMember.create({
    data: {
      officeId: office.id,
      userId: ownerId,
      role: EOfficeMemberRole.OWNER,
    },
  });

  // Create General public room
  await prisma.officeRoom.create({
    data: {
      officeId: office.id,
      name: 'General',
      type: EOfficeRoomType.GENERAL,
      isPublic: true,
    },
  });

  return office;
};

const getMyOffices = async (userId: string): Promise<IOfficeResponse[]> => {
  const offices = await prisma.office.findMany({
    where: {
      members: {
        some: { userId },
      },
    },
    include: {
      owner: { omit: { password: true } },
      _count: { select: { members: true, rooms: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  return offices;
};

const getOfficeById = async (
  officeId: string,
  userId: string,
): Promise<IOfficeDetailResponse> => {
  const membership = await prisma.officeMember.findUnique({
    where: { officeId_userId: { officeId, userId } },
  });

  if (!membership) {
    throw new ApiError(httpStatus.FORBIDDEN, 'You are not a member of this office');
  }

  const office = await prisma.office.findUnique({
    where: { id: officeId },
    include: {
      owner: { omit: { password: true } },
      members: {
        include: {
          user: { omit: { password: true } },
        },
      },
      rooms: {
        include: {
          _count: { select: { accesses: true } },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!office) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Office not found');
  }

  return office as IOfficeDetailResponse;
};

const updateOffice = async (
  officeId: string,
  payload: IUpdateOffice,
  userId: string,
): Promise<IOfficeResponse> => {
  const membership = await prisma.officeMember.findUnique({
    where: { officeId_userId: { officeId, userId } },
  });

  if (!membership || (membership.role !== EOfficeMemberRole.OWNER && membership.role !== EOfficeMemberRole.ADMIN)) {
    throw new ApiError(httpStatus.FORBIDDEN, 'Only owner or admin can update office');
  }

  const office = await prisma.office.update({
    where: { id: officeId },
    data: payload,
    include: {
      owner: { omit: { password: true } },
      _count: { select: { members: true, rooms: true } },
    },
  });

  return office;
};

const deleteOffice = async (officeId: string, userId: string): Promise<void> => {
  const membership = await prisma.officeMember.findUnique({
    where: { officeId_userId: { officeId, userId } },
  });

  if (!membership || membership.role !== EOfficeMemberRole.OWNER) {
    throw new ApiError(httpStatus.FORBIDDEN, 'Only owner can delete office');
  }

  await prisma.office.delete({ where: { id: officeId } });
};

// Members
const getOfficeMembers = async (officeId: string, userId: string) => {
  const membership = await prisma.officeMember.findUnique({
    where: { officeId_userId: { officeId, userId } },
  });

  if (!membership) {
    throw new ApiError(httpStatus.FORBIDDEN, 'You are not a member of this office');
  }

  const members = await prisma.officeMember.findMany({
    where: { officeId },
    include: {
      user: { omit: { password: true } },
    },
  });

  return members;
};

const addMember = async (
  officeId: string,
  payload: IAddMember,
  requesterId: string,
) => {
  const requester = await prisma.officeMember.findUnique({
    where: { officeId_userId: { officeId, userId: requesterId } },
  });

  if (!requester || (requester.role !== EOfficeMemberRole.OWNER && requester.role !== EOfficeMemberRole.ADMIN)) {
    throw new ApiError(httpStatus.FORBIDDEN, 'Only owner or admin can add members');
  }

  const userToAdd = await prisma.user.findUnique({
    where: { email: payload.email },
  });

  if (!userToAdd) {
    throw new ApiError(httpStatus.NOT_FOUND, 'User with this email not found');
  }

  const existing = await prisma.officeMember.findUnique({
    where: { officeId_userId: { officeId, userId: userToAdd.id } },
  });

  if (existing) {
    throw new ApiError(httpStatus.CONFLICT, 'User is already a member of this office');
  }

  const member = await prisma.officeMember.create({
    data: {
      officeId,
      userId: userToAdd.id,
      role: payload.role || EOfficeMemberRole.MEMBER,
    },
    include: {
      user: { omit: { password: true } },
    },
  });

  return member;
};

const removeMember = async (
  officeId: string,
  targetUserId: string,
  requesterId: string,
) => {
  const requester = await prisma.officeMember.findUnique({
    where: { officeId_userId: { officeId, userId: requesterId } },
  });

  if (!requester || (requester.role !== EOfficeMemberRole.OWNER && requester.role !== EOfficeMemberRole.ADMIN)) {
    throw new ApiError(httpStatus.FORBIDDEN, 'Only owner or admin can remove members');
  }

  const target = await prisma.officeMember.findUnique({
    where: { officeId_userId: { officeId, userId: targetUserId } },
  });

  if (!target) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Member not found');
  }

  if (target.role === EOfficeMemberRole.OWNER) {
    throw new ApiError(httpStatus.FORBIDDEN, 'Cannot remove office owner');
  }

  // Prevent admin from removing another admin unless owner
  if (target.role === EOfficeMemberRole.ADMIN && requester.role !== EOfficeMemberRole.OWNER) {
    throw new ApiError(httpStatus.FORBIDDEN, 'Only owner can remove admin');
  }

  await prisma.officeMember.delete({
    where: { officeId_userId: { officeId, userId: targetUserId } },
  });

  // Also remove any private room accesses for this user
  await prisma.officeRoomAccess.deleteMany({
    where: {
      userId: targetUserId,
      room: { officeId },
    },
  });
};

const updateMemberRole = async (
  officeId: string,
  targetUserId: string,
  payload: IUpdateMemberRole,
  requesterId: string,
) => {
  const requester = await prisma.officeMember.findUnique({
    where: { officeId_userId: { officeId, userId: requesterId } },
  });

  if (!requester || requester.role !== EOfficeMemberRole.OWNER) {
    throw new ApiError(httpStatus.FORBIDDEN, 'Only owner can change roles');
  }

  const target = await prisma.officeMember.findUnique({
    where: { officeId_userId: { officeId, userId: targetUserId } },
  });

  if (!target) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Member not found');
  }

  if (target.role === EOfficeMemberRole.OWNER) {
    throw new ApiError(httpStatus.FORBIDDEN, 'Cannot change owner role');
  }

  const updated = await prisma.officeMember.update({
    where: { officeId_userId: { officeId, userId: targetUserId } },
    data: { role: payload.role },
    include: { user: { omit: { password: true } } },
  });

  return updated;
};

export const OfficeService = {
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
