import { Router } from 'express';
import authRoutes from './auth.routes.js';
import userRoutes from './user.routes.js';
import adminRoutes from './admin.routes.js';
import hotelRoutes from './hotel.routes.js';
import roomRoutes from './room.routes.js';
import foodCategoryRoutes from './foodCategory.routes.js';
import foodItemRoutes from './foodItem.routes.js';
import serviceRoutes from './service.routes.js';
import reviewRoutes from './review.routes.js';
import availabilityRoutes from './availability.routes.js';
import bookingRoutes from './booking.routes.js';
import orderRoutes from './order.routes.js';
import cateringRoutes from './catering.routes.js';
import paymentRoutes from './payment.routes.js';
import uploadRoutes from './upload.routes.js';
import aiRoutes from './ai.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok', time: new Date().toISOString() } });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/admin', adminRoutes);
router.use('/hotel', hotelRoutes);
router.use('/rooms', roomRoutes);
router.use('/food-categories', foodCategoryRoutes);
router.use('/food-items', foodItemRoutes);
router.use('/services', serviceRoutes);
router.use('/reviews', reviewRoutes);
router.use('/availability', availabilityRoutes);
router.use('/bookings', bookingRoutes);
router.use('/orders', orderRoutes);
router.use('/catering', cateringRoutes);
router.use('/payments', paymentRoutes);
router.use('/uploads', uploadRoutes);
router.use('/ai', aiRoutes);

export default router;
