import mongoose from 'mongoose';
import { BOOKING_PAYMENT_METHODS, BOOKING_STATUSES, PAYMENT_STATUSES, ROOM_TYPES } from '../constants.js';

const { Schema } = mongoose;

const bookingSchema = new Schema(
  {
    bookingCode: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
    // Snapshot: what the room was called and cost when booked, so old receipts stay correct.
    roomSnapshot: {
      name: { type: String, required: true },
      roomNumber: { type: String, required: true },
      type: { type: String, enum: ROOM_TYPES, required: true },
      pricePerNight: { type: Number, required: true },
    },
    checkIn: { type: Date, required: true },
    checkOut: { type: Date, required: true },
    nights: { type: Number, required: true, min: 1 },
    guests: { type: Number, required: true, min: 1 },
    pricing: {
      subtotal: { type: Number, required: true },
      taxPercent: { type: Number, required: true },
      tax: { type: Number, required: true },
      total: { type: Number, required: true },
    },
    status: { type: String, enum: BOOKING_STATUSES, default: 'Pending' },
    paymentMethod: { type: String, enum: BOOKING_PAYMENT_METHODS, default: 'Pay at Hotel' },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'Unpaid' },
    specialRequests: { type: String, trim: true, maxlength: 500 },
    cancellation: {
      requestedAt: Date,
      reason: { type: String, trim: true, maxlength: 500 },
      cancelledAt: Date,
      cancelledBy: { type: Schema.Types.ObjectId, ref: 'User' },
    },
  },
  { timestamps: true }
);

bookingSchema.index({ user: 1, createdAt: -1 });
bookingSchema.index({ status: 1, checkIn: 1 });
bookingSchema.index({ room: 1, checkIn: 1 });

export default mongoose.model('RoomBooking', bookingSchema);
