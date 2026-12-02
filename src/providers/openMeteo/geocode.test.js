import { describe, it, expect } from 'vitest'
import { normalizeGeocodeResponse } from './geocode.js'

describe('normalizeGeocodeResponse country code', () => {
  it('carries an upper-cased two-letter country_code, and null when missing or malformed', () => {
    const base = { name: 'X', latitude: 10, longitude: 20 }
    const out = normalizeGeocodeResponse({
      results: [
        { ...base, country_code: 'in' },
        { ...base },
        { ...base, country_code: 'India' },
      ],
    })
    expect(out.candidates.map((c) => c.countryCode)).toEqual(['IN', null, null])
  })
})
