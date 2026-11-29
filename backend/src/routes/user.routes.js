import { Router } from 'express';
import { changePassword, updateMe } from '../controllers/user.controller.js';
import { getUser, listUsers, setUserStatus } from '../controllers/adminUser.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { changePasswordSchema, updateProfileSchema } from '../validators/auth.validators.js';
import { usersQuerySchema, userStatusSchema } from '../validators/admin.validators.js';

const router = Router();

router.use(authenticate); // every route below requires login

// Your own profile
router.patch('/me', validate(updateProfileSchema), updateMe);
router.patch('/me/password', validate(changePasswordSchema), changePassword);

// Customer management (admin)
router.get('/', authorize('admin'), validate(usersQuerySchema, 'query'), listUsers);
router.get('/:id', authorize('admin'), getUser);
router.patch('/:id/status', authorize('admin'), validate(userStatusSchema), setUserStatus);

export default router;
