import { describe, it, expect } from 'vitest'
import {
  AI_MISSION_FIELD_MAX_CHARS,
  AI_TEXT_MAX_CHARS,
  REAL_AQI_CLAIM_PATTERNS,
  validateAiOutput,
} from './validateAiOutput.js'
import { buildMissionFacts } from './buildFacts.js'
import { conditionsFacts, strategyFacts } from './testFacts.js'

const conditions = conditionsFacts()
const strategy = strategyFacts({ n: 2 }) // simulated 64.4, improvement 35.6, baseline 100
const mission = buildMissionFacts(strategyFacts({ n: 3, largest: 'wasteBurning' })) // target wasteBurning
const goodMission = { title: 'Sort before you toss', description: 'Separate waste.', action: 'Use two bins this week.' }

const ACCEPT = [
  ['conditions: numbers copied from facts', 'conditions', { text: 'The reading is 152 with PM2.5 at 152 and NO₂ 12.4 at 2026-11-24 09:00 (UTC+05:30).' }, conditions],
  ['conditions: PM10 label token', 'conditions', { text: 'PM10 is Unavailable.' }, conditions],
  ['strategy: score, percent and baseline', 'strategy', { text: 'Simulated burden is 64.4 score points, an improvement of 35.6% from 100.' }, strategy],
  ['strategy: one-decimal form of an integer', 'strategy', { text: 'The baseline is 100.0 score points.' }, strategy],
  ['strategy: no numbers', 'strategy', { text: 'This is a fictional game about interventions.' }, strategy],
  ['mission: no digits, target id', 'mission', { ...goodMission, interventionId: 'wasteBurning' }, mission],
  ['mission: without the optional id', 'mission', goodMission, mission],
]

const REJECT = [
  ['not an object', 'strategy', 'plain string', strategy, 'schema'],
  ['null output', 'strategy', null, strategy, 'schema'],
  ['array output', 'strategy', [{ text: 'x' }], strategy, 'schema'],
  ['missing key', 'strategy', {}, strategy, 'schema'],
  ['unknown key', 'strategy', { text: 'ok', extra: 'x' }, strategy, 'schema'],
  ['non-string field', 'strategy', { text: 42 }, strategy, 'schema'],
  ['empty text', 'strategy', { text: '   ' }, strategy, 'schema'],
  ['mission missing action', 'mission', { title: 'a', description: 'b' }, mission, 'schema'],
  ['mission with text key', 'mission', { text: 'x' }, mission, 'schema'],
  ['text too long', 'strategy', { text: 'a'.repeat(AI_TEXT_MAX_CHARS + 1) }, strategy, 'too_long'],
  ['mission field too long', 'mission', { ...goodMission, action: 'a'.repeat(AI_MISSION_FIELD_MAX_CHARS + 1) }, mission, 'too_long'],
  ['mission id outside allowlist', 'mission', { ...goodMission, interventionId: 'dragons' }, mission, 'unknown_intervention_id'],
  ['mission target mismatch', 'mission', { ...goodMission, interventionId: 'greenSpaces' }, mission, 'mission_target_mismatch'],
  ['mission names another id in text', 'mission', { ...goodMission, description: 'Try greenSpaces.' }, mission, 'mission_target_mismatch'],
  ['mission contains a digit', 'mission', { ...goodMission, action: 'Do 3 things.' }, mission, 'mission_has_digits'],
  ['mission contains a number from the facts', 'mission', { ...goodMission, action: 'Use 3 bins.' }, mission, 'mission_has_digits'],
  ['unsupplied number (strategy)', 'strategy', { text: 'The burden fell to 40.2 score points.' }, strategy, 'unsupplied_number'],
  ['unsupplied number (conditions)', 'conditions', { text: 'PM2.5 is 99.' }, conditions, 'unsupplied_number'],
  ['rounded variant of a fact number', 'strategy', { text: 'About 36 percent.' }, strategy, 'unsupplied_number'],
  ['thousands separator splits tokens', 'strategy', { text: 'A total of 1,000.' }, strategy, 'unsupplied_number'],
  ['range with an unsupplied end', 'strategy', { text: 'Between 35.6 and 40.' }, strategy, 'unsupplied_number'],
]

describe('validateAiOutput accepted outputs', () => {
  it.each(ACCEPT)('%s', (_name, kind, output, facts) => {
    expect(validateAiOutput(kind, output, facts)).toEqual({ ok: true })
  })
})

describe('validateAiOutput rejected outputs', () => {
  it.each(REJECT)('%s', (_name, kind, output, facts, reason) => {
    const result = validateAiOutput(kind, output, facts)
    expect(result.ok).toBe(false)
    expect(result.reasons).toContain(reason)
  })

  it('never echoes the rejected text in the reasons', () => {
    const result = validateAiOutput('strategy', { text: 'SECRET-PHRASE 40.2' }, strategy)
    expect(JSON.stringify(result)).not.toContain('SECRET-PHRASE')
  })

  it('rejects an unknown kind, facts of another kind and facts without an allowlist', () => {
    expect(validateAiOutput('poem', { text: 'x' }, strategy).reasons).toEqual(['invalid_kind'])
    expect(validateAiOutput('strategy', { text: 'x' }, conditions).reasons).toEqual(['invalid_facts'])
    expect(validateAiOutput('strategy', { text: 'x' }, null).reasons).toEqual(['invalid_facts'])
    const noList = { ...strategy, allowedInterventionIds: [] }
    expect(validateAiOutput('strategy', { text: 'x' }, noList).reasons).toEqual(['invalid_facts'])
  })

  it('rejects facts that name an intervention outside the allowlist', () => {
    const bad = { ...strategy, interventions: [{ ...strategy.interventions[0], id: 'dragons' }] }
    expect(validateAiOutput('strategy', { text: 'ok' }, bad).reasons).toContain('unknown_intervention_id')
    const badMission = { ...mission, targetInterventionId: 'dragons' }
    expect(validateAiOutput('mission', goodMission, badMission).reasons).toContain('unknown_intervention_id')
  })
})

describe('real-AQI-claim patterns', () => {
  it('has at most five patterns', () => {
    expect(REAL_AQI_CLAIM_PATTERNS.length).toBeLessThanOrEqual(5)
  })

  const CLAIMS = [
    'Your choices will reduce the actual AQI.',
    'The AQI will drop soon.',
    'This gives improved AQI for the city.',
    'The AQI was lowered by the plan.',
    'The simulation can reduce the real air quality of the city.',
  ]
  it.each(CLAIMS.map((c, i) => [i, c]))('pattern %i matches its claim and the validator rejects it', (i, claim) => {
    expect(REAL_AQI_CLAIM_PATTERNS.some((p) => p.test(claim))).toBe(true)
    const result = validateAiOutput('strategy', { text: claim }, strategy)
    expect(result.reasons).toContain('real_aqi_claim')
  })

  it('each pattern is exercised by at least one claim', () => {
    for (const p of REAL_AQI_CLAIM_PATTERNS) expect(CLAIMS.some((c) => p.test(c))).toBe(true)
  })

  it('does not flag honest fictional wording', () => {
    const honest = 'The simulation is fictional and does not change measured air quality.'
    expect(REAL_AQI_CLAIM_PATTERNS.some((p) => p.test(honest))).toBe(false)
  })
})
