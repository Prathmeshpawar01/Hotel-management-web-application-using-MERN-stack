/** Makes user text safe to use inside a regular expression (prevents regex injection). */
export function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** "Room Service & Laundry" -> "room-service-and-laundry" */
export function slugify(text) {
  return String(text)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/** Reads page and limit safely with sensible caps. */
export function getPagination({ page, limit } = {}, { defaultLimit = 24, maxLimit = 100 } = {}) {
  const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
  const safeLimit = Math.min(maxLimit, Math.max(1, Number.parseInt(limit, 10) || defaultLimit));
  return { page: safePage, limit: safeLimit, skip: (safePage - 1) * safeLimit };
}

/** Standard list response: { items, total, page, pages } */
export function pageResult(items, total, { page, limit }) {
  return { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) };
}

/** Rounds money to 2 decimal places. */
export function roundMoney(value) {
  return Math.round(value * 100) / 100;
}
