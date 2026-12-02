export const WAQI_ALLOWED_PARAMS = Object.freeze(['lat', 'lon'])
export const LAT_RANGE = Object.freeze({ min: -90, max: 90 })
export const LON_RANGE = Object.freeze({ min: -180, max: 180 })
const MAX_VALUE_LENGTH = 16
const DECIMAL_PATTERN = /^-?\d{1,3}(\.\d{1,8})?$/

function parseCoordinate(raw, range) {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > MAX_VALUE_LENGTH) return null
  if (!DECIMAL_PATTERN.test(raw)) return null
  const value = Number(raw)
  if (!Number.isFinite(value) || value < range.min || value > range.max) return null
  return value
}

/**
 * Strict allowlist: exactly `lat` and `lon`, each a single in-range decimal string.
 * Any other key (including url, host, path, token) is rejected.
 * Returns { ok: true, lat, lon } or { ok: false }.
 */
export function validateWaqiQuery(query) {
  if (query === null || typeof query !== 'object' || Array.isArray(query)) return { ok: false }
  const keys = Object.keys(query)
  if (keys.length !== WAQI_ALLOWED_PARAMS.length) return { ok: false }
  if (!keys.every((key) => WAQI_ALLOWED_PARAMS.includes(key))) return { ok: false }
  const lat = parseCoordinate(query.lat, LAT_RANGE)
  const lon = parseCoordinate(query.lon, LON_RANGE)
  if (lat === null || lon === null) return { ok: false }
  return { ok: true, lat, lon }
}
