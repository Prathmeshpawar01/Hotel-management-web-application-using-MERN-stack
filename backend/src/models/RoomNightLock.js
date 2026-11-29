import mongoose from 'mongoose';

/**
 * One document per room per booked night. The UNIQUE index on { room, date }
 * makes it impossible for two bookings to hold the same night: the second insert
 * fails with a duplicate-key error. This is what prevents double booking (see booking.service.js).
 * `date` is always stored as midnight UTC of that night.
 */
const lockSchema = new mongoose.Schema(
  {
    room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
    date: { type: Date, required: true },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'RoomBooking', required: true },
  },
  { timestamps: true }
);

lockSchema.index({ room: 1, date: 1 }, { unique: true });
lockSchema.index({ booking: 1 });

export default mongoose.model('RoomNightLock', lockSchema);
