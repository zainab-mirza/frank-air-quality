// Demo provider: explicit, labelled fallback behind the same provider shape as real sources.
// Imports only data/.
import {
  DEFAULT_DEMO_READING_ID,
  DEMO_POLLUTANT_UNIT,
  DEMO_READINGS,
  DEMO_STANDARD_ID,
  DEMO_STATION_NAME,
} from '../../data/demoReadings.js'
import { interpretAqi } from '../../data/aqiCategory.js'

export const DEMO_PROVIDER_ID = 'demo'
export const POLLUTANT_KEYS = ['pm25', 'pm10', 'no2', 'so2', 'co', 'o3']

export const demoAttribution = [{ name: 'FRANK… built-in demo sample data' }]

async function fetchCurrent({ demoReadingId = DEFAULT_DEMO_READING_ID } = {}) {
  const sample = DEMO_READINGS[demoReadingId]
  if (!sample) return { ok: false, code: 'unavailable' }
  return { ok: true, payload: { demoReadingId, ...sample } }
}

function normalize(raw, ctx = {}) {
  const payload = raw?.ok ? raw.payload : null
  if (!payload || !interpretAqi(payload.demoAqi, DEMO_STANDARD_ID).valid) {
    return { ok: false, code: 'invalid_response', detail: 'Demo sample is missing or out of range' }
  }
  const now = ctx.now instanceof Date ? ctx.now : new Date()
  return {
    ok: true,
    reading: {
      providerId: DEMO_PROVIDER_ID,
      dataType: 'demo',
      stationName: DEMO_STATION_NAME,
      stationCoordinates: null,
      distanceKm: null,
      measuredAt: null,
      timezone: null,
      retrievedAt: now.toISOString(),
      reportedAqi: { value: payload.demoAqi, standardId: DEMO_STANDARD_ID },
      dominantPollutant: payload.dominantPollutant ?? null,
      pollutants: POLLUTANT_KEYS.map((key) => {
        const value = payload.pollutants?.[key]
        const available = typeof value === 'number' && Number.isFinite(value)
        return {
          key,
          value: available ? value : null,
          unit: available ? DEMO_POLLUTANT_UNIT : null,
          kind: 'subindex',
          available,
        }
      }),
      attribution: demoAttribution,
      licenceNote: 'Sample values bundled with the app',
      warnings: [],
    },
  }
}

export const demoProvider = {
  id: DEMO_PROVIDER_ID,
  dataType: 'demo',
  attribution: demoAttribution,
  fetchCurrent,
  normalize,
}
