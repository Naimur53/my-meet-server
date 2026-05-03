import { EUserRole } from '@prisma/client';
import { AppTemgen } from '../../../temgen.config';
import { UserController } from './user.controller';
import { UserValidation } from './user.validation';
const router = AppTemgen.router({
    basePath: '/users',
    description: 'User Management API',
    schema: UserValidation.updateValidation, // Used for PATCH
});

router.get(
    {
        path: '/',
        auth: [EUserRole.ADMIN],
        summary: 'Get all users',
        description: 'Retrieve a list of all users',
    },
    UserController.getAllUser,
);

router.get(
    {
        path: '/:id',
        auth: [EUserRole.ADMIN],
        summary: 'Get single user',
        description: 'Retrieve details of a single user by ID',
    },
    UserController.getSingleUser,
);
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
router.patch(
    {
        path: '/:id',
        auth: [EUserRole.ADMIN, EUserRole.USER],
        inputValidation: UserValidation.updateValidation,
        summary: 'Update User',
        description: 'Update user account details',
    },
    UserController.updateUser,
);
router.delete(
    {
        path: '/:id',
        // auth: [EUserRole.SUPER_ADMIN],
        summary: 'Delete User',
        description: 'Remove a user account by ID',
    },
    UserController.deleteUser,
);
router.delete(
    {
        path: '/',
        inputValidation: UserValidation.bulkDeleteUserValidation,
        summary: 'Bulk Delete Users',
        description: 'Remove multiple user accounts at once',
    },
    UserController.bulkDeleteUser,
);
export const UserRoutes = router.router;