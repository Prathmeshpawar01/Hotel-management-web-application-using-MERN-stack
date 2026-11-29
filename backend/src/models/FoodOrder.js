import mongoose from 'mongoose';
import { ORDER_PAYMENT_METHODS, ORDER_SERVICE_TYPES, ORDER_STATUSES, PAYMENT_STATUSES } from '../constants.js';

const { Schema } = mongoose;

const orderItemSchema = new Schema(
  {
    foodItem: { type: Schema.Types.ObjectId, ref: 'FoodItem', required: true },
    // Snapshot of name and price at the time of ordering
    name: { type: String, required: true },
    unitPrice: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1, max: 50 },
    lineTotal: { type: Number, required: true },
    isVeg: { type: Boolean, required: true },
  },
  { _id: false }
);

const orderSchema = new Schema(
  {
    orderCode: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    items: { type: [orderItemSchema], validate: (v) => v.length > 0 },
    pricing: {
      subtotal: { type: Number, required: true },
      taxPercent: { type: Number, required: true },
      tax: { type: Number, required: true },
      deliveryCharge: { type: Number, required: true },
      total: { type: Number, required: true },
    },
    serviceType: { type: String, enum: ORDER_SERVICE_TYPES, required: true },
    contact: {
      name: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      roomNumber: { type: String, trim: true },
    },
    notes: { type: String, trim: true, maxlength: 300 },
    status: { type: String, enum: ORDER_STATUSES, default: 'Placed' },
    statusHistory: [
      {
        _id: false,
        status: { type: String, enum: ORDER_STATUSES },
        at: { type: Date, default: Date.now },
        by: { type: Schema.Types.ObjectId, ref: 'User' },
      },
    ],
    paymentMethod: { type: String, enum: ORDER_PAYMENT_METHODS, required: true },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'Unpaid' },
  },
  { timestamps: true }
);

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('FoodOrder', orderSchema);
