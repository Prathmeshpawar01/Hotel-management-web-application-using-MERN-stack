import mongoose from 'mongoose';

const { Schema } = mongoose;

/** Customer reviews. New reviews stay hidden until an admin approves them. */
const reviewSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    booking: { type: Schema.Types.ObjectId, ref: 'RoomBooking' },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true, minlength: 10, maxlength: 1000 },
    isApproved: { type: Boolean, default: false },
    isSeed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// At most one review per booking (reviews without a booking are not limited by this index).
reviewSchema.index({ booking: 1 }, { unique: true, partialFilterExpression: { booking: { $type: 'objectId' } } });
reviewSchema.index({ isApproved: 1, createdAt: -1 });

export default mongoose.model('Review', reviewSchema);
