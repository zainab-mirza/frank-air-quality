import { OPEN_METEO_LICENCE_NOTE } from '../constants.js'
import { POLLUTANT_KEYS, REPORTED_STANDARD_ID } from '../normalized.js'
import { haversineKm } from '../validators.js'
import { validateOpenMeteoPayload } from './validate.js'

export const OPEN_METEO_PROVIDER_ID = 'openMeteo'
export const OPEN_METEO_ATTRIBUTION = [
  { name: 'CAMS ENSEMBLE data provider (Copernicus Atmosphere Monitoring Service)', url: 'https://atmosphere.copernicus.eu' },
  { name: 'Open-Meteo.com', url: 'https://open-meteo.com' },
]

/** Normalizes a raw provider result into a Modelled Normalized_Air_Quality_Reading. */
export function normalizeOpenMeteo(raw, ctx) {
  if (!raw?.ok) return { ok: false, code: 'invalid_response', detail: 'no payload' }
  const now = ctx.now instanceof Date ? ctx.now : new Date()
  const checked = validateOpenMeteoPayload(raw.payload, { nowMs: now.getTime() })
  if (!checked.ok) return { ok: false, code: checked.code, detail: checked.detail }
  const v = checked.value

  return {
    ok: true,
    reading: {
      providerId: OPEN_METEO_PROVIDER_ID,
      dataType: 'modelled',
      stationName: null, // modelled grid cell, not a station
      stationCoordinates: v.coordinates, // grid-cell centre
      distanceKm: haversineKm(ctx.lat, ctx.lon, v.coordinates.lat, v.coordinates.lon), // distance to grid-cell centre
      measuredAt: v.measuredAt,
      timezone: v.timezone,
      retrievedAt: now.toISOString(),
      reportedAqi: v.aqi === null ? null : { value: v.aqi, standardId: REPORTED_STANDARD_ID },
      dominantPollutant: null,
      pollutants: POLLUTANT_KEYS.map((key) => {
        const p = v.pollutants[key]
        return p
          ? { key, value: p.value, unit: p.unit, kind: 'concentration', available: true }
          : { key, value: null, unit: null, kind: 'concentration', available: false }
      }),
      attribution: OPEN_METEO_ATTRIBUTION,
      licenceNote: OPEN_METEO_LICENCE_NOTE,
      warnings: v.warnings,
    },
  }
}
