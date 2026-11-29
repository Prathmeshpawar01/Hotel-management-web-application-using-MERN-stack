import FoodOrder from '../models/FoodOrder.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { escapeRegex, getPagination, pageResult } from '../utils/query.js';
import { buildQuote, cancelOrderByCustomer, findCurrentStay, placeOrder, updateOrderStatusByAdmin } from '../services/order.service.js';

const ACTIVE = ['Placed', 'Preparing', 'Ready'];

/**
 * POST /api/orders/quote  (public; login optional)
 * Prices the cart with current database prices and reports items that cannot be ordered.
 * Logged-in users also learn whether room delivery is possible for them today.
 */
export async function quote(req, res) {
  const result = await buildQuote(req.body);

  let roomDelivery = { eligible: false, reason: 'LOGIN_REQUIRED' };
  if (req.user?.role === 'customer') {
    const stay = await findCurrentStay(req.user._id);
    roomDelivery = stay
      ? { eligible: true, roomNumber: stay.roomSnapshot.roomNumber }
      : { eligible: false, reason: 'NO_STAY_TODAY' };
  }

  res.json({ success: true, data: { ...result, roomDelivery } });
}

/** POST /api/orders  (customer) */
export async function create(req, res) {
  const order = await placeOrder(req.user, req.body);
  res.status(201).json({ success: true, message: 'Order placed. The kitchen has received it.', data: order });
}

/** GET /api/orders/mine?view=active|past|all  (own orders only) */
export async function listMine(req, res) {
  const { view } = req.validatedQuery;
  const filter = { user: req.user._id };
  if (view === 'active') filter.status = { $in: ACTIVE };
  if (view === 'past') filter.status = { $nin: ACTIVE };

  const paging = getPagination(req.validatedQuery, { defaultLimit: 20 });
  const [items, total] = await Promise.all([
    FoodOrder.find(filter).sort({ createdAt: -1 }).skip(paging.skip).limit(paging.limit),
    FoodOrder.countDocuments(filter),
  ]);
  res.json({ success: true, data: pageResult(items, total, paging) });
}

/** GET /api/orders/:id  (owner or admin; other customers get 404) */
export async function getOne(req, res) {
  const isAdmin = req.user.role === 'admin';
  const filter = isAdmin ? { _id: req.params.id } : { _id: req.params.id, user: req.user._id };
  let query = FoodOrder.findOne(filter);
  if (isAdmin) query = query.populate('user', 'name email phone');
  const order = await query;
  if (!order) throw new ApiError(404, 'Order not found.', 'ORDER_NOT_FOUND');
  res.json({ success: true, data: order });
}

/** POST /api/orders/:id/cancel  (owner, only while status is Placed) */
export async function cancel(req, res) {
  const order = await cancelOrderByCustomer(req.user, req.params.id);
  res.json({ success: true, message: 'Your order has been cancelled.', data: order });
}

/** GET /api/orders  (admin) - filters: status, view=active, search (code, name, email) */
export async function listAll(req, res) {
  const { status, view, search } = req.validatedQuery;
  const filter = {};
  if (status) filter.status = status;
  else if (view === 'active') filter.status = { $in: ACTIVE };
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    const userIds = await User.find({ $or: [{ name: pattern }, { email: pattern }] }).distinct('_id');
    filter.$or = [{ orderCode: pattern }, { user: { $in: userIds } }];
  }

  const paging = getPagination(req.validatedQuery, { defaultLimit: 20 });
  const [items, total] = await Promise.all([
    FoodOrder.find(filter)
      .populate('user', 'name email phone')
      .sort({ createdAt: view === 'active' ? 1 : -1 }) // active: oldest first, like a kitchen queue
      .skip(paging.skip)
      .limit(paging.limit),
    FoodOrder.countDocuments(filter),
  ]);
  res.json({ success: true, data: pageResult(items, total, paging) });
}

/** PATCH /api/orders/:id/status  (admin) */
export async function updateStatus(req, res) {
  const order = await updateOrderStatusByAdmin(req.user, req.params.id, req.body.status);
  await order.populate('user', 'name email phone');
  res.json({ success: true, message: `Order marked ${order.status.toLowerCase()}.`, data: order });
}
