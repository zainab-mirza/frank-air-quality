import { REPORTED_STANDARD_ID, POLLUTANT_KEYS } from '../normalized.js'
import { WAQI_LICENCE_NOTE, WAQI_SUBINDEX_UNIT } from '../constants.js'
import { haversineKm } from '../validators.js'
import { validateWaqiPayload } from './validate.js'

export const WAQI_PROVIDER_ID = 'waqi'
export const WAQI_PROJECT_ATTRIBUTION = { name: 'World Air Quality Index Project', url: 'https://aqicn.org' }

/** Normalizes a raw provider result into a Normalized_Air_Quality_Reading. */
export function normalizeWaqi(raw, ctx) {
  if (!raw?.ok) return { ok: false, code: 'invalid_response', detail: 'no payload' }
  const now = ctx.now instanceof Date ? ctx.now : new Date()
  const checked = validateWaqiPayload(raw.payload, { nowMs: now.getTime() })
  if (!checked.ok) return { ok: false, code: checked.code, detail: checked.detail }
  const v = checked.value

  // Design: NormalizeOutcome fails only with 'invalid_response', yet missing station coordinates mean
  // distance cannot be proven (treated as no_station). So we return ok:true with distanceKm:null and
  // the resolver (resolver step 2) must treat a null distance for a station_measured reading as no_station.
  const distanceKm = v.coordinates ? haversineKm(ctx.lat, ctx.lon, v.coordinates.lat, v.coordinates.lon) : null
  const seen = new Set()
  const attribution = [WAQI_PROJECT_ATTRIBUTION, ...v.attributions].filter((a) => {
    const id = `${a.name}|${a.url ?? ''}`
    if (seen.has(id)) return false
    seen.add(id)
    return true
  })

  return {
    ok: true,
    reading: {
      providerId: WAQI_PROVIDER_ID,
      dataType: 'station_measured',
      stationName: v.stationName,
      stationCoordinates: v.coordinates, // null when unavailable
      distanceKm,
      measuredAt: v.measuredAt,
      timezone: v.timezone,
      retrievedAt: now.toISOString(),
      reportedAqi: v.aqi === null ? null : { value: v.aqi, standardId: REPORTED_STANDARD_ID },
      dominantPollutant: v.dominantPollutant,
      pollutants: POLLUTANT_KEYS.map((key) => {
        const value = v.pollutants[key]
        const available = value !== null
        return { key, value, unit: available ? WAQI_SUBINDEX_UNIT : null, kind: 'subindex', available }
      }),
      attribution,
      licenceNote: WAQI_LICENCE_NOTE,
      warnings: v.warnings,
    },
  }
}
