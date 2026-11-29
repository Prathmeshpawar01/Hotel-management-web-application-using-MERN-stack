import { Router } from 'express';
import { register, login, logout, me } from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { issueCsrfToken } from '../middleware/csrf.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { loginSchema, registerSchema } from '../validators/auth.validators.js';

const router = Router();

router.get('/csrf', issueCsrfToken);
router.post('/register', authLimiter, validate(registerSchema), register);
router.post('/login', authLimiter, validate(loginSchema), login);
router.post('/logout', logout);
router.get('/me', authenticate, me);

export default router;
