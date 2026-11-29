import { env } from '../config/env.js';
import ApiError from './ApiError.js';

/*
 * Stay dates are "date only" values (no time). They are stored as midnight UTC
 * of that calendar date, e.g. "2026-12-24" -> 2026-12-24T00:00:00.000Z.
 * This avoids time-zone surprises: the same date means the same night everywhere.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const MAX_NIGHTS = 30;
export const MAX_DAYS_AHEAD = 365;

/** "2026-12-24" -> Date at midnight UTC, or null if the text is not a real date. */
export function parseDateOnly(text) {
  if (typeof text !== 'string' || !DATE_PATTERN.test(text)) return null;
  const date = new Date(`${text}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== text ? null : date;
}

/** Date -> "2026-12-24" */
export function toDateOnlyString(date) {
  return date.toISOString().slice(0, 10);
}

export function addDays(date, days) {
  return new Date(date.getTime() + days * DAY_MS);
}

/** Today's date at the hotel, as midnight UTC. */
export function hotelToday(now = new Date()) {
  const local = new Date(now.getTime() + env.HOTEL_UTC_OFFSET_MINUTES * 60 * 1000);
  return parseDateOnly(local.toISOString().slice(0, 10));
}

export function nightsBetween(checkIn, checkOut) {
  return Math.round((checkOut.getTime() - checkIn.getTime()) / DAY_MS);
}

/** Every night of a stay: check-in date up to (not including) the check-out date. */
export function eachNight(checkIn, checkOut) {
  const nights = [];
  for (let day = checkIn; day < checkOut; day = addDays(day, 1)) nights.push(day);
  return nights;
}

/**
 * Checks the stay rules and returns parsed dates and the number of nights.
 * Rules: real dates, check-in not in the past, check-out after check-in,
 * at most MAX_NIGHTS nights, and at most MAX_DAYS_AHEAD days in advance.
 */
export function parseStay(checkInText, checkOutText) {
  const checkIn = parseDateOnly(checkInText);
  const checkOut = parseDateOnly(checkOutText);
  const fieldError = (field, message) => new ApiError(400, message, 'INVALID_DATES', [{ field, message }]);

  if (!checkIn) throw fieldError('checkIn', 'Enter a valid check-in date (YYYY-MM-DD).');
  if (!checkOut) throw fieldError('checkOut', 'Enter a valid check-out date (YYYY-MM-DD).');

  const today = hotelToday();
  if (checkIn < today) throw fieldError('checkIn', 'Check-in cannot be in the past.');
  if (checkOut <= checkIn) throw fieldError('checkOut', 'Check-out must be after check-in.');
  if (checkIn > addDays(today, MAX_DAYS_AHEAD)) {
    throw fieldError('checkIn', `Bookings open up to ${MAX_DAYS_AHEAD} days ahead.`);
  }

  const nights = nightsBetween(checkIn, checkOut);
  if (nights > MAX_NIGHTS) throw fieldError('checkOut', `A single booking can be at most ${MAX_NIGHTS} nights.`);

  return { checkIn, checkOut, nights };
}

/** "12:00 PM" -> minutes after midnight (720). Falls back to noon if the text is unusual. */
export function parseClockTime(text) {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(String(text || '').trim());
  if (!match) return 12 * 60;
  let hours = Number(match[1]) % 12;
  if (match[3].toUpperCase() === 'PM') hours += 12;
  return hours * 60 + Number(match[2]);
}

/** The real moment check-in opens: the check-in date at the hotel's check-in time, in the hotel's time zone. */
export function checkInMoment(checkInDate, checkInTimeText) {
  const minutes = parseClockTime(checkInTimeText) - env.HOTEL_UTC_OFFSET_MINUTES;
  return new Date(checkInDate.getTime() + minutes * 60 * 1000);
}
