import { describe, it, expect } from 'vitest'
import { LOCATION_STORAGE_KEY, loadLocation, roundCoordinate, saveLocation, toSelectedLocation } from './locationStorage.js'
import { isLocationInIndia, MY_LOCATION_LABEL } from './isInIndia.js'

function fakeStorage(initial = {}) {
  const data = { ...initial }
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = String(v)
    },
  }
}

describe('location persistence', () => {
  it('stores only label, lat and lon with coordinates rounded to 2 decimals', () => {
    const storage = fakeStorage()
    saveLocation({ label: 'Pune, India', lat: 18.520430123, lon: 73.856744987, reading: { aqi: 99 }, extra: 'x' }, storage)
    expect(Object.keys(storage.data)).toEqual([LOCATION_STORAGE_KEY])
    expect(JSON.parse(storage.data[LOCATION_STORAGE_KEY])).toEqual({ label: 'Pune, India', lat: 18.52, lon: 73.86 })
  })

  it('rounds on load as well, and ignores corrupt or invalid values', () => {
    const precise = fakeStorage({ [LOCATION_STORAGE_KEY]: JSON.stringify({ label: 'A', lat: 1.23456, lon: 2.98765 }) })
    expect(loadLocation(precise)).toEqual({ label: 'A', lat: 1.23, lon: 2.99 })
    expect(loadLocation(fakeStorage({ [LOCATION_STORAGE_KEY]: '{not json' }))).toBeNull()
    expect(loadLocation(fakeStorage({ [LOCATION_STORAGE_KEY]: JSON.stringify({ label: 'A', lat: 99, lon: 0 }) }))).toBeNull()
    expect(loadLocation(fakeStorage())).toBeNull()
  })

  it('rejects invalid locations', () => {
    expect(toSelectedLocation({ label: '', lat: 1, lon: 1 })).toBeNull()
    expect(toSelectedLocation({ label: 'A', lat: NaN, lon: 1 })).toBeNull()
    expect(toSelectedLocation({ label: 'A', lat: 1, lon: 181 })).toBeNull()
    expect(roundCoordinate(-33.8688)).toBe(-33.87)
  })
})

describe('country code persistence', () => {
  it('keeps a valid two-letter country code and drops invalid ones', () => {
    expect(toSelectedLocation({ label: 'Pune', lat: 18.52, lon: 73.86, countryCode: 'IN' })).toEqual({ label: 'Pune', lat: 18.52, lon: 73.86, countryCode: 'IN' })
    expect(toSelectedLocation({ label: 'Pune', lat: 18.52, lon: 73.86, countryCode: 'India' })).toEqual({ label: 'Pune', lat: 18.52, lon: 73.86 })
    expect(toSelectedLocation({ label: 'Pune', lat: 18.52, lon: 73.86, countryCode: undefined })).toEqual({ label: 'Pune', lat: 18.52, lon: 73.86 })
  })

  it('loads an old entry without a country code', () => {
    const storage = fakeStorage({ [LOCATION_STORAGE_KEY]: JSON.stringify({ label: 'Pune, India', lat: 18.52, lon: 73.86 }) })
    expect(loadLocation(storage)).toEqual({ label: 'Pune, India', lat: 18.52, lon: 73.86 })
  })
})

describe('isLocationInIndia', () => {
  it('prefers the country code, falls back to the label for old entries, and never guesses for device coordinates', () => {
    expect(isLocationInIndia({ label: 'Pune', countryCode: 'IN', lat: 18.52, lon: 73.86 })).toBe(true)
    expect(isLocationInIndia({ label: 'Paris, France', countryCode: 'FR', lat: 48.85, lon: 2.35 })).toBe(false)
    expect(isLocationInIndia({ label: 'Somewhere, India', countryCode: 'NP', lat: 27.7, lon: 85.3 })).toBe(false)
    expect(isLocationInIndia({ label: 'Pune, Maharashtra, India', lat: 18.52, lon: 73.86 })).toBe(true)
    expect(isLocationInIndia({ label: 'Paris, Île-de-France, France', lat: 48.85, lon: 2.35 })).toBe(false)
    expect(isLocationInIndia({ label: MY_LOCATION_LABEL, lat: 28.61, lon: 77.2 })).toBe(false)
    expect(isLocationInIndia({ label: MY_LOCATION_LABEL, lat: 27.72, lon: 85.32 })).toBe(false)
    expect(isLocationInIndia(null)).toBe(false)
  })
})
