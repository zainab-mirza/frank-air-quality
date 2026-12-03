// Client for POST /api/ai. Browser-side only: it sends already-verified facts (built by buildFacts.js) and
// returns either an output that passed the shared validator or a failure code. It holds no key, takes no
// free text and never throws: every failure, timeout, abort or invalid output becomes { ok:false, code }
// and the caller keeps its mock. Imports only its own folder; `fetch` is injected or the global.
import { validateAiOutput } from './validateAiOutput.js'

export const AI_ENDPOINT = '/api/ai'
// Per page session, counted in memory only. When spent, the mock is used and a short note says so.
export const AI_SESSION_REQUEST_BUDGET = 20
// A little above the server's 10 second limit, so a server timeout code normally arrives first.
export const AI_CLIENT_TIMEOUT_MS = 12_000
export const AI_KINDS = ['conditions', 'strategy', 'mission']

// Codes of the client itself. Server codes (ai_disabled, config_missing, invalid_request, rate_limited,
// timeout, upstream_error, invalid_output, unavailable) are passed through unchanged.
export const CLIENT_CODES = {
  ABORTED: 'aborted',
  TIMEOUT: 'timeout',
  NETWORK: 'network',
  BAD_RESPONSE: 'bad_response',
  INVALID_OUTPUT: 'invalid_output',
  BUDGET: 'budget_exhausted',
  NO_FETCH: 'unavailable',
}

/** In-memory counter. `take()` returns false once the budget is spent. */
export function createRequestBudget(limit = AI_SESSION_REQUEST_BUDGET) {
  let used = 0
  return {
    take() {
      if (used >= limit) return false
      used += 1
      return true
    },
    get used() {
      return used
    },
    get exhausted() {
      return used >= limit
    },
  }
}

const fail = (code) => ({ ok: false, code })

/**
 * @param {{kind:'conditions'|'strategy'|'mission', facts:object, signal?:AbortSignal,
 *   fetchImpl?:Function, timeoutMs?:number}} input
 * @returns {Promise<{ok:true, output:object}|{ok:false, code:string}>}
 */
export async function requestAiOutput({ kind, facts, signal, fetchImpl, timeoutMs = AI_CLIENT_TIMEOUT_MS }) {
  const doFetch = fetchImpl ?? globalThis.fetch
  if (typeof doFetch !== 'function') return fail(CLIENT_CODES.NO_FETCH)
  if (!AI_KINDS.includes(kind) || facts === null || typeof facts !== 'object') return fail(CLIENT_CODES.BAD_RESPONSE)
  if (signal?.aborted) return fail(CLIENT_CODES.ABORTED)

  const controller = new AbortController()
  let timedOut = false
  const onCallerAbort = () => controller.abort()
  signal?.addEventListener('abort', onCallerAbort, { once: true })
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  try {
    const response = await doFetch(AI_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind, facts }),
      signal: controller.signal,
    })
    let body = null
    try {
      body = await response.json()
    } catch {
      body = null
    }
    if (signal?.aborted) return fail(CLIENT_CODES.ABORTED)
    if (timedOut) return fail(CLIENT_CODES.TIMEOUT)
    if (!body || typeof body !== 'object') return fail(CLIENT_CODES.BAD_RESPONSE)
    if (body.ok !== true) return fail(typeof body.code === 'string' ? body.code : CLIENT_CODES.BAD_RESPONSE)
    if (body.kind !== kind) return fail(CLIENT_CODES.BAD_RESPONSE)
    // Defence in depth: the server already validated, the client checks again against its own facts.
    if (!validateAiOutput(kind, body.output, facts).ok) return fail(CLIENT_CODES.INVALID_OUTPUT)
    return { ok: true, output: body.output }
  } catch (error) {
    if (signal?.aborted) return fail(CLIENT_CODES.ABORTED)
    if (timedOut) return fail(CLIENT_CODES.TIMEOUT)
    if (error?.name === 'AbortError') return fail(CLIENT_CODES.ABORTED)
    return fail(CLIENT_CODES.NETWORK)
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onCallerAbort)
  }
}
