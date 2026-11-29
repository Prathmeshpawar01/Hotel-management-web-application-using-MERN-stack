import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { clearAuthCookie, setAuthCookie } from '../utils/token.js';

// Compared against when an email is not found, so a wrong email and a wrong password
// take about the same time. This stops attackers from discovering which emails exist.
const DUMMY_HASH = bcrypt.hashSync('timing-protection-placeholder', 12);

/** POST /api/auth/register  (public) */
export async function register(req, res) {
  const { name, email, phone, password } = req.body;

  if (await User.exists({ email })) {
    throw new ApiError(409, 'An account with this email already exists.', 'EMAIL_TAKEN', [
      { field: 'email', message: 'An account with this email already exists.' },
    ]);
  }

  // The role is always "customer" here. Admins are created only with `npm run create-admin`.
  const user = await User.create({ name, email, phone, password, role: 'customer' });

  setAuthCookie(res, user._id);
  res.status(201).json({ success: true, message: 'Account created.', data: { user } });
}

/** POST /api/auth/login  (public) */
export async function login(req, res) {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  const passwordMatches = await bcrypt.compare(password, user?.password ?? DUMMY_HASH);

  if (!user || !passwordMatches) {
    throw new ApiError(401, 'Email or password is incorrect.', 'INVALID_CREDENTIALS');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'This account has been deactivated. Please contact the hotel.', 'ACCOUNT_DISABLED');
  }

  setAuthCookie(res, user._id);
  res.json({ success: true, message: 'Logged in.', data: { user } });
}

/** POST /api/auth/logout  (public; clears the login cookie) */
export function logout(_req, res) {
  clearAuthCookie(res);
  res.json({ success: true, message: 'Logged out.' });
}

/** GET /api/auth/me  (logged-in users) */
export function me(req, res) {
  res.json({ success: true, data: { user: req.user } });
}
