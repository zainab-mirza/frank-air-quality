import { describe, it, expect } from 'vitest'
import omFixture from '../../providers/__fixtures__/openMeteo.pune.json'
import { openMeteoProvider } from '../../providers/openMeteo/client.js'
import { getDemoReading } from '../../hooks/initialThreat.js'
import {
  DEMO_DISCLAIMER,
  INDIA_AQI_NOTE,
  MODELLED_DISCLAIMER,
  STALE_DISCLAIMER,
} from '../../data/disclaimers.js'
import {
  buildAirQualityView,
  describeReasons,
  formatTimestamp,
  NO_AQI_CATEGORY_TEXT,
  NO_STATION_SOURCE_NOTE,
  TIMESTAMP_UNAVAILABLE_TEXT,
  UNAVAILABLE_TEXT,
  USER_STATES,
} from './airQualityView.js'

const NOW = new Date('2026-11-24T05:00:00Z')
const PUNE = { label: 'Pune, Maharashtra, India', lat: 18.52, lon: 73.86 }
const PARIS = { label: 'Paris, Île-de-France, France', lat: 48.85, lon: 2.35 }

function modelledReading(overrides = {}) {
  const out = openMeteoProvider.normalize({ ok: true, payload: omFixture }, { lat: PUNE.lat, lon: PUNE.lon, now: NOW })
  expect(out.ok).toBe(true)
  return { ...out.reading, ...overrides }
}

describe('airQualityView: seven user-visible states', () => {
  const nearest = { stationName: 'Alandi', distanceKm: 62.4 }
  const cases = [
    ['loading', { status: 'loading' }, 'Loading air quality'],
    ['live', { status: 'success', reading: modelledReading() }, 'Air quality loaded'],
    ['modelled', { status: 'modelledFallback', reading: modelledReading(), primaryOutcome: { code: 'unavailable' } }, 'Showing modelled estimate'],
    ['stale', { status: 'stale', reading: modelledReading() }, 'Reading is stale'],
    ['noStation', { status: 'noStation', nearest, reasons: [] }, 'No nearby station'],
    ['error', { status: 'error', code: 'timeout' }, 'The data source did not respond in time.'],
    ['demo', { status: 'demoFallback', reading: getDemoReading(), reasons: [{ providerId: 'openMeteo', code: 'timeout' }], retryable: true }, null],
  ]

  it.each(cases)('%s has a text label, an icon and an announcement', (userState, state, announcement) => {
    const view = buildAirQualityView({ state, location: PUNE })
    expect(view.userState).toBe(userState)
    expect(view.statusLabel.length).toBeGreaterThan(0)
    expect(view.statusIcon.length).toBeGreaterThan(0)
    if (announcement) expect(view.announcement).toBe(announcement)
  })

  it('maps partial to the live state and an unknown or idle state to idle', () => {
    expect(buildAirQualityView({ state: { status: 'partial', reading: modelledReading() } }).userState).toBe('live')
    const idle = buildAirQualityView({ state: { status: 'idle' } })
    expect(idle.userState).toBe('idle')
    expect(idle.copy).toMatch(/search for a city/i)
    expect(Object.keys(USER_STATES)).toHaveLength(8) // seven data states plus idle
  })

  it('demo announces and shows the reason, with a retry label', () => {
    const view = buildAirQualityView({ state: cases[6][1] })
    expect(view.reasonText).toBe('Open-Meteo: The data source did not respond in time.')
    expect(view.announcement).toBe(`Using demo data: ${view.reasonText}`)
    expect(view.retryLabel).toBe('Retry real data')
    expect(view.disclaimers).toEqual([DEMO_DISCLAIMER])
    expect(view.dataType.label).toBe('Demo Data')
  })

  it('describeReasons de-duplicates, names providers and handles offline', () => {
    expect(describeReasons([{ providerId: '*', code: 'offline' }])).toBe('You appear to be offline.')
    expect(describeReasons([])).toMatch(/unavailable/)
    expect(
      describeReasons([
        { providerId: 'openMeteo', code: 'timeout' },
        { providerId: 'openMeteo', code: 'timeout' },
      ]),
    ).toBe('Open-Meteo: The data source did not respond in time.')
  })
})

describe('airQualityView: provenance', () => {
  it('has source, station, distance, timestamp with timezone, data type, standard and attribution for a modelled reading', () => {
    const view = buildAirQualityView({
      state: { status: 'modelledFallback', reading: modelledReading(), primaryOutcome: { code: 'unavailable' } },
      location: PUNE,
    })
    const p = view.provenance
    expect(p.sourceName).toMatch(/Open-Meteo/)
    expect(p.stationText).toMatch(/grid cell/i)
    expect(p.distanceText).toMatch(/\d+\.\d km/)
    expect(p.timestampText).toBe('2026-11-24 09:00 (UTC+05:30)')
    expect(p.dataTypeLabel).toBe('Modelled')
    expect(view.aqi).toMatchObject({ kind: 'value', value: 118, standardName: 'US EPA AQI', dataTypeLabel: 'Modelled' })
    expect(p.attribution.map((a) => a.name).join(' ')).toMatch(/CAMS.*Open-Meteo/)
    expect(p.licenceNote).toMatch(/attribution/i)
    expect(view.disclaimers).toEqual([MODELLED_DISCLAIMER])
  })

  it('shows station name and distance for a station reading with distance above 0', () => {
    const reading = modelledReading({ dataType: 'station_measured', providerId: 'waqi', stationName: 'Alandi', distanceKm: 4.25 })
    const p = buildAirQualityView({ state: { status: 'success', reading }, location: PUNE, stationSourceConfigured: true }).provenance
    expect(p.stationText).toBe('Alandi')
    expect(p.distanceText).toBe('4.3 km from the selected location')
    expect(p.dataTypeLabel).toBe('Station-measured')
  })

  it('shows "Timestamp unavailable" when the reading has no usable timestamp', () => {
    for (const measuredAt of [null, undefined, 'not a date']) {
      const view = buildAirQualityView({ state: { status: 'partial', reading: modelledReading({ measuredAt }) } })
      expect(view.provenance.timestampText).toBe(TIMESTAMP_UNAVAILABLE_TEXT)
      expect(view.provenance.timestampAvailable).toBe(false)
    }
    expect(formatTimestamp('2026-11-24T09:00:00Z')).toBe('2026-11-24 09:00 (UTC)')
  })

  it('stale state shows the Stale disclaimer with the timestamp', () => {
    const view = buildAirQualityView({ state: { status: 'stale', reading: modelledReading() }, location: PUNE })
    expect(view.disclaimers).toContain(STALE_DISCLAIMER)
    expect(view.copy).toContain('2026-11-24 09:00 (UTC+05:30)')
  })

  it('states that no monitoring station is nearby and names the nearest, not presented as local', () => {
    const view = buildAirQualityView({
      state: { status: 'modelledFallback', reading: modelledReading(), primaryOutcome: { code: 'no_station', nearest: { stationName: 'Far Away', distanceKm: 88.04 } } },
      stationSourceConfigured: true,
    })
    expect(view.notes.join(' ')).toMatch(/No monitoring station nearby/)
    expect(view.nearestStation).toMatch(/Far Away, 88\.0 km away/)
    expect(view.nearestStation).toMatch(/not presented as local/)
    const noStation = buildAirQualityView({ state: { status: 'noStation', nearest: { stationName: 'Far Away', distanceKm: 88 }, reasons: [] } })
    expect(noStation.reading).toBeNull()
    expect(noStation.copy).toMatch(/Far Away/)
  })

  it('notes that no station-measured source is available when the chain has none', () => {
    const view = buildAirQualityView({ state: { status: 'success', reading: modelledReading() }, stationSourceConfigured: false })
    expect(view.notes).toContain(NO_STATION_SOURCE_NOTE)
  })
})

describe('airQualityView: pollutants and AQI', () => {
  it('lists all six pollutants, with "Unavailable" for absent ones and source units for present ones', () => {
    const view = buildAirQualityView({ state: { status: 'partial', reading: modelledReading() } })
    expect(view.pollutants.map((p) => p.key)).toEqual(['pm25', 'pm10', 'no2', 'so2', 'co', 'o3'])
    const byKey = Object.fromEntries(view.pollutants.map((p) => [p.key, p]))
    expect(byKey.o3.text).toBe(UNAVAILABLE_TEXT)
    expect(byKey.pm25.text).toBe('41.2 μg/m³')
  })

  it('fills in missing pollutants as Unavailable, never inventing values', () => {
    const view = buildAirQualityView({ state: { status: 'partial', reading: modelledReading({ pollutants: [] }) } })
    expect(view.pollutants.every((p) => p.text === UNAVAILABLE_TEXT && !p.available)).toBe(true)
  })

  it('labels sub-index pollutants as sub-indices', () => {
    const reading = getDemoReading()
    const view = buildAirQualityView({ state: { status: 'demoFallback', reading, reasons: [], retryable: true } })
    expect(view.pollutants[0].kindLabel).toBe('AQI sub-index')
  })

  it('shows "No AQI category available from this source" when only pollutants are reported', () => {
    const view = buildAirQualityView({ state: { status: 'partial', reading: modelledReading({ reportedAqi: null }) } })
    expect(view.aqi).toEqual({ kind: 'noCategory', message: NO_AQI_CATEGORY_TEXT })
  })

  it('adds the US EPA note for Indian locations only, and only when an AQI is shown', () => {
    const state = { status: 'modelledFallback', reading: modelledReading(), primaryOutcome: { code: 'unavailable' } }
    expect(buildAirQualityView({ state, location: PUNE }).indiaNote).toBe(INDIA_AQI_NOTE)
    expect(INDIA_AQI_NOTE).toMatch(/not the Indian CPCB National AQI/)
    expect(buildAirQualityView({ state, location: PARIS }).indiaNote).toBeNull()
    const noAqi = { ...state, reading: modelledReading({ reportedAqi: null }) }
    expect(buildAirQualityView({ state: noAqi, location: PUNE }).indiaNote).toBeNull()
  })
})
