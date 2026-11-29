import { Router } from 'express';
import { createService, deleteService, getService, listServices, updateService } from '../controllers/service.controller.js';
import { authenticate, optionalAuth } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { serviceCreateSchema, serviceQuerySchema, serviceUpdateSchema } from '../validators/catalog.validators.js';

const router = Router();
const adminOnly = [authenticate, authorize('admin')];

router.get('/', optionalAuth, validate(serviceQuerySchema, 'query'), listServices);
router.get('/:slug', optionalAuth, getService);
router.post('/', ...adminOnly, validate(serviceCreateSchema), createService);
router.patch('/:id', ...adminOnly, validate(serviceUpdateSchema), updateService);
router.delete('/:id', ...adminOnly, deleteService);

export default router;
