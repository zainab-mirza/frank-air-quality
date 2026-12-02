import { GEOCODE_MAX_QUERY_LENGTH, GEOCODE_RESULT_COUNT, OPEN_METEO_GEOCODE_URL } from '../constants.js'
import { getJson } from '../http.js'
import { isPlainObject, isValidLatLon } from '../validators.js'

function str(v) {
  return typeof v === 'string' && v.trim() !== '' ? v.trim() : null
}

function countryCodeOrNull(v) {
  return typeof v === 'string' && /^[A-Za-z]{2}$/.test(v.trim()) ? v.trim().toUpperCase() : null
}

/** Validates and maps a geocoding response to candidates. Invalid entries are dropped. */
export function normalizeGeocodeResponse(json) {
  if (!isPlainObject(json)) return { ok: false, code: 'invalid_response' }
  if (json.results === undefined) return { ok: true, candidates: [] }
  if (!Array.isArray(json.results)) return { ok: false, code: 'invalid_response' }
  const candidates = []
  for (const r of json.results) {
    if (!isPlainObject(r) || !str(r.name) || !isValidLatLon(r.latitude, r.longitude)) continue
    candidates.push({
      name: str(r.name),
      region: str(r.admin1),
      country: str(r.country),
      countryCode: countryCodeOrNull(r.country_code),
      lat: r.latitude,
      lon: r.longitude,
      timezone: str(r.timezone),
    })
  }
  return { ok: true, candidates }
}

/**
 * Keyless city search. Returns { ok:true, candidates } or { ok:false, code }.
 * Failure codes are ErrorCodes only (an invalid query is 'invalid_response', no request is made).
 * A caller abort rejects with an AbortError (see getJson); it is not a result.
 */
export async function geocode(name, signal, fetchImpl) {
  const query = typeof name === 'string' ? name.trim() : ''
  if (query.length < 2 || query.length > GEOCODE_MAX_QUERY_LENGTH) return { ok: false, code: 'invalid_response' }
  const url = `${OPEN_METEO_GEOCODE_URL}?name=${encodeURIComponent(query)}&count=${GEOCODE_RESULT_COUNT}&language=en&format=json`
  const res = await getJson(url, { signal, fetchImpl })
  if (!res.ok) return { ok: false, code: res.code }
  return normalizeGeocodeResponse(res.json)
}
