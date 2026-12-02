import { describe, it, expect } from 'vitest'
import { runSimulation, clampIntensity } from './runSimulation.js'
import { deriveSeverityLevel } from './deriveSeverityLevel.js'
import { KNOWN_INTERVENTION_IDS, EFFECTIVENESS_WEIGHTS } from './constants.js'

const all = (active, intensity) => KNOWN_INTERVENTION_IDS.map((id) => ({ id, active, intensity }))

describe('runSimulation', () => {
  it('is deterministic', () => {
    const s = all(true, 37)
    expect(runSimulation(s)).toEqual(runSimulation(s))
  })

  it('weights sum to 1', () => {
    const sum = Object.values(EFFECTIVENESS_WEIGHTS).reduce((a, b) => a + b, 0)
    expect(sum).toBeCloseTo(1, 10)
  })

  it('gives baseline 100 and 0% with nothing active', () => {
    for (const input of [[], all(false, 80), undefined]) {
      const r = runSimulation(input)
      expect(r.baselineBurdenScore).toBe(100)
      expect(r.simulatedBurdenScore).toBe(100)
      expect(r.improvementPercentage).toBe(0)
      expect(r.severityLevel).toBe('Critical')
    }
  })

  it('inactive interventions contribute 0', () => {
    const r = runSimulation([{ id: 'trafficReduction', active: false, intensity: 100 }])
    expect(r.contributions[0].contribution).toBe(0)
  })

  it('stays within bounds across a grid', () => {
    for (const i of [-50, 0, 1, 25, 50, 75, 100, 500, NaN]) {
      const r = runSimulation(all(true, i))
      expect(r.simulatedBurdenScore).toBeGreaterThanOrEqual(0)
      expect(r.simulatedBurdenScore).toBeLessThanOrEqual(100)
      expect(r.improvementPercentage).toBeGreaterThanOrEqual(0)
      expect(r.improvementPercentage).toBeLessThanOrEqual(100)
    }
    expect(runSimulation(all(true, 100)).simulatedBurdenScore).toBeCloseTo(0, 8)
  })

  it('is monotonic: more intensity or more active interventions never raises the score', () => {
    for (const id of KNOWN_INTERVENTION_IDS) {
      let prev = Infinity
      for (let i = 0; i <= 100; i += 5) {
        const score = runSimulation([{ id, active: true, intensity: i }]).simulatedBurdenScore
        expect(score).toBeLessThanOrEqual(prev)
        prev = score
      }
    }
    let prev = 100
    const sel = all(false, 50)
    for (let n = 0; n < sel.length; n++) {
      sel[n].active = true
      const score = runSimulation(sel).simulatedBurdenScore
      expect(score).toBeLessThanOrEqual(prev)
      prev = score
    }
  })

  it('clamps intensity', () => {
    expect(clampIntensity(-5)).toBe(0)
    expect(clampIntensity(250)).toBe(100)
    expect(clampIntensity(NaN)).toBe(0)
    expect(clampIntensity('abc')).toBe(0)
    expect(clampIntensity(49.6)).toBe(50)
    const r = runSimulation([{ id: 'greenSpaces', active: true, intensity: 999 }])
    expect(r.contributions[0].intensity).toBe(100)
  })

  it('ignores unknown ids and lets the last duplicate win', () => {
    const r = runSimulation([
      { id: 'nope', active: true, intensity: 100 },
      { id: 'cleanerEnergy', active: true, intensity: 100 },
      { id: 'cleanerEnergy', active: false, intensity: 100 },
    ])
    expect(r.contributions).toHaveLength(1)
    expect(r.simulatedBurdenScore).toBe(100)
  })

  it('shows diminishing returns', () => {
    const c = (i) =>
      runSimulation([{ id: 'trafficReduction', active: true, intensity: i }]).contributions[0].contribution
    expect(c(0)).toBe(0)
    expect(c(50) - c(0)).toBeGreaterThan(c(100) - c(50))
    expect(c(100)).toBeCloseTo(20, 8)
    expect(c(50)).toBeCloseTo(13.58, 1)
  })

  it('matches the design worked example', () => {
    const r = runSimulation([
      { id: 'trafficReduction', active: true, intensity: 50 },
      { id: 'cleanerEnergy', active: true, intensity: 100 },
    ])
    expect(r.simulatedBurdenScore).toBeCloseTo(64.4, 1)
    expect(r.severityLevel).toBe('High')
  })
})

describe('deriveSeverityLevel', () => {
  it.each([
    [100, 'Critical'],
    [80, 'Critical'],
    [79.99, 'High'],
    [60, 'High'],
    [59.99, 'Moderate'],
    [35, 'Moderate'],
    [34.99, 'Low'],
    [15, 'Low'],
    [14.99, 'Minimal'],
    [0, 'Minimal'],
  ])('score %s is %s', (score, level) => {
    expect(deriveSeverityLevel(score)).toBe(level)
  })
})
