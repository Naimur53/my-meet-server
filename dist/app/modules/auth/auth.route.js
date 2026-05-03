"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthRoutes = void 0;
const client_1 = require("@prisma/client");
const temgen_config_1 = require("../../../temgen.config");
const auth_controller_1 = require("./auth.controller");
const auth_validation_1 = require("./auth.validation");
const router = temgen_config_1.AppTemgen.router({
    basePath: '/auth',
    description: 'Authentication and Authorization API',
});
router.post({
    path: '/signup',
    inputValidation: auth_validation_1.AuthValidation.createAuthZodSchema,
    summary: 'User Signup',
    description: 'Create a new user account',
}, auth_controller_1.AuthController.createUser);
router.post({
    path: '/signup-with-shop',
    inputValidation: auth_validation_1.AuthValidation.signupWithShopZodSchema,
    summary: 'Signup with Shop',
    description: 'Create a user account and initialize a shop',
}, auth_controller_1.AuthController.signupWithShop);
router.post({
    path: '/signin',
    inputValidation: auth_validation_1.AuthValidation.loginZodSchema,
    summary: 'User Login',
    description: 'Authenticate user and return tokens',
}, auth_controller_1.AuthController.loginUser);
router.post({
    path: '/google-login',
    inputValidation: auth_validation_1.AuthValidation.googleLoginZodSchema,
    summary: 'Google Login',
    description: 'Authenticate via Google OAuth',
}, auth_controller_1.AuthController.googleLoginUser);
router.post({
    path: '/verify-otp-for-admin-login',
    inputValidation: auth_validation_1.AuthValidation.loginAdminZodSchema,
    summary: 'Verify Admin OTP',
    description: 'Verify OTP for administrative login',
}, auth_controller_1.AuthController.verifyOtpForAdminLogin);
router.post({
    path: '/admin-login',
    inputValidation: auth_validation_1.AuthValidation.loginZodSchema,
    summary: 'Admin Login',
    description: 'Initiate administrative login process',
}, auth_controller_1.AuthController.loginAdmin);
router.post({
    path: '/refresh-token',
    inputValidation: auth_validation_1.AuthValidation.refreshTokenZodSchema,
    summary: 'Refresh Token',
    description: 'Get a new access token using a refresh token',
}, auth_controller_1.AuthController.refreshToken);
router.post({
    path: '/verify-signup-token',
    inputValidation: auth_validation_1.AuthValidation.verifyToken,
    auth: [client_1.EUserRole.USER],
    summary: 'Verify Signup Token',
    description: 'Verify the token sent during signup',
}, auth_controller_1.AuthController.verifySignupToken);
router.post({
    path: '/verify-forgot-token',
    inputValidation: auth_validation_1.AuthValidation.verifyForgotToken,
    summary: 'Verify Forgot Password Token',
    description: 'Verify the token sent for password recovery',
}, auth_controller_1.AuthController.verifyForgotToken);
router.post({
    path: '/verify-delete-user-token-and-delete-user',
    inputValidation: auth_validation_1.AuthValidation.verifyForgotToken,
    summary: 'Verify Delete User Token',
    description: 'Verify token and delete user account',
}, auth_controller_1.AuthController.verifyDeleteUserToken);
router.post({
    path: '/change-password',
    inputValidation: auth_validation_1.AuthValidation.changePassword,
    summary: 'Change Password',
    description: 'Update user password',
}, auth_controller_1.AuthController.changePassword);
// Note: Parameters in path like :email should be handled
router.post({
    path: '/resend-signup-email/:email',
    summary: 'Resend Signup Email',
    description: 'Resend verification email to a specific address',
}, auth_controller_1.AuthController.resendEmail);
router.post({
    path: '/send-forgot-email/:email',
    summary: 'Send Forgot Password Email',
    description: 'Initiate password recovery email',
}, auth_controller_1.AuthController.sendForgotEmail);
router.post({
    path: '/send-delete-user-email/:email',
    summary: 'Send Delete User Email',
    description: 'Initiate account deletion verification email',
}, auth_controller_1.AuthController.sendDeleteUserEmail);
exports.AuthRoutes = router.router;
