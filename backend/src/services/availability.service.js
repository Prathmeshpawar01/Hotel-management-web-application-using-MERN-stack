import Room from '../models/Room.js';
import RoomNightLock from '../models/RoomNightLock.js';
import ApiError from '../utils/ApiError.js';
import { parseStay, toDateOnlyString } from '../utils/dates.js';
import { calculateStayPrice, getHotelSettings } from './pricing.service.js';

/*
 * A room is available for a stay if NONE of its nights in [checkIn, checkOut) has a lock.
 * Locks exist only for Pending and Confirmed bookings; cancelling a booking deletes them.
 * This file only READS availability. Reserving nights safely happens in booking.service.js.
 */

/** Ids of rooms that have at least one locked night in the stay. */
async function findBookedRoomIds(checkIn, checkOut, roomIds) {
  const filter = { date: { $gte: checkIn, $lt: checkOut } };
  if (roomIds) filter.room = { $in: roomIds };
  const ids = await RoomNightLock.distinct('room', filter);
  return new Set(ids.map(String));
}

/**
 * Searches active rooms for a stay. Every room that matches the filters is returned
 * with `available: true/false` and the server-calculated price for the stay.
 */
export async function searchAvailability({ checkIn: checkInText, checkOut: checkOutText, guests, type, maxPrice }) {
  const { checkIn, checkOut, nights } = parseStay(checkInText, checkOutText);

  const filter = { isActive: true };
  if (guests) filter.maxOccupancy = { $gte: guests };
  if (type) filter.type = type;
  if (maxPrice) filter.pricePerNight = { $lte: maxPrice };

  const [rooms, settings] = await Promise.all([
    Room.find(filter).sort({ pricePerNight: 1, roomNumber: 1 }).lean(),
    getHotelSettings(),
  ]);
  const booked = await findBookedRoomIds(checkIn, checkOut, rooms.map((r) => r._id));

  const items = rooms
    .map((room) => ({
      ...room,
      available: !booked.has(String(room._id)),
      pricing: calculateStayPrice(room.pricePerNight, nights, settings.charges.roomTaxPercent),
    }))
    .sort((a, b) => Number(b.available) - Number(a.available)); // available rooms first

  return {
    checkIn: toDateOnlyString(checkIn),
    checkOut: toDateOnlyString(checkOut),
    nights,
    availableCount: items.filter((r) => r.available).length,
    items,
  };
}

/**
 * Checks one room for a stay. Returns { available, reason, nights, pricing }.
 * reason is one of: null, "BOOKED", "TOO_MANY_GUESTS".
 */
export async function checkRoomAvailability(roomId, { checkIn: checkInText, checkOut: checkOutText, guests }) {
  const { checkIn, checkOut, nights } = parseStay(checkInText, checkOutText);

  const room = await Room.findById(roomId).lean();
  if (!room || !room.isActive) throw new ApiError(404, 'This room does not exist or is no longer offered.', 'ROOM_NOT_FOUND');

  const settings = await getHotelSettings();
  const pricing = calculateStayPrice(room.pricePerNight, nights, settings.charges.roomTaxPercent);
  const result = { roomId: room._id, checkIn: toDateOnlyString(checkIn), checkOut: toDateOnlyString(checkOut), nights, pricing };

  if (guests && guests > room.maxOccupancy) {
    return { ...result, available: false, reason: 'TOO_MANY_GUESTS', message: `This room fits up to ${room.maxOccupancy} guests.` };
  }

  const booked = await findBookedRoomIds(checkIn, checkOut, [room._id]);
  if (booked.size > 0) {
    return { ...result, available: false, reason: 'BOOKED', message: 'This room is already booked for some of these nights.' };
  }

  return { ...result, available: true, reason: null, message: 'Available for your dates.' };
}
