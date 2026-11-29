import api from './axiosClient';

// All AI requests go to OUR backend. The AI provider's key never reaches the browser.

export async function getAiStatus() {
  const { data } = await api.get('/ai/status');
  return data.data;
}

/** messages: [{ role: 'user' | 'assistant', content }], ending with the guest's message. */
export async function sendChat(messages) {
  const { data } = await api.post('/ai/chat', { messages }, { timeout: 60000 });
  return data.data;
}

export async function recommendRooms(payload) {
  const { data } = await api.post('/ai/recommend/rooms', payload, { timeout: 60000 });
  return data.data;
}

export async function recommendFood(payload) {
  const { data } = await api.post('/ai/recommend/food', payload, { timeout: 60000 });
  return data.data;
}

export async function generateReviewSummary(scope) {
  const { data } = await api.post('/ai/reviews/summary', { scope }, { timeout: 90000 });
  return data;
}

export async function getLatestReviewSummary() {
  const { data } = await api.get('/ai/reviews/summary/latest');
  return data.data;
}

/** Opens the chat assistant from anywhere on the site (e.g. a button on My Account). */
export function openHotelAssistant() {
  window.dispatchEvent(new Event('open-hotel-assistant'));
}
