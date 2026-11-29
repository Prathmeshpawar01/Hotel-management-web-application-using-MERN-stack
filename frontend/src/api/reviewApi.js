import api from './axiosClient';

/** Lists approved reviews. Returns { items, total, page, pages, averageRating }. */
export async function getReviews(params = {}) {
  const { data } = await api.get('/reviews', { params });
  return data.data;
}

/** Customers only. The review stays hidden until an admin approves it. */
export async function createReview(payload) {
  const { data } = await api.post('/reviews', payload);
  return data;
}

/** Customers only: your own reviews, including ones waiting for approval. */
export async function getMyReviews() {
  const { data } = await api.get('/reviews/mine');
  return data.data;
}
