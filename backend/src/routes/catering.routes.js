import { Router } from 'express';
import { cancel, create, getOne, listAll, listMine, update } from '../controllers/catering.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import {
  adminCateringQuerySchema,
  cateringAdminUpdateSchema,
  cateringCreateSchema,
  myCateringQuerySchema,
} from '../validators/order.validators.js';

const router = Router();

router.use(authenticate);

router.post('/', authorize('customer'), validate(cateringCreateSchema), create);
router.get('/mine', validate(myCateringQuerySchema, 'query'), listMine);
router.get('/', authorize('admin'), validate(adminCateringQuerySchema, 'query'), listAll);
router.get('/:id', getOne);
router.post('/:id/cancel', authorize('customer'), cancel);
router.patch('/:id', authorize('admin'), validate(cateringAdminUpdateSchema), update);

export default router;
