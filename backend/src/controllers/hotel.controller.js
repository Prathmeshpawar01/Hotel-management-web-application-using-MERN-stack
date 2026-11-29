import HotelInformation from '../models/HotelInformation.js';
import ApiError from '../utils/ApiError.js';

/** GET /api/hotel  (public) */
export async function getHotel(_req, res) {
  const hotel = await HotelInformation.findOne({ key: 'main' });
  if (!hotel) {
    throw new ApiError(404, 'Hotel information has not been set up yet. Run "npm run seed" in the backend folder.', 'HOTEL_NOT_SET_UP');
  }
  res.json({ success: true, data: hotel });
}

/** PUT /api/hotel  (admin) - updates any provided fields; creates the document if missing. */
export async function updateHotel(req, res) {
  const hotel = await HotelInformation.findOneAndUpdate(
    { key: 'main' },
    { $set: { ...req.body, isSeed: false } }, // once an admin edits it, it is no longer seed data
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  res.json({ success: true, message: 'Hotel information updated.', data: hotel });
}
