import { env } from '../../config/env.js';

/**
 * Minimal Google Gemini REST client (no SDK dependency).
 * Returns the raw generateContent payload so the agent can inspect tool calls.
 */
export function isGeminiConfigured() {
  return Boolean(
    env.ai.enabled &&
    env.ai.provider === 'gemini' &&
    env.ai.apiKey &&
    env.ai.apiKey !== 'replace_in_deployment_secret_store'
  );
}

export async function generateContent({ systemInstruction, contents, functionDeclarations }) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), env.ai.timeoutMs);

  try {
    const response = await fetch(
      `${env.ai.apiBase}/models/${encodeURIComponent(env.ai.model)}:generateContent?key=${encodeURIComponent(env.ai.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents,
          ...(functionDeclarations?.length
            ? { tools: [{ functionDeclarations }] }
            : {}),
          generationConfig: {
            temperature: 0.35,
            topP: 0.9,
            maxOutputTokens: 900
          },
          safetySettings: [
            { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
            { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
            { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_ONLY_HIGH' },
            { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' }
          ]
        })
      }
    );

    const payload = await response.json().catch(() => null);

    if (!response.ok) {
      const message = payload?.error?.message || `Gemini HTTP ${response.status}`;
      const error = new Error(message);
      error.code = 'GEMINI_HTTP_ERROR';
      error.status = response.status;
      throw error;
    }

    return payload;
  } catch (err) {
    if (err.name === 'AbortError') {
      const error = new Error(`Gemini request timed out after ${env.ai.timeoutMs}ms`);
      error.code = 'GEMINI_TIMEOUT';
      throw error;
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

/** Extract text and function call parts from a Gemini response. */
export function parseGeminiResponse(payload) {
  const parts = payload?.candidates?.[0]?.content?.parts || [];
  const text = parts
    .filter((part) => typeof part.text === 'string')
    .map((part) => part.text)
    .join('\n')
    .trim();
  const calls = parts
    .filter((part) => part.functionCall && part.functionCall.name)
    .map((part) => ({
      name: part.functionCall.name,
      args: part.functionCall.args || {}
    }));

  return { parts, text, calls };
}
