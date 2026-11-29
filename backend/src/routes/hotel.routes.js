import { Router } from 'express';
import { getHotel, updateHotel } from '../controllers/hotel.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { hotelUpdateSchema } from '../validators/catalog.validators.js';

const router = Router();

router.get('/', getHotel);
router.put('/', authenticate, authorize('admin'), validate(hotelUpdateSchema), updateHotel);

export default router;
