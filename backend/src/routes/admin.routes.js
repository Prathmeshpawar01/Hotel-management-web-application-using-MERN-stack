import { Router } from 'express';
import { getStats } from '../controllers/dashboard.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';

const router = Router();

// Every admin route is protected on the server. Hiding buttons in React is not security.
router.use(authenticate, authorize('admin'));

/** GET /api/admin/health - confirms the caller is an admin. */
router.get('/health', (req, res) => {
  res.json({ success: true, data: { message: 'Admin access confirmed.', admin: req.user.name } });
});

/** GET /api/admin/stats - dashboard numbers, including verified revenue. */
router.get('/stats', getStats);

export default router;
