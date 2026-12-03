import { validateAiOutput } from '../../src/ai/validateAiOutput.js'
import { readEnv } from './env.js'
import { ERROR_CODES, STATUS_BY_CODE, errorBody } from './errors.js'
import { baseHeaders } from './handleWaqi.js'
import { complete, LlmError } from './llmAdapter.js'
import { AI_MAX_OUTPUT_TOKENS, buildPrompt } from './prompts.js'
import { AI_DAILY_CAP_DEFAULT, defaultDailyCounter, defaultWindowLimiter } from './rateLimit.js'
import { AI_MAX_BODY_BYTES, validateAiRequest } from './validateAiRequest.js'

export const AI_TIMEOUT_MS = 10_000
const FORBIDDEN_ORIGIN_STATUS = 403

function aiHeaders(env) {
  const headers = baseHeaders(env)
  if (env.allowedOrigin) {
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS'
    headers['Access-Control-Allow-Headers'] = 'Content-Type'
  }
  return headers
}

const respond = (env, status, body) => ({ status, headers: aiHeaders(env), body })

function fail(env, code, log, status = STATUS_BY_CODE[code]) {
  // Log only code and status. Never facts, bodies, prompts, addresses or keys.
  log(`ai proxy code=${code} status=${status}`)
  return respond(env, status, errorBody(code))
}

function headerValue(headers, name) {
  const v = headers?.[name]
  return typeof v === 'string' ? v : undefined
}

function originAllowed(env, headers) {
  if (!env.allowedOrigin) return true
  const origin = headerValue(headers, 'origin')
  if (origin !== undefined) return origin === env.allowedOrigin
  const referer = headerValue(headers, 'referer')
  if (referer !== undefined) {
    try {
      return new URL(referer).origin === env.allowedOrigin
    } catch {
      return false
    }
  }
  // No Origin and no Referer: not a browser request. This check only stops casual browser abuse.
  return true
}

function parseModelJson(text) {
  try {
    return JSON.parse(text.trim())
  } catch {
    return undefined
  }
}

/**
 * Pure, injectable handler for POST /api/ai.
 * request: { method, headers, body (raw string), bodyTooLarge, ip }
 * deps: { env, fetch, complete, limiter, dailyCounter, timeoutMs, log }
 * Returns { status, headers, body }. Every failure is a normalized code; the client keeps its mock.
 */
export async function handleAi(request, deps = {}) {
  const env = readEnv(deps.env)
  const log = deps.log ?? (() => {})
  const completeImpl = deps.complete ?? complete
  const limiter = deps.limiter ?? defaultWindowLimiter
  const dailyCounter = deps.dailyCounter ?? defaultDailyCounter
  const timeoutMs = deps.timeoutMs ?? env.aiTimeoutMs ?? AI_TIMEOUT_MS
  const method = request?.method ?? 'POST'

  if (method === 'OPTIONS') return { status: 204, headers: aiHeaders(env), body: null }
  if (method !== 'POST') return fail(env, ERROR_CODES.INVALID_REQUEST, log)
  if (!env.aiEnabled) return fail(env, ERROR_CODES.AI_DISABLED, log)
  if (!env.llmApiKey || !env.llmModel) return fail(env, ERROR_CODES.CONFIG_MISSING, log)
  if (!originAllowed(env, request?.headers)) {
    return fail(env, ERROR_CODES.INVALID_REQUEST, log, FORBIDDEN_ORIGIN_STATUS)
  }

  const raw = request?.body
  if (request?.bodyTooLarge === true || typeof raw !== 'string' || new TextEncoder().encode(raw).length > AI_MAX_BODY_BYTES) {
    return fail(env, ERROR_CODES.INVALID_REQUEST, log)
  }
  if (!limiter.allow(typeof request?.ip === 'string' && request.ip ? request.ip : 'unknown')) {
    return fail(env, ERROR_CODES.RATE_LIMITED, log)
  }
  const parsed = validateAiRequest(raw)
  if (!parsed.ok) return fail(env, ERROR_CODES.INVALID_REQUEST, log)
  if (!dailyCounter.take(env.aiDailyCap ?? AI_DAILY_CAP_DEFAULT)) return fail(env, ERROR_CODES.RATE_LIMITED, log)

  const { kind, facts } = parsed
  const { system, user } = buildPrompt(kind, facts)
  const controller = new AbortController()
  let timer
  const timedOut = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controller.abort()
      reject(new LlmError(ERROR_CODES.TIMEOUT))
    }, timeoutMs)
  })
  try {
    const call = Promise.resolve().then(() =>
      completeImpl({
        system,
        user,
        maxTokens: AI_MAX_OUTPUT_TOKENS,
        signal: controller.signal,
        apiKey: env.llmApiKey,
        model: env.llmModel,
        fetch: deps.fetch,
      }),
    )
    call.catch(() => {}) // a late rejection after a timeout must not become unhandled
    const text = await Promise.race([call, timedOut])
    const output = typeof text === 'string' ? parseModelJson(text) : undefined
    if (output === undefined) return fail(env, ERROR_CODES.INVALID_OUTPUT, log)
    // Same pure validator the client runs. Any failure: the client keeps its mock.
    if (!validateAiOutput(kind, output, facts).ok) return fail(env, ERROR_CODES.INVALID_OUTPUT, log)
    return respond(env, 200, { ok: true, kind, provider: 'ai', output })
  } catch (error) {
    if (error instanceof LlmError && Object.hasOwn(STATUS_BY_CODE, error.code)) return fail(env, error.code, log)
    if (controller.signal.aborted || error?.name === 'AbortError') return fail(env, ERROR_CODES.TIMEOUT, log)
    return fail(env, ERROR_CODES.UNAVAILABLE, log)
  } finally {
    clearTimeout(timer)
    // Avoid an unhandled rejection if the model call won the race.
    timedOut.catch(() => {})
  }
}
