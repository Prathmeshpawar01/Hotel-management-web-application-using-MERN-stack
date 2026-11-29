import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { setAuthCookie } from '../utils/token.js';

/** PATCH /api/users/me  (logged-in users) - update name and/or phone. Email and role cannot change here. */
export async function updateMe(req, res) {
  const { name, phone } = req.body;
  if (name !== undefined) req.user.name = name;
  if (phone !== undefined) req.user.phone = phone;
  await req.user.save();

  res.json({ success: true, message: 'Profile updated.', data: { user: req.user } });
}

/** PATCH /api/users/me/password  (logged-in users) */
export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  if (!(await user.comparePassword(currentPassword))) {
    throw new ApiError(400, 'Your current password is incorrect.', 'WRONG_PASSWORD', [
      { field: 'currentPassword', message: 'Your current password is incorrect.' },
    ]);
  }

  user.password = newPassword; // hashed by the model's pre-save hook
  await user.save();

  // Sessions on other devices stop working (see authenticate.js). Keep this one logged in.
  setAuthCookie(res, user._id);
  res.json({ success: true, message: 'Password changed.' });
}
