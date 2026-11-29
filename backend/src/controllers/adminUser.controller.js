import CateringRequest from '../models/CateringRequest.js';
import FoodOrder from '../models/FoodOrder.js';
import RoomBooking from '../models/RoomBooking.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { escapeRegex, getPagination, pageResult } from '../utils/query.js';

/** GET /api/users  (admin) - filters: role, active, search (name, email, phone) */
export async function listUsers(req, res) {
  const { role, active, search, includeSeed } = req.validatedQuery;
  const filter = {};
  if (role !== 'all') filter.role = role;
  if (active) filter.isActive = active === 'true';
  if (includeSeed !== 'true') filter.isSeed = { $ne: true };
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: pattern }, { email: pattern }, { phone: pattern }];
  }

  const paging = getPagination(req.validatedQuery, { defaultLimit: 20 });
  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(paging.skip).limit(paging.limit),
    User.countDocuments(filter),
  ]);
  res.json({ success: true, data: pageResult(items, total, paging) });
}

/** GET /api/users/:id  (admin) - profile plus activity counts */
export async function getUser(req, res) {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found.', 'USER_NOT_FOUND');
  const [bookings, orders, catering] = await Promise.all([
    RoomBooking.countDocuments({ user: user._id }),
    FoodOrder.countDocuments({ user: user._id }),
    CateringRequest.countDocuments({ user: user._id }),
  ]);
  res.json({ success: true, data: { user, activity: { bookings, orders, catering } } });
}

/**
 * PATCH /api/users/:id/status  (admin) - activate or deactivate a customer.
 * Deactivated customers cannot log in, and their current sessions stop working at once.
 */
export async function setUserStatus(req, res) {
  if (String(req.params.id) === String(req.user._id)) {
    throw new ApiError(400, 'You cannot deactivate your own account.', 'SELF_UPDATE');
  }
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found.', 'USER_NOT_FOUND');
  if (user.role !== 'customer') {
    throw new ApiError(400, 'Admin accounts are managed from the server, not from the dashboard.', 'NOT_A_CUSTOMER');
  }

  user.isActive = req.body.isActive;
  await user.save();
  res.json({ success: true, message: user.isActive ? 'Customer activated.' : 'Customer deactivated.', data: user });
}
