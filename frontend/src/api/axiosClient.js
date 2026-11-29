import axios from 'axios';

/** One shared Axios instance for every request to our backend. */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true, // send the httpOnly login cookie with every request
  timeout: 15000,
});

// ---- CSRF protection ------------------------------------------------------
// The backend gives us a random token. We send it back in a header on every
// request that changes data. Other websites cannot read it, so they cannot forge requests.
let csrfToken = null;
const UNSAFE_METHODS = ['post', 'put', 'patch', 'delete'];

export async function fetchCsrfToken() {
  const { data } = await api.get('/auth/csrf');
  csrfToken = data.data.csrfToken;
  return csrfToken;
}

api.interceptors.request.use(async (config) => {
  if (UNSAFE_METHODS.includes(config.method)) {
    if (!csrfToken) await fetchCsrfToken();
    config.headers['X-CSRF-Token'] = csrfToken;
  }
  return config;
});

// If the token was rejected (for example, the cookie expired), get a new one and retry once.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 403 && error.response.data?.code === 'CSRF_INVALID' && original && !original._csrfRetry) {
      original._csrfRetry = true;
      await fetchCsrfToken();
      original.headers['X-CSRF-Token'] = csrfToken;
      return api(original);
    }
    return Promise.reject(error);
  }
);

// ---- Error helpers --------------------------------------------------------

/** Turns any Axios or JavaScript error into a short message we can show users. */
export function getErrorMessage(error) {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.response?.status === 404) return 'The server could not find what was requested.';
  if (error?.response?.status >= 500) return 'The server had a problem. Please try again shortly.';
  if (error?.code === 'ECONNABORTED') return 'The server took too long to respond. Please try again.';
  if (error?.request && !error.response) return 'Cannot reach the server. Check that the backend is running.';
  return error?.message || 'Something went wrong. Please try again.';
}

/** Converts the backend's [{ field, message }] list into { field: message } for forms. */
export function getFieldErrors(error) {
  const list = error?.response?.data?.errors;
  if (!Array.isArray(list)) return {};
  return Object.fromEntries(list.map(({ field, message }) => [field, message]));
}

export default api;
