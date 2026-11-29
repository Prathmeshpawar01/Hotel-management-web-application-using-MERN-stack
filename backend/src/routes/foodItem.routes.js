import { Router } from 'express';
import { createFoodItem, deleteFoodItem, getFoodItem, listFoodItems, updateFoodItem } from '../controllers/foodItem.controller.js';
import { authenticate, optionalAuth } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { foodItemCreateSchema, foodItemQuerySchema, foodItemUpdateSchema } from '../validators/catalog.validators.js';

const router = Router();
const adminOnly = [authenticate, authorize('admin')];

router.get('/', optionalAuth, validate(foodItemQuerySchema, 'query'), listFoodItems);
router.get('/:id', optionalAuth, getFoodItem);
router.post('/', ...adminOnly, validate(foodItemCreateSchema), createFoodItem);
router.patch('/:id', ...adminOnly, validate(foodItemUpdateSchema), updateFoodItem);
router.delete('/:id', ...adminOnly, deleteFoodItem);

export default router;
