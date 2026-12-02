// Provider tuning constants. Named so they are easy to find and change.
export const MAX_STATION_DISTANCE_KM = 25
export const STALENESS_THRESHOLD_HOURS = 3
export const STALENESS_THRESHOLD_MS = STALENESS_THRESHOLD_HOURS * 60 * 60 * 1000
export const CLOCK_SKEW_ALLOWANCE_MS = 5 * 60 * 1000
export const PROVIDER_REQUEST_TIMEOUT_MS = 10000
export const GEOCODE_RESULT_COUNT = 5
export const GEOCODE_MAX_QUERY_LENGTH = 100

export const WAQI_PROXY_PATH = '/api/waqi'
export const OPEN_METEO_AQ_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality'
export const OPEN_METEO_GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1/search'

export const WAQI_SUBINDEX_UNIT = 'AQI sub-index (US EPA scale)'
export const WAQI_LICENCE_NOTE = 'Subject to WAQI API terms: no caching or redistribution'
export const OPEN_METEO_LICENCE_NOTE = 'Modelled data: CAMS ENSEMBLE via Open-Meteo, attribution required'
