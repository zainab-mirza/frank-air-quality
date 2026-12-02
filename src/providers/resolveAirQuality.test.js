import { describe, expect, it } from 'vitest'
import { demoProvider } from './demo/demoProvider.js'
import { resolveAirQuality } from './resolveAirQuality.js'

const NOW = new Date('2026-11-24T12:00:00Z')
const LOCATION = { lat: 18.5, lon: 73.8 }
const CHAIN = { primary: 'waqi', secondary: 'openMeteo', last: 'demo' }

const POLLUTANT_KEYS = ['pm25', 'pm10', 'no2', 'so2', 'co', 'o3']
function makeReading(providerId, overrides = {}) {
  return {
    providerId,
    dataType: providerId === 'waqi' ? 'station_measured' : 'modelled',
    stationName: 'Test station',
    distanceKm: 5,
    measuredAt: '2026-11-24T11:30:00Z',
    reportedAqi: { value: 80, standardId: 'us_epa' },
    pollutants: POLLUTANT_KEYS.map((key) => ({ key, value: 10, unit: 'u', kind: 'subindex', available: true })),
    warnings: [],
    ...overrides,
  }
}

// A fake provider: `result` is either {reading} or {code}.
function fake(id, result) {
  const calls = { fetch: 0 }
  return {
    id,
    calls,
    fetchCurrent: async () => {
      calls.fetch += 1
      return result.reading ? { ok: true, payload: {} } : { ok: false, code: result.code }
    },
    normalize: () => (result.reading ? { ok: true, reading: result.reading } : { ok: false, code: 'invalid_response' }),
  }
}

function run(waqi, openMeteo, extra = {}) {
  const providers = { waqi, openMeteo, demo: demoProvider }
  return resolveAirQuality(LOCATION, { providers, chain: CHAIN, now: NOW, online: true, ...extra })
}

describe('resolveAirQuality', () => {
  it('returns success for a fresh, complete reading within distance', async () => {
    const waqi = fake('waqi', { reading: makeReading('waqi') })
    const om = fake('openMeteo', { reading: makeReading('openMeteo') })
    const state = await run(waqi, om)
    expect(state.status).toBe('success')
    expect(state.reading.providerId).toBe('waqi')
    expect(om.calls.fetch).toBe(0)
  })

  it('returns partial with warnings when pollutants are absent', async () => {
    const pollutants = makeReading('waqi').pollutants.map((p) =>
      p.key === 'no2' ? { ...p, value: null, available: false } : p,
    )
    const state = await run(fake('waqi', { reading: makeReading('waqi', { pollutants }) }), fake('openMeteo', { code: 'timeout' }))
    expect(state.status).toBe('partial')
    expect(state.reading.warnings).toContain('missing_pollutant:no2')
  })

  it('treats a station beyond the max distance as no_station and uses the modelled reading', async () => {
    const waqi = fake('waqi', { reading: makeReading('waqi', { distanceKm: 80 }) })
    const state = await run(waqi, fake('openMeteo', { reading: makeReading('openMeteo') }))
    expect(state.status).toBe('modelledFallback')
    expect(state.reading.providerId).toBe('openMeteo')
    expect(state.primaryOutcome.code).toBe('no_station')
    expect(state.primaryOutcome.nearest).toEqual({ stationName: 'Test station', distanceKm: 80 })
  })

  it('treats a null distance as no_station', async () => {
    const waqi = fake('waqi', { reading: makeReading('waqi', { distanceKm: null }) })
    const state = await run(waqi, fake('openMeteo', { reading: makeReading('openMeteo') }))
    expect(state.primaryOutcome.code).toBe('no_station')
  })

  it('falls back to modelled when the primary reading is stale', async () => {
    const waqi = fake('waqi', { reading: makeReading('waqi', { measuredAt: '2026-11-24T05:00:00Z' }) })
    const state = await run(waqi, fake('openMeteo', { reading: makeReading('openMeteo') }))
    expect(state.status).toBe('modelledFallback')
    expect(state.primaryOutcome.code).toBe('stale')
  })

  it.each(['rate_limited', 'timeout', 'invalid_response', 'upstream_error', 'unavailable', 'config_missing', 'no_station'])(
    'primary error %s falls back to modelled',
    async (code) => {
      const state = await run(fake('waqi', { code }), fake('openMeteo', { reading: makeReading('openMeteo') }))
      expect(state.status).toBe('modelledFallback')
      expect(state.primaryOutcome.code).toBe(code)
    },
  )

  it('returns stale when the secondary also fails and a stale primary was kept', async () => {
    const stale = makeReading('waqi', { measuredAt: '2026-11-24T05:00:00Z' })
    const state = await run(fake('waqi', { reading: stale }), fake('openMeteo', { code: 'timeout' }))
    expect(state.status).toBe('stale')
    expect(state.reading.providerId).toBe('waqi')
  })

  it('returns demoFallback with every reason when all real providers fail', async () => {
    const waqi = fake('waqi', { code: 'rate_limited' })
    const om = fake('openMeteo', { code: 'timeout' })
    const state = await run(waqi, om)
    expect(state.status).toBe('demoFallback')
    expect(state.reading.dataType).toBe('demo')
    expect(state.retryable).toBe(true)
    expect(state.reasons).toEqual([
      { providerId: 'waqi', code: 'rate_limited' },
      { providerId: 'openMeteo', code: 'timeout' },
    ])
    expect(waqi.calls.fetch).toBe(1)
    expect(om.calls.fetch).toBe(1)
  })

  it('goes straight to demo with reason offline and calls no real provider', async () => {
    const waqi = fake('waqi', { reading: makeReading('waqi') })
    const om = fake('openMeteo', { reading: makeReading('openMeteo') })
    const state = await run(waqi, om, { online: false })
    expect(state.status).toBe('demoFallback')
    expect(state.reasons).toEqual([{ providerId: '*', code: 'offline' }])
    expect(waqi.calls.fetch + om.calls.fetch).toBe(0)
  })

  it('rejects with AbortError when the signal is aborted', async () => {
    const controller = new AbortController()
    const waqi = fake('waqi', { reading: makeReading('waqi') })
    controller.abort()
    await expect(run(waqi, fake('openMeteo', { code: 'timeout' }), { signal: controller.signal })).rejects.toMatchObject({
      name: 'AbortError',
    })
  })

  it('rejects when aborted while a provider call is in flight', async () => {
    const controller = new AbortController()
    const slow = {
      id: 'waqi',
      fetchCurrent: async () => {
        controller.abort()
        return { ok: true, payload: {} }
      },
      normalize: () => ({ ok: true, reading: makeReading('waqi') }),
    }
    await expect(run(slow, fake('openMeteo', { code: 'timeout' }), { signal: controller.signal })).rejects.toMatchObject({
      name: 'AbortError',
    })
  })

  it('skips WAQI when the chain primary is null and uses the modelled reading', async () => {
    const waqi = fake('waqi', { reading: makeReading('waqi') })
    const state = await run(waqi, fake('openMeteo', { reading: makeReading('openMeteo') }), {
      chain: { ...CHAIN, primary: null },
    })
    expect(waqi.calls.fetch).toBe(0)
    expect(state.status).toBe('modelledFallback')
  })

  it('returns noStation when the secondary is null and the primary has no near station', async () => {
    const waqi = fake('waqi', { reading: makeReading('waqi', { distanceKm: 90 }) })
    const state = await run(waqi, null, { chain: { ...CHAIN, secondary: null } })
    expect(state.status).toBe('noStation')
    expect(state.nearest.distanceKm).toBe(90)
    expect(state.reasons.length).toBeGreaterThan(0)
  })

  it('never returns demo without reasons when nothing is configured', async () => {
    const state = await run(null, null, { chain: { primary: null, secondary: null, last: 'demo' } })
    expect(state.status).toBe('demoFallback')
    expect(state.reasons.length).toBeGreaterThan(0)
  })
})
