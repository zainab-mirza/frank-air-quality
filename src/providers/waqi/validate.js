import { AQI_STANDARDS, US_EPA_STANDARD_ID } from '../../data/aqiStandards.js'
import { CLOCK_SKEW_ALLOWANCE_MS } from '../constants.js'
import { POLLUTANT_KEYS } from '../normalized.js'
import { checkMeasuredAt, isFiniteNumber, isNonNegative, isPlainObject, isValidLatLon } from '../validators.js'

const US_EPA = AQI_STANDARDS[US_EPA_STANDARD_ID]

/**
 * Validates a WAQI payload of the form { status, data }.
 * Returns { ok:false, code, detail } or
 * { ok:true, value: { aqi, stationName, coordinates, measuredAt, timezone, dominantPollutant,
 *                      pollutants: {key: number|null}, attributions, warnings } }.
 */
export function validateWaqiPayload(payload, { nowMs = Date.now() } = {}) {
  if (!isPlainObject(payload)) return { ok: false, code: 'invalid_response', detail: 'payload is not an object' }
  if (payload.status !== 'ok') {
    const message = typeof payload.data === 'string' ? payload.data : ''
    if (/over quota/i.test(message)) return { ok: false, code: 'rate_limited', detail: 'quota' }
    if (/unknown station/i.test(message)) return { ok: false, code: 'unavailable', detail: 'unknown station' }
    return { ok: false, code: 'invalid_response', detail: 'status is not ok' }
  }
  const data = payload.data
  if (!isPlainObject(data)) return { ok: false, code: 'invalid_response', detail: 'data is not an object' }

  const warnings = []

  let aqi
  if (data.aqi === '-') {
    aqi = null
    warnings.push('aqi_unavailable')
  } else if (isFiniteNumber(data.aqi) && data.aqi >= US_EPA.minValue && data.aqi <= US_EPA.maxValue) {
    aqi = data.aqi
  } else {
    return { ok: false, code: 'invalid_response', detail: 'aqi is not a number in range or "-"' }
  }

  const city = isPlainObject(data.city) ? data.city : {}
  const geo = Array.isArray(city.geo) && city.geo.length === 2 ? city.geo : null
  const coordinates = geo && isValidLatLon(geo[0], geo[1]) ? { lat: geo[0], lon: geo[1] } : null
  if (!coordinates) warnings.push('station_coordinates_unavailable')
  const stationName = typeof city.name === 'string' && city.name.trim() !== '' ? city.name.trim() : null

  const time = isPlainObject(data.time) ? data.time : {}
  const stamp = checkMeasuredAt(time.iso, nowMs, CLOCK_SKEW_ALLOWANCE_MS)
  const measuredAt = stamp.ok ? time.iso : null
  if (!stamp.ok) warnings.push(stamp.reason === 'future' ? 'timestamp_in_future' : 'timestamp_unavailable')
  const timezone = measuredAt ? (/(Z|[+-]\d{2}:?\d{2})$/.exec(measuredAt)?.[1] ?? null) : null

  const iaqi = isPlainObject(data.iaqi) ? data.iaqi : {}
  const pollutants = {}
  for (const key of POLLUTANT_KEYS) {
    const entry = iaqi[key]
    if (entry === undefined) {
      pollutants[key] = null
    } else if (isPlainObject(entry) && isNonNegative(entry.v)) {
      pollutants[key] = entry.v
    } else {
      pollutants[key] = null
      warnings.push(`invalid_reading:${key}`)
    }
  }

  const dominant = typeof data.dominentpol === 'string' ? data.dominentpol.toLowerCase() : null
  const dominantPollutant = dominant && POLLUTANT_KEYS.includes(dominant) ? dominant : null

  const attributions = Array.isArray(data.attributions)
    ? data.attributions
        .filter((a) => isPlainObject(a) && typeof a.name === 'string' && a.name.trim() !== '')
        .map((a) => ({ name: a.name.trim(), ...(typeof a.url === 'string' && /^https?:\/\//.test(a.url) ? { url: a.url } : {}) }))
    : []

  return {
    ok: true,
    value: { aqi, stationName, coordinates, measuredAt, timezone, dominantPollutant, pollutants, attributions, warnings },
  }
}
