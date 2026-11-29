import api from './axiosClient';

// Authentication API functions.

export async function registerUser(payload) {
  const { data } = await api.post('/auth/register', payload);
  return data.data.user;
}

export async function loginUser(credentials) {
  const { data } = await api.post('/auth/login', credentials);
  return data.data.user;
}

export async function logoutUser() {
  await api.post('/auth/logout');
}

/** Returns the logged-in user, or null if nobody is logged in. */
export async function getCurrentUser() {
  try {
    const { data } = await api.get('/auth/me');
    return data.data.user;
  } catch (error) {
    if (error.response?.status === 401) return null;
    throw error;
  }
}

export async function updateProfile(payload) {
  const { data } = await api.patch('/users/me', payload);
  return data.data.user;
}

export async function changePassword(payload) {
  await api.patch('/users/me/password', payload);
}
