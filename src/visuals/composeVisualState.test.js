import { describe, it, expect } from 'vitest'
import { composeVisualState } from './composeVisualState.js'
import {
  ATMOSPHERE_PARTICLE_CAP_BY_TIER,
  CITY_ATMOSPHERE_TIER_THRESHOLDS,
  INTERVENTION_ELEMENT_IDS,
  MAX_SMOKE_ELEMENTS,
} from './constants.js'
import { CALM_THREAT_MAX, THREAT_MAPPING } from '../data/threatMapping.js'

const GRID = [0, 10, 25, 40, 50, 70, 85, 100]

// Higher means more threatening.
function threatVector(s) {
  return [
    s.frank.scale,
    s.frank.smokeCount,
    s.frank.smokeDensity,
    s.frank.glow,
    s.frank.eyeIntensity,
    s.frank.idleAmplitude,
    s.city.smogOpacity,
    -s.city.lightLevel,
    -s.city.skylineContrast,
  ]
}

describe('composeVisualState', () => {
  it('is deterministic', () => {
    expect(composeVisualState(70, 33, { activeElementIds: ['greenSpaces'] })).toEqual(
      composeVisualState(70, 33, { activeElementIds: ['greenSpaces'] }),
    )
  })

  it('returns the initial state at 0% improvement', () => {
    for (const t of GRID) {
      const s = composeVisualState(t, 0)
      expect(s.effectiveThreat).toBe(t)
      expect(s.frankPowerLevel).toBe(Math.round(t))
    }
  })

  it('hits the documented boundaries', () => {
    const max = composeVisualState(100, 0)
    expect(max.frank.scale).toBeCloseTo(1)
    expect(max.frank.smokeCount).toBe(MAX_SMOKE_ELEMENTS)
    expect(max.city.lightLevel).toBeCloseTo(0)

    const zero = composeVisualState(0, 0)
    expect(zero.frank.scale).toBeCloseTo(0.55)
    expect(zero.frank.smokeCount).toBe(0)
    expect(zero.city.lightLevel).toBe(1)

    const weakened = composeVisualState(100, 100)
    expect(weakened.effectiveThreat).toBeCloseTo(10)
  })

  it('clamps out-of-range and non-finite inputs', () => {
    expect(composeVisualState(500, -20)).toEqual(composeVisualState(100, 0))
    expect(composeVisualState(NaN, Infinity)).toEqual(composeVisualState(0, 0))
  })

  it('never exceeds MAX_SMOKE_ELEMENTS', () => {
    for (const t of GRID) {
      for (const p of GRID) {
        expect(composeVisualState(t, p).frank.smokeCount).toBeLessThanOrEqual(MAX_SMOKE_ELEMENTS)
      }
    }
  })

  it('is non-increasing in improvement for a fixed threat (coarse grid)', () => {
    for (const t of GRID) {
      for (let i = 1; i < GRID.length; i++) {
        const prev = threatVector(composeVisualState(t, GRID[i - 1]))
        const next = threatVector(composeVisualState(t, GRID[i]))
        next.forEach((v, k) => expect(v).toBeLessThanOrEqual(prev[k] + 1e-9))
      }
    }
  })

  it('is non-decreasing in initial threat for a fixed improvement (coarse grid)', () => {
    for (const p of GRID) {
      for (let i = 1; i < GRID.length; i++) {
        const prev = threatVector(composeVisualState(GRID[i - 1], p))
        const next = threatVector(composeVisualState(GRID[i], p))
        next.forEach((v, k) => expect(v).toBeGreaterThanOrEqual(prev[k] - 1e-9))
      }
    }
  })

  it('shows a calm Frank for the Good category threat', () => {
    const good = THREAT_MAPPING.us_epa.good.threatLevel
    expect(good).toBeLessThanOrEqual(CALM_THREAT_MAX)
    const s = composeVisualState(good, 0)
    expect(s.city.smogOpacity).toBeLessThan(0.2)
  })

  it('passes through only known intervention elements, in canonical order, without duplicates', () => {
    const s = composeVisualState(50, 10, {
      activeElementIds: ['greenSpaces', 'bogus', 'trafficReduction', 'greenSpaces'],
    })
    expect(s.city.activeElementIds).toEqual(['trafficReduction', 'greenSpaces'])
    expect(composeVisualState(50, 10).city.activeElementIds).toEqual([])
    expect(INTERVENTION_ELEMENT_IDS).toHaveLength(6)
  })
})


