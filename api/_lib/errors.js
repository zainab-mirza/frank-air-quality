// Normalized proxy error codes. Raw upstream errors are never returned to clients.
export const ERROR_CODES = Object.freeze({
  INVALID_REQUEST: 'invalid_request',
  RATE_LIMITED: 'rate_limited',
  TIMEOUT: 'timeout',
  UPSTREAM_ERROR: 'upstream_error',
  UNAVAILABLE: 'unavailable',
  CONFIG_MISSING: 'config_missing',
  AI_DISABLED: 'ai_disabled',
  INVALID_OUTPUT: 'invalid_output',
})

export const STATUS_BY_CODE = Object.freeze({
  [ERROR_CODES.INVALID_REQUEST]: 400,
  [ERROR_CODES.RATE_LIMITED]: 429,
  [ERROR_CODES.TIMEOUT]: 504,
  [ERROR_CODES.UPSTREAM_ERROR]: 502,
  [ERROR_CODES.UNAVAILABLE]: 503,
  [ERROR_CODES.CONFIG_MISSING]: 500,
  [ERROR_CODES.AI_DISABLED]: 503,
  [ERROR_CODES.INVALID_OUTPUT]: 502,
})

export function errorBody(code, extra = {}) {
  return { ok: false, code, ...extra }
}
