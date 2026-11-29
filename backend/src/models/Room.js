import mongoose from 'mongoose';
import { ROOM_TYPES } from '../constants.js';

/**
 * One physical, bookable room (e.g. "Room 201, Deluxe King").
 * `isActive` only says whether the room is offered at all (e.g. not under renovation).
 * Availability for specific dates comes from RoomNightLock, never from this document.
 */
const roomSchema = new mongoose.Schema(
  {
    roomNumber: { type: String, required: true, unique: true, trim: true, maxlength: 10 },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    type: { type: String, required: true, enum: ROOM_TYPES },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    pricePerNight: { type: Number, required: true, min: 1 },
    bedType: { type: String, required: true, trim: true, maxlength: 50 },
    maxOccupancy: { type: Number, required: true, min: 1, max: 10 },
    facilities: [{ type: String, trim: true, maxlength: 50 }],
    images: [{ type: String, trim: true }],
    isActive: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    isSeed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

roomSchema.index({ isActive: 1, type: 1, pricePerNight: 1 });

export default mongoose.model('Room', roomSchema);
