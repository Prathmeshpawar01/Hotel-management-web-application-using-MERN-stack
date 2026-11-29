import { z } from 'zod';
import { BOOKING_STATUSES, ROOM_TYPES } from '../constants.js';
import { objectId, paginationQuery } from './common.js';

// Detailed date rules (not in the past, check-out after check-in, max nights)
// are checked in utils/dates.js so every endpoint uses the same rules and messages.
const dateText = (label) => z.string({ required_error: `${label} is required` }).trim().regex(/^\d{4}-\d{2}-\d{2}$/, `${label} must look like 2026-12-24`);
const guests = z.coerce.number({ invalid_type_error: 'Guests must be a number' }).int().min(1, 'At least 1 guest').max(10, 'At most 10 guests');

export const availabilityQuerySchema = z.object({
  checkIn: dateText('Check-in date'),
  checkOut: dateText('Check-out date'),
  guests: guests.optional(),
  type: z.enum(ROOM_TYPES).optional(),
  maxPrice: z.coerce.number().positive().optional(),
});

export const roomAvailabilityQuerySchema = z.object({
  checkIn: dateText('Check-in date'),
  checkOut: dateText('Check-out date'),
  guests: guests.optional(),
});

export const createBookingSchema = z.object({
  room: objectId,
  checkIn: dateText('Check-in date'),
  checkOut: dateText('Check-out date'),
  guests,
  specialRequests: z.string().trim().max(500, 'Keep special requests under 500 characters').optional(),
});

export const cancelBookingSchema = z.object({
  reason: z.string().trim().max(500, 'Keep the reason under 500 characters').optional(),
});

export const myBookingsQuerySchema = z.object({
  view: z.enum(['upcoming', 'past', 'cancelled', 'all']).default('all'),
  ...paginationQuery,
});

export const adminBookingsQuerySchema = z.object({
  status: z.enum(BOOKING_STATUSES).optional(),
  view: z.enum(['upcoming', 'past', 'cancellation-requests', 'all']).default('all'),
  search: z.string().trim().max(40).optional(),
  ...paginationQuery,
});

export const updateBookingStatusSchema = z.object({
  status: z.enum(['Confirmed', 'Cancelled', 'Completed'], {
    errorMap: () => ({ message: 'Status must be Confirmed, Cancelled, or Completed' }),
  }),
});
