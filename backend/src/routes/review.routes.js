import { Router } from 'express';
import {
  createReview,
  deleteReview,
  listAllReviews,
  listApprovedReviews,
  listMyReviews,
  moderateReview,
} from '../controllers/review.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import {
  reviewAdminQuerySchema,
  reviewCreateSchema,
  reviewModerateSchema,
  reviewQuerySchema,
} from '../validators/catalog.validators.js';

const router = Router();
const adminOnly = [authenticate, authorize('admin')];

router.get('/', validate(reviewQuerySchema, 'query'), listApprovedReviews);
router.post('/', authenticate, authorize('customer'), validate(reviewCreateSchema), createReview);
router.get('/mine', authenticate, authorize('customer'), listMyReviews);

// Declared before "/:id" routes so "admin" is not mistaken for an id.
router.get('/admin', ...adminOnly, validate(reviewAdminQuerySchema, 'query'), listAllReviews);
router.patch('/:id', ...adminOnly, validate(reviewModerateSchema), moderateReview);
router.delete('/:id', ...adminOnly, deleteReview);

export default router;
