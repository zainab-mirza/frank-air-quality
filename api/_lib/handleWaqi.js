import { readEnv } from './env.js'
import { ERROR_CODES, STATUS_BY_CODE, errorBody } from './errors.js'
import { validateWaqiQuery } from './validateWaqiQuery.js'

// Upstream host and path are fixed in code (allowlist).
export const WAQI_UPSTREAM_ORIGIN = 'https://api.waqi.info'
export const WAQI_UPSTREAM_PATH_PREFIX = '/feed/geo:'
export const WAQI_TIMEOUT_MS = 8000

export function baseHeaders(env) {
  const headers = {
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Content-Type': 'application/json; charset=utf-8',
    Vary: 'Origin',
  }
  if (env.allowedOrigin) {
    headers['Access-Control-Allow-Origin'] = env.allowedOrigin
    headers['Access-Control-Allow-Methods'] = 'GET, OPTIONS'
  }
  return headers
}

function respond(env, status, body) {
  return { status, headers: baseHeaders(env), body }
}

function fail(env, code, log) {
  const status = STATUS_BY_CODE[code]
  // Log only code and status. Never coordinates, tokens or request data.
  log(`waqi proxy code=${code} status=${status}`)
  return respond(env, status, errorBody(code))
}

/**
 * Pure, injectable handler.
 * request: { method, query }; deps: { env (raw source), fetch, timeoutMs, log }
 * Returns { status, headers, body }.
 */
export async function handleWaqi(request, deps = {}) {
  const env = readEnv(deps.env)
  const fetchImpl = deps.fetch ?? globalThis.fetch
  const timeoutMs = deps.timeoutMs ?? WAQI_TIMEOUT_MS
  const log = deps.log ?? (() => {})
  const method = request?.method ?? 'GET'

  if (method === 'OPTIONS') return { status: 204, headers: baseHeaders(env), body: null }
  if (method !== 'GET') return fail(env, ERROR_CODES.INVALID_REQUEST, log)

  const parsed = validateWaqiQuery(request?.query)
  if (!parsed.ok) return fail(env, ERROR_CODES.INVALID_REQUEST, log)
  if (!env.waqiToken) return fail(env, ERROR_CODES.CONFIG_MISSING, log)

  const url = `${WAQI_UPSTREAM_ORIGIN}${WAQI_UPSTREAM_PATH_PREFIX}${parsed.lat};${parsed.lon}/?token=${encodeURIComponent(env.waqiToken)}`
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const upstream = await fetchImpl(url, { signal: controller.signal, redirect: 'error' })
    if (upstream.status === 429) return fail(env, ERROR_CODES.RATE_LIMITED, log)
    if (!upstream.ok) return fail(env, ERROR_CODES.UPSTREAM_ERROR, log)
    const json = await upstream.json()
    if (json === null || typeof json !== 'object' || json.status !== 'ok' || json.data === null || typeof json.data !== 'object') {
      return fail(env, ERROR_CODES.UPSTREAM_ERROR, log)
    }
    return respond(env, 200, { ok: true, data: json.data })
  } catch (error) {
    if (controller.signal.aborted || error?.name === 'AbortError') return fail(env, ERROR_CODES.TIMEOUT, log)
    return fail(env, ERROR_CODES.UNAVAILABLE, log)
  } finally {
    clearTimeout(timer)
  }
}
