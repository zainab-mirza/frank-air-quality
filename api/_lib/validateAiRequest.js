// Strict request validation for POST /api/ai. Handwritten, no dependencies.
// Body: { kind, facts }. Unknown keys are rejected at every level. No user free text: every string is
// bounded and restricted to a safe character set, and the validated facts are rebuilt field by field, so
// only known, checked values ever reach the prompt.
//
// The facts shape mirrors src/ai/buildFacts.js (the client builds them). `healthText` is accepted but
// dropped: health text comes from the static module on the client and never goes to the model.

export const AI_MAX_BODY_BYTES = 4096
export const AI_KINDS = ['conditions', 'strategy', 'mission']

// Canonical intervention ids (mirrors src/data/interventions.js; a test keeps them in sync).
export const INTERVENTION_IDS = [
  'trafficReduction',
  'constructionDust',
  'wasteBurning',
  'cleanerEnergy',
  'industrialControls',
  'greenSpaces',
]

const DATA_TYPE_LABELS = { station_measured: 'Station-measured', modelled: 'Modelled', demo: 'Demo Data' }
const AQI_FIELD_BY_DATA_TYPE = { station_measured: 'measuredAqi', modelled: 'modelledAqi', demo: 'demoAqi' }
const SEVERITY_LEVELS = ['Critical', 'High', 'Moderate', 'Low', 'Minimal']
const POLLUTANT_KINDS = ['concentration', 'subindex']
const SIMULATED_UNIT = 'score points'

const STRING_MAX = 120
const HEALTH_TEXT_MAX = 300
const LABEL_MAX = 20
const MAX_POLLUTANTS = 12
const MAX_INTERVENTIONS = 12
const MAX_AQI = 500
const MAX_SCORE = 100
const MAX_POLLUTANT_VALUE = 100000

// Letters, marks, digits, space and , . ' ( ) - : + / _ & %. No quotes, brackets, braces, backslash,
// angle brackets, backticks or control characters, so a value cannot break out of the JSON facts block.
const SAFE_STRING = /^[\p{L}\p{M}\p{N} ,.'()\-:+/_&%]+$/u

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const hasOnlyKeys = (obj, allowed) => Object.keys(obj).every((k) => allowed.includes(k))
const hasAllKeys = (obj, required) => required.every((k) => Object.prototype.hasOwnProperty.call(obj, k))

const safeString = (v, max) => typeof v === 'string' && v.length > 0 && v.length <= max && SAFE_STRING.test(v)
const nullableSafeString = (v, max) => v === null || safeString(v, max)
const ranged = (v, min, max) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max
const nullableRanged = (v, min, max) => v === null || ranged(v, min, max)

const BAD = { ok: false }

function sameIdSet(list) {
  return (
    Array.isArray(list) &&
    list.length === INTERVENTION_IDS.length &&
    new Set(list).size === list.length &&
    list.every((id) => INTERVENTION_IDS.includes(id))
  )
}

function cleanConditions(f) {
  const base = [
    'kind', 'dataType', 'dataTypeLabel', 'sourceName', 'stationName', 'measuredAt', 'standardName',
    'categoryName', 'pollutants', 'stale', 'healthText',
  ]
  if (!isObject(f) || !Object.prototype.hasOwnProperty.call(DATA_TYPE_LABELS, f.dataType)) return null
  const aqiField = AQI_FIELD_BY_DATA_TYPE[f.dataType]
  const allKeys = [...base, aqiField]
  if (!hasOnlyKeys(f, allKeys) || !hasAllKeys(f, allKeys)) return null
  if (f.kind !== 'conditions' || f.dataTypeLabel !== DATA_TYPE_LABELS[f.dataType]) return null
  if (!safeString(f.sourceName, STRING_MAX) || !safeString(f.stationName, STRING_MAX)) return null
  if (!safeString(f.measuredAt, STRING_MAX)) return null
  if (!nullableSafeString(f.standardName, STRING_MAX) || !nullableSafeString(f.categoryName, STRING_MAX)) return null
  if (!nullableRanged(f[aqiField], 0, MAX_AQI) || typeof f.stale !== 'boolean') return null
  if (f.healthText !== null && (typeof f.healthText !== 'string' || f.healthText.length > HEALTH_TEXT_MAX)) return null
  if (!Array.isArray(f.pollutants) || f.pollutants.length > MAX_POLLUTANTS) return null
  const pollutants = []
  for (const p of f.pollutants) {
    if (!isObject(p) || !hasOnlyKeys(p, ['label', 'value', 'unit', 'kind']) || !hasAllKeys(p, ['label', 'value', 'unit', 'kind'])) return null
    if (!safeString(p.label, LABEL_MAX) || !nullableRanged(p.value, 0, MAX_POLLUTANT_VALUE)) return null
    if (!nullableSafeString(p.unit, LABEL_MAX) || !POLLUTANT_KINDS.includes(p.kind)) return null
    pollutants.push({ label: p.label, value: p.value, unit: p.unit, kind: p.kind })
  }
  return {
    kind: 'conditions',
    dataType: f.dataType,
    dataTypeLabel: f.dataTypeLabel,
    sourceName: f.sourceName,
    stationName: f.stationName,
    measuredAt: f.measuredAt,
    standardName: f.standardName,
    [aqiField]: f[aqiField],
    categoryName: f.categoryName,
    pollutants,
    stale: f.stale,
  }
}

function cleanStrategy(f) {
  const keys = [
    'kind', 'unit', 'baselineBurdenScore', 'simulatedBurdenScore', 'improvementPercentage', 'severityLevel',
    'interventions', 'largestContributorId', 'allowedInterventionIds',
  ]
  if (!isObject(f) || !hasOnlyKeys(f, keys) || !hasAllKeys(f, keys)) return null
  if (f.kind !== 'strategy' || f.unit !== SIMULATED_UNIT || !SEVERITY_LEVELS.includes(f.severityLevel)) return null
  if (!ranged(f.baselineBurdenScore, 0, MAX_SCORE) || !ranged(f.simulatedBurdenScore, 0, MAX_SCORE)) return null
  if (!ranged(f.improvementPercentage, 0, 100) || !sameIdSet(f.allowedInterventionIds)) return null
  if (!Array.isArray(f.interventions) || f.interventions.length > MAX_INTERVENTIONS) return null
  const seen = new Set()
  const interventions = []
  for (const i of f.interventions) {
    const ik = ['id', 'name', 'intensity', 'contribution']
    if (!isObject(i) || !hasOnlyKeys(i, ik) || !hasAllKeys(i, ik)) return null
    if (!INTERVENTION_IDS.includes(i.id) || seen.has(i.id) || !safeString(i.name, STRING_MAX)) return null
    if (!ranged(i.intensity, 0, 100) || !ranged(i.contribution, 0, MAX_SCORE)) return null
    seen.add(i.id)
    interventions.push({ id: i.id, name: i.name, intensity: i.intensity, contribution: i.contribution })
  }
  if (f.largestContributorId !== null && !seen.has(f.largestContributorId)) return null
  return {
    kind: 'strategy',
    unit: f.unit,
    baselineBurdenScore: f.baselineBurdenScore,
    simulatedBurdenScore: f.simulatedBurdenScore,
    improvementPercentage: f.improvementPercentage,
    severityLevel: f.severityLevel,
    interventions,
    largestContributorId: f.largestContributorId,
    allowedInterventionIds: [...f.allowedInterventionIds],
  }
}

function cleanMission(f) {
  const keys = ['kind', 'targetInterventionId', 'targetInterventionName', 'deployedCount', 'allowedInterventionIds']
  if (!isObject(f) || !hasOnlyKeys(f, keys) || !hasAllKeys(f, keys) || f.kind !== 'mission') return null
  if (!INTERVENTION_IDS.includes(f.targetInterventionId) || !safeString(f.targetInterventionName, STRING_MAX)) return null
  if (!Number.isInteger(f.deployedCount) || f.deployedCount < 1 || f.deployedCount > MAX_INTERVENTIONS) return null
  if (!sameIdSet(f.allowedInterventionIds)) return null
  return {
    kind: 'mission',
    targetInterventionId: f.targetInterventionId,
    targetInterventionName: f.targetInterventionName,
    deployedCount: f.deployedCount,
    allowedInterventionIds: [...f.allowedInterventionIds],
  }
}

const CLEANERS = { conditions: cleanConditions, strategy: cleanStrategy, mission: cleanMission }

/**
 * @param {string} rawBody the raw request body text
 * @returns {{ok:true, kind:string, facts:object}|{ok:false}} facts are rebuilt from validated fields only
 */
export function validateAiRequest(rawBody) {
  if (typeof rawBody !== 'string' || rawBody.length === 0) return BAD
  if (new TextEncoder().encode(rawBody).length > AI_MAX_BODY_BYTES) return BAD
  let body
  try {
    body = JSON.parse(rawBody)
  } catch {
    return BAD
  }
  if (!isObject(body) || !hasOnlyKeys(body, ['kind', 'facts']) || !hasAllKeys(body, ['kind', 'facts'])) return BAD
  if (!AI_KINDS.includes(body.kind)) return BAD
  const facts = CLEANERS[body.kind](body.facts)
  return facts === null ? BAD : { ok: true, kind: body.kind, facts }
}
