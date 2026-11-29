import mongoose from 'mongoose';
import Room from '../models/Room.js';
import RoomBooking from '../models/RoomBooking.js';
import RoomNightLock from '../models/RoomNightLock.js';
import ApiError from '../utils/ApiError.js';
import { generateCode } from '../utils/codes.js';
import { checkInMoment, eachNight, hotelToday, parseStay } from '../utils/dates.js';
import { calculateStayPrice, getHotelSettings } from './pricing.service.js';
import { isDuplicateKeyError, runInTransaction, supportsTransactions } from './transaction.js';

const ACTIVE_STATUSES = ['Pending', 'Confirmed'];

/** Which status changes an admin may make. Cancelled and Completed are final. */
const ADMIN_TRANSITIONS = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Completed', 'Cancelled'],
  Cancelled: [],
  Completed: [],
};

const roomUnavailable = () =>
  new ApiError(409, 'Sorry, this room was just booked for some of these nights. Please choose other dates or another room.', 'ROOM_UNAVAILABLE');

/**
 * Claims every night of the stay. The unique { room, date } index on RoomNightLock
 * means that if another booking already holds any night, MongoDB rejects the insert.
 * Two customers clicking "Book" at the same moment cannot both succeed.
 */
async function reserveNights(roomId, bookingId, nights, session) {
  try {
    await RoomNightLock.insertMany(
      nights.map((date) => ({ room: roomId, date, booking: bookingId })),
      { session, ordered: true }
    );
  } catch (error) {
    if (isDuplicateKeyError(error)) throw roomUnavailable();
    throw error;
  }
}

/** Creates a booking after re-checking everything on the server. Never trusts prices from the browser. */
export async function createBooking(user, { room: roomId, checkIn: checkInText, checkOut: checkOutText, guests, specialRequests }) {
  const { checkIn, checkOut, nights } = parseStay(checkInText, checkOutText);

  const room = await Room.findById(roomId);
  if (!room || !room.isActive) throw new ApiError(404, 'This room does not exist or is no longer offered.', 'ROOM_NOT_FOUND');
  if (guests > room.maxOccupancy) {
    throw new ApiError(400, `This room fits up to ${room.maxOccupancy} guests.`, 'TOO_MANY_GUESTS', [
      { field: 'guests', message: `Maximum ${room.maxOccupancy} guests for this room.` },
    ]);
  }

  const settings = await getHotelSettings();
  const price = calculateStayPrice(room.pricePerNight, nights, settings.charges.roomTaxPercent);

  const bookingDoc = {
    _id: new mongoose.Types.ObjectId(),
    bookingCode: generateCode('BK'),
    user: user._id,
    room: room._id,
    roomSnapshot: { name: room.name, roomNumber: room.roomNumber, type: room.type, pricePerNight: room.pricePerNight },
    checkIn,
    checkOut,
    nights,
    guests,
    pricing: { subtotal: price.subtotal, taxPercent: price.taxPercent, tax: price.tax, total: price.total },
    status: 'Pending',
    paymentMethod: 'Pay at Hotel',
    paymentStatus: 'Unpaid',
    specialRequests,
  };
  const stayNights = eachNight(checkIn, checkOut);

  if (await supportsTransactions()) {
    // All or nothing: the night-locks and the booking are saved together.
    await runInTransaction(async (session) => {
      await reserveNights(room._id, bookingDoc._id, stayNights, session);
      await RoomBooking.create([bookingDoc], { session });
    });
  } else {
    // No transactions (standalone MongoDB): claim the nights first, and undo them if anything fails.
    try {
      await reserveNights(room._id, bookingDoc._id, stayNights);
      await RoomBooking.create(bookingDoc);
    } catch (error) {
      await RoomNightLock.deleteMany({ booking: bookingDoc._id });
      throw error;
    }
  }

  return RoomBooking.findById(bookingDoc._id);
}

/** Cancellation rules for one booking, so the customer can see them before cancelling. */
export function cancellationInfo(booking, settings, now = new Date()) {
  const checkInAt = checkInMoment(booking.checkIn, settings.checkInTime);
  const freeUntil = new Date(checkInAt.getTime() - settings.cancellationFreeHours * 60 * 60 * 1000);
  const active = ACTIVE_STATUSES.includes(booking.status);
  const notStarted = now < checkInAt;
  const alreadyRequested = Boolean(booking.cancellation?.requestedAt);

  return {
    checkInAt,
    freeCancellationUntil: freeUntil,
    freeCancellationHours: settings.cancellationFreeHours,
    canCancelNow: active && now < freeUntil,
    canRequestCancellation: active && now >= freeUntil && notStarted && !alreadyRequested,
    cancellationRequested: alreadyRequested && active,
  };
}

/** Attaches the cancellation rules to bookings for API responses. */
export async function withPolicy(bookings) {
  const settings = await getHotelSettings();
  const list = Array.isArray(bookings) ? bookings : [bookings];
  const result = list.map((b) => ({ ...b.toJSON(), policy: cancellationInfo(b, settings) }));
  return Array.isArray(bookings) ? result : result[0];
}

/**
 * Atomically moves a booking from one of `fromStatuses` to `toStatus`. If someone else
 * changed it a moment earlier, nothing is updated and the caller gets a 409.
 * Moving to Cancelled also deletes the night-locks, so the room becomes available again.
 */
async function transition(bookingId, fromStatuses, toStatus, extraSet = {}) {
  return runInTransaction(async (session) => {
    const updated = await RoomBooking.findOneAndUpdate(
      { _id: bookingId, status: { $in: fromStatuses } },
      { $set: { status: toStatus, ...extraSet } },
      { new: true, session }
    );
    if (!updated) {
      throw new ApiError(409, 'This booking was changed a moment ago. Refresh the page and try again.', 'BOOKING_CHANGED');
    }
    if (toStatus === 'Cancelled') {
      await RoomNightLock.deleteMany({ booking: bookingId }, { session });
    }
    return updated;
  });
}

/**
 * Customer cancellation:
 * - Before the free-cancellation deadline: cancelled immediately and the room is released.
 * - After the deadline but before check-in: a cancellation request is recorded for the hotel to review.
 */
export async function cancelByCustomer(user, bookingId, reason) {
  const booking = await RoomBooking.findOne({ _id: bookingId, user: user._id });
  if (!booking) throw new ApiError(404, 'Booking not found.', 'BOOKING_NOT_FOUND');

  const settings = await getHotelSettings();
  const policy = cancellationInfo(booking, settings);

  if (policy.canCancelNow) {
    const cancelled = await transition(booking._id, ACTIVE_STATUSES, 'Cancelled', {
      'cancellation.reason': reason,
      'cancellation.cancelledAt': new Date(),
      'cancellation.cancelledBy': user._id,
    });
    return { booking: cancelled, outcome: 'CANCELLED', message: 'Your booking has been cancelled.' };
  }

  if (policy.canRequestCancellation) {
    const updated = await RoomBooking.findOneAndUpdate(
      { _id: booking._id, status: { $in: ACTIVE_STATUSES }, 'cancellation.requestedAt': { $exists: false } },
      { $set: { 'cancellation.requestedAt': new Date(), 'cancellation.reason': reason } },
      { new: true }
    );
    if (!updated) throw new ApiError(409, 'A cancellation request was already sent for this booking.', 'ALREADY_REQUESTED');
    return {
      booking: updated,
      outcome: 'REQUESTED',
      message: 'The free cancellation period has passed, so your request was sent to the hotel for review.',
    };
  }

  if (policy.cancellationRequested) {
    throw new ApiError(409, 'A cancellation request was already sent for this booking.', 'ALREADY_REQUESTED');
  }
  throw new ApiError(400, 'This booking can no longer be cancelled online. Please contact the hotel.', 'CANNOT_CANCEL');
}

/** Admin status change with transition rules. */
export async function updateStatusByAdmin(admin, bookingId, newStatus) {
  const booking = await RoomBooking.findById(bookingId);
  if (!booking) throw new ApiError(404, 'Booking not found.', 'BOOKING_NOT_FOUND');

  const allowed = ADMIN_TRANSITIONS[booking.status];
  if (!allowed.includes(newStatus)) {
    throw new ApiError(400, `A ${booking.status} booking cannot be changed to ${newStatus}.`, 'INVALID_TRANSITION');
  }
  if (newStatus === 'Completed' && booking.checkIn > hotelToday()) {
    throw new ApiError(400, 'A booking can only be completed on or after its check-in date.', 'INVALID_TRANSITION');
  }

  const extra =
    newStatus === 'Cancelled' ? { 'cancellation.cancelledAt': new Date(), 'cancellation.cancelledBy': admin._id } : {};
  return transition(booking._id, [booking.status], newStatus, extra);
}
