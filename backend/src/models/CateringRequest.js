import mongoose from 'mongoose';
import { CATERING_EVENT_TYPES, CATERING_STATUSES, FOOD_PREFERENCES, PAYMENT_STATUSES } from '../constants.js';

const { Schema } = mongoose;

const cateringSchema = new Schema(
  {
    requestCode: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    eventDate: { type: Date, required: true },
    eventType: { type: String, enum: CATERING_EVENT_TYPES, required: true },
    guestCount: { type: Number, required: true, min: 10, max: 1000 },
    foodPreference: { type: String, enum: FOOD_PREFERENCES, required: true },
    selectedItems: [
      {
        _id: false,
        foodItem: { type: Schema.Types.ObjectId, ref: 'FoodItem' },
        name: String,
        unitPrice: Number,
      },
    ],
    estimatedBudget: { type: Number, min: 0 },
    specialRequests: { type: String, trim: true, maxlength: 1000 },
    contactPhone: { type: String, trim: true },
    status: { type: String, enum: CATERING_STATUSES, default: 'Submitted' },
    adminNotes: { type: String, trim: true, maxlength: 1000 },
    quotedAmount: { type: Number, min: 0 },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'Unpaid' },
  },
  { timestamps: true }
);

cateringSchema.index({ user: 1, createdAt: -1 });
cateringSchema.index({ status: 1, eventDate: 1 });

export default mongoose.model('CateringRequest', cateringSchema);
