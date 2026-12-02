import { MAX_STATION_DISTANCE_KM, STALENESS_THRESHOLD_MS } from './constants.js'

// Tuning values for resolveAirQuality, injectable for tests.
export const DEFAULT_RESOLVE_CONFIG = Object.freeze({
  maxStationDistanceKm: MAX_STATION_DISTANCE_KM,
  stalenessThresholdMs: STALENESS_THRESHOLD_MS,
})

// Reason and outcome codes the resolver adds on top of the provider ErrorCode list.
export const OUTCOME_STALE = 'stale'
export const REASON_ALL_PROVIDERS = '*'

// Warning tokens added to a reading classified as partial.
export const WARNING_MISSING_AQI = 'missing_aqi'
export const WARNING_MISSING_TIMESTAMP = 'timestamp_unavailable'
export const WARNING_MISSING_POLLUTANT_PREFIX = 'missing_pollutant:'
