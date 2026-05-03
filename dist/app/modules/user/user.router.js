"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserRoutes = void 0;
const client_1 = require("@prisma/client");
const temgen_config_1 = require("../../../temgen.config");
const user_controller_1 = require("./user.controller");
const user_validation_1 = require("./user.validation");
const router = temgen_config_1.AppTemgen.router({
    basePath: '/users',
    description: 'User Management API',
    schema: user_validation_1.UserValidation.updateValidation, // Used for PATCH
});
router.get({
    path: '/',
    auth: [client_1.EUserRole.ADMIN],
    summary: 'Get all users',
    description: 'Retrieve a list of all users',
}, user_controller_1.UserController.getAllUser);
router.get({
    path: '/:id',
    auth: [client_1.EUserRole.ADMIN],
    summary: 'Get single user',
    description: 'Retrieve details of a single user by ID',
}, user_controller_1.UserController.getSingleUser);
// router.post(
//   '/',
//   validateRequest(UserValidation.createValidation),
//   UserController.createUser,
// );
// router.post(
//   '/image-upload',
//   uploadMulter.single('image'),
//   uploadImage,
//   UserController.uploadSingleFile,
// );
router.patch({
    path: '/:id',
    auth: [client_1.EUserRole.ADMIN, client_1.EUserRole.USER],
    inputValidation: user_validation_1.UserValidation.updateValidation,
    summary: 'Update User',
    description: 'Update user account details',
}, user_controller_1.UserController.updateUser);
router.delete({
    path: '/:id',
    // auth: [EUserRole.SUPER_ADMIN],
    summary: 'Delete User',
    description: 'Remove a user account by ID',
}, user_controller_1.UserController.deleteUser);
router.delete({
    path: '/',
    inputValidation: user_validation_1.UserValidation.bulkDeleteUserValidation,
    summary: 'Bulk Delete Users',
    description: 'Remove multiple user accounts at once',
}, user_controller_1.UserController.bulkDeleteUser);
exports.UserRoutes = router.router;
