import { Router } from 'express';
import { searchRooms } from '../controllers/availability.controller.js';
import { validate } from '../middleware/validate.js';
import { availabilityQuerySchema } from '../validators/booking.validators.js';

const router = Router();

router.get('/', validate(availabilityQuerySchema, 'query'), searchRooms);

export default router;
