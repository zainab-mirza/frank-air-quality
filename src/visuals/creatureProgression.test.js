import { describe, it, expect } from 'vitest'
import { getTargetFormNumber } from './creatureProgression.js'
import { FORM_TRANSFORMATION_THRESHOLDS as T, MIN_FORM_NUMBER as MIN } from '../data/creatureForms.js'

const target = (start, imp) => getTargetFormNumber(start, imp, T, MIN)

describe('getTargetFormNumber', () => {
  it('lowers by one at each threshold and not just below it (start 5)', () => {
    const rows = [
      [0, 5], [19.9, 5], [20, 4], [20.1, 4], [39.9, 4], [40, 3], [59.9, 3], [60, 2], [79.9, 2], [80, 1], [100, 1],
    ]
    for (const [imp, expected] of rows) expect(target(5, imp)).toBe(expected)
  })

  it('never goes below the minimum form', () => {
    expect(target(1, 100)).toBe(1)
    expect(target(2, 100)).toBe(1)
  })

  it('never goes above the start form', () => {
    for (let s = 1; s <= 5; s += 1) expect(target(s, 0)).toBe(s)
  })

  it('handles a multi-threshold jump in one step', () => {
    expect(target(5, 0)).toBe(5)
    expect(target(5, 65)).toBe(2)
    expect(target(4, 85)).toBe(1)
  })

  it('treats non-finite improvement as 0 and clamps the range', () => {
    for (const bad of [NaN, Infinity, -Infinity, undefined, null]) {
      expect(target(3, bad)).toBe(3)
    }
    expect(target(3, -50)).toBe(3)
    expect(target(5, 1000)).toBe(1)
  })

  it('uses only its arguments (custom thresholds)', () => {
    expect(getTargetFormNumber(3, 50, [10, 20], 2)).toBe(2)
    expect(getTargetFormNumber(3, 15, [10, 20], 1)).toBe(2)
  })

  it('sweep: bounded, one decimal, non-increasing in improvement', () => {
    for (let s = 1; s <= 5; s += 1) {
      let prev = Infinity
      for (let imp = 0; imp <= 100; imp += 0.5) {
        const v = target(s, imp)
        expect(v).toBeGreaterThanOrEqual(MIN)
        expect(v).toBeLessThanOrEqual(s)
        expect(Math.round(v * 10) / 10).toBe(v)
        expect(v).toBeLessThanOrEqual(prev)
        prev = v
      }
    }
  })
})
