import { EUserRole } from '@prisma/client';
import { AppTemgen } from '../../../temgen.config';
import { AuthController } from './auth.controller';
import { AuthValidation } from './auth.validation';

const router = AppTemgen.router({
  basePath: '/auth',
  description: 'Authentication and Authorization API',
});

router.post(
  {
    path: '/signup',
    inputValidation: AuthValidation.createAuthZodSchema,
    summary: 'User Signup',
    description: 'Create a new user account',
  },
  AuthController.createUser,
);

router.post(
  {
    path: '/signup-with-shop',
    inputValidation: AuthValidation.signupWithShopZodSchema,
    summary: 'Signup with Shop',
    description: 'Create a user account and initialize a shop',
  },
  AuthController.signupWithShop,
);

router.post(
  {
    path: '/signin',
    inputValidation: AuthValidation.loginZodSchema,
    summary: 'User Login',
    description: 'Authenticate user and return tokens',
  },
  AuthController.loginUser,
);

router.post(
  {
    path: '/google-login',
    inputValidation: AuthValidation.googleLoginZodSchema,
    summary: 'Google Login',
    description: 'Authenticate via Google OAuth',
  },
  AuthController.googleLoginUser,
);

router.post(
  {
    path: '/verify-otp-for-admin-login',
    inputValidation: AuthValidation.loginAdminZodSchema,
    summary: 'Verify Admin OTP',
    description: 'Verify OTP for administrative login',
  },
  AuthController.verifyOtpForAdminLogin,
);

router.post(
  {
    path: '/admin-login',
    inputValidation: AuthValidation.loginZodSchema,
    summary: 'Admin Login',
    description: 'Initiate administrative login process',
  },
  AuthController.loginAdmin,
);

router.post(
  {
    path: '/refresh-token',
    inputValidation: AuthValidation.refreshTokenZodSchema,
    summary: 'Refresh Token',
    description: 'Get a new access token using a refresh token',
  },
  AuthController.refreshToken,
);

router.post(
  {
    path: '/verify-signup-token',
    inputValidation: AuthValidation.verifyToken,
    auth: [EUserRole.USER],
    summary: 'Verify Signup Token',
    description: 'Verify the token sent during signup',
  },
  AuthController.verifySignupToken,
);

router.post(
  {
    path: '/verify-forgot-token',
    inputValidation: AuthValidation.verifyForgotToken,
    summary: 'Verify Forgot Password Token',
    description: 'Verify the token sent for password recovery',
  },
  AuthController.verifyForgotToken,
);

router.post(
  {
    path: '/verify-delete-user-token-and-delete-user',
    inputValidation: AuthValidation.verifyForgotToken,
    summary: 'Verify Delete User Token',
    description: 'Verify token and delete user account',
  },
  AuthController.verifyDeleteUserToken,
);

router.post(
  {
    path: '/change-password',
    inputValidation: AuthValidation.changePassword,
    summary: 'Change Password',
    description: 'Update user password',
  },
  AuthController.changePassword,
);

// Note: Parameters in path like :email should be handled
router.post(
  {
    path: '/resend-signup-email/:email',
    summary: 'Resend Signup Email',
    description: 'Resend verification email to a specific address',
  },
  AuthController.resendEmail,
);

router.post(
  {
    path: '/send-forgot-email/:email',
    summary: 'Send Forgot Password Email',
    description: 'Initiate password recovery email',
  },
  AuthController.sendForgotEmail,
);

router.post(
  {
    path: '/send-delete-user-email/:email',
    summary: 'Send Delete User Email',
    description: 'Initiate account deletion verification email',
  },
  AuthController.sendDeleteUserEmail,
);

export const AuthRoutes = router.router;
