// Persists only the selected location: { label, lat, lon } with coordinates rounded to 2 decimals.
// No reading, no selections and no other data is ever stored (requirements 20.13, 20.14, 27.2).
export const LOCATION_STORAGE_KEY = 'frank.location'
export const COORDINATE_DECIMALS = 2
export const MAX_LOCATION_LABEL_LENGTH = 120
const COUNTRY_CODE_PATTERN = /^[A-Z]{2}$/

export function roundCoordinate(value) {
  const factor = 10 ** COORDINATE_DECIMALS
  return Math.round(value * factor) / factor
}

function isValidLatLon(lat, lon) {
  return (
    typeof lat === 'number' &&
    typeof lon === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180
  )
}

/**
 * Builds the only shape that may be stored or used as a Selected_Location.
 * Returns null when the input is not a valid location.
 */
export function toSelectedLocation(input) {
  if (!input || typeof input !== 'object') return null
  const label = typeof input.label === 'string' ? input.label.trim() : ''
  if (label === '' || label.length > MAX_LOCATION_LABEL_LENGTH) return null
  if (!isValidLatLon(input.lat, input.lon)) return null
  const location = { label, lat: roundCoordinate(input.lat), lon: roundCoordinate(input.lon) }
  // Optional ISO 3166-1 alpha-2 country code of the searched place (from the geocoder). It is
  // location data only, never reading data. Device locations and old saved entries have none.
  if (typeof input.countryCode === 'string' && COUNTRY_CODE_PATTERN.test(input.countryCode)) {
    location.countryCode = input.countryCode
  }
  return location
}

function getStorage(storage) {
  if (storage) return storage
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

export function saveLocation(location, storage) {
  const store = getStorage(storage)
  const clean = toSelectedLocation(location)
  if (!store || !clean) return null
  try {
    store.setItem(LOCATION_STORAGE_KEY, JSON.stringify(clean))
  } catch {
    // Storage may be full or blocked. The session keeps working without persistence.
  }
  return clean
}

export function loadLocation(storage) {
  const store = getStorage(storage)
  if (!store) return null
  try {
    const raw = store.getItem(LOCATION_STORAGE_KEY)
    return raw ? toSelectedLocation(JSON.parse(raw)) : null
  } catch {
    return null
  }
}
