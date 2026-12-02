// Shared shape helpers for the Normalized_Air_Quality_Reading.
//
// @typedef {Object} NormalizedAirQualityReading
//   providerId, dataType ('station_measured'|'modelled'|'demo'), stationName, stationCoordinates,
//   distanceKm, measuredAt (ISO with offset or null), timezone, retrievedAt,
//   reportedAqi ({value, standardId} or null), dominantPollutant, pollutants[6], attribution[],
//   licenceNote, warnings[]
// @typedef {Object} Pollutant  { key, value, unit, kind: 'subindex'|'concentration', available }
import { US_EPA_STANDARD_ID } from '../data/aqiStandards.js'

/**
 * @typedef {'no_station'|'rate_limited'|'timeout'|'offline'|'invalid_response'|'upstream_error'|'unavailable'|'config_missing'} ErrorCode
 * Exactly the design's ErrorCode list. Providers never return any other failure code.
 */
export const ERROR_CODES = Object.freeze([
  'no_station',
  'rate_limited',
  'timeout',
  'offline',
  'invalid_response',
  'upstream_error',
  'unavailable',
  'config_missing',
])

/** Returns the code if it is a contract ErrorCode, otherwise the fallback. */
export function toErrorCode(code, fallback = 'upstream_error') {
  return ERROR_CODES.includes(code) ? code : fallback
}

export const POLLUTANT_KEYS = ['pm25', 'pm10', 'no2', 'so2', 'co', 'o3']
export const REPORTED_STANDARD_ID = US_EPA_STANDARD_ID

export function unavailablePollutant(key, kind) {
  return { key, value: null, unit: null, kind, available: false }
}

export function isPollutantKey(key) {
  return POLLUTANT_KEYS.includes(key)
}
