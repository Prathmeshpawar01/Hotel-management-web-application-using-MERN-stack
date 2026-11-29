import { Router } from 'express';
import { cancel, create, getOne, listAll, listMine, updateStatus } from '../controllers/booking.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import {
  adminBookingsQuerySchema,
  cancelBookingSchema,
  createBookingSchema,
  myBookingsQuerySchema,
  updateBookingStatusSchema,
} from '../validators/booking.validators.js';

const router = Router();

router.use(authenticate); // every booking route requires login

router.post('/', authorize('customer'), validate(createBookingSchema), create);
router.get('/mine', validate(myBookingsQuerySchema, 'query'), listMine);
router.get('/', authorize('admin'), validate(adminBookingsQuerySchema, 'query'), listAll);
router.get('/:id', getOne);
router.post('/:id/cancel', authorize('customer'), validate(cancelBookingSchema), cancel);
router.patch('/:id/status', authorize('admin'), validate(updateBookingStatusSchema), updateStatus);

export default router;
