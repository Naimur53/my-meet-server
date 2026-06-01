import { EOfficeMemberRole, Office, OfficeMember, OfficeRoom, User } from '@prisma/client';

export type IOffice = Office;
export type IOfficeMember = OfficeMember;
export type IOfficeRoom = OfficeRoom;

export type ICreateOffice = {
  name: string;
  logoUrl?: string;
};

export type IUpdateOffice = {
  name?: string;
  logoUrl?: string;
};

export type IOfficeResponse = Office & {
  owner: Omit<User, 'password'>;
  _count?: {
    members?: number;
    rooms?: number;
  };
};

export type IOfficeDetailResponse = Office & {
  owner: Omit<User, 'password'>;
  members: (OfficeMember & { user: Omit<User, 'password'> })[];
  rooms: (OfficeRoom & { _count?: { accesses?: number } })[];
};

export type IAddMember = {
  email: string;
  role?: EOfficeMemberRole;
};

export type IUpdateMemberRole = {
  role: EOfficeMemberRole;
};

export type ICreateOfficeRoom = {
  officeId: string;
  name: string;
  isPublic?: boolean;
  type?: 'CUSTOM' | 'CLIENT_MEET';
};

export type IUpdateOfficeRoom = {
  name?: string;
  isPublic?: boolean;
};

export type IRoomAccess = {
  userId: string;
};
