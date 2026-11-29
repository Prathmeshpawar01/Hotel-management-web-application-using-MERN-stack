import { Router } from 'express';
import { chat, createSummary, food, getLatestSummary, rooms, status } from '../controllers/ai.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { aiLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { chatSchema, foodRecommendSchema, reviewSummarySchema, roomRecommendSchema } from '../validators/ai.validators.js';

const router = Router();

router.get('/status', status);
router.post('/chat', aiLimiter, validate(chatSchema), chat);
router.post('/recommend/rooms', aiLimiter, validate(roomRecommendSchema), rooms);
router.post('/recommend/food', aiLimiter, validate(foodRecommendSchema), food);

router.post('/reviews/summary', authenticate, authorize('admin'), aiLimiter, validate(reviewSummarySchema), createSummary);
router.get('/reviews/summary/latest', authenticate, authorize('admin'), getLatestSummary);

export default router;
