import { describe, it, expect } from 'vitest'
import * as L from './livingSceneConstants.js'
import { MOTION_GLIDE_FRACTION_CAP } from './creatureMotionProfiles.js'
import { CREATURE_SMOKE_MAX, PHASE_DURATIONS_MS, STATE_TRANSITION_MS } from './constants.js'

describe('Living_Scene constants invariants', () => {
  it('emergence', () => {
    expect(L.EMERGENCE_MS).toBeGreaterThanOrEqual(1000)
    expect(L.EMERGENCE_MS).toBeLessThanOrEqual(1400)
    expect(L.EMERGENCE_EYES_FRACTION).toBeGreaterThanOrEqual(0.7)
    expect(L.EMERGENCE_EYES_FRACTION).toBeLessThan(1)
    expect(L.EMERGENCE_FOG_ELEMENT_COUNT).toBeLessThanOrEqual(3)
  })

  it('roaming', () => {
    expect(L.ROAM_PERIOD_MIN_MS).toBe(18000)
    expect(L.ROAM_PERIOD_MAX_MS).toBe(30000)
    expect(L.ROAM_Y_FRACTION_MAX).toBeLessThanOrEqual(L.ROAM_GROUND_MARGIN_FRACTION)
    expect(L.ROAM_GROUND_LINE_FRACTION + L.ROAM_GROUND_MARGIN_FRACTION).toBeCloseTo(1, 12)
    expect(L.ROAM_RECENTRE_MS).toBeLessThanOrEqual(400)
    expect(L.ROAM_RECENTRE_MS).toBeLessThanOrEqual(PHASE_DURATIONS_MS.hurt.light)
    expect(L.ROAM_IDLE_MARGIN_FRACTION).toBe(MOTION_GLIDE_FRACTION_CAP)
    expect(L.ROAM_TURN_PHASES).toEqual([0.25, 0.75])
    expect(L.ROAM_LABEL_RESERVE_PX).toBeGreaterThanOrEqual(270) // measured label stack width
  })

  it('fog banks', () => {
    expect(L.FOG_BANKS.length).toBe(L.FOG_BANK_COUNT_MAX)
    expect(L.FOG_BANKS_BY_TIER.length).toBe(5)
    for (const n of L.FOG_BANKS_BY_TIER) {
      expect(n).toBeGreaterThanOrEqual(2)
      expect(n).toBeLessThanOrEqual(L.FOG_BANK_COUNT_MAX)
    }
    for (let i = 1; i < L.FOG_BANKS_BY_TIER.length; i += 1) {
      expect(L.FOG_BANKS_BY_TIER[i]).toBeGreaterThanOrEqual(L.FOG_BANKS_BY_TIER[i - 1])
    }
    expect(new Set(L.FOG_BANKS.map((b) => b.direction)).size).toBeGreaterThanOrEqual(2)
    expect(new Set(L.FOG_BANKS.map((b) => b.periodS)).size).toBeGreaterThanOrEqual(3)
    expect(new Set(L.FOG_BANKS.map((b) => b.id)).size).toBe(L.FOG_BANKS.length)
    for (const b of L.FOG_BANKS) {
      expect(b.driftPx).toBeLessThanOrEqual(L.FOG_DRIFT_PX_MAX)
      expect(b.periodS).toBeGreaterThanOrEqual(L.FOG_PERIOD_MIN_S)
      expect(Math.abs(b.direction)).toBe(1)
    }
  })

  it('reactions, burst, retreat and glow', () => {
    expect(L.DEPLOY_FOG_PULSE_MS).toBe(STATE_TRANSITION_MS)
    expect(L.DEPLOY_PUFF_MAX_OPACITY).toBeLessThanOrEqual(1)
    expect(L.BURST_COVER_OPACITY_MIN).toBeLessThanOrEqual(L.BURST_MAX_OPACITY)
    expect(L.RETREAT_DELAY_MS).toBe(PHASE_DURATIONS_MS.defeat.none)
    expect(L.VICTORY_GLOW_RAMP_MS).toBeGreaterThanOrEqual(1500)
    expect(L.VICTORY_GLOW_PEAK_OPACITY).toBeLessThanOrEqual(0.2)
    expect(L.VICTORY_GLOW_REDUCED_OPACITY).toBeLessThanOrEqual(L.VICTORY_GLOW_PEAK_OPACITY)
    expect(L.PUFF_ANCHOR).toEqual({ x: 0.5, y: 0.62 })
  })

  it('stays within the smoke and layer budgets', () => {
    for (const transient of [L.DEPLOY_PUFF_ELEMENT_COUNT, L.BURST_RING_COUNT + L.BURST_PUFF_COUNT, L.RETREAT_PUFF_COUNT]) {
      expect(transient).toBeLessThanOrEqual(CREATURE_SMOKE_MAX)
    }
    // Four banks, the pulse veil, the emergence fog group and the victory glow.
    expect(L.FOG_BANK_COUNT_MAX + 1 + 1 + 1).toBeLessThanOrEqual(L.LIVING_SCENE_LAYER_MAX)
  })
})
