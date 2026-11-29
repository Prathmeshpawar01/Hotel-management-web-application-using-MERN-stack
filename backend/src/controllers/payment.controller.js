import Payment from '../models/Payment.js';
import { getPagination, pageResult } from '../utils/query.js';
import { recordPayment, refundPayment, revenueSummary } from '../services/payment.service.js';
import { addDays } from '../utils/dates.js';

/** POST /api/payments  (admin) - record money received at the hotel */
export async function create(req, res) {
  const payment = await recordPayment(req.user, req.body);
  res.status(201).json({ success: true, message: 'Payment recorded.', data: payment });
}

/** POST /api/payments/:id/refund  (admin) */
export async function refund(req, res) {
  const payment = await refundPayment(req.params.id, req.body.notes);
  res.json({ success: true, message: 'Payment marked as refunded.', data: payment });
}

/** GET /api/payments  (admin) */
export async function list(req, res) {
  const { status, refType } = req.validatedQuery;
  const filter = {};
  if (status) filter.status = status;
  if (refType) filter.refType = refType;

  const paging = getPagination(req.validatedQuery, { defaultLimit: 20 });
  const [items, total, revenue] = await Promise.all([
    Payment.find(filter)
      .populate('user', 'name email')
      .populate('recordedBy', 'name')
      .populate({ path: 'refId', select: 'bookingCode orderCode requestCode' })
      .sort({ createdAt: -1 })
      .skip(paging.skip)
      .limit(paging.limit),
    Payment.countDocuments(filter),
    revenueSummary(addDays(new Date(), -30)),
  ]);
  res.json({ success: true, data: { ...pageResult(items, total, paging), revenue } });
}
