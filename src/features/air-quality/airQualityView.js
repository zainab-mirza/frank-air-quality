// Pure view-model for the Air Quality Panel. Maps an AirQualityState to one user-visible state
// (text label + icon + live announcement) and builds the provenance, AQI, pollutant and disclaimer
// content. No React. Disclaimer strings come from data/disclaimers.js only.
import { interpretAqi } from '../../data/aqiCategory.js'
import {
  DEMO_DISCLAIMER,
  INDIA_AQI_NOTE,
  MODELLED_DISCLAIMER,
  STALE_DISCLAIMER,
} from '../../data/disclaimers.js'
import { getHealthText } from '../../data/healthText.js'
import { POLLUTANT_KEYS } from '../../providers/normalized.js'
import { isLocationInIndia } from '../../utils/isInIndia.js'

export const UNAVAILABLE_TEXT = 'Unavailable'
export const TIMESTAMP_UNAVAILABLE_TEXT = 'Timestamp unavailable'
export const NO_AQI_CATEGORY_TEXT = 'No AQI category available from this source'
export const NO_STATION_TEXT = 'No monitoring station nearby'
export const NO_STATION_SOURCE_NOTE = 'No station-measured source is available. Readings are Modelled or Demo Data.'
export const IDLE_PROMPT_TEXT = 'Search for a city or use your location to load air quality. Frank… stays neutral until then.'
export const LOADING_COPY = 'Fetching air quality…'

export const DATA_TYPES = {
  station_measured: { key: 'station_measured', label: 'Station-measured', icon: '●', borderStyle: 'solid' },
  modelled: { key: 'modelled', label: 'Modelled', icon: '▦', borderStyle: 'dashed' },
  demo: { key: 'demo', label: 'Demo Data', icon: '◇', borderStyle: 'dotted' },
}
const UNKNOWN_DATA_TYPE = { key: 'unknown', label: 'Unknown data type', icon: '?', borderStyle: 'solid' }

const PROVIDER_NAMES = {
  waqi: 'World Air Quality Index Project (WAQI)',
  openMeteo: 'Open-Meteo Air Quality (CAMS ENSEMBLE model)',
  demo: 'Demo Data (built-in sample)',
}
const PROVIDER_SHORT_NAMES = { waqi: 'WAQI', openMeteo: 'Open-Meteo', demo: 'Demo Data' }

const POLLUTANT_LABELS = { pm25: 'PM2.5', pm10: 'PM10', no2: 'NO₂', so2: 'SO₂', co: 'CO', o3: 'O₃' }
const SUBINDEX_LABEL = 'AQI sub-index'

export const REASON_MESSAGES = {
  offline: 'You appear to be offline.',
  timeout: 'The data source did not respond in time.',
  rate_limited: 'The data source is limiting requests. Try again shortly.',
  invalid_response: 'The data source returned data that could not be used.',
  upstream_error: 'The data source reported an error.',
  unavailable: 'The data source is unavailable.',
  config_missing: 'No real data source is configured.',
  no_station: 'No monitoring station is nearby.',
  stale: 'The latest reading was too old.',
}
const DEFAULT_REASON_MESSAGE = 'The data source is unavailable.'

// Seven user-visible data states, plus "idle" (no location chosen yet).
export const USER_STATES = {
  idle: { label: 'No location selected', icon: '⌕', announcement: '', retryLabel: null },
  loading: { label: 'Loading', icon: '◌', announcement: 'Loading air quality', retryLabel: null },
  live: { label: 'Live reading', icon: '✔', announcement: 'Air quality loaded', retryLabel: 'Refresh' },
  modelled: { label: 'Modelled estimate', icon: '▦', announcement: 'Showing modelled estimate', retryLabel: 'Retry real data' },
  stale: { label: 'Stale reading', icon: '⏱', announcement: 'Reading is stale', retryLabel: 'Refresh' },
  noStation: { label: NO_STATION_TEXT, icon: '⊘', announcement: 'No nearby station', retryLabel: 'Retry' },
  error: { label: 'Data error', icon: '⚠', announcement: '', retryLabel: 'Retry' },
  demo: { label: 'Demo Data', icon: '◇', announcement: '', retryLabel: 'Retry real data' },
}

export function reasonMessage(code) {
  return REASON_MESSAGES[code] ?? DEFAULT_REASON_MESSAGE
}

/** One sentence for a demo fallback, built from every collected reason. */
export function describeReasons(reasons) {
  const list = Array.isArray(reasons) ? reasons : []
  if (list.length === 0) return DEFAULT_REASON_MESSAGE
  const parts = list.map((r) => {
    const message = reasonMessage(r?.code)
    const name = PROVIDER_SHORT_NAMES[r?.providerId]
    return name ? `${name}: ${message}` : message
  })
  return [...new Set(parts)].join(' ')
}

const TIMESTAMP_PATTERN = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})$/

/** "2026-11-24T09:00+05:30" -> "2026-11-24 09:00 (UTC+05:30)". Returns null when absent or unusable. */
export function formatTimestamp(measuredAt) {
  if (typeof measuredAt !== 'string') return null
  const match = TIMESTAMP_PATTERN.exec(measuredAt)
  if (!match) return null
  const [, date, time, zone] = match
  return zone === 'Z' ? `${date} ${time} (UTC)` : `${date} ${time} (UTC${zone})`
}

function formatKm(km) {
  return `${km.toFixed(1)} km`
}

function buildProvenance(reading, location, dataType) {
  const timestampText = formatTimestamp(reading.measuredAt)
  const isModelled = reading.dataType === 'modelled'
  const hasDistance = Number.isFinite(reading.distanceKm) && reading.distanceKm > 0
  let stationText
  let distanceText = null
  if (isModelled) {
    stationText = `Modelled grid cell near ${location?.label ?? 'the selected location'} (no monitoring station)`
    if (hasDistance) {
      distanceText = `Grid-cell centre is ${formatKm(reading.distanceKm)} from the selected location`
    }
  } else {
    stationText = reading.stationName ?? UNAVAILABLE_TEXT
    if (hasDistance) distanceText = `${formatKm(reading.distanceKm)} from the selected location`
  }
  return {
    sourceName: PROVIDER_NAMES[reading.providerId] ?? reading.providerId ?? UNAVAILABLE_TEXT,
    stationText,
    distanceText,
    timestampText: timestampText ?? TIMESTAMP_UNAVAILABLE_TEXT,
    timestampAvailable: timestampText !== null,
    dataTypeLabel: dataType.label,
    attribution: (reading.attribution ?? []).filter((a) => a && typeof a.name === 'string'),
    licenceNote: reading.licenceNote ?? null,
  }
}

function buildAqi(reading, dataType) {
  const aqi = reading.reportedAqi
  const hasPollutant = (reading.pollutants ?? []).some((p) => p.available)
  if (aqi) {
    const category = interpretAqi(aqi.value, aqi.standardId)
    if (category.valid) {
      return {
        kind: 'value',
        value: aqi.value,
        categoryName: category.categoryName,
        standardName: category.standardName,
        dataTypeLabel: dataType.label,
        healthText: getHealthText(category.standardId, category.categoryId),
      }
    }
  }
  if (!aqi && hasPollutant) return { kind: 'noCategory', message: NO_AQI_CATEGORY_TEXT }
  return { kind: 'unavailable', message: `AQI ${UNAVAILABLE_TEXT.toLowerCase()}` }
}

function buildPollutants(reading) {
  const byKey = new Map((reading.pollutants ?? []).map((p) => [p.key, p]))
  return POLLUTANT_KEYS.map((key) => {
    const p = byKey.get(key)
    const available = Boolean(p && p.available && Number.isFinite(p.value))
    return {
      key,
      label: POLLUTANT_LABELS[key] ?? key,
      available,
      text: available ? `${p.value}${p.unit ? ` ${p.unit}` : ''}` : UNAVAILABLE_TEXT,
      kindLabel: available && p.kind === 'subindex' ? SUBINDEX_LABEL : null,
    }
  })
}

function disclaimersFor(reading, userState) {
  const list = []
  if (reading.dataType === 'modelled') list.push(MODELLED_DISCLAIMER)
  if (reading.dataType === 'demo') list.push(DEMO_DISCLAIMER)
  if (userState === 'stale') list.push(STALE_DISCLAIMER)
  return list
}

function mapStatus(state) {
  switch (state?.status) {
    case 'loading':
      return 'loading'
    case 'success':
    case 'partial':
      return 'live'
    case 'modelledFallback':
      return 'modelled'
    case 'stale':
      return 'stale'
    case 'noStation':
      return 'noStation'
    case 'demoFallback':
      return 'demo'
    case 'error':
      return 'error'
    default:
      return 'idle'
  }
}

/**
 * @param {{state:object, location?:{label:string,lat:number,lon:number}|null, stationSourceConfigured?:boolean}} input
 */
export function buildAirQualityView({ state, location = null, stationSourceConfigured = false }) {
  const userState = mapStatus(state)
  const presentation = USER_STATES[userState]
  const reading = state?.reading ?? null
  const view = {
    userState,
    statusLabel: presentation.label,
    statusIcon: presentation.icon,
    retryLabel: presentation.retryLabel,
    announcement: presentation.announcement,
    copy: null,
    notes: [],
    nearestStation: null,
    reading: null,
    provenance: null,
    dataType: null,
    aqi: null,
    pollutants: null,
    disclaimers: [],
    indiaNote: null,
    reasonText: null,
    warnings: [],
  }

  if (userState === 'idle') view.copy = IDLE_PROMPT_TEXT
  if (userState === 'loading') view.copy = LOADING_COPY

  if (userState === 'noStation' && state.nearest) {
    view.nearestStation = describeNearest(state.nearest)
    view.copy = view.nearestStation
  }

  if (userState === 'error') {
    const message = reasonMessage(state.code)
    view.copy = message
    view.announcement = message
  }

  if (userState === 'demo') {
    view.reasonText = describeReasons(state.reasons)
    view.announcement = `Using demo data: ${view.reasonText}`
    // Design: the panel shows the first reason as the sub-label of the single primary status.
    view.copy = view.reasonText
  }

  if (userState === 'modelled') {
    const outcome = state.primaryOutcome
    if (outcome?.code === 'no_station' && outcome.nearest) {
      view.nearestStation = describeNearest(outcome.nearest)
      view.notes.push(`${NO_STATION_TEXT}. ${view.nearestStation}`)
    } else if (stationSourceConfigured && outcome) {
      view.notes.push(`Station-measured data was not used. ${reasonMessage(outcome.code)}`)
    }
  }

  if (reading) {
    const dataType = DATA_TYPES[reading.dataType] ?? UNKNOWN_DATA_TYPE
    view.reading = reading
    view.dataType = dataType
    view.provenance = buildProvenance(reading, location, dataType)
    view.aqi = buildAqi(reading, dataType)
    view.pollutants = buildPollutants(reading)
    view.disclaimers = disclaimersFor(reading, userState)
    view.warnings = reading.warnings ?? []
    if (userState === 'stale') {
      view.copy = view.provenance.timestampAvailable
        ? `Measured ${view.provenance.timestampText}.`
        : view.provenance.timestampText
    }
    if (view.aqi.kind === 'value' && isLocationInIndia(location)) view.indiaNote = INDIA_AQI_NOTE
    if (!stationSourceConfigured && reading.dataType !== 'station_measured') {
      view.notes.push(NO_STATION_SOURCE_NOTE)
    }
  }

  return view
}

function describeNearest(nearest) {
  const name = nearest.stationName ?? 'Unnamed station'
  const distance = Number.isFinite(nearest.distanceKm) ? `, ${formatKm(nearest.distanceKm)} away` : ''
  return `Nearest station: ${name}${distance}. It is not presented as local.`
}
