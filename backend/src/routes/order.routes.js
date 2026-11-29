import { Router } from 'express';
import { cancel, create, getOne, listAll, listMine, quote, updateStatus } from '../controllers/order.controller.js';
import { authenticate, optionalAuth } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import {
  adminOrdersQuerySchema,
  myOrdersQuerySchema,
  placeOrderSchema,
  quoteSchema,
  updateOrderStatusSchema,
} from '../validators/order.validators.js';

const router = Router();

router.post('/quote', optionalAuth, validate(quoteSchema), quote);

router.use(authenticate); // everything below requires login

router.post('/', authorize('customer'), validate(placeOrderSchema), create);
router.get('/mine', validate(myOrdersQuerySchema, 'query'), listMine);
router.get('/', authorize('admin'), validate(adminOrdersQuerySchema, 'query'), listAll);
router.get('/:id', getOne);
router.post('/:id/cancel', authorize('customer'), cancel);
router.patch('/:id/status', authorize('admin'), validate(updateOrderStatusSchema), updateStatus);

export default router;
