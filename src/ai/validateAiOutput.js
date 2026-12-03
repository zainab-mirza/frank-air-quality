// Pure AI output validator. Plain ESM, no React, DOM, Vite-only features or environment access, so the
// browser and the Node `api/` handlers run the same code. On any failure the caller keeps the mock.
//
// Checks (deliberately small, design "Output validation"):
//   1 schema      conditions/strategy: exactly { text }. mission: { title, description, action } plus an
//                 optional { interventionId }. Plain object, no unknown keys, every field a non-empty string.
//   2 length      AI_TEXT_MAX_CHARS and AI_MISSION_FIELD_MAX_CHARS.
//   3 allowlist   facts.allowedInterventionIds is required for strategy and mission; every id in the facts and
//                 an output interventionId must be in it. (Unknown ids in free text cannot be recognised and are
//                 not checked. Only exact allowlisted ids are looked for in mission text, see 4.)
//   4 target      mission: interventionId, when present, equals facts.targetInterventionId, and the text names
//                 no other allowlisted id.
//   5 numbers     conditions/strategy: every number token in the text appears in getFactNumberTokens(facts)
//                 (decimals, percentages and ranges are compared token by token, see buildFacts.js).
//                 mission: no digit at all.
//   6 AQI claims  REAL_AQI_CLAIM_PATTERNS.
// Medical-advice and forecast phrase lists are deferred by the requirements (10.13) and are not built here.
// Reasons are codes only. The rejected text is never echoed.
import { extractNumberTokens, getFactNumberTokens } from './buildFacts.js'

export const AI_KINDS = ['conditions', 'strategy', 'mission']
export const AI_TEXT_MAX_CHARS = 800
export const AI_MISSION_FIELD_MAX_CHARS = 300

export const REASON_INVALID_KIND = 'invalid_kind'
export const REASON_INVALID_FACTS = 'invalid_facts'
export const REASON_SCHEMA = 'schema'
export const REASON_TOO_LONG = 'too_long'
export const REASON_UNKNOWN_INTERVENTION = 'unknown_intervention_id'
export const REASON_TARGET_MISMATCH = 'mission_target_mismatch'
export const REASON_UNSUPPLIED_NUMBER = 'unsupplied_number'
export const REASON_MISSION_DIGITS = 'mission_has_digits'
export const REASON_REAL_AQI_CLAIM = 'real_aqi_claim'

// Patterns for text claiming that the simulation changes real air quality. Five patterns; each has a test.
export const REAL_AQI_CLAIM_PATTERNS = [
  /\b(reduc|lower|improv|clean)\w*\b[^.]{0,30}\b(real|actual|measured)\b[^.]{0,15}\bAQI\b/i,
  /\bAQI\b[^.]{0,20}\bwill\b/i,
  /\b(improved|reduced|lowered|better|cleaner)\s+(?:(?:real|actual|measured)\s+)?AQI\b/i,
  /\bAQI\b[^.]{0,15}\b(reduc|lower|improv|drop|fall)\w*/i,
  /\b(simulat\w*|strateg\w*|interventions?)\b[^.]{0,60}\b(reduc|lower|improv|clean|cut)\w*\b[^.]{0,30}\b(real|actual|measured)\b[^.]{0,20}\b(air|AQI|pollution)/i,
]

const TEXT_KEYS = ['text']
const MISSION_REQUIRED_KEYS = ['title', 'description', 'action']
const MISSION_OPTIONAL_KEYS = ['interventionId']

const isPlainObject = (v) =>
  v !== null && typeof v === 'object' && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype

function checkSchema(kind, output) {
  if (!isPlainObject(output)) return null
  const keys = Object.keys(output)
  const required = kind === 'mission' ? MISSION_REQUIRED_KEYS : TEXT_KEYS
  const optional = kind === 'mission' ? MISSION_OPTIONAL_KEYS : []
  if (!required.every((k) => keys.includes(k))) return null
  if (!keys.every((k) => required.includes(k) || optional.includes(k))) return null
  for (const k of keys) {
    if (typeof output[k] !== 'string' || output[k].trim().length === 0) return null
  }
  return keys
}

function allowlistOf(facts) {
  const list = facts?.allowedInterventionIds
  return Array.isArray(list) && list.length > 0 && list.every((id) => typeof id === 'string') ? list : null
}

/**
 * @param {'conditions'|'strategy'|'mission'} kind
 * @param {unknown} output  the parsed AI output
 * @param {object} facts    the facts the output was requested for
 * @returns {{ok:true}|{ok:false, reasons:string[]}}
 */
export function validateAiOutput(kind, output, facts) {
  if (!AI_KINDS.includes(kind)) return { ok: false, reasons: [REASON_INVALID_KIND] }
  if (facts === null || typeof facts !== 'object' || Array.isArray(facts) || facts.kind !== kind) {
    return { ok: false, reasons: [REASON_INVALID_FACTS] }
  }
  const reasons = []
  const add = (r) => {
    if (!reasons.includes(r)) reasons.push(r)
  }

  const keys = checkSchema(kind, output)
  if (keys === null) return { ok: false, reasons: [REASON_SCHEMA] }

  const maxChars = kind === 'mission' ? AI_MISSION_FIELD_MAX_CHARS : AI_TEXT_MAX_CHARS
  if (keys.some((k) => k !== 'interventionId' && output[k].length > maxChars)) add(REASON_TOO_LONG)

  const allowlist = allowlistOf(facts)
  if (kind !== 'conditions') {
    if (allowlist === null) return { ok: false, reasons: [REASON_INVALID_FACTS] }
    const factIds = [
      ...(Array.isArray(facts.interventions) ? facts.interventions.map((i) => i?.id) : []),
      ...(facts.largestContributorId ? [facts.largestContributorId] : []),
      ...(facts.targetInterventionId ? [facts.targetInterventionId] : []),
    ]
    if (!factIds.every((id) => allowlist.includes(id))) add(REASON_UNKNOWN_INTERVENTION)
  }

  const textFields = keys.filter((k) => k !== 'interventionId').map((k) => output[k])
  const joined = textFields.join('\n')

  if (kind === 'mission') {
    const target = facts.targetInterventionId
    if (typeof target !== 'string' || (allowlist !== null && !allowlist.includes(target))) add(REASON_UNKNOWN_INTERVENTION)
    if ('interventionId' in output) {
      if (allowlist !== null && !allowlist.includes(output.interventionId)) add(REASON_UNKNOWN_INTERVENTION)
      else if (output.interventionId !== target) add(REASON_TARGET_MISMATCH)
    }
    if (allowlist !== null && allowlist.some((id) => id !== target && joined.includes(id))) add(REASON_TARGET_MISMATCH)
    if (/\d/.test(joined)) add(REASON_MISSION_DIGITS)
  } else {
    const allowed = getFactNumberTokens(facts)
    if (extractNumberTokens(joined).some((t) => !allowed.has(t))) add(REASON_UNSUPPLIED_NUMBER)
  }

  if (REAL_AQI_CLAIM_PATTERNS.some((p) => p.test(joined))) add(REASON_REAL_AQI_CLAIM)

  return reasons.length === 0 ? { ok: true } : { ok: false, reasons }
}
