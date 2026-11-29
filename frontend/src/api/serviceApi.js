import api from './axiosClient';

/** Lists active hotel services only. */
export async function getServices() {
  const { data } = await api.get('/services');
  return data.data;
}

export async function getService(slug) {
  const { data } = await api.get(`/services/${slug}`);
  return data.data;
}
