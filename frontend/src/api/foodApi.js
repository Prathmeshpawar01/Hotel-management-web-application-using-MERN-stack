import api from './axiosClient';

export async function getFoodCategories() {
  const { data } = await api.get('/food-categories');
  return data.data;
}

/**
 * Lists menu items. Filters: category (slug), search, veg, popular, available, page, limit.
 * Returns { items, total, page, pages }. Each item's category is { _id, name, slug }.
 */
export async function getFoodItems(params = {}) {
  const { data } = await api.get('/food-items', { params });
  return data.data;
}

export async function getFoodItem(id) {
  const { data } = await api.get(`/food-items/${id}`);
  return data.data;
}
