import { describe, it, expect } from 'vitest'
import { demoProvider, POLLUTANT_KEYS } from './demoProvider.js'

describe('demoProvider', () => {
  it('has the provider shape', () => {
    expect(demoProvider.id).toBe('demo')
    expect(demoProvider.dataType).toBe('demo')
    expect(demoProvider.attribution.length).toBeGreaterThan(0)
    expect(typeof demoProvider.fetchCurrent).toBe('function')
    expect(typeof demoProvider.normalize).toBe('function')
  })

  it('returns a normalized demo reading', async () => {
    const raw = await demoProvider.fetchCurrent({ lat: 1, lon: 2 })
    const now = new Date('2026-11-28T10:00:00Z')
    const out = demoProvider.normalize(raw, { lat: 1, lon: 2, now })
    expect(out.ok).toBe(true)
    expect(out.reading.dataType).toBe('demo')
    expect(out.reading.providerId).toBe('demo')
    expect(out.reading.reportedAqi.standardId).toBe('us_epa')
    expect(out.reading.retrievedAt).toBe(now.toISOString())
    expect(out.reading.pollutants.map((p) => p.key)).toEqual(POLLUTANT_KEYS)
  })

  it('reports an invalid response for a malformed payload', () => {
    const out = demoProvider.normalize({ ok: true, payload: { demoAqi: 900 } }, {})
    expect(out).toMatchObject({ ok: false, code: 'invalid_response' })
  })
})
