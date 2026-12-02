// Resolves one air-quality state for a location through the fixed provider chain.
// Pure apart from the injected providers. Never merges two providers into one reading.
// Imports providers/ and data/ only, never simulation.
import { PROVIDER_CHAIN, PROVIDERS } from './registry.js'
import {
  DEFAULT_RESOLVE_CONFIG,
  OUTCOME_STALE,
  REASON_ALL_PROVIDERS,
  WARNING_MISSING_AQI,
  WARNING_MISSING_POLLUTANT_PREFIX,
  WARNING_MISSING_TIMESTAMP,
} from './resolveConfig.js'
import { toErrorCode } from './normalized.js'

function throwIfAborted(signal) {
  if (signal?.aborted) {
    throw new DOMException('Air-quality request aborted', 'AbortError')
  }
}

/** Fetches and normalizes from one provider. Returns {ok:true, reading} or {ok:false, code}. */
async function attempt(provider, { lat, lon, now, signal }) {
  let raw
  try {
    raw = await provider.fetchCurrent({ lat, lon, signal })
  } catch (error) {
    throwIfAborted(signal)
    if (error?.name === 'AbortError') throw error
    return { ok: false, code: 'upstream_error' }
  }
  throwIfAborted(signal)
  if (!raw?.ok) return { ok: false, code: toErrorCode(raw?.code) }
  let outcome
  try {
    outcome = provider.normalize(raw, { lat, lon, now })
  } catch {
    return { ok: false, code: 'invalid_response' }
  }
  if (!outcome?.ok) return { ok: false, code: 'invalid_response' }
  return { ok: true, reading: outcome.reading }
}

function nearestOf(reading) {
  return {
    stationName: reading.stationName ?? null,
    distanceKm: Number.isFinite(reading.distanceKm) ? reading.distanceKm : null,
  }
}

function isStale(reading, now, config) {
  if (!reading.measuredAt) return false
  const measuredMs = Date.parse(reading.measuredAt)
  if (!Number.isFinite(measuredMs)) return false
  return now.getTime() - measuredMs > config.stalenessThresholdMs
}

/** Adds warnings for absent fields. Returns a copy; the provider reading is untouched. */
function collectMissingWarnings(reading) {
  const warnings = [...(reading.warnings ?? [])]
  if (!reading.reportedAqi) warnings.push(WARNING_MISSING_AQI)
  if (!reading.measuredAt) warnings.push(WARNING_MISSING_TIMESTAMP)
  for (const pollutant of reading.pollutants ?? []) {
    if (!pollutant.available) warnings.push(`${WARNING_MISSING_POLLUTANT_PREFIX}${pollutant.key}`)
  }
  return warnings
}

function classifyFresh(reading) {
  const missing = collectMissingWarnings(reading)
  const isPartial = missing.length > (reading.warnings?.length ?? 0)
  return isPartial
    ? { status: 'partial', reading: { ...reading, warnings: missing } }
    : { status: 'success', reading }
}

async function buildDemoFallback(location, deps, reasons) {
  const { providers, chain, now, signal } = deps
  const demo = providers[chain.last ?? 'demo']
  const result = demo ? await attempt(demo, { lat: location.lat, lon: location.lon, now, signal }) : null
  if (!result?.ok) throw new Error('Demo provider is unavailable')
  return { status: 'demoFallback', reading: result.reading, reasons, retryable: true }
}

/**
 * @param {{lat:number, lon:number, label?:string}} location
 * @param {{providers?:object, chain?:object, now?:Date, online?:boolean, config?:object, signal?:AbortSignal}} [deps]
 * @returns {Promise<object>} AirQualityState (never idle or loading)
 */
export async function resolveAirQuality(location, deps = {}) {
  const resolved = {
    providers: deps.providers ?? PROVIDERS,
    chain: deps.chain ?? PROVIDER_CHAIN,
    now: deps.now ?? new Date(),
    online: deps.online ?? true,
    config: { ...DEFAULT_RESOLVE_CONFIG, ...(deps.config ?? {}) },
    signal: deps.signal,
  }
  const { providers, chain, now, online, config, signal } = resolved
  const { lat, lon } = location
  throwIfAborted(signal)

  // 1. Offline: no real provider can be reached.
  if (!online) {
    return buildDemoFallback(location, resolved, [{ providerId: REASON_ALL_PROVIDERS, code: 'offline' }])
  }

  const reasons = []
  let primaryOutcome = null // { code, nearest? } when the primary did not yield a usable fresh reading
  let staleReading = null

  // 2. Primary (WAQI), only if configured (cleared).
  const primary = chain.primary ? providers[chain.primary] : null
  if (primary) {
    const result = await attempt(primary, { lat, lon, now, signal })
    if (!result.ok) {
      primaryOutcome = { code: result.code }
      reasons.push({ providerId: primary.id, code: result.code })
    } else {
      const reading = result.reading
      const tooFar =
        reading.dataType === 'station_measured' &&
        (!Number.isFinite(reading.distanceKm) || reading.distanceKm > config.maxStationDistanceKm)
      if (tooFar) {
        primaryOutcome = { code: 'no_station', nearest: nearestOf(reading) }
        reasons.push({ providerId: primary.id, code: 'no_station' })
      } else if (isStale(reading, now, config)) {
        staleReading = reading
        primaryOutcome = { code: OUTCOME_STALE }
        reasons.push({ providerId: primary.id, code: OUTCOME_STALE })
      } else {
        return classifyFresh(reading)
      }
    }
  }

  // 3. Secondary (Open-Meteo, modelled).
  const secondary = chain.secondary ? providers[chain.secondary] : null
  if (secondary) {
    const result = await attempt(secondary, { lat, lon, now, signal })
    if (result.ok) {
      return {
        status: 'modelledFallback',
        reading: result.reading,
        primaryOutcome: primaryOutcome ?? { code: 'unavailable' },
      }
    }
    reasons.push({ providerId: secondary.id, code: result.code })
  }

  // 4. Nothing fresh. A kept stale primary reading beats demo.
  if (staleReading) return { status: 'stale', reading: staleReading }
  if (!secondary && primaryOutcome?.code === 'no_station' && primaryOutcome.nearest) {
    return { status: 'noStation', nearest: primaryOutcome.nearest, reasons }
  }
  if (reasons.length === 0) reasons.push({ providerId: REASON_ALL_PROVIDERS, code: 'config_missing' })
  return buildDemoFallback(location, resolved, reasons)
}
