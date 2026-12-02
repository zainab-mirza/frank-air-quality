// Decides whether the Indian-user note applies to a Selected_Location (requirement 22.4).
//
// Only a known country counts. A searched place carries the geocoder's countryCode ('IN').
// Old saved entries have no countryCode, so the country at the end of the label is used
// ("Pune, Maharashtra, India"). Device coordinates have no known country, so the note is not shown.
export const MY_LOCATION_LABEL = 'My location'

export const INDIA_COUNTRY_CODE = 'IN'

export function isLocationInIndia(location) {
  if (!location || typeof location.label !== 'string') return false
  if (typeof location.countryCode === 'string') return location.countryCode === INDIA_COUNTRY_CODE
  if (location.label === MY_LOCATION_LABEL) return false
  const segments = location.label.split(',').map((s) => s.trim().toLowerCase())
  return segments[segments.length - 1] === 'india'
}
