import Room from '../models/Room.js';
import RoomBooking from '../models/RoomBooking.js';
import ApiError from '../utils/ApiError.js';
import { getPagination, pageResult } from '../utils/query.js';
import { wantsAdminView } from '../middleware/authenticate.js';

/**
 * GET /api/rooms  (public; admins may add ?includeInactive=true)
 * Filters: type, guests, maxPrice, featured, page, limit.
 * Date-based availability is a separate endpoint: GET /api/availability.
 */
export async function listRooms(req, res) {
  const q = req.validatedQuery;
  const filter = {};

  if (!wantsAdminView(req)) filter.isActive = true;
  if (q.type) filter.type = q.type;
  if (q.guests) filter.maxOccupancy = { $gte: q.guests };
  if (q.maxPrice) filter.pricePerNight = { $lte: q.maxPrice };
  if (q.featured === 'true') filter.isFeatured = true;

  const paging = getPagination(q);
  const [items, total] = await Promise.all([
    Room.find(filter).sort({ pricePerNight: 1, roomNumber: 1 }).skip(paging.skip).limit(paging.limit),
    Room.countDocuments(filter),
  ]);

  res.json({ success: true, data: pageResult(items, total, paging) });
}

/** GET /api/rooms/:id  (public; inactive rooms are visible to admins only) */
export async function getRoom(req, res) {
  const room = await Room.findById(req.params.id);
  if (!room || (!room.isActive && req.user?.role !== 'admin')) {
    throw new ApiError(404, 'This room does not exist or is no longer offered.', 'ROOM_NOT_FOUND');
  }
  res.json({ success: true, data: room });
}

/** POST /api/rooms  (admin) */
export async function createRoom(req, res) {
  const room = await Room.create(req.body);
  res.status(201).json({ success: true, message: 'Room created.', data: room });
}

/** PATCH /api/rooms/:id  (admin) */
export async function updateRoom(req, res) {
  const room = await Room.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!room) throw new ApiError(404, 'Room not found.', 'ROOM_NOT_FOUND');
  res.json({ success: true, message: 'Room updated.', data: room });
}

/**
 * DELETE /api/rooms/:id  (admin)
 * Rooms with any booking history cannot be deleted, so past records stay intact.
 * Deactivate them instead (isActive: false).
 */
export async function deleteRoom(req, res) {
  const room = await Room.findById(req.params.id);
  if (!room) throw new ApiError(404, 'Room not found.', 'ROOM_NOT_FOUND');

  if (await RoomBooking.exists({ room: room._id })) {
    throw new ApiError(409, 'This room has bookings, so it cannot be deleted. Deactivate it instead.', 'ROOM_HAS_BOOKINGS');
  }

  await room.deleteOne();
  res.json({ success: true, message: 'Room deleted.' });
}
