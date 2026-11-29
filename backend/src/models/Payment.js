import mongoose from 'mongoose';
import { PAYMENT_RECORD_METHODS, PAYMENT_RECORD_STATUSES, PAYMENT_REF_TYPES } from '../constants.js';

const { Schema } = mongoose;

/**
 * A record of money actually received (or refunded). Revenue on the admin dashboard
 * is the sum of payments with status "paid" only, never of unpaid or cancelled bookings and orders.
 */
const paymentSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    refType: { type: String, enum: PAYMENT_REF_TYPES, required: true },
    refId: { type: Schema.Types.ObjectId, refPath: 'refType', required: true },
    amount: { type: Number, required: true, min: 0 },
    method: { type: String, enum: PAYMENT_RECORD_METHODS, required: true },
    status: { type: String, enum: PAYMENT_RECORD_STATUSES, default: 'paid' },
    recordedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    providerRef: { type: String, trim: true }, // online payments only, after server-side verification
    notes: { type: String, trim: true, maxlength: 300 },
  },
  { timestamps: true }
);

paymentSchema.index({ status: 1, createdAt: -1 });
paymentSchema.index({ refType: 1, refId: 1 });
// Database-level guarantee: at most one "paid" payment per booking, order, or catering request.
paymentSchema.index(
  { refId: 1, refType: 1 },
  { unique: true, partialFilterExpression: { status: 'paid' }, name: 'one_paid_payment_per_reference' }
);

export default mongoose.model('Payment', paymentSchema);
