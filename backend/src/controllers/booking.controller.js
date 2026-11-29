import RoomBooking from '../models/RoomBooking.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { hotelToday } from '../utils/dates.js';
import { escapeRegex, getPagination, pageResult } from '../utils/query.js';
import { cancelByCustomer, createBooking, updateStatusByAdmin, withPolicy } from '../services/booking.service.js';

/** POST /api/bookings  (customer) */
export async function create(req, res) {
  const booking = await createBooking(req.user, req.body);
  res.status(201).json({
    success: true,
    message: 'Booking received. The hotel will confirm it shortly.',
    data: await withPolicy(booking),
  });
}

/** GET /api/bookings/mine?view=upcoming|past|cancelled|all  (logged-in user: own bookings only) */
export async function listMine(req, res) {
  const { view } = req.validatedQuery;
  const today = hotelToday();
  const filter = { user: req.user._id };

  if (view === 'upcoming') Object.assign(filter, { status: { $in: ['Pending', 'Confirmed'] }, checkOut: { $gt: today } });
  if (view === 'past') filter.$or = [{ status: 'Completed' }, { status: { $in: ['Pending', 'Confirmed'] }, checkOut: { $lte: today } }];
  if (view === 'cancelled') filter.status = 'Cancelled';

  const paging = getPagination(req.validatedQuery, { defaultLimit: 20 });
  const sort = view === 'upcoming' ? { checkIn: 1 } : { checkIn: -1 };
  const [items, total] = await Promise.all([
    RoomBooking.find(filter).sort(sort).skip(paging.skip).limit(paging.limit),
    RoomBooking.countDocuments(filter),
  ]);

  res.json({ success: true, data: pageResult(await withPolicy(items), total, paging) });
}

/**
 * GET /api/bookings/:id  (owner or admin)
 * Customers get 404 for other people's bookings, so they cannot even learn that the id exists.
 */
export async function getOne(req, res) {
  const filter = { _id: req.params.id };
  if (req.user.role !== 'admin') filter.user = req.user._id;

  let query = RoomBooking.findOne(filter);
  if (req.user.role === 'admin') query = query.populate('user', 'name email phone');
  const booking = await query;
  if (!booking) throw new ApiError(404, 'Booking not found.', 'BOOKING_NOT_FOUND');
  res.json({ success: true, data: await withPolicy(booking) });
}

/** POST /api/bookings/:id/cancel  (owner) */
export async function cancel(req, res) {
  const { booking, outcome, message } = await cancelByCustomer(req.user, req.params.id, req.body.reason);
  res.json({ success: true, message, data: { outcome, booking: await withPolicy(booking) } });
}

/** GET /api/bookings  (admin) - filters: status, view, search (booking code, guest name or email) */
export async function listAll(req, res) {
  const { status, view, search } = req.validatedQuery;
  const today = hotelToday();
  const filter = {};

  if (status) filter.status = status;
  if (view === 'upcoming') filter.checkIn = { $gte: today };
  if (view === 'past') filter.checkOut = { $lte: today };
  if (view === 'cancellation-requests') {
    Object.assign(filter, { 'cancellation.requestedAt': { $exists: true }, status: { $in: ['Pending', 'Confirmed'] } });
  }
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    const userIds = await User.find({ $or: [{ name: pattern }, { email: pattern }] }).distinct('_id');
    filter.$or = [{ bookingCode: pattern }, { user: { $in: userIds } }];
  }

  const paging = getPagination(req.validatedQuery, { defaultLimit: 20 });
  const [items, total] = await Promise.all([
    RoomBooking.find(filter)
      .populate('user', 'name email phone')
      .sort({ checkIn: view === 'upcoming' ? 1 : -1 })
      .skip(paging.skip)
      .limit(paging.limit),
    RoomBooking.countDocuments(filter),
  ]);

  res.json({ success: true, data: pageResult(await withPolicy(items), total, paging) });
}

/** PATCH /api/bookings/:id/status  (admin) - Confirmed, Completed, or Cancelled */
export async function updateStatus(req, res) {
  const booking = await updateStatusByAdmin(req.user, req.params.id, req.body.status);
  await booking.populate('user', 'name email phone');
  res.json({ success: true, message: `Booking ${booking.status.toLowerCase()}.`, data: await withPolicy(booking) });
}
