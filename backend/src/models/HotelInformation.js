import mongoose from 'mongoose';

const { Schema } = mongoose;

/**
 * A single document (key: "main") holding the hotel details the admin can edit:
 * description, contact info, policies, restaurant info, offers, and pricing settings.
 */
const hotelSchema = new Schema(
  {
    key: { type: String, default: 'main', unique: true, immutable: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    tagline: { type: String, trim: true, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 2000 },
    heroImage: { type: String, trim: true },
    photos: [
      {
        _id: false,
        url: { type: String, required: true, trim: true },
        caption: { type: String, trim: true, maxlength: 100 },
      },
    ],
    address: {
      line1: { type: String, trim: true },
      line2: { type: String, trim: true },
      city: { type: String, trim: true },
      state: { type: String, trim: true },
      pincode: { type: String, trim: true },
      country: { type: String, trim: true, default: 'India' },
    },
    phone: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    checkInTime: { type: String, trim: true, default: '12:00 PM' },
    checkOutTime: { type: String, trim: true, default: '11:00 AM' },
    policies: [
      {
        _id: false,
        title: { type: String, required: true, trim: true },
        text: { type: String, required: true, trim: true },
      },
    ],
    restaurant: {
      name: { type: String, trim: true },
      cuisine: { type: String, trim: true },
      hours: { type: String, trim: true },
      description: { type: String, trim: true },
    },
    offers: [
      {
        _id: false,
        title: { type: String, required: true, trim: true },
        description: { type: String, required: true, trim: true },
      },
    ],
    // Pricing settings used by the server when calculating booking and order totals.
    // PLACEHOLDER RATES: confirm the GST rates that actually apply to your hotel.
    charges: {
      roomTaxPercent: { type: Number, min: 0, max: 28, default: 12 },
      foodTaxPercent: { type: Number, min: 0, max: 28, default: 5 },
      roomDeliveryCharge: { type: Number, min: 0, max: 1000, default: 30 },
    },
    // Free cancellation is allowed up to this many hours before check-in.
    cancellationFreeHours: { type: Number, min: 0, max: 168, default: 24 },
    isSeed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('HotelInformation', hotelSchema);
