import { Router } from 'express';
import { create, list, refund } from '../controllers/payment.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { paymentQuerySchema, recordPaymentSchema, refundSchema } from '../validators/admin.validators.js';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/', validate(paymentQuerySchema, 'query'), list);
router.post('/', validate(recordPaymentSchema), create);
router.post('/:id/refund', validate(refundSchema), refund);

export default router;
