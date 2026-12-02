// Small handwritten validation helpers shared by provider validators.
export function isFiniteNumber(v) {
  return typeof v === 'number' && Number.isFinite(v)
}

export function isNonNegative(v) {
  return isFiniteNumber(v) && v >= 0
}

export function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

export function isValidLatLon(lat, lon) {
  return isFiniteNumber(lat) && isFiniteNumber(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180
}

const ISO_LIKE = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/
const ISO_WITH_OFFSET = /(Z|[+-]\d{2}:?\d{2})$/

export function isIsoLikeTimestamp(v) {
  return typeof v === 'string' && ISO_LIKE.test(v) && Number.isFinite(Date.parse(v.replace(' ', 'T')))
}

export function hasExplicitOffset(v) {
  return typeof v === 'string' && ISO_WITH_OFFSET.test(v)
}

export function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (d) => (d * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a)))
}

/** Returns a timestamp as ISO string if parseable, with an explicit offset, and not in the future beyond skew. */
export function checkMeasuredAt(value, nowMs, skewMs) {
  if (!isIsoLikeTimestamp(value) || !hasExplicitOffset(value)) return { ok: false, reason: 'unparseable' }
  const ms = Date.parse(value.replace(' ', 'T'))
  if (ms - nowMs > skewMs) return { ok: false, reason: 'future' }
  return { ok: true, ms }
}
