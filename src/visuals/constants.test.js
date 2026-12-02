import { describe, it, expect } from 'vitest'
import * as C from './constants.js'

describe('visuals constants invariants', () => {
  it('transition durations', () => {
    expect(C.PHASE_DURATIONS_MS.transformation.none).toBe(700)
    for (const ms of Object.values(C.PHASE_DURATIONS_MS.transformation)) {
      expect(ms).toBeGreaterThanOrEqual(400)
      expect(ms).toBeLessThanOrEqual(1200)
    }
    expect(C.STATE_TRANSITION_MS).toBe(700)
    expect(C.REDUCED_MOTION_TRANSITION_MS).toBeLessThanOrEqual(100)
  })

  it('particle maximums fit the total budget', () => {
    const sum = C.CREATURE_SMOKE_MAX + Math.max(...C.ATMOSPHERE_PARTICLE_CAP_BY_TIER) + C.RESPONSE_EFFECT_PARTICLE_MAX
    expect(sum).toBeLessThanOrEqual(C.TOTAL_PARTICLE_MAX)
  })

  it('atmosphere tiers are consistent', () => {
    expect(C.ATMOSPHERE_PARTICLE_CAP_BY_TIER).toHaveLength(C.CITY_ATMOSPHERE_TIER_THRESHOLDS.length + 1)
    const t = C.CITY_ATMOSPHERE_TIER_THRESHOLDS
    for (let i = 1; i < t.length; i += 1) expect(t[i]).toBeGreaterThan(t[i - 1])
    expect(C.ATMOSPHERE_PARTICLE_CAP_BY_TIER[0]).toBe(0)
  })

  it('lightning and response effect limits', () => {
    expect(C.LIGHTNING_MIN_INTERVAL_MS).toBeGreaterThanOrEqual(4000)
    expect(C.LIGHTNING_GLOW_MS).toBeGreaterThanOrEqual(300)
    expect(C.LIGHTNING_MAX_OPACITY).toBeLessThanOrEqual(0.25)
    expect(C.RESPONSE_EFFECT_DURATION_MS).toBeLessThanOrEqual(1200)
  })

  it('hurt tier boundaries are ordered and hurt durations ramp at least 300 ms', () => {
    expect(C.HURT_NONE_MAX_DELTA).toBeLessThanOrEqual(C.HURT_TIER_LIGHT_MIN)
    expect(C.HURT_TIER_LIGHT_MIN).toBeLessThan(C.HURT_TIER_MEDIUM_MIN)
    expect(C.HURT_TIER_MEDIUM_MIN).toBeLessThan(C.HURT_TIER_HEAVY_MIN)
    const { light, medium, heavy } = C.PHASE_DURATIONS_MS.hurt
    expect(C.PHASE_DURATIONS_MS.hurt.none).toBe(0)
    expect(light).toBeGreaterThanOrEqual(300)
    expect(light).toBeLessThan(medium)
    expect(medium).toBeLessThan(heavy)
  })

  it('battle sequence worst cases fit BATTLE_SEQUENCE_MAX_MS', () => {
    const heavy = C.DEPLOY_IMPACT_DELAY_MS + C.PHASE_DURATIONS_MS.hurt.heavy + C.PHASE_DURATIONS_MS.transformation.heavy
    const defeat = C.DEPLOY_IMPACT_DELAY_MS + C.PHASE_DURATIONS_MS.hurt.heavy + C.PHASE_DURATIONS_MS.defeat.heavy
    expect(heavy).toBe(1950)
    expect(defeat).toBe(2250)
    expect(C.BATTLE_SEQUENCE_MAX_MS).toBeGreaterThanOrEqual(2250)
    expect(C.BATTLE_SEQUENCE_MAX_MS).toBeGreaterThanOrEqual(Math.max(heavy, defeat))
  })

  it('beat and shake constants', () => {
    expect(C.DEPLOY_DISPATCH_MIN_GAP_MS).toBe(800)
    expect(C.TRANSFORM_LEAVE_FRACTION).toBeGreaterThan(0)
    expect(C.TRANSFORM_LEAVE_FRACTION).toBeLessThan(1)
    expect(C.BEAT_CAST_MS).toBeGreaterThan(0)
    expect(C.BANSHEE_SHAKE_PX).toBeLessThanOrEqual(6)
    expect(C.LEVIATHAN_SHAKE_PX).toBeLessThanOrEqual(6)
    expect(C.ATTACK_INTERVAL_MS).toBeGreaterThan(0)
  })

  it('has no menace-beat constants', () => {
    expect(Object.keys(C).filter((k) => k.startsWith('POST_DEPLOY_MENACE'))).toEqual([])
  })
})
