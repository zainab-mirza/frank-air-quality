import { describe, it, expect } from 'vitest'
import {
  buildConditionsFacts,
  buildMissionFacts,
  buildStrategyFacts,
  extractNumberTokens,
  formatFactNumber,
  getFactNumberTokens,
} from './buildFacts.js'
import { IDS, conditionsFacts, strategyFacts } from './testFacts.js'

const FORBIDDEN_KEY = /creature|form|animation|power|threat|hurt|transform|url|token|upstream|raw/i

function allKeys(value, out = []) {
  if (Array.isArray(value)) value.forEach((v) => allKeys(v, out))
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      out.push(k)
      allKeys(v, out)
    }
  }
  return out
}

describe('buildConditionsFacts', () => {
  const BASE_KEYS = [
    'categoryName', 'dataType', 'dataTypeLabel', 'healthText', 'kind', 'measuredAt', 'pollutants',
    'sourceName', 'stale', 'standardName', 'stationName',
  ]
  it.each([
    ['station_measured', 'Station-measured', 'measuredAqi'],
    ['modelled', 'Modelled', 'modelledAqi'],
    ['demo', 'Demo Data', 'demoAqi'],
  ])('%s names the AQI field %s', (dataType, label, field) => {
    const facts = conditionsFacts({ dataType })
    expect(Object.keys(facts).sort()).toEqual([...BASE_KEYS, field].sort())
    expect(facts.dataTypeLabel).toBe(label)
    expect(facts[field]).toBe(152)
  })

  it('marks missing pollutants and timestamps as Unavailable and never invents values', () => {
    const facts = conditionsFacts({ measuredAt: null, stationName: null, pollutants: [{ label: 'PM10', value: null, unit: 'x' }] })
    expect(facts.pollutants).toEqual([{ label: 'PM10', value: null, unit: null, kind: 'concentration' }])
    expect(facts.measuredAt).toBe('Timestamp unavailable')
    expect(facts.stationName).toBe('Unavailable')
  })

  it('drops the category when there is no AQI value and rejects out-of-range or unknown input', () => {
    const noAqi = conditionsFacts({ aqiValue: null, categoryName: 'Unhealthy' })
    expect(noAqi.measuredAqi).toBeNull()
    expect(noAqi.categoryName).toBeNull()
    expect(conditionsFacts({ aqiValue: 9999 }).measuredAqi).toBeNull()
    expect(conditionsFacts({ aqiValue: Number.NaN }).measuredAqi).toBeNull()
    expect(buildConditionsFacts({ dataType: 'computed' })).toBeNull()
    expect(buildConditionsFacts(null)).toBeNull()
  })

  it('bounds strings and strips control characters', () => {
    const facts = conditionsFacts({ stationName: `A\nB${'x'.repeat(500)}` })
    expect(facts.stationName.length).toBeLessThanOrEqual(120)
    expect(facts.stationName).not.toMatch(/[\n\r]/)
  })

  it('carries no creature, simulation or provider internals', () => {
    expect(allKeys(conditionsFacts()).filter((k) => FORBIDDEN_KEY.test(k) && k !== 'dataTypeLabel')).toEqual([])
    expect(JSON.stringify(conditionsFacts())).not.toMatch(/simulatedBurden|score points|https?:/)
  })
})

describe('buildStrategyFacts and buildMissionFacts', () => {
  it('has fixed keys, rounds to one decimal and keeps only deployed interventions', () => {
    const facts = strategyFacts({ n: 2 })
    expect(Object.keys(facts).sort()).toEqual(
      ['allowedInterventionIds', 'baselineBurdenScore', 'improvementPercentage', 'interventions',
        'kind', 'largestContributorId', 'severityLevel', 'simulatedBurdenScore', 'unit'].sort(),
    )
    expect(facts.simulatedBurdenScore).toBe(64.4)
    expect(facts.improvementPercentage).toBe(35.6)
    expect(facts.unit).toBe('score points')
    expect(facts.interventions.map((i) => i.id)).toEqual(IDS.slice(0, 2))
    expect(Object.keys(facts.interventions[0]).sort()).toEqual(['contribution', 'id', 'intensity', 'name'])
  })

  it('carries no creature field and no real air-quality field', () => {
    for (const facts of [strategyFacts({ n: 6 }), buildMissionFacts(strategyFacts({ n: 6 }))]) {
      expect(allKeys(facts).filter((k) => FORBIDDEN_KEY.test(k))).toEqual([])
      expect(JSON.stringify(facts)).not.toMatch(/measuredAqi|modelledAqi|demoAqi|pollutant/i)
    }
  })

  it('picks the largest contributor, tie-broken by canonical order', () => {
    expect(strategyFacts({ n: 3, largest: 'greenSpaces' }).largestContributorId).toBe('greenSpaces')
    const tie = buildStrategyFacts({
      simulationResult: { baselineBurdenScore: 100, simulatedBurdenScore: 80, improvementPercentage: 20, severityLevel: 'Critical' },
      deployed: [
        { id: 'greenSpaces', name: 'G', intensity: 50, contribution: 10 },
        { id: 'wasteBurning', name: 'W', intensity: 50, contribution: 10 },
      ],
      allowedInterventionIds: IDS,
    })
    expect(tie.largestContributorId).toBe('wasteBurning')
  })

  it('handles the empty case and invalid input', () => {
    const empty = strategyFacts({ n: 0 })
    expect(empty.interventions).toEqual([])
    expect(empty.largestContributorId).toBeNull()
    expect(buildMissionFacts(empty)).toBeNull()
    expect(buildMissionFacts(conditionsFacts())).toBeNull()
    expect(buildStrategyFacts({ simulationResult: { severityLevel: 'Nope' }, deployed: [], allowedInterventionIds: IDS })).toBeNull()
    expect(buildStrategyFacts({ simulationResult: null, deployed: [], allowedInterventionIds: IDS })).toBeNull()
  })

  it('drops unknown or duplicate intervention ids', () => {
    const facts = buildStrategyFacts({
      simulationResult: { baselineBurdenScore: 100, simulatedBurdenScore: 50, improvementPercentage: 50, severityLevel: 'Moderate' },
      deployed: [
        { id: 'trafficReduction', name: 'T', intensity: 50, contribution: 10 },
        { id: 'trafficReduction', name: 'T', intensity: 50, contribution: 10 },
        { id: 'dragons', name: 'D', intensity: 50, contribution: 10 },
      ],
      allowedInterventionIds: IDS,
    })
    expect(facts.interventions.map((i) => i.id)).toEqual(['trafficReduction'])
  })

  it('mission facts target the largest contributor and never mix conditions data', () => {
    const mission = buildMissionFacts(strategyFacts({ n: 3, largest: 'cleanerEnergy' }))
    expect(mission).toMatchObject({ kind: 'mission', targetInterventionId: 'cleanerEnergy', deployedCount: 4 })
    expect(mission.allowedInterventionIds).toEqual(IDS)
  })
})

describe('number tokens', () => {
  it('extracts digit runs with an optional decimal part', () => {
    expect(extractNumberTokens('PM2.5 is 35.6% in 10-20 and 1,234')).toEqual(['2.5', '35.6', '10', '20', '1', '234'])
  })

  it('collects tokens from strings and raw and one-decimal forms of numbers', () => {
    const tokens = getFactNumberTokens({ a: 22, b: 35.6, c: 'UTC+05:30 PM10' })
    for (const t of ['22', '22.0', '35.6', '05', '30', '10']) expect(tokens.has(t)).toBe(true)
    expect(tokens.has('36')).toBe(false)
  })

  it('formats numbers with at most one decimal', () => {
    expect(formatFactNumber(64.44)).toBe('64.4')
    expect(formatFactNumber(100)).toBe('100')
  })
})
