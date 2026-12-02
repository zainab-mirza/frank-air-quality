import { describe, it, expect } from 'vitest'
import { interpretAqi } from './aqiCategory.js'
import { US_EPA_CATEGORIES, US_EPA_MAX_AQI } from './aqiStandards.js'
import { CALM_THREAT_MAX, THREAT_MAPPING, getThreatForCategory } from './threatMapping.js'
import { MISSION_TEMPLATES } from './missionTemplates.js'
import { INTERVENTIONS } from './interventions.js'
import { DISCLAIMERS } from './disclaimers.js'
import { getHealthText } from './healthText.js'

describe('interpretAqi', () => {
  it('categorises every integer 0 to 500 within its category bounds', () => {
    for (let v = 0; v <= US_EPA_MAX_AQI; v += 1) {
      const result = interpretAqi(v)
      const expected = US_EPA_CATEGORIES.find((c) => v >= c.min && v <= c.max)
      expect(result.valid).toBe(true)
      expect(result.categoryId).toBe(expected.id)
    }
  })

  it('handles each breakpoint boundary and its neighbours', () => {
    US_EPA_CATEGORIES.forEach((c, i) => {
      expect(interpretAqi(c.min).categoryId).toBe(c.id)
      expect(interpretAqi(c.max).categoryId).toBe(c.id)
      if (i > 0) expect(interpretAqi(c.min - 1).categoryId).toBe(US_EPA_CATEGORIES[i - 1].id)
      if (i < US_EPA_CATEGORIES.length - 1) {
        expect(interpretAqi(c.max + 1).categoryId).toBe(US_EPA_CATEGORIES[i + 1].id)
      }
    })
  })

  it.each([NaN, Infinity, -Infinity, -1, 501, 1000, '50', null, undefined, {}, []])(
    'returns the invalid marker for %s',
    (value) => {
      expect(interpretAqi(value)).toEqual({ valid: false })
    },
  )

  it('returns the invalid marker for an unknown standard', () => {
    expect(interpretAqi(50, 'cpcb')).toEqual({ valid: false })
  })

  it('never yields a lower category for a higher value', () => {
    let previous = -1
    for (let v = 0; v <= US_EPA_MAX_AQI; v += 1) {
      const { severityIndex } = interpretAqi(v)
      expect(severityIndex).toBeGreaterThanOrEqual(previous)
      previous = severityIndex
    }
  })
})

describe('threat mapping', () => {
  const entries = US_EPA_CATEGORIES.map((c) => getThreatForCategory('us_epa', c.id))

  it('has an entry for every category', () => {
    entries.forEach((e) => expect(e).not.toBeNull())
    expect(Object.keys(THREAT_MAPPING.us_epa)).toHaveLength(US_EPA_CATEGORIES.length)
  })

  it('is non-decreasing with category severity and within 0 to 100', () => {
    for (let i = 0; i < entries.length; i += 1) {
      expect(entries[i].threatLevel).toBeGreaterThanOrEqual(0)
      expect(entries[i].threatLevel).toBeLessThanOrEqual(100)
      if (i > 0) expect(entries[i].threatLevel).toBeGreaterThanOrEqual(entries[i - 1].threatLevel)
    }
  })

  it('maps Good to a calm threat at or below the calm constant', () => {
    const good = getThreatForCategory('us_epa', interpretAqi(10).categoryId)
    expect(good.threatLevel).toBeLessThanOrEqual(CALM_THREAT_MAX)
    expect(good.frank.expression).toBe('calm')
  })
})

describe('static data modules', () => {
  it('has at least two digit-free mission templates per intervention', () => {
    INTERVENTIONS.forEach((i) => {
      const templates = MISSION_TEMPLATES[i.id]
      expect(templates.length).toBeGreaterThanOrEqual(2)
      templates.forEach((t) => expect(`${t.title} ${t.description} ${t.action}`).not.toMatch(/\d/))
    })
  })

  it('exposes the exact health disclaimer and health text for each category', () => {
    expect(DISCLAIMERS.health).toBe('General information only, not medical advice.')
    US_EPA_CATEGORIES.forEach((c) => expect(getHealthText('us_epa', c.id)).toBeTruthy())
  })
})
