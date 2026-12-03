// Thin, replaceable LLM adapter (Gemini REST). To change vendor, replace this file and keep `complete`.
// The key is sent in the x-goog-api-key header, never in the URL, and is never logged or returned.
// The key and the model name are passed in by the caller (read from server env in env.js). The operator
// verifies the model name at integration time.
import { ERROR_CODES } from './errors.js'
import { AI_TEMPERATURE } from './prompts.js'

export const GEMINI_ORIGIN = 'https://generativelanguage.googleapis.com'
export const GEMINI_PATH_PREFIX = '/v1beta/models/'
const MODEL_NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/

/** Error carrying only a normalized code. The message never contains upstream text. */
export class LlmError extends Error {
  constructor(code) {
    super(code)
    this.name = 'LlmError'
    this.code = code
  }
}

/**
 * @param {{system:string, user:string, maxTokens:number, signal?:AbortSignal,
 *   apiKey:string, model:string, fetch?:typeof fetch}} args
 * @returns {Promise<string>} the model's raw text. Throws LlmError(code) on any failure.
 */
export async function complete({ system, user, maxTokens, signal, apiKey, model, fetch: fetchImpl = globalThis.fetch }) {
  if (!apiKey || !model || !MODEL_NAME_PATTERN.test(model)) throw new LlmError(ERROR_CODES.CONFIG_MISSING)
  const url = `${GEMINI_ORIGIN}${GEMINI_PATH_PREFIX}${encodeURIComponent(model)}:generateContent`
  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: user }] }],
    generationConfig: { maxOutputTokens: maxTokens, temperature: AI_TEMPERATURE, responseMimeType: 'application/json' },
  }
  let response
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify(body),
      signal,
      redirect: 'error',
    })
  } catch (error) {
    if (signal?.aborted || error?.name === 'AbortError') throw new LlmError(ERROR_CODES.TIMEOUT)
    throw new LlmError(ERROR_CODES.UNAVAILABLE)
  }
  if (response.status === 429) throw new LlmError(ERROR_CODES.RATE_LIMITED)
  if (!response.ok) throw new LlmError(ERROR_CODES.UPSTREAM_ERROR)
  let json
  try {
    json = await response.json()
  } catch (error) {
    if (signal?.aborted || error?.name === 'AbortError') throw new LlmError(ERROR_CODES.TIMEOUT)
    throw new LlmError(ERROR_CODES.UPSTREAM_ERROR)
  }
  const candidate = json?.candidates?.[0]
  const parts = candidate?.content?.parts
  // A candidate that stopped early (token cap, safety) is not usable output.
  if (!Array.isArray(parts) || (candidate.finishReason && candidate.finishReason !== 'STOP')) {
    throw new LlmError(ERROR_CODES.INVALID_OUTPUT)
  }
  const text = parts.map((p) => (typeof p?.text === 'string' ? p.text : '')).join('')
  if (text.trim() === '') throw new LlmError(ERROR_CODES.INVALID_OUTPUT)
  return text
}
