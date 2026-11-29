import Review from '../models/Review.js';
import RoomBooking from '../models/RoomBooking.js';
import ApiError from '../utils/ApiError.js';
import { getPagination, pageResult } from '../utils/query.js';

/** Stops one customer flooding the moderation queue. */
export const MAX_PENDING_REVIEWS = 3;

/** "Priya Sharma" -> "Priya S." so full names are not shown publicly. */
function publicName(fullName) {
  if (!fullName) return 'Hotel guest';
  const [first, ...rest] = fullName.trim().split(/\s+/);
  return rest.length ? `${first} ${rest[rest.length - 1][0].toUpperCase()}.` : first;
}

/** GET /api/reviews  (public) - approved reviews only, with the average rating. */
export async function listApprovedReviews(req, res) {
  const filter = { isApproved: true };
  const paging = getPagination(req.validatedQuery, { defaultLimit: 12 });

  const [docs, total, stats] = await Promise.all([
    Review.find(filter).populate('user', 'name').sort({ createdAt: -1 }).skip(paging.skip).limit(paging.limit).lean(),
    Review.countDocuments(filter),
    Review.aggregate([{ $match: filter }, { $group: { _id: null, average: { $avg: '$rating' } } }]),
  ]);

  const items = docs.map((review) => ({
    _id: review._id,
    rating: review.rating,
    comment: review.comment,
    createdAt: review.createdAt,
    authorName: publicName(review.user?.name),
  }));

  const averageRating = stats[0] ? Math.round(stats[0].average * 10) / 10 : 0;
  res.json({ success: true, data: { ...pageResult(items, total, paging), averageRating } });
}

/** POST /api/reviews  (customers) - saved as pending until an admin approves it. */
export async function createReview(req, res) {
  const { rating, comment, booking: bookingId } = req.body;

  if ((await Review.countDocuments({ user: req.user._id, isApproved: false })) >= MAX_PENDING_REVIEWS) {
    throw new ApiError(429, `You have ${MAX_PENDING_REVIEWS} reviews waiting for approval. Please wait until the hotel has read them.`, 'TOO_MANY_PENDING');
  }

  if (bookingId) {
    const booking = await RoomBooking.findOne({ _id: bookingId, user: req.user._id });
    if (!booking) throw new ApiError(404, 'Booking not found.', 'BOOKING_NOT_FOUND');
    if (booking.status !== 'Completed') {
      throw new ApiError(400, 'You can review a stay after you check out.', 'STAY_NOT_COMPLETED');
    }
    if (await Review.exists({ booking: bookingId })) {
      throw new ApiError(409, 'You have already reviewed this stay.', 'ALREADY_REVIEWED');
    }
  }

  const review = await Review.create({ user: req.user._id, booking: bookingId, rating, comment });
  res.status(201).json({
    success: true,
    message: 'Thank you. Your review will appear after the hotel approves it.',
    data: review,
  });
}

/** GET /api/reviews/admin  (admin) - all reviews, filterable by status. */
export async function listAllReviews(req, res) {
  const { status } = req.validatedQuery;
  const filter = status === 'all' ? {} : { isApproved: status === 'approved' };
  const paging = getPagination(req.validatedQuery, { defaultLimit: 20 });

  const [items, total] = await Promise.all([
    Review.find(filter).populate('user', 'name email').sort({ createdAt: -1 }).skip(paging.skip).limit(paging.limit),
    Review.countDocuments(filter),
  ]);
  res.json({ success: true, data: pageResult(items, total, paging) });
}

/** PATCH /api/reviews/:id  (admin) - approve or hide a review. */
export async function moderateReview(req, res) {
  const review = await Review.findByIdAndUpdate(req.params.id, { isApproved: req.body.isApproved }, { new: true });
  if (!review) throw new ApiError(404, 'Review not found.', 'REVIEW_NOT_FOUND');
  res.json({ success: true, message: review.isApproved ? 'Review approved.' : 'Review hidden.', data: review });
}

/** DELETE /api/reviews/:id  (admin) */
export async function deleteReview(req, res) {
  const review = await Review.findByIdAndDelete(req.params.id);
  if (!review) throw new ApiError(404, 'Review not found.', 'REVIEW_NOT_FOUND');
  res.json({ success: true, message: 'Review deleted.' });
}

/** GET /api/reviews/mine  (customer) - your own reviews, including ones waiting for approval. */
export async function listMyReviews(req, res) {
  const items = await Review.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50);
  res.json({ success: true, data: items });
}
