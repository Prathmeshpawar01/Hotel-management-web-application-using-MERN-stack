import api from './axiosClient';

// Every backend response has the shape { success: true, data: ... }.

export async function getHotelInfo() {
  const { data } = await api.get('/hotel');
  return data.data;
}

/** Admin only. Sends only the fields that changed. */
export async function updateHotelInfo(payload) {
  const { data } = await api.put('/hotel', payload);
  return data.data;
}
