import { processAgentChat } from './agent.service.js';

/**
 * Backwards-compatible wrapper around the agentic assistant.
 * New code should call processAgentChat directly.
 */
export async function processAiDiscovery({ prompt, locale = 'ar', userId = null }) {
  return processAgentChat({
    message: prompt,
    locale,
    user: userId ? { id: userId } : null
  });
}
