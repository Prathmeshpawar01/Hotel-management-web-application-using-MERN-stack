import { isAiConfigured, aiModelName } from '../services/ai/aiClient.js';
import { chat as runChat } from '../services/ai/chatbot.service.js';
import { recommendFood, recommendRooms } from '../services/ai/recommend.service.js';
import { generateReviewSummary, latestReviewSummary } from '../services/ai/reviewSummary.service.js';

/** GET /api/ai/status  (public) - lets the website show whether the assistant is available. */
export function status(_req, res) {
  res.json({ success: true, data: { configured: isAiConfigured(), model: isAiConfigured() ? aiModelName() : null } });
}

/** POST /api/ai/chat  (public, rate-limited) */
export async function chat(req, res) {
  const result = await runChat(req.body.messages);
  res.json({ success: true, data: result });
}

/** POST /api/ai/recommend/rooms  (public, rate-limited) */
export async function rooms(req, res) {
  const { type, ...rest } = req.body;
  const result = await recommendRooms({ ...rest, type });
  res.json({ success: true, data: result });
}

/** POST /api/ai/recommend/food  (public, rate-limited) */
export async function food(req, res) {
  res.json({ success: true, data: await recommendFood(req.body) });
}

/** POST /api/ai/reviews/summary  (admin) */
export async function createSummary(req, res) {
  const summary = await generateReviewSummary(req.user, req.body.scope);
  res.status(201).json({
    success: true,
    message: summary.source === 'ai' ? 'Summary created.' : 'Summary created with built-in rules (AI is not available).',
    data: summary,
  });
}

/** GET /api/ai/reviews/summary/latest  (admin) */
export async function getLatestSummary(_req, res) {
  res.json({ success: true, data: await latestReviewSummary() });
}
