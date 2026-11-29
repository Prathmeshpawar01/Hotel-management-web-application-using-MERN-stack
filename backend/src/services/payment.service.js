import CateringRequest from '../models/CateringRequest.js';
import FoodOrder from '../models/FoodOrder.js';
import Payment from '../models/Payment.js';
import RoomBooking from '../models/RoomBooking.js';
import ApiError from '../utils/ApiError.js';
import { isDuplicateKeyError, runInTransaction } from './transaction.js';

/**
 * What can be paid, and how much. The amount always comes from the record itself
 * (server-calculated totals or the catering quote). Staff never type an amount.
 */
const REFERENCES = {
  RoomBooking: { model: RoomBooking, payable: ['Confirmed', 'Completed'], amount: (d) => d.pricing.total, label: 'bookings' },
  FoodOrder: { model: FoodOrder, payable: ['Placed', 'Preparing', 'Ready', 'Delivered'], amount: (d) => d.pricing.total, label: 'orders' },
  CateringRequest: { model: CateringRequest, payable: ['Confirmed'], amount: (d) => d.quotedAmount, label: 'catering requests' },
};

const alreadyPaid = () => new ApiError(409, 'This has already been marked as paid.', 'ALREADY_PAID');

/**
 * Records money received at the hotel. Creates a Payment (status "paid") and marks the
 * booking/order/catering request as Paid. Only these Payment records count as revenue.
 */
export async function recordPayment(admin, { refType, refId, method, notes }) {
  const config = REFERENCES[refType];
  const record = await config.model.findById(refId);
  if (!record) throw new ApiError(404, 'Record not found.', 'NOT_FOUND');
  if (!config.payable.includes(record.status)) {
    throw new ApiError(400, `Only ${config.payable.join(' or ')} ${config.label} can be marked as paid.`, 'NOT_PAYABLE');
  }
  if (record.paymentStatus === 'Paid') throw alreadyPaid();
  const amount = config.amount(record);
  if (!amount || amount <= 0) throw new ApiError(400, 'There is no amount to collect yet.', 'NO_AMOUNT');

  return runInTransaction(async (session) => {
    const marked = await config.model.findOneAndUpdate(
      { _id: refId, paymentStatus: { $ne: 'Paid' } },
      { $set: { paymentStatus: 'Paid' } },
      { new: true, session }
    );
    if (!marked) throw alreadyPaid();

    try {
      const [payment] = await Payment.create(
        [{ user: record.user, refType, refId, amount, method, status: 'paid', recordedBy: admin._id, notes }],
        { session }
      );
      return payment;
    } catch (error) {
      // Without transactions, undo the "Paid" mark by hand so the two records never disagree.
      if (!session) await config.model.updateOne({ _id: refId }, { $set: { paymentStatus: record.paymentStatus } });
      if (isDuplicateKeyError(error)) throw alreadyPaid();
      throw error;
    }
  });
}

/** Marks a payment as refunded. Refunded payments no longer count as revenue. */
export async function refundPayment(paymentId, notes) {
  const payment = await Payment.findById(paymentId);
  if (!payment) throw new ApiError(404, 'Payment not found.', 'PAYMENT_NOT_FOUND');
  if (payment.status !== 'paid') throw new ApiError(400, 'Only paid payments can be refunded.', 'NOT_REFUNDABLE');

  return runInTransaction(async (session) => {
    const updated = await Payment.findOneAndUpdate(
      { _id: paymentId, status: 'paid' },
      { $set: { status: 'refunded', ...(notes && { notes }) } },
      { new: true, session }
    );
    if (!updated) throw new ApiError(409, 'This payment was changed a moment ago. Refresh and try again.', 'PAYMENT_CHANGED');
    await REFERENCES[payment.refType].model.updateOne({ _id: payment.refId }, { $set: { paymentStatus: 'Refunded' } }, { session });
    return updated;
  });
}

/** Total verified revenue: the sum of payments with status "paid", overall, by type, and for the last 30 days. */
export async function revenueSummary(since30Days) {
  const [byType, recent] = await Promise.all([
    Payment.aggregate([{ $match: { status: 'paid' } }, { $group: { _id: '$refType', total: { $sum: '$amount' }, count: { $sum: 1 } } }]),
    Payment.aggregate([{ $match: { status: 'paid', createdAt: { $gte: since30Days } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
  ]);
  const breakdown = { RoomBooking: 0, FoodOrder: 0, CateringRequest: 0 };
  for (const row of byType) breakdown[row._id] = row.total;
  const total = Object.values(breakdown).reduce((sum, value) => sum + value, 0);
  return { total, last30Days: recent[0]?.total ?? 0, byType: breakdown, payments: byType.reduce((n, r) => n + r.count, 0) };
}
