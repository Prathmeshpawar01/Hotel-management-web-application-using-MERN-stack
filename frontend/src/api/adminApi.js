import api from './axiosClient';

// Every function here calls an admin-only endpoint. The server checks the role on every request.
const body = (response) => response.data.data;

// ---------- Dashboard ----------
export const getStats = async () => body(await api.get('/admin/stats'));

// ---------- Bookings ----------
export const listBookings = async (params) => body(await api.get('/bookings', { params }));
export const setBookingStatus = async (id, status) => body(await api.patch(`/bookings/${id}/status`, { status }));

// ---------- Food orders ----------
export const listOrders = async (params) => body(await api.get('/orders', { params }));
export const setOrderStatus = async (id, status) => body(await api.patch(`/orders/${id}/status`, { status }));

// ---------- Catering ----------
export const listCatering = async (params) => body(await api.get('/catering', { params }));
export const updateCatering = async (id, payload) => body(await api.patch(`/catering/${id}`, payload));

// ---------- Payments ----------
export const listPayments = async (params) => body(await api.get('/payments', { params }));
export const recordPayment = async (payload) => body(await api.post('/payments', payload));
export const refundPayment = async (id, notes) => body(await api.post(`/payments/${id}/refund`, { notes }));

// ---------- Rooms ----------
export const listRoomsAdmin = async (params) => body(await api.get('/rooms', { params: { includeInactive: 'true', limit: 100, ...params } }));
export const createRoom = async (payload) => body(await api.post('/rooms', payload));
export const updateRoom = async (id, payload) => body(await api.patch(`/rooms/${id}`, payload));
export const deleteRoom = async (id) => api.delete(`/rooms/${id}`);

// ---------- Menu ----------
export const listCategoriesAdmin = async () => body(await api.get('/food-categories', { params: { includeInactive: 'true' } }));
export const createCategory = async (payload) => body(await api.post('/food-categories', payload));
export const updateCategory = async (id, payload) => body(await api.patch(`/food-categories/${id}`, payload));
export const deleteCategory = async (id) => api.delete(`/food-categories/${id}`);

export const listFoodItemsAdmin = async (params) => body(await api.get('/food-items', { params: { includeInactive: 'true', limit: 100, ...params } }));
export const createFoodItem = async (payload) => body(await api.post('/food-items', payload));
export const updateFoodItem = async (id, payload) => body(await api.patch(`/food-items/${id}`, payload));
export const deleteFoodItem = async (id) => api.delete(`/food-items/${id}`);

// ---------- Services ----------
export const listServicesAdmin = async () => body(await api.get('/services', { params: { includeInactive: 'true' } }));
export const createService = async (payload) => body(await api.post('/services', payload));
export const updateService = async (id, payload) => body(await api.patch(`/services/${id}`, payload));
export const deleteService = async (id) => api.delete(`/services/${id}`);

// ---------- Customers ----------
export const listUsers = async (params) => body(await api.get('/users', { params }));
export const setUserActive = async (id, isActive) => body(await api.patch(`/users/${id}/status`, { isActive }));

// ---------- Reviews ----------
export const listReviewsAdmin = async (params) => body(await api.get('/reviews/admin', { params }));
export const moderateReview = async (id, isApproved) => body(await api.patch(`/reviews/${id}`, { isApproved }));
export const deleteReview = async (id) => api.delete(`/reviews/${id}`);

// ---------- Hotel information ----------
export const updateHotel = async (payload) => body(await api.put('/hotel', payload));

// ---------- Image upload ----------
/** Uploads one image file and returns its URL, e.g. "/uploads/3f9c…a1.jpg". */
export async function uploadImage(file) {
  const form = new FormData();
  form.append('image', file);
  const { data } = await api.post('/uploads', form);
  return data.data.url;
}
