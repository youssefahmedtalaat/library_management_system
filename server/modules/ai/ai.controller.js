import { processAgentChat } from './agent.service.js';
import { isGeminiConfigured } from './gemini.client.js';
import { successResponse, errorResponse } from '../../utils/response.js';

/**
 * POST /api/v1/ai/assistant
 *
 * Agentic support endpoint. The client sends the current cart, the ids of
 * the last catalog results (so "add the first one" resolves), and recent
 * conversation turns. The agent may execute catalog/cart/hold tools and
 * returns UI actions for the drawer to apply.
 */
export async function askAssistant(req, res, next) {
  try {
    const { message, prompt, locale, history, cart, lastResults } = req.body;
    const queryText = prompt || message;

    if (!queryText || !queryText.trim()) {
      return errorResponse(res, 'Prompt or message is required', 'VALIDATION_ERROR', 400);
    }

    const result = await processAgentChat({
      message: queryText,
      locale: locale || 'ar',
      user: req.user || null,
      history: Array.isArray(history) ? history : [],
      cart: Array.isArray(cart) ? cart : [],
      lastResults: Array.isArray(lastResults) ? lastResults : []
    });

    return successResponse(res, result);
  } catch (err) {
    next(err);
  }
}

/** GET /api/v1/ai/capabilities — small discovery endpoint for clients. */
export async function getCapabilities(req, res) {
  return successResponse(res, {
    agentic: true,
    engine: isGeminiConfigured() ? 'gemini-with-local-fallback' : 'local-fallback',
    actions: [
      'search_catalog',
      'add_to_cart',
      'remove_from_cart',
      'place_hold',
      'cancel_hold',
      'get_my_account',
      'get_policies',
      'navigate',
      'open_book'
    ]
  });
}
