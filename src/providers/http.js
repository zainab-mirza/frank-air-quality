import { PROVIDER_REQUEST_TIMEOUT_MS } from './constants.js'
import { toErrorCode } from './normalized.js'

function abortError() {
  return new DOMException('The request was aborted.', 'AbortError')
}

/**
 * GET JSON with a timeout and optional caller signal.
 * Returns { ok:true, status, json } or { ok:false, code, status? } where code is an ErrorCode.
 *
 * Abort contract: an internal timeout resolves to { ok:false, code:'timeout' }. A caller-initiated
 * abort is NOT a failure result. It rejects with an AbortError (err.name === 'AbortError') so the
 * resolver can detect it and stay silent without falling back or counting an error.
 */
export async function getJson(url, { signal, fetchImpl = globalThis.fetch, timeoutMs = PROVIDER_REQUEST_TIMEOUT_MS } = {}) {
  if (signal?.aborted) throw abortError()
  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)
  const onAbort = () => controller.abort()
  if (signal) signal.addEventListener('abort', onAbort, { once: true })
  try {
    const res = await fetchImpl(url, { signal: controller.signal, headers: { Accept: 'application/json' } })
    let json = null
    try {
      json = await res.json()
    } catch {
      json = null
    }
    if (res.status === 429) return { ok: false, code: 'rate_limited', status: 429 }
    if (!res.ok) {
      return { ok: false, code: toErrorCode(json?.code), status: res.status }
    }
    if (json === null) return { ok: false, code: 'invalid_response', status: res.status }
    return { ok: true, status: res.status, json }
  } catch (error) {
    if (timedOut) return { ok: false, code: 'timeout' }
    if (signal?.aborted) throw abortError()
    return { ok: false, code: 'unavailable' }
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener?.('abort', onAbort)
  }
}
