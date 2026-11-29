import api from './axiosClient';

/** Prices the cart on the server. Returns { lines, problems, pricing, roomDelivery }. */
export async function getQuote(items, serviceType) {
  const { data } = await api.post('/orders/quote', { items, serviceType });
  return data.data;
}

/** Sends ids, quantities, and choices only. The server calculates every amount. */
export async function placeOrder(payload) {
  const { data } = await api.post('/orders', payload);
  return data.data;
}

/** view: active | past | all */
export async function getMyOrders(params = {}) {
  const { data } = await api.get('/orders/mine', { params });
  return data.data;
}

export async function getOrder(id) {
  const { data } = await api.get(`/orders/${id}`);
  return data.data;
}

export async function cancelOrder(id) {
  const { data } = await api.post(`/orders/${id}/cancel`);
  return data.data;
}

// ---------- Catering ----------

export async function createCateringRequest(payload) {
  const { data } = await api.post('/catering', payload);
  return data.data;
}

export async function getMyCateringRequests(params = {}) {
  const { data } = await api.get('/catering/mine', { params });
  return data.data;
}

export async function getCateringRequest(id) {
  const { data } = await api.get(`/catering/${id}`);
  return data.data;
}

export async function cancelCateringRequest(id) {
  const { data } = await api.post(`/catering/${id}/cancel`);
  return data.data;
}
