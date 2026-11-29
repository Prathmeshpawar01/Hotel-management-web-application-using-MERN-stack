import api from './axiosClient';

/** All matching rooms for a stay, each with `available` and server-calculated `pricing`. */
export async function searchAvailability(params) {
  const { data } = await api.get('/availability', { params });
  return data.data;
}

/** Checks one room. Returns { available, reason, message, nights, pricing }. */
export async function checkRoomAvailability(roomId, params) {
  const { data } = await api.get(`/rooms/${roomId}/availability`, { params });
  return data.data;
}

/** Sends only ids, dates, and guests. The server calculates the price. */
export async function createBooking(payload) {
  const { data } = await api.post('/bookings', payload);
  return data.data;
}

/** view: upcoming | past | cancelled | all */
export async function getMyBookings(params = {}) {
  const { data } = await api.get('/bookings/mine', { params });
  return data.data;
}

export async function getBooking(id) {
  const { data } = await api.get(`/bookings/${id}`);
  return data.data;
}

/** Returns { message, outcome: "CANCELLED" | "REQUESTED", booking }. */
export async function cancelBooking(id, reason) {
  const { data } = await api.post(`/bookings/${id}/cancel`, { reason: reason || undefined });
  return { message: data.message, ...data.data };
}
