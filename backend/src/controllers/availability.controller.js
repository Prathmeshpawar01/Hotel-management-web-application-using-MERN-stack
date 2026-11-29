import { checkRoomAvailability, searchAvailability } from '../services/availability.service.js';

/** GET /api/availability?checkIn&checkOut&guests&type&maxPrice  (public) */
export async function searchRooms(req, res) {
  const data = await searchAvailability(req.validatedQuery);
  res.json({ success: true, data });
}

/** GET /api/rooms/:id/availability?checkIn&checkOut&guests  (public) */
export async function checkRoom(req, res) {
  const data = await checkRoomAvailability(req.params.id, req.validatedQuery);
  res.json({ success: true, data });
}
