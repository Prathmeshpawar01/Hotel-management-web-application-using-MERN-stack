import { Router } from 'express';
import { checkRoom } from '../controllers/availability.controller.js';
import { createRoom, deleteRoom, getRoom, listRooms, updateRoom } from '../controllers/room.controller.js';
import { authenticate, optionalAuth } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { roomCreateSchema, roomQuerySchema, roomUpdateSchema } from '../validators/catalog.validators.js';
import { roomAvailabilityQuerySchema } from '../validators/booking.validators.js';

const router = Router();
const adminOnly = [authenticate, authorize('admin')];

router.get('/', optionalAuth, validate(roomQuerySchema, 'query'), listRooms);
router.get('/:id', optionalAuth, getRoom);
router.get('/:id/availability', validate(roomAvailabilityQuerySchema, 'query'), checkRoom);
router.post('/', ...adminOnly, validate(roomCreateSchema), createRoom);
router.patch('/:id', ...adminOnly, validate(roomUpdateSchema), updateRoom);
router.delete('/:id', ...adminOnly, deleteRoom);

export default router;
