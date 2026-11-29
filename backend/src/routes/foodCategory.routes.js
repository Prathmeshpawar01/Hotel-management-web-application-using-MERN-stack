import { Router } from 'express';
import { createCategory, deleteCategory, listCategories, updateCategory } from '../controllers/foodCategory.controller.js';
import { authenticate, optionalAuth } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { categoryCreateSchema, categoryQuerySchema, categoryUpdateSchema } from '../validators/catalog.validators.js';

const router = Router();
const adminOnly = [authenticate, authorize('admin')];

router.get('/', optionalAuth, validate(categoryQuerySchema, 'query'), listCategories);
router.post('/', ...adminOnly, validate(categoryCreateSchema), createCategory);
router.patch('/:id', ...adminOnly, validate(categoryUpdateSchema), updateCategory);
router.delete('/:id', ...adminOnly, deleteCategory);

export default router;
