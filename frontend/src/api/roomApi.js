import api from './axiosClient';

/**
 * Lists active rooms. Filters: type, guests, maxPrice, featured, page, limit.
 * Returns { items, total, page, pages }.
 * For date-based availability use searchAvailability() in bookingApi.js.
 */
export async function getRooms(params = {}) {
  const { data } = await api.get('/rooms', { params });
  return data.data;
}

export async function getRoom(id) {
  const { data } = await api.get(`/rooms/${id}`);
  return data.data;
}
