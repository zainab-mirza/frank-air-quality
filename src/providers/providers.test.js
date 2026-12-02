import { describe, it, expect } from 'vitest'
import waqiFixture from './__fixtures__/waqi.pune.json'
import omFixture from './__fixtures__/openMeteo.pune.json'
import geoFixture from './__fixtures__/geocode.pune.json'
import { normalizeWaqi } from './waqi/normalize.js'
import { waqiProvider } from './waqi/client.js'
import { normalizeOpenMeteo } from './openMeteo/normalize.js'
import { openMeteoProvider } from './openMeteo/client.js'
import { geocode, normalizeGeocodeResponse } from './openMeteo/geocode.js'
import { PROVIDER_CHAIN, getProvider } from './registry.js'
import { ERROR_CODES, POLLUTANT_KEYS } from './normalized.js'
import { getJson } from './http.js'

const NOW = new Date('2026-11-24T04:30:00.000Z')
const CTX = { lat: 18.52, lon: 73.85, now: NOW }
const clone = (o) => JSON.parse(JSON.stringify(o))
const waqi = (mutate) => {
  const p = clone(waqiFixture)
  mutate?.(p)
  return normalizeWaqi({ ok: true, payload: p }, CTX)
}
const om = (mutate) => {
  const p = clone(omFixture)
  mutate?.(p)
  return normalizeOpenMeteo({ ok: true, payload: p }, CTX)
}
const jsonResponse = (body, status = 200) => async () => ({ ok: status < 400, status, json: async () => body })

describe('WAQI normalization', () => {
  it('preserves AQI, standard, values, and labels pollutants as sub-indices', () => {
    const out = waqi()
    expect(out.ok).toBe(true)
    const r = out.reading
    expect(r.dataType).toBe('station_measured')
    expect(r.reportedAqi).toEqual({ value: 152, standardId: 'us_epa' })
    expect(r.stationName).toBe('Alandi, Pune, India')
    expect(r.measuredAt).toBe('2026-11-24T09:00:00+05:30')
    expect(r.timezone).toBe('+05:30')
    expect(r.dominantPollutant).toBe('pm25')
    expect(r.pollutants.map((p) => p.key)).toEqual(POLLUTANT_KEYS)
    const pm25 = r.pollutants.find((p) => p.key === 'pm25')
    expect(pm25).toMatchObject({ value: 152, kind: 'subindex', available: true })
    expect(pm25.unit).toMatch(/sub-index/)
    expect(r.pollutants.find((p) => p.key === 'no2').value).toBe(12.4)
    const so2 = r.pollutants.find((p) => p.key === 'so2')
    expect(so2).toEqual({ key: 'so2', value: null, unit: null, kind: 'subindex', available: false })
    expect(r.distanceKm).toBeGreaterThan(0)
    expect(r.attribution[0].name).toBe('World Air Quality Index Project')
    expect(r.attribution.some((a) => /CPCB/.test(a.name))).toBe(true)
  })

  it('ignores weather keys and unknown keys', () => {
    const r = waqi((p) => {
      p.data.extra = 1
    }).reading
    expect(r.pollutants.some((p) => ['t', 'h'].includes(p.key))).toBe(false)
  })

  it('maps aqi "-" to reportedAqi null', () => {
    const out = waqi((p) => {
      p.data.aqi = '-'
    })
    expect(out.ok).toBe(true)
    expect(out.reading.reportedAqi).toBeNull()
    expect(out.reading.warnings).toContain('aqi_unavailable')
  })

  it.each([
    ['null payload', null],
    ['array payload', []],
    ['status error', { status: 'error', data: 'Invalid key' }],
    ['data missing', { status: 'ok' }],
  ])('rejects malformed payload: %s', (_n, payload) => {
    const out = normalizeWaqi({ ok: true, payload }, CTX)
    expect(out).toMatchObject({ ok: false, code: 'invalid_response' })
  })

  it('maps over quota and unknown station error statuses', () => {
    expect(normalizeWaqi({ ok: true, payload: { status: 'error', data: 'Over quota' } }, CTX).code).toBe('rate_limited')
    expect(normalizeWaqi({ ok: true, payload: { status: 'error', data: 'Unknown station' } }, CTX).code).toBe('unavailable')
  })

  it.each([[-1], [501], ['abc'], [NaN], [null], [undefined]])('rejects out-of-range or invalid aqi %s', (aqi) => {
    const out = waqi((p) => {
      p.data.aqi = aqi
    })
    expect(out).toMatchObject({ ok: false, code: 'invalid_response' })
  })

  it('accepts boundary AQI values 0 and 500', () => {
    expect(waqi((p) => (p.data.aqi = 0)).reading.reportedAqi.value).toBe(0)
    expect(waqi((p) => (p.data.aqi = 500)).reading.reportedAqi.value).toBe(500)
  })

  it('marks negative or non-numeric pollutant values unavailable with a warning', () => {
    const r = waqi((p) => {
      p.data.iaqi.pm10.v = -5
      p.data.iaqi.no2.v = 'x'
    }).reading
    const pm10 = r.pollutants.find((p) => p.key === 'pm10')
    expect(pm10).toMatchObject({ value: null, available: false })
    expect(r.pollutants.find((p) => p.key === 'no2').available).toBe(false)
    expect(r.warnings).toEqual(expect.arrayContaining(['invalid_reading:pm10', 'invalid_reading:no2']))
  })

  it('handles missing iaqi, city name and attributions without inventing values', () => {
    const out = waqi((p) => {
      delete p.data.iaqi
      delete p.data.attributions
      delete p.data.dominentpol
      p.data.city.name = ''
    })
    expect(out.ok).toBe(true)
    expect(out.reading.pollutants.every((p) => !p.available && p.value === null)).toBe(true)
    expect(out.reading.stationName).toBeNull()
    expect(out.reading.dominantPollutant).toBeNull()
    expect(out.reading.attribution).toHaveLength(1)
  })

  it('returns distanceKm null (resolver treats it as no_station) when station coordinates are missing or invalid', () => {
    const mutations = [(p) => delete p.data.city.geo, (p) => (p.data.city.geo = [999, 10]), (p) => (p.data.city.geo = [1])]
    for (const m of mutations) {
      const out = waqi(m)
      expect(out.ok).toBe(true)
      expect(out.reading.distanceKm).toBeNull()
      expect(out.reading.stationCoordinates).toBeNull()
      expect(out.reading.warnings).toContain('station_coordinates_unavailable')
    }
  })

  it('treats a future timestamp as unavailable', () => {
    const r = waqi((p) => (p.data.time.iso = '2026-11-25T09:00:00+05:30')).reading
    expect(r.measuredAt).toBeNull()
    expect(r.warnings).toContain('timestamp_in_future')
  })

  it('allows small clock skew and rejects unparseable or offset-less timestamps', () => {
    expect(waqi((p) => (p.data.time.iso = '2026-11-24T10:02:00+05:30')).reading.measuredAt).not.toBeNull()
    expect(waqi((p) => (p.data.time.iso = 'garbage')).reading.warnings).toContain('timestamp_unavailable')
    expect(waqi((p) => (p.data.time.iso = '2026-11-24T09:00:00')).reading.measuredAt).toBeNull()
    expect(waqi((p) => delete p.data.time).reading.measuredAt).toBeNull()
  })

  it('fails when the raw result is not ok', () => {
    expect(normalizeWaqi({ ok: false, code: 'timeout' }, CTX).ok).toBe(false)
  })
})

describe('Open-Meteo normalization', () => {
  it('preserves us_aqi, standard, values and units and labels data Modelled', () => {
    const out = om()
    expect(out.ok).toBe(true)
    const r = out.reading
    expect(r.dataType).toBe('modelled')
    expect(r.reportedAqi).toEqual({ value: 118, standardId: 'us_epa' })
    expect(r.stationName).toBeNull()
    expect(r.measuredAt).toBe('2026-11-24T09:00+05:30')
    expect(r.timezone).toBe('+05:30')
    const pm25 = r.pollutants.find((p) => p.key === 'pm25')
    expect(pm25).toMatchObject({ value: 41.2, unit: 'μg/m³', kind: 'concentration', available: true })
    expect(r.pollutants.find((p) => p.key === 'co')).toMatchObject({ value: 412, unit: 'μg/m³' })
    expect(r.pollutants.find((p) => p.key === 'o3')).toMatchObject({ value: null, available: false })
    expect(r.attribution.map((a) => a.name).join(' ')).toMatch(/CAMS/)
    expect(r.attribution.map((a) => a.name).join(' ')).toMatch(/Open-Meteo/)
    expect(r.distanceKm).toBeGreaterThan(0)
  })

  it('maps null us_aqi to reportedAqi null', () => {
    const out = om((p) => (p.current.us_aqi = null))
    expect(out.reading.reportedAqi).toBeNull()
  })

  it.each([[-3], [501], ['10'], [Infinity]])('rejects invalid us_aqi %s', (v) => {
    expect(om((p) => (p.current.us_aqi = v))).toMatchObject({ ok: false, code: 'invalid_response' })
  })

  it.each([
    ['null', null],
    ['no current', {}],
    ['bad lat', { latitude: 'x', longitude: 1, current: {} }],
  ])('rejects malformed payload: %s', (_n, payload) => {
    expect(normalizeOpenMeteo({ ok: true, payload }, CTX)).toMatchObject({ ok: false, code: 'invalid_response' })
  })

  it('treats negative pollutants and missing units as unavailable with warnings', () => {
    const r = om((p) => {
      p.current.pm10 = -1
      delete p.current_units.ozone
      p.current.ozone = 30
    }).reading
    expect(r.pollutants.find((p) => p.key === 'pm10').available).toBe(false)
    expect(r.pollutants.find((p) => p.key === 'o3').available).toBe(false)
    expect(r.warnings).toEqual(expect.arrayContaining(['invalid_reading:pm10', 'missing_unit:o3']))
  })

  it('handles future, unparsable and offset-less timestamps as measuredAt null with a warning', () => {
    const future = om((p) => (p.current.time = '2026-11-26T09:00')).reading
    expect(future.measuredAt).toBeNull()
    expect(future.warnings).toContain('timestamp_in_future')
    for (const m of [(p) => (p.current.time = 'garbage'), (p) => delete p.utc_offset_seconds, (p) => delete p.current.time]) {
      const out = om(m)
      expect(out.ok).toBe(true)
      expect(out.reading.measuredAt).toBeNull()
      expect(out.reading.warnings).toContain('timestamp_unavailable')
    }
  })
})

describe('clients (no live network)', () => {
  it('WAQI client calls only the proxy path with lat and lon and returns the payload', async () => {
    let seen
    const fetchImpl = async (url) => {
      seen = url
      return jsonResponse({ ok: true, data: waqiFixture.data })()
    }
    const raw = await waqiProvider.fetchCurrent({ lat: 18.52, lon: 73.85, fetchImpl })
    expect(seen).toBe('/api/waqi?lat=18.52&lon=73.85')
    expect(raw.ok).toBe(true)
    expect(waqiProvider.normalize(raw, CTX).ok).toBe(true)
  })

  it('WAQI client passes through proxy error codes and survives network failure', async () => {
    const r1 = await waqiProvider.fetchCurrent({ lat: 1, lon: 1, fetchImpl: jsonResponse({ ok: false, code: 'rate_limited' }, 429) })
    expect(r1).toEqual({ ok: false, code: 'rate_limited' })
    const r2 = await waqiProvider.fetchCurrent({ lat: 1, lon: 1, fetchImpl: jsonResponse({ ok: false, code: 'config_missing' }, 500) })
    expect(r2.code).toBe('config_missing')
    const r3 = await waqiProvider.fetchCurrent({
      lat: 1,
      lon: 1,
      fetchImpl: async () => {
        throw new TypeError('offline')
      },
    })
    expect(r3.code).toBe('unavailable')
    expect((await waqiProvider.fetchCurrent({ lat: 100, lon: 1 })).ok).toBe(false)
  })

  const abortAware = () => (_u, { signal }) =>
    new Promise((_resolve, reject) => {
      const fail = () => reject(Object.assign(new Error('x'), { name: 'AbortError' }))
      if (signal.aborted) fail()
      else signal.addEventListener('abort', fail)
    })

  it('rejects with AbortError (not a result) when the caller signal is already aborted', async () => {
    const c = new AbortController()
    c.abort()
    await expect(waqiProvider.fetchCurrent({ lat: 1, lon: 1, signal: c.signal, fetchImpl: abortAware() })).rejects.toMatchObject({ name: 'AbortError' })
    await expect(openMeteoProvider.fetchCurrent({ lat: 1, lon: 1, signal: c.signal, fetchImpl: abortAware() })).rejects.toMatchObject({ name: 'AbortError' })
    await expect(geocode('Pune', c.signal, abortAware())).rejects.toMatchObject({ name: 'AbortError' })
  })

  it('rejects with AbortError when the caller aborts mid-flight', async () => {
    const c = new AbortController()
    const p = openMeteoProvider.fetchCurrent({ lat: 1, lon: 1, signal: c.signal, fetchImpl: abortAware() })
    c.abort()
    await expect(p).rejects.toMatchObject({ name: 'AbortError' })
  })

  it('yields code timeout when the internal timeout fires', async () => {
    const res = await getJson('/x', { fetchImpl: abortAware(), timeoutMs: 5 })
    expect(res).toEqual({ ok: false, code: 'timeout' })
  })

  it('only returns contract ErrorCodes from clients, geocode and normalizers', async () => {
    const results = []
    for (const [status, body] of [[500, {}], [429, {}], [400, { code: 'weird_code' }], [200, null]]) {
      results.push(await openMeteoProvider.fetchCurrent({ lat: 1, lon: 1, fetchImpl: jsonResponse(body, status) }))
      results.push(await waqiProvider.fetchCurrent({ lat: 1, lon: 1, fetchImpl: jsonResponse(body, status) }))
      results.push(await geocode('Pune', undefined, jsonResponse(body, status)))
    }
    results.push(await waqiProvider.fetchCurrent({ lat: 1, lon: 1, fetchImpl: jsonResponse({ ok: false, code: 'bogus' }, 200) }))
    results.push(await waqiProvider.fetchCurrent({ lat: 1, lon: 1, fetchImpl: jsonResponse({ ok: true, data: null }, 200) }))
    results.push(await waqiProvider.fetchCurrent({ lat: 1, lon: 1, fetchImpl: async () => { throw new TypeError('offline') } }))
    results.push(await getJson('/x', { fetchImpl: abortAware(), timeoutMs: 5 }))
    results.push(await geocode('', undefined, jsonResponse({})))
    results.push(await openMeteoProvider.fetchCurrent({ lat: 999, lon: 1 }))
    results.push(normalizeGeocodeResponse(null))
    results.push(normalizeWaqi({ ok: false, code: 'timeout' }, CTX))
    results.push(normalizeWaqi({ ok: true, payload: null }, CTX))
    results.push(normalizeWaqi({ ok: true, payload: { status: 'error', data: 'Over quota' } }, CTX))
    results.push(normalizeOpenMeteo({ ok: true, payload: {} }, CTX))
    const failures = results.filter((r) => r.ok === false)
    expect(failures.length).toBeGreaterThan(10)
    for (const f of failures) expect(ERROR_CODES).toContain(f.code)
    expect(ERROR_CODES).toEqual(['no_station', 'rate_limited', 'timeout', 'offline', 'invalid_response', 'upstream_error', 'unavailable', 'config_missing'])
  })

  it('Open-Meteo client requests the fixed host with us_aqi and pollutants', async () => {
    let seen
    const fetchImpl = async (url) => {
      seen = url
      return jsonResponse(omFixture)()
    }
    const raw = await openMeteoProvider.fetchCurrent({ lat: 18.52, lon: 73.85, fetchImpl })
    expect(seen.startsWith('https://air-quality-api.open-meteo.com/v1/air-quality?')).toBe(true)
    expect(seen).toContain('us_aqi')
    expect(seen).toContain('pm2_5')
    expect(openMeteoProvider.normalize(raw, CTX).ok).toBe(true)
  })

  it('Open-Meteo client maps HTTP errors to codes', async () => {
    expect((await openMeteoProvider.fetchCurrent({ lat: 1, lon: 1, fetchImpl: jsonResponse({}, 500) })).code).toBe('upstream_error')
    expect((await openMeteoProvider.fetchCurrent({ lat: 1, lon: 1, fetchImpl: jsonResponse({}, 429) })).code).toBe('rate_limited')
  })
})

describe('geocode', () => {
  it('returns valid candidates and drops invalid entries', async () => {
    const out = await geocode('Pune', undefined, jsonResponse(geoFixture))
    expect(out.ok).toBe(true)
    expect(out.candidates).toHaveLength(2)
    expect(out.candidates[0]).toMatchObject({ name: 'Pune', region: 'Maharashtra', country: 'India', lat: 18.51957, lon: 73.85535 })
  })

  it('treats a response without results as no results', () => {
    expect(normalizeGeocodeResponse({ generationtime_ms: 1 })).toEqual({ ok: true, candidates: [] })
  })

  it('rejects malformed responses', () => {
    expect(normalizeGeocodeResponse(null).ok).toBe(false)
    expect(normalizeGeocodeResponse({ results: 'x' }).ok).toBe(false)
  })

  it('rejects invalid queries without calling the network', async () => {
    const fetchImpl = async () => {
      throw new Error('should not be called')
    }
    for (const q of ['', ' ', 'a', 'x'.repeat(101), null, 42]) {
      expect(await geocode(q, undefined, fetchImpl)).toEqual({ ok: false, code: 'invalid_response' })
    }
  })

  it('URL-encodes the query', async () => {
    let seen
    await geocode('São Paulo & co', undefined, async (url) => {
      seen = url
      return jsonResponse({})()
    })
    expect(seen).toContain('name=S%C3%A3o%20Paulo%20%26%20co')
  })
})

describe('registry', () => {
  it('defines the public chain (Open-Meteo Modelled, then Demo; WAQI not cleared) and resolves providers', () => {
    expect(PROVIDER_CHAIN).toEqual({ primary: null, secondary: 'openMeteo', last: 'demo' })
    for (const id of Object.values(PROVIDER_CHAIN).filter(Boolean)) expect(getProvider(id).id).toBe(id)
    expect(getProvider('waqi').dataType).toBe('station_measured')
    expect(getProvider('openMeteo').dataType).toBe('modelled')
    expect(getProvider('nope')).toBeNull()
  })
})
