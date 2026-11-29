import FoodItem from '../models/FoodItem.js';
import FoodOrder from '../models/FoodOrder.js';
import RoomBooking from '../models/RoomBooking.js';
import ApiError from '../utils/ApiError.js';
import { generateCode } from '../utils/codes.js';
import { hotelToday } from '../utils/dates.js';
import { roundMoney } from '../utils/query.js';
import { MAX_QUANTITY_PER_DISH, PARTY_CATEGORY_SLUG } from '../constants.js';
import { getHotelSettings } from './pricing.service.js';

/** Which status changes the kitchen (admin) may make. Delivered and Cancelled are final. */
const ADMIN_TRANSITIONS = {
  Placed: ['Preparing', 'Cancelled'],
  Preparing: ['Ready', 'Cancelled'],
  Ready: ['Delivered'],
  Delivered: [],
  Cancelled: [],
};

/**
 * Room delivery is only for guests staying at the hotel today: a Confirmed booking
 * whose stay includes today. The room number comes from that booking, never from the browser.
 */
export async function findCurrentStay(userId) {
  const today = hotelToday();
  return RoomBooking.findOne({
    user: userId,
    status: 'Confirmed',
    checkIn: { $lte: today },
    checkOut: { $gt: today },
  }).sort({ checkIn: -1 });
}

/**
 * Prices a cart using CURRENT database prices. Anything the browser says about prices is ignored.
 * Returns { lines, problems, pricing }. A problem is an item that cannot be ordered right now.
 */
export async function buildQuote({ items, serviceType }) {
  // Combine repeated lines for the same dish: [{A,1},{A,2}] -> {A: 3}
  const quantities = new Map();
  for (const { foodItem, quantity } of items) {
    quantities.set(foodItem, (quantities.get(foodItem) || 0) + quantity);
  }

  const docs = await FoodItem.find({ _id: { $in: [...quantities.keys()] } }).populate('category', 'name slug isActive');
  const byId = new Map(docs.map((doc) => [String(doc._id), doc]));

  const lines = [];
  const problems = [];
  for (const [id, quantity] of quantities) {
    const item = byId.get(id);
    const problem = (code, message) => problems.push({ foodItem: id, name: item?.name, code, message });

    if (!item || !item.category?.isActive) problem('NOT_FOUND', 'This dish is no longer on the menu.');
    else if (item.category.slug === PARTY_CATEGORY_SLUG) problem('CATERING_ONLY', `${item.name} is a Party Kitchen dish. Request it through catering.`);
    else if (!item.isAvailable) problem('UNAVAILABLE', `${item.name} is not available right now.`);
    else if (quantity > MAX_QUANTITY_PER_DISH) problem('TOO_MANY', `You can order up to ${MAX_QUANTITY_PER_DISH} of ${item.name}.`);
    else {
      lines.push({
        foodItem: item._id,
        name: item.name,
        unitPrice: item.price,
        quantity,
        lineTotal: roundMoney(item.price * quantity),
        isVeg: item.isVeg,
        image: item.image, // for display only; not stored on the order
      });
    }
  }

  const { charges } = await getHotelSettings();
  const subtotal = roundMoney(lines.reduce((sum, line) => sum + line.lineTotal, 0));
  const tax = roundMoney((subtotal * charges.foodTaxPercent) / 100);
  const deliveryCharge = serviceType === 'Room Delivery' && lines.length > 0 ? charges.roomDeliveryCharge : 0;

  return {
    lines,
    problems,
    pricing: {
      subtotal,
      taxPercent: charges.foodTaxPercent,
      tax,
      deliveryCharge,
      total: roundMoney(subtotal + tax + deliveryCharge),
    },
  };
}

/** Places an order after re-pricing and re-checking everything on the server. */
export async function placeOrder(user, body) {
  const { items, serviceType, paymentMethod, contactName, contactPhone, notes } = body;
  const quote = await buildQuote({ items, serviceType });

  if (quote.problems.length > 0) {
    throw new ApiError(
      400,
      'Some items in your cart need attention.',
      'CART_PROBLEMS',
      quote.problems.map((p) => ({ field: 'items', ...p }))
    );
  }

  if (paymentMethod === 'Cash on Delivery' && serviceType !== 'Room Delivery') {
    throw new ApiError(400, 'Cash on delivery is only available for room delivery.', 'VALIDATION_ERROR', [
      { field: 'paymentMethod', message: 'Choose Pay at Hotel for dine-in or takeaway.' },
    ]);
  }

  let roomNumber;
  if (serviceType === 'Room Delivery') {
    const stay = await findCurrentStay(user._id);
    if (!stay) {
      throw new ApiError(400, 'Room delivery is only for guests staying with us today. Choose dine-in or takeaway.', 'NOT_STAYING', [
        { field: 'serviceType', message: 'You do not have a confirmed stay today.' },
      ]);
    }
    roomNumber = stay.roomSnapshot.roomNumber;
  }

  return FoodOrder.create({
    orderCode: generateCode('OD'),
    user: user._id,
    items: quote.lines.map(({ image: _image, ...line }) => line),
    pricing: quote.pricing,
    serviceType,
    contact: { name: contactName || user.name, phone: contactPhone || user.phone, roomNumber },
    notes,
    status: 'Placed',
    statusHistory: [{ status: 'Placed', by: user._id }],
    paymentMethod,
    paymentStatus: 'Unpaid',
  });
}

/** Atomic status change: only applies if the order is still in one of `fromStatuses`. */
async function transition(orderId, fromStatuses, toStatus, byUserId) {
  const updated = await FoodOrder.findOneAndUpdate(
    { _id: orderId, status: { $in: fromStatuses } },
    { $set: { status: toStatus }, $push: { statusHistory: { status: toStatus, by: byUserId, at: new Date() } } },
    { new: true }
  );
  if (!updated) throw new ApiError(409, 'This order was updated a moment ago. Refresh and try again.', 'ORDER_CHANGED');
  return updated;
}

/** Customers can cancel only before the kitchen starts preparing. */
export async function cancelOrderByCustomer(user, orderId) {
  const order = await FoodOrder.findOne({ _id: orderId, user: user._id });
  if (!order) throw new ApiError(404, 'Order not found.', 'ORDER_NOT_FOUND');
  if (order.status !== 'Placed') {
    throw new ApiError(400, 'The kitchen has already started this order, so it cannot be cancelled online.', 'CANNOT_CANCEL');
  }
  return transition(order._id, ['Placed'], 'Cancelled', user._id);
}

export async function updateOrderStatusByAdmin(admin, orderId, newStatus) {
  const order = await FoodOrder.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found.', 'ORDER_NOT_FOUND');
  if (!ADMIN_TRANSITIONS[order.status].includes(newStatus)) {
    throw new ApiError(400, `An order that is ${order.status} cannot be changed to ${newStatus}.`, 'INVALID_TRANSITION');
  }
  return transition(order._id, [order.status], newStatus, admin._id);
}
