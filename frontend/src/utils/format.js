const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

/** Formats a number as Indian Rupees, e.g. 4800 -> "₹4,800". */
export function formatCurrency(amount) {
  return inrFormatter.format(Number(amount) || 0);
}

/** Formats a date (string or Date) as "12 Mar 2026". */
export function formatDate(value) {
  if (!value) return '';
  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** Today's date in the user's time zone as "YYYY-MM-DD" (the format <input type="date"> uses). */
export function todayISO() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 10);
}

/** Adds whole days to a "YYYY-MM-DD" string and returns a new "YYYY-MM-DD" string. */
export function addDaysISO(isoDate, days) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Number of nights between two "YYYY-MM-DD" dates. */
export function nightsBetween(checkIn, checkOut) {
  const start = new Date(`${checkIn}T00:00:00Z`);
  const end = new Date(`${checkOut}T00:00:00Z`);
  return Math.round((end - start) / 86400000);
}

/**
 * Formats a stay date (check-in or check-out). These are stored as midnight UTC,
 * so they are shown in UTC to avoid slipping to the previous day in some time zones.
 */
export function formatStayDate(value, options = {}) {
  if (!value) return '';
  return new Date(value).toLocaleDateString('en-IN', {
    weekday: options.weekday ? 'short' : undefined,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** Formats an exact moment, e.g. a cancellation deadline: "22 Dec 2026, 12:00 pm". */
export function formatDateTime(value) {
  if (!value) return '';
  return new Date(value).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
