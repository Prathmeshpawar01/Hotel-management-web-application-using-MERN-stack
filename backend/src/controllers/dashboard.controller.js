import CateringRequest from '../models/CateringRequest.js';
import FoodOrder from '../models/FoodOrder.js';
import Review from '../models/Review.js';
import Room from '../models/Room.js';
import RoomBooking from '../models/RoomBooking.js';
import User from '../models/User.js';
import { addDays, hotelToday } from '../utils/dates.js';
import { revenueSummary } from '../services/payment.service.js';

/** GET /api/admin/stats  (admin) - numbers for the dashboard overview. */
export async function getStats(_req, res) {
  const today = hotelToday();

  const [
    customers,
    roomsActive,
    roomsTotal,
    bookingsTotal,
    bookingsPending,
    cancellationRequests,
    checkInsToday,
    ordersTotal,
    ordersPending,
    ordersInKitchen,
    cateringOpen,
    reviewsPending,
    revenue,
  ] = await Promise.all([
    User.countDocuments({ role: 'customer', isSeed: { $ne: true } }), // real customers only
    Room.countDocuments({ isActive: true }),
    Room.countDocuments(),
    RoomBooking.countDocuments(),
    RoomBooking.countDocuments({ status: 'Pending' }),
    RoomBooking.countDocuments({ status: { $in: ['Pending', 'Confirmed'] }, 'cancellation.requestedAt': { $exists: true } }),
    RoomBooking.countDocuments({ status: { $in: ['Pending', 'Confirmed'] }, checkIn: today }),
    FoodOrder.countDocuments(),
    FoodOrder.countDocuments({ status: 'Placed' }),
    FoodOrder.countDocuments({ status: { $in: ['Preparing', 'Ready'] } }),
    CateringRequest.countDocuments({ status: { $in: ['Submitted', 'Under Review'] } }),
    Review.countDocuments({ isApproved: false }),
    revenueSummary(addDays(new Date(), -30)),
  ]);

  res.json({
    success: true,
    data: {
      customers,
      rooms: { active: roomsActive, total: roomsTotal },
      bookings: { total: bookingsTotal, pending: bookingsPending, cancellationRequests, checkInsToday },
      orders: { total: ordersTotal, pending: ordersPending, inKitchen: ordersInKitchen },
      catering: { open: cateringOpen },
      reviews: { pending: reviewsPending },
      revenue, // verified revenue: only payments recorded as "paid"
    },
  });
}
