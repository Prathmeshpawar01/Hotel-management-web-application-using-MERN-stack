import Anthropic from '@anthropic-ai/sdk';
import { env } from '../../config/env.js';
import ApiError from '../../utils/ApiError.js';

/*
 * The only file that talks to the AI provider (Anthropic Claude).
 * - The API key stays on the server (backend/.env). It is never sent to the browser.
 * - Every error from the provider becomes a friendly 503 ApiError, so the rest of the
 *   site keeps working when the AI is down, slow, out of credit, or not configured.
 */

let client = null;
let testClient = null;

/** Tests replace the real provider with a fake one, so they never call the internet. */
export function setAiClientForTesting(fake) {
  testClient = fake;
}

export function isAiConfigured() {
  return Boolean(testClient || env.ANTHROPIC_API_KEY);
}

function getClient() {
  if (testClient) return testClient;
  if (!env.ANTHROPIC_API_KEY) return null;
  if (!client) {
    client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, timeout: env.AI_TIMEOUT_MS, maxRetries: 1 });
  }
  return client;
}

export const AI_NOT_CONFIGURED_MESSAGE =
  'The hotel assistant is not available right now. You can still browse rooms and the menu, or call the front desk.';

/** Turns provider errors into messages that are safe and useful to show users. */
function toApiError(error) {
  const status = error?.status;
  if (status === 401 || status === 403) {
    console.error('[AI] The ANTHROPIC_API_KEY was rejected. Check backend/.env.');
    return new ApiError(503, 'The hotel assistant is not available right now.', 'AI_UNAVAILABLE');
  }
  if (status === 429 || status === 529) {
    return new ApiError(503, 'The hotel assistant is very busy. Please try again in a minute.', 'AI_BUSY');
  }
  if (status === 400) {
    console.error('[AI] The provider rejected the request:', error.message);
    return new ApiError(503, 'The hotel assistant could not answer that. Please try asking differently.', 'AI_UNAVAILABLE');
  }
  const timedOut = error?.name === 'APIConnectionTimeoutError' || /timed? ?out/i.test(error?.message || '');
  console.error('[AI] Provider error:', error?.message || error);
  return new ApiError(
    503,
    timedOut ? 'The hotel assistant took too long to answer. Please try again.' : 'The hotel assistant is not available right now.',
    'AI_UNAVAILABLE'
  );
}

/**
 * Sends one request to the Messages API. Returns the provider's message object.
 * Throws a 503 ApiError (code AI_NOT_CONFIGURED, AI_BUSY, or AI_UNAVAILABLE) on any problem.
 */
export async function createMessage({ system, messages, tools, toolChoice, maxTokens = 700 }) {
  const ai = getClient();
  if (!ai) throw new ApiError(503, AI_NOT_CONFIGURED_MESSAGE, 'AI_NOT_CONFIGURED');

  try {
    return await ai.messages.create({
      model: env.AI_MODEL,
      max_tokens: maxTokens,
      system,
      messages,
      ...(tools && { tools }),
      ...(toolChoice && { tool_choice: toolChoice }),
    });
  } catch (error) {
    throw toApiError(error);
  }
}

/** Joins the text blocks of a response. */
export function textOf(message) {
  return (message?.content || [])
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('\n')
    .trim();
}

/** Finds the input of a forced tool call (used to get structured JSON back). */
export function toolInputOf(message, toolName) {
  return (message?.content || []).find((block) => block.type === 'tool_use' && block.name === toolName)?.input ?? null;
}

export const aiModelName = () => env.AI_MODEL;
