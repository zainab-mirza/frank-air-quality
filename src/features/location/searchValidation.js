import { GEOCODE_MAX_QUERY_LENGTH } from '../../providers/constants.js'

export const SEARCH_MIN_LENGTH = 2
export const SEARCH_MAX_LENGTH = GEOCODE_MAX_QUERY_LENGTH
// Letters (any script), combining marks, digits, spaces and . , ' ’ ( ) -
export const SEARCH_ALLOWED_PATTERN = /^[\p{L}\p{M}\p{N}\s.,'’()-]+$/u

export const SEARCH_MESSAGES = {
  empty: 'Enter a city name to search.',
  tooShort: `Enter at least ${SEARCH_MIN_LENGTH} characters.`,
  tooLong: `Use at most ${SEARCH_MAX_LENGTH} characters.`,
  badCharacters: "Use letters, numbers, spaces and . , ' ( ) - only.",
  searching: 'Searching…',
  noResults: 'No results. Try another spelling or a nearby city. Your current location is unchanged.',
  failed: 'Search is unavailable right now. You can try again. Your current location is unchanged.',
}

/** @returns {{ok:true, query:string}|{ok:false, message:string}} no request is made when not ok */
export function validateSearchText(text) {
  const query = typeof text === 'string' ? text.trim() : ''
  if (query.length === 0) return { ok: false, message: SEARCH_MESSAGES.empty }
  if (query.length < SEARCH_MIN_LENGTH) return { ok: false, message: SEARCH_MESSAGES.tooShort }
  if (query.length > SEARCH_MAX_LENGTH) return { ok: false, message: SEARCH_MESSAGES.tooLong }
  if (!SEARCH_ALLOWED_PATTERN.test(query)) return { ok: false, message: SEARCH_MESSAGES.badCharacters }
  return { ok: true, query }
}

export function candidateLabel(candidate) {
  return [candidate.name, candidate.region, candidate.country].filter(Boolean).join(', ')
}
