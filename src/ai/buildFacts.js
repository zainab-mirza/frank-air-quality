// Facts builders for the AI layer. Pure, plain-argument functions. No React, no providers, no simulation,
// no creature code. The caller passes already-verified plain values; nothing here calculates a result.
//
// Three separate fact objects, never mixed:
//   conditions  actual air quality (one data type, one AQI field named by that type)
//   strategy    the fictional simulation (Simulation_Result summary + Deployed_Interventions only)
//   mission     the one deployed intervention a mission targets (largest contribution)
// Strategy and mission facts carry no creature field (form, animation state, power level, threat).
// Facts hold no provider URL, token or raw upstream payload. Every string is bounded, every number finite.
//
// Number-token rule (used by validateAiOutput): a token is a run of ASCII digits with an optional decimal
// part (/\d+(?:\.\d+)?/). The facts' token set holds every token found in any string value, plus, for each
// finite number, String(n) and n.toFixed(1). So "35.6", "35.6%" and "10-20" (two tokens) are checked token by
// token; "1,234" is two tokens ("1", "234") and is only accepted if both appear in the facts. Signs are ignored.

export const FACTS_UNAVAILABLE_TEXT = 'Unavailable'
export const FACTS_TIMESTAMP_UNAVAILABLE_TEXT = 'Timestamp unavailable'

export const DATA_TYPE_LABELS = {
  station_measured: 'Station-measured',
  modelled: 'Modelled',
  demo: 'Demo Data',
}
// The AQI value is named by its data type, never just "aqi".
export const AQI_FIELD_BY_DATA_TYPE = {
  station_measured: 'measuredAqi',
  modelled: 'modelledAqi',
  demo: 'demoAqi',
}
export const SEVERITY_LEVELS = ['Critical', 'High', 'Moderate', 'Low', 'Minimal']
export const POLLUTANT_KINDS = ['concentration', 'subindex']
export const SIMULATED_UNIT = 'score points'

export const FACTS_STRING_MAX_CHARS = 120
export const FACTS_HEALTH_TEXT_MAX_CHARS = 300
export const FACTS_LABEL_MAX_CHARS = 20
export const FACTS_MAX_POLLUTANTS = 12
export const FACTS_MAX_INTERVENTIONS = 12
export const FACTS_MAX_AQI = 500
export const FACTS_MAX_SCORE = 100

const NUMBER_TOKEN = /\d+(?:\.\d+)?/g
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/g

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const round1 = (n) => Math.round(n * 10) / 10

function boundedString(value, max, fallback = null) {
  if (typeof value !== 'string') return fallback
  const cleaned = value.replace(CONTROL_CHARS, ' ').trim()
  return cleaned.length === 0 ? fallback : cleaned.slice(0, max)
}

function rangedNumber(value, min, max) {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max ? value : null
}

/** The only way numbers are written into text: one-decimal rounding, no trailing ".0" for integers. */
export function formatFactNumber(n) {
  return String(round1(n))
}

function buildPollutants(list) {
  if (!Array.isArray(list)) return []
  const out = []
  for (const p of list.slice(0, FACTS_MAX_POLLUTANTS)) {
    if (!isObject(p)) continue
    const label = boundedString(p.label, FACTS_LABEL_MAX_CHARS)
    if (!label) continue
    const value = typeof p.value === 'number' && Number.isFinite(p.value) && p.value >= 0 ? p.value : null
    const kind = POLLUTANT_KINDS.includes(p.kind) ? p.kind : 'concentration'
    out.push({
      label,
      value, // null means "Unavailable". Never invented or estimated.
      unit: value === null ? null : boundedString(p.unit, FACTS_LABEL_MAX_CHARS, null),
      kind,
    })
  }
  return out
}

/**
 * Conditions facts (actual air quality). Returns null when dataType is not one of the three known types.
 * @param {{dataType:'station_measured'|'modelled'|'demo', sourceName:string, stationName?:string|null,
 *   measuredAt?:string|null, standardName?:string|null, aqiValue?:number|null, categoryName?:string|null,
 *   pollutants?:{label:string,value:number|null,unit?:string|null,kind?:string}[], stale?:boolean,
 *   healthText?:string|null}} input
 */
export function buildConditionsFacts(input) {
  if (!isObject(input) || !(input.dataType in DATA_TYPE_LABELS)) return null
  const aqiValue = rangedNumber(input.aqiValue, 0, FACTS_MAX_AQI)
  return {
    kind: 'conditions',
    dataType: input.dataType,
    dataTypeLabel: DATA_TYPE_LABELS[input.dataType],
    sourceName: boundedString(input.sourceName, FACTS_STRING_MAX_CHARS, FACTS_UNAVAILABLE_TEXT),
    stationName: boundedString(input.stationName, FACTS_STRING_MAX_CHARS, FACTS_UNAVAILABLE_TEXT),
    measuredAt: boundedString(input.measuredAt, FACTS_STRING_MAX_CHARS, FACTS_TIMESTAMP_UNAVAILABLE_TEXT),
    standardName: boundedString(input.standardName, FACTS_STRING_MAX_CHARS, null),
    [AQI_FIELD_BY_DATA_TYPE[input.dataType]]: aqiValue,
    categoryName: aqiValue === null ? null : boundedString(input.categoryName, FACTS_STRING_MAX_CHARS, null),
    pollutants: buildPollutants(input.pollutants),
    stale: input.stale === true,
    healthText: boundedString(input.healthText, FACTS_HEALTH_TEXT_MAX_CHARS, null),
  }
}

/** Returns the AQI value from conditions facts (whichever data-type-named field is set), or null. */
export function getConditionsAqiValue(facts) {
  const field = AQI_FIELD_BY_DATA_TYPE[facts?.dataType]
  const value = field ? facts[field] : null
  return typeof value === 'number' ? value : null
}

function cleanAllowlist(ids) {
  if (!Array.isArray(ids)) return []
  return [...new Set(ids.filter((id) => typeof id === 'string' && /^[A-Za-z]{1,40}$/.test(id)))]
}

/**
 * Strategy facts (fictional simulation). Built from the Simulation_Result summary and the Deployed_Interventions.
 * Returns null on invalid input. `deployed` order is kept; the largest contributor tie-break follows the
 * order of `allowedInterventionIds` (canonical intervention order).
 * @param {{simulationResult:{baselineBurdenScore:number, simulatedBurdenScore:number,
 *   improvementPercentage:number, severityLevel:string},
 *   deployed:{id:string,name:string,intensity:number,contribution:number}[],
 *   allowedInterventionIds:string[]}} input
 */
export function buildStrategyFacts(input) {
  if (!isObject(input) || !isObject(input.simulationResult)) return null
  const allowed = cleanAllowlist(input.allowedInterventionIds)
  if (allowed.length === 0) return null
  const r = input.simulationResult
  const baseline = rangedNumber(r.baselineBurdenScore, 0, FACTS_MAX_SCORE)
  const score = rangedNumber(r.simulatedBurdenScore, 0, FACTS_MAX_SCORE)
  const improvement = rangedNumber(r.improvementPercentage, 0, 100)
  if (baseline === null || score === null || improvement === null || !SEVERITY_LEVELS.includes(r.severityLevel)) {
    return null
  }

  const seen = new Set()
  const interventions = []
  for (const d of Array.isArray(input.deployed) ? input.deployed.slice(0, FACTS_MAX_INTERVENTIONS) : []) {
    if (!isObject(d) || !allowed.includes(d.id) || seen.has(d.id)) continue
    const intensity = rangedNumber(d.intensity, 0, 100)
    const contribution = rangedNumber(d.contribution, 0, FACTS_MAX_SCORE)
    const name = boundedString(d.name, FACTS_STRING_MAX_CHARS)
    if (intensity === null || contribution === null || !name) continue
    seen.add(d.id)
    interventions.push({ id: d.id, name, intensity: round1(intensity), contribution: round1(contribution) })
  }

  let largest = null
  for (const item of interventions) {
    if (
      largest === null ||
      item.contribution > largest.contribution ||
      (item.contribution === largest.contribution && allowed.indexOf(item.id) < allowed.indexOf(largest.id))
    ) {
      largest = item
    }
  }

  return {
    kind: 'strategy',
    unit: SIMULATED_UNIT,
    baselineBurdenScore: round1(baseline),
    simulatedBurdenScore: round1(score),
    improvementPercentage: round1(improvement),
    severityLevel: r.severityLevel,
    interventions,
    largestContributorId: largest ? largest.id : null,
    allowedInterventionIds: allowed,
  }
}

/**
 * Mission facts, derived from strategy facts. The target is the largest deployed contributor.
 * Returns null when nothing is deployed (the "Generate mission" control is disabled then).
 */
export function buildMissionFacts(strategyFacts) {
  if (!isObject(strategyFacts) || strategyFacts.kind !== 'strategy' || strategyFacts.largestContributorId === null) {
    return null
  }
  const target = strategyFacts.interventions.find((i) => i.id === strategyFacts.largestContributorId)
  if (!target) return null
  return {
    kind: 'mission',
    targetInterventionId: target.id,
    targetInterventionName: target.name,
    deployedCount: strategyFacts.interventions.length,
    allowedInterventionIds: [...strategyFacts.allowedInterventionIds],
  }
}

function collect(value, tokens) {
  if (typeof value === 'string') {
    for (const m of value.matchAll(NUMBER_TOKEN)) tokens.add(m[0])
  } else if (typeof value === 'number' && Number.isFinite(value)) {
    tokens.add(String(value))
    tokens.add(value.toFixed(1))
  } else if (Array.isArray(value)) {
    for (const v of value) collect(v, tokens)
  } else if (isObject(value)) {
    for (const v of Object.values(value)) collect(v, tokens)
  }
}

/** The set of number tokens (strings) that AI text may contain for these facts. See the rule at the top. */
export function getFactNumberTokens(facts) {
  const tokens = new Set()
  collect(facts, tokens)
  return tokens
}

/** Every number token in a piece of text, in order. */
export function extractNumberTokens(text) {
  return typeof text === 'string' ? [...text.matchAll(NUMBER_TOKEN)].map((m) => m[0]) : []
}
