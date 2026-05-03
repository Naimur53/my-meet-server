import { EUserRole } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import httpStatus from 'http-status';
import { Secret } from 'jsonwebtoken';
import config from '../../config';
import ApiError from '../../errors/ApiError';
import { jwtHelpers } from '../../helpers/jwtHelpers';

const authWithEmployee =
  ({
    requiredRoles,
    // employeeRoleName,
  }: {
    requiredRoles: EUserRole[];
    // employeeRoleName: ShopEmployeeRole[];
  }) =>
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      //get authorization token
      const token = req.headers.authorization;
      if (!token) {
        throw new ApiError(httpStatus.UNAUTHORIZED, 'You are not authorized');
      }
      // verify token
      let verifiedUser = null;

      verifiedUser = jwtHelpers.verifyToken(token, config.jwt.secret as Secret);
      console.log({ verifiedUser });
      req.user = verifiedUser; // role  , userid

      // role diye guard korar jnno
      if (requiredRoles.length && !requiredRoles.includes(verifiedUser.role)) {
        throw new ApiError(httpStatus.FORBIDDEN, 'Forbidden');
      }
      // if (verifiedUser.role === EUserRole.EMPLOYEE && employeeRoleName.length) {
      //   // throw new ApiError(httpStatus.FORBIDDEN, 'Forbidden');
      //   const getEmployeeRoles = await prisma.shopEmployee.findUnique({
      //     where: { userId: verifiedUser.userId },
      //   });
      //   if (!getEmployeeRoles) {
      //     throw new ApiError(
      //       httpStatus.FORBIDDEN,
      //       'Forbidden Employee Not Found!',
      //     );
      //   }
      //   const isRoleMatch = employeeRoleName.some(role =>
      //     getEmployeeRoles.roles.find(
      //       singleEmployeeRole => singleEmployeeRole === role,
      //     ),
      //   );
      //   if (!isRoleMatch) {
      //     throw new ApiError(httpStatus.FORBIDDEN, 'Forbidden');
      //   }
      // }
      next();
    } catch (error) {
      next(error);
    }
  };

export default authWithEmployee;
