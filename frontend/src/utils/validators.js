// Client-side checks that mirror backend/src/validators/auth.validators.js.
// They give instant feedback; the backend always checks again.

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizePhone(value) {
  return value.replace(/[\s-]/g, '').replace(/^(\+91|91|0)(?=\d{10}$)/, '');
}

export function validateName(value) {
  const name = value.trim();
  if (!name) return 'Full name is required';
  if (name.length < 2) return 'Name must be at least 2 characters';
  if (name.length > 60) return 'Name must be 60 characters or fewer';
  return '';
}

export function validateEmail(value) {
  if (!value.trim()) return 'Email is required';
  if (!EMAIL_PATTERN.test(value.trim())) return 'Enter a valid email address';
  return '';
}

export function validatePhone(value) {
  if (!value.trim()) return 'Phone number is required';
  if (!/^[6-9]\d{9}$/.test(normalizePhone(value.trim()))) return 'Enter a valid 10-digit Indian mobile number';
  return '';
}

export function validatePassword(value) {
  if (!value) return 'Password is required';
  if (value.length < 8) return 'Password must be at least 8 characters';
  if (value.length > 72) return 'Password must be 72 characters or fewer';
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) return 'Password must include at least one letter and one number';
  return '';
}

/** Removes empty messages so `Object.keys(errors).length` counts real errors. */
export function compactErrors(errors) {
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message));
}

/** Same stay rules as the backend (utils/dates.js). Returns { checkIn?, checkOut? } messages. */
export function validateStayDates(checkIn, checkOut, today) {
  const errors = {};
  if (!checkIn) errors.checkIn = 'Choose a check-in date.';
  else if (checkIn < today) errors.checkIn = 'Check-in cannot be in the past.';
  if (!checkOut) errors.checkOut = 'Choose a check-out date.';
  else if (checkIn && checkOut <= checkIn) errors.checkOut = 'Check-out must be after check-in.';
  return errors;
}

/** "Free Wi-Fi, Bathtub,  TV" -> ["Free Wi-Fi", "Bathtub", "TV"] */
export function splitList(text) {
  return String(text || '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
}
