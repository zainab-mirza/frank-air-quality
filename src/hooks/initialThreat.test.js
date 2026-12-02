import { describe, it, expect } from 'vitest'
import { getInitialThreat } from './initialThreat.js'
import { START_FORM_MAPPING } from '../data/creatureForms.js'
import { NEUTRAL_THREAT_LEVEL, THREAT_MAPPING } from '../data/threatMapping.js'
import { US_EPA_STANDARD_ID } from '../data/aqiStandards.js'

// One representative AQI value per US EPA category.
const CATEGORY_SAMPLES = {
  good: 25,
  moderate: 75,
  unhealthySensitive: 125,
  unhealthy: 175,
  veryUnhealthy: 250,
  hazardous: 400,
}

describe('getInitialThreat start form', () => {
  for (const dataType of ['measured', 'modelled', 'demo']) {
    for (const [categoryId, value] of Object.entries(CATEGORY_SAMPLES)) {
      it(`${dataType} ${categoryId}: threat and start form come from the same category`, () => {
        const result = getInitialThreat({ dataType, reportedAqi: { value, standardId: US_EPA_STANDARD_ID } })
        expect(result.initialThreatLevel).toBe(THREAT_MAPPING[US_EPA_STANDARD_ID][categoryId].threatLevel)
        expect(result.startFormIndex).toBe(START_FORM_MAPPING[US_EPA_STANDARD_ID][categoryId])
      })
    }
  }

  it('gives form 1 for Good', () => {
    const r = getInitialThreat({ dataType: 'demo', reportedAqi: { value: 20, standardId: US_EPA_STANDARD_ID } })
    expect(r.startFormIndex).toBe(1)
  })

  it('gives null (Dormant_State) and the neutral threat when there is no usable category', () => {
    const cases = [
      null,
      {},
      { dataType: 'measured' },
      { dataType: 'demo', reportedAqi: { value: -5, standardId: US_EPA_STANDARD_ID } },
      { dataType: 'modelled', reportedAqi: { value: 80, standardId: 'unknown_standard' } },
    ]
    for (const reading of cases) {
      const r = getInitialThreat(reading)
      expect(r.startFormIndex).toBeNull()
      expect(r.initialThreatLevel).toBe(NEUTRAL_THREAT_LEVEL)
    }
  })
})
