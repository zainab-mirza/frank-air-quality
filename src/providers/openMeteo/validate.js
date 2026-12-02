import { AQI_STANDARDS, US_EPA_STANDARD_ID } from '../../data/aqiStandards.js'
import { CLOCK_SKEW_ALLOWANCE_MS } from '../constants.js'
import { checkMeasuredAt, isFiniteNumber, isNonNegative, isPlainObject, isValidLatLon } from '../validators.js'

const US_EPA = AQI_STANDARDS[US_EPA_STANDARD_ID]

// Normalized key -> Open-Meteo parameter name.
export const OPEN_METEO_POLLUTANT_PARAMS = {
  pm25: 'pm2_5',
  pm10: 'pm10',
  no2: 'nitrogen_dioxide',
  so2: 'sulphur_dioxide',
  co: 'carbon_monoxide',
  o3: 'ozone',
}

export function formatUtcOffset(seconds) {
  const sign = seconds < 0 ? '-' : '+'
  const abs = Math.abs(seconds)
  const hh = String(Math.floor(abs / 3600)).padStart(2, '0')
  const mm = String(Math.floor((abs % 3600) / 60)).padStart(2, '0')
  return `${sign}${hh}:${mm}`
}

/**
 * Validates an Open-Meteo air-quality payload.
 * Returns { ok:false, code, detail } or { ok:true, value:{ aqi, coordinates, measuredAt, timezone, pollutants, warnings } }
 * where pollutants[key] = { value, unit } | null.
 */
export function validateOpenMeteoPayload(payload, { nowMs = Date.now() } = {}) {
  if (!isPlainObject(payload)) return { ok: false, code: 'invalid_response', detail: 'payload is not an object' }
  const current = payload.current
  if (!isPlainObject(current)) return { ok: false, code: 'invalid_response', detail: 'current is missing' }
  if (!isValidLatLon(payload.latitude, payload.longitude)) {
    return { ok: false, code: 'invalid_response', detail: 'latitude/longitude invalid' }
  }

  const warnings = []
  let aqi = null
  if (current.us_aqi === null || current.us_aqi === undefined) {
    warnings.push('aqi_unavailable')
  } else if (isFiniteNumber(current.us_aqi) && current.us_aqi >= US_EPA.minValue && current.us_aqi <= US_EPA.maxValue) {
    aqi = current.us_aqi
  } else {
    return { ok: false, code: 'invalid_response', detail: 'us_aqi out of range' }
  }

  let measuredAt = null
  let timezone = null
  if (typeof current.time === 'string' && isFiniteNumber(payload.utc_offset_seconds)) {
    const offset = formatUtcOffset(payload.utc_offset_seconds)
    const candidate = /(Z|[+-]\d{2}:?\d{2})$/.test(current.time) ? current.time : `${current.time}${offset}`
    const stamp = checkMeasuredAt(candidate, nowMs, CLOCK_SKEW_ALLOWANCE_MS)
    if (stamp.ok) {
      measuredAt = candidate
      timezone = offset
    } else {
      warnings.push(stamp.reason === 'future' ? 'timestamp_in_future' : 'timestamp_unavailable')
    }
  } else {
    warnings.push('timestamp_unavailable')
  }

  const units = isPlainObject(payload.current_units) ? payload.current_units : {}
  const pollutants = {}
  for (const [key, param] of Object.entries(OPEN_METEO_POLLUTANT_PARAMS)) {
    const raw = current[param]
    if (raw === null || raw === undefined) {
      pollutants[key] = null
    } else if (!isNonNegative(raw)) {
      pollutants[key] = null
      warnings.push(`invalid_reading:${key}`)
    } else if (typeof units[param] !== 'string' || units[param].trim() === '') {
      pollutants[key] = null
      warnings.push(`missing_unit:${key}`)
    } else {
      pollutants[key] = { value: raw, unit: units[param] }
    }
  }

  return {
    ok: true,
    value: { aqi, coordinates: { lat: payload.latitude, lon: payload.longitude }, measuredAt, timezone, pollutants, warnings },
  }
}
