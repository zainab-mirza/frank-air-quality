import { WAQI_PROXY_PATH } from '../constants.js'
import { getJson } from '../http.js'
import { toErrorCode } from '../normalized.js'
import { isValidLatLon } from '../validators.js'
import { WAQI_PROJECT_ATTRIBUTION, WAQI_PROVIDER_ID, normalizeWaqi } from './normalize.js'

// The browser only talks to our own proxy. The token never reaches the client.
async function fetchCurrent({ lat, lon, signal, fetchImpl } = {}) {
  if (!isValidLatLon(lat, lon)) return { ok: false, code: 'invalid_response' }
  const url = `${WAQI_PROXY_PATH}?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`
  const res = await getJson(url, { signal, fetchImpl })
  if (!res.ok) return { ok: false, code: res.code }
  const body = res.json
  if (body?.ok !== true || body.data === null || typeof body.data !== 'object') {
    return { ok: false, code: toErrorCode(body?.code, 'invalid_response') }
  }
  return { ok: true, payload: { status: 'ok', data: body.data } }
}

export const waqiProvider = {
  id: WAQI_PROVIDER_ID,
  dataType: 'station_measured',
  attribution: [WAQI_PROJECT_ATTRIBUTION],
  fetchCurrent,
  normalize: (raw, ctx) => normalizeWaqi(raw, ctx),
}
