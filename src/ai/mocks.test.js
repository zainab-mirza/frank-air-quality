import { describe, it, expect } from 'vitest'
import { mockExplainConditions, mockExplainStrategy, NO_INTERVENTION_MESSAGE } from './mockExplain.js'
import { mockMission } from './mockMission.js'
import { buildMissionFacts } from './buildFacts.js'
import { validateAiOutput } from './validateAiOutput.js'
import { DEMO_DISCLAIMER, ILLUSTRATIVE_DISCLAIMER, MODELLED_DISCLAIMER, STALE_DISCLAIMER } from '../data/disclaimers.js'
import { MISSION_TEMPLATES } from '../data/missionTemplates.js'
import { IDS, SEVERITIES, conditionsFacts, strategyFacts } from './testFacts.js'

const DATA_TYPES = ['station_measured', 'modelled', 'demo']
const MEDICAL_OR_FORECAST = /\b(you should|consult|doctor|stay indoors|wear a mask|tomorrow|forecast(?:ed)? to|will (?:be|improve|reduce|drop))\b/i

describe('mockExplainConditions', () => {
  it.each(DATA_TYPES)('is deterministic, valid and labelled for %s', (dataType) => {
    const facts = conditionsFacts({ dataType })
    const text = mockExplainConditions(facts)
    expect(mockExplainConditions(facts)).toBe(text)
    expect(validateAiOutput('conditions', { text }, facts)).toEqual({ ok: true })
    expect(text).not.toMatch(MEDICAL_OR_FORECAST)
    expect(text).toContain('Unavailable') // PM10 is missing in the fixture
  })

  it('says Modelled with the grid-cell disclaimer', () => {
    const text = mockExplainConditions(conditionsFacts({ dataType: 'modelled' }))
    expect(text).toContain('Modelled estimate')
    expect(text).toContain('not a station measurement')
    expect(text).toContain(MODELLED_DISCLAIMER)
  })

  it('says Demo Data and never calls demo values real conditions', () => {
    const text = mockExplainConditions(conditionsFacts({ dataType: 'demo' }))
    expect(text).toContain('Demo Data')
    expect(text).toContain(DEMO_DISCLAIMER)
    expect(text).toContain('not real conditions')
    expect(text).not.toContain('Station-measured')
  })

  it('names the AQI by data type and adds the stale disclaimer only when stale', () => {
    expect(mockExplainConditions(conditionsFacts())).toContain('Station-measured US EPA AQI value is 152 (Unhealthy)')
    expect(mockExplainConditions(conditionsFacts({ dataType: 'modelled' }))).toContain('Modelled US EPA AQI value is 152')
    expect(mockExplainConditions(conditionsFacts())).not.toContain(STALE_DISCLAIMER)
    expect(mockExplainConditions(conditionsFacts({ stale: true }))).toContain(STALE_DISCLAIMER)
  })

  it('handles a missing AQI value and missing timestamp without inventing anything', () => {
    const facts = conditionsFacts({ aqiValue: null, measuredAt: null, pollutants: [] })
    const text = mockExplainConditions(facts)
    expect(text).toContain('No AQI value is available')
    expect(text).toContain('Timestamp unavailable')
    expect(text).toContain('Pollutants: Unavailable.')
    expect(validateAiOutput('conditions', { text }, facts).ok).toBe(true)
  })

  it('returns a neutral message for foreign facts', () => {
    expect(mockExplainConditions(null)).toBe('No details are available yet.')
    expect(mockExplainConditions(strategyFacts({ n: 1 }))).toBe('No details are available yet.')
  })
})

describe('mockExplainStrategy', () => {
  it('encourages deploying when nothing is deployed (10.15)', () => {
    const facts = strategyFacts({ n: 0 })
    expect(mockExplainStrategy(facts)).toBe(NO_INTERVENTION_MESSAGE)
    expect(validateAiOutput('strategy', { text: NO_INTERVENTION_MESSAGE }, facts).ok).toBe(true)
  })

  it('names deployed interventions, copies the numbers and labels the result fictional', () => {
    const facts = strategyFacts({ n: 2 })
    const text = mockExplainStrategy(facts)
    expect(text).toContain('Traffic reduction and public transport adoption and Construction dust control')
    expect(text).toContain('64.4 score points')
    expect(text).toContain('35.6 percent')
    expect(text).toContain('Construction dust control at 6.2 score points') // the largest contributor
    expect(text).toContain('fictional')
    expect(text).toContain(ILLUSTRATIVE_DISCLAIMER)
    expect(text).not.toMatch(/\bAQI\b/)
    expect(text).not.toMatch(MEDICAL_OR_FORECAST)
    expect(mockExplainStrategy(facts)).toBe(text)
  })

  it('uses only facts: a different fact set gives different text', () => {
    expect(mockExplainStrategy(strategyFacts({ n: 3 }))).not.toBe(mockExplainStrategy(strategyFacts({ n: 4 })))
  })
})

describe('mockMission', () => {
  const missionFor = (id, n = 1) => buildMissionFacts(strategyFacts({ n, largest: id }))

  it('returns null when nothing is deployed', () => {
    expect(mockMission(buildMissionFacts(strategyFacts({ n: 0 })))).toBeNull()
    expect(mockMission(null)).toBeNull()
  })

  it.each(IDS)('targets the largest contributor %s with a digit-free valid mission', (id) => {
    const facts = missionFor(id, 3)
    const result = mockMission(facts)
    expect(result.interventionId).toBe(id)
    expect(MISSION_TEMPLATES[id].some((t) => t.title === result.title)).toBe(true)
    expect(JSON.stringify(result)).not.toMatch(/\d/)
    expect(validateAiOutput('mission', result, facts)).toEqual({ ok: true })
  })

  it('is deterministic and rotates to a different template when the index changes', () => {
    for (const id of IDS) {
      const facts = missionFor(id, 2)
      expect(mockMission(facts)).toEqual(mockMission(facts))
      const a = mockMission(facts, 0)
      const b = mockMission(facts, 1)
      expect(a.title).not.toBe(b.title)
      expect(mockMission(facts, MISSION_TEMPLATES[id].length)).toEqual(a) // wraps
      expect(mockMission(facts, -1)).toEqual(b) // negative indices wrap
    }
  })

  it('derives the default index from the facts (deployed count)', () => {
    const one = mockMission(missionFor('greenSpaces', 1))
    const two = mockMission(missionFor('greenSpaces', 2))
    expect(one.title).not.toBe(two.title)
  })

})

describe('deterministic sweep: every mock always passes the validator', () => {
  it('conditions: data type x stale x AQI present x pollutant set', () => {
    for (const dataType of DATA_TYPES) {
      for (const stale of [false, true]) {
        for (const aqiValue of [null, 0, 50.5, 152, 500]) {
          for (const pollutants of [[], [{ label: 'PM2.5', value: 12.34, unit: 'µg/m³' }, { label: 'O₃', value: null }]]) {
            const facts = conditionsFacts({ dataType, stale, aqiValue, pollutants })
            const text = mockExplainConditions(facts)
            expect(validateAiOutput('conditions', { text }, facts), text).toEqual({ ok: true })
          }
        }
      }
    }
  })

  it('strategy and mission: severity x deployed size 0..6 x each largest contributor', () => {
    let checked = 0
    for (const severityLevel of SEVERITIES) {
      for (let n = 0; n <= 6; n++) {
        const facts = strategyFacts({ n, severityLevel })
        const text = mockExplainStrategy(facts)
        expect(validateAiOutput('strategy', { text }, facts), text).toEqual({ ok: true })
        checked++
      }
      for (const largest of IDS) {
        for (let n = 1; n <= 6; n++) {
          const facts = strategyFacts({ n, largest, severityLevel })
          expect(facts.largestContributorId).toBe(largest)
          const text = mockExplainStrategy(facts)
          expect(validateAiOutput('strategy', { text }, facts), text).toEqual({ ok: true })
          const missionFacts = buildMissionFacts(facts)
          for (let index = 0; index < 3; index++) {
            const mission = mockMission(missionFacts, index)
            expect(mission.interventionId).toBe(largest)
            expect(validateAiOutput('mission', mission, missionFacts), JSON.stringify(mission)).toEqual({ ok: true })
          }
          checked++
        }
      }
    }
    expect(checked).toBeGreaterThan(150)
  })
})
