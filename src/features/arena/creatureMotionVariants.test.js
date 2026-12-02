import { describe, it, expect } from 'vitest'
import { getPhaseDurationMs } from '../../hooks/useCreatureAnimation.js'
import { CREATURE_MOTION_PROFILES, MOTION_BOB_PX_CAP, MOTION_SHAKE_PX_CAP } from '../../visuals/creatureMotionProfiles.js'
import { REDUCED_MOTION_TRANSITION_MS, TRANSFORM_LEAVE_FRACTION } from '../../visuals/constants.js'
import {
  HURT_MIN_RAMP_MS,
  VARIANT_NAMES,
  amplitudeFactorFromAura,
  buildCreatureVariants,
  getHurtTimings,
  getTransformTimings,
  pickVariant,
} from './creatureMotionVariants.js'

const FORM_IDS = Object.keys(CREATURE_MOTION_PROFILES)
const isLooping = (variant) => hasInfinity(variant)
function hasInfinity(value) {
  if (value === Infinity) return true
  if (value && typeof value === 'object') return Object.values(value).some(hasInfinity)
  return false
}
const durationsOf = (variant) =>
  Object.values(variant.transition ?? {}).flatMap((t) => (typeof t === 'object' && Number.isFinite(t.duration) ? [t.duration + (t.delay ?? 0)] : []))

describe('creature motion variants (config driven)', () => {
  it.each(FORM_IDS)('builds every variant for %s from its profile and only the idle variant loops', (formId) => {
    const variants = buildCreatureVariants({ formId, hurtTier: 'heavy' })
    expect(Object.keys(variants).sort()).toEqual([...VARIANT_NAMES].sort())
    expect(hasInfinity(variants.idle)).toBe(true)
    for (const name of VARIANT_NAMES.filter((n) => n !== 'idle')) expect(isLooping(variants[name])).toBe(false)
  })

  it('every style key of every profile has a matching motion (no style falls back to the generic motion)', () => {
    // A style that was not in a table would produce the generic fallback. Compare against a profile-less build.
    const generic = buildCreatureVariants({ profile: null, hurtTier: 'heavy' })
    for (const formId of FORM_IDS) {
      const variants = buildCreatureVariants({ formId, hurtTier: 'heavy' })
      expect(variants.idle).not.toEqual(generic.idle)
      expect(variants.hurt).not.toEqual(generic.hurt)
      expect(variants.defeat).not.toEqual(generic.defeat)
      expect(variants.transformOut).not.toEqual(generic.transformOut)
    }
  })

  it('has idle and hurt motion that differ between every pair of forms', () => {
    const built = FORM_IDS.map((id) => buildCreatureVariants({ formId: id, hurtTier: 'heavy' }))
    for (let i = 0; i < built.length; i += 1) {
      for (let j = i + 1; j < built.length; j += 1) {
        expect(JSON.stringify(built[i].idle)).not.toBe(JSON.stringify(built[j].idle))
        expect(JSON.stringify(built[i].hurt)).not.toBe(JSON.stringify(built[j].hurt))
        expect(JSON.stringify(built[i].defeat)).not.toBe(JSON.stringify(built[j].defeat))
      }
    }
  })

  it('splits a Transformation: the current form leaves for TRANSFORM_LEAVE_FRACTION, then the target enters', () => {
    const t = getTransformTimings('heavy', false)
    expect(t.totalMs).toBe(getPhaseDurationMs('transformation', 'heavy', false))
    expect(t.outMs).toBeCloseTo(t.totalMs * TRANSFORM_LEAVE_FRACTION)
    expect(t.inDelayMs).toBeCloseTo(t.outMs)
    expect(t.outMs + t.inMs).toBeCloseTo(t.totalMs)
    const v = buildCreatureVariants({ formId: 'wraith', hurtTier: 'heavy' })
    expect(v.transformOut.transition.default.duration * 1000).toBeCloseTo(t.outMs)
    expect(v.transformIn.transition.default.delay * 1000).toBeCloseTo(t.inDelayMs)
    expect(v.transformIn.transition.default.duration * 1000).toBeCloseTo(t.inMs)
  })

  it('hurt is one non-repeating pulse whose ramp is at least 300 ms, for every tier', () => {
    for (const tier of ['light', 'medium', 'heavy']) {
      const { durationMs, rampMs } = getHurtTimings(tier)
      expect(durationMs).toBe(getPhaseDurationMs('hurt', tier, false))
      expect(rampMs).toBeGreaterThanOrEqual(HURT_MIN_RAMP_MS)
      expect(rampMs).toBeLessThanOrEqual(durationMs)
      for (const formId of FORM_IDS) {
        const hurt = buildCreatureVariants({ formId, hurtTier: tier }).hurt
        expect(hasInfinity(hurt)).toBe(false)
        const arrays = Object.entries(hurt).filter(([, v]) => Array.isArray(v))
        expect(arrays.length).toBeGreaterThan(0)
        for (const [prop, frames] of arrays) {
          expect(frames).toHaveLength(3)
          expect(frames[0]).toBe(frames[2]) // out and back: one pulse
          const { times, duration } = hurt.transition[prop]
          expect(times[1] * duration * 1000).toBeGreaterThanOrEqual(HURT_MIN_RAMP_MS - 1e-6)
        }
        // No flash: opacity never drops below 0.5 during a hurt pulse.
        for (const v of [].concat(hurt.opacity)) expect(v).toBeGreaterThanOrEqual(0.5)
      }
    }
  })

  it('keeps idle translation amplitudes under the named caps even at full amplitude', () => {
    for (const formId of FORM_IDS) {
      const idle = buildCreatureVariants({ formId, amplitudeFactor: 1 }).idle
      for (const frames of [idle.x, idle.y].filter(Array.isArray)) {
        const max = Math.max(...frames.map(Math.abs))
        const style = CREATURE_MOTION_PROFILES[formId].idleLoop.style
        if (style === 'glide-sway') continue // glide is capped by MOTION_GLIDE_FRACTION_CAP of the stage width
        expect(max).toBeLessThanOrEqual(Math.max(MOTION_BOB_PX_CAP, MOTION_SHAKE_PX_CAP))
      }
    }
    const banshee = buildCreatureVariants({ formId: 'banshee' }).idle
    expect(banshee.transition.x.duration).toBeGreaterThanOrEqual(1 / 3) // at most 3 Hz
  })

  it('reduced motion: no loops, no attack or recoil motion, every duration at most REDUCED_MOTION_TRANSITION_MS', () => {
    for (const formId of FORM_IDS) {
      const variants = buildCreatureVariants({ formId, reduceMotion: true, hurtTier: 'heavy' })
      for (const name of VARIANT_NAMES) {
        expect(hasInfinity(variants[name])).toBe(false)
        for (const d of durationsOf(variants[name])) expect(d * 1000).toBeLessThanOrEqual(REDUCED_MOTION_TRANSITION_MS)
      }
      // Hurt and attack are stills, idle is a still.
      for (const name of ['idle', 'attack', 'hurt']) {
        for (const [key, value] of Object.entries(variants[name])) if (key !== 'transition') expect(Array.isArray(value)).toBe(false)
      }
      // The form still changes: the leaving form fades out and the entering form fades in.
      expect(variants.transformOut.opacity).toBe(0)
      expect(variants.transformInStart.opacity).toBe(0)
      expect(variants.transformIn.opacity).toBe(1)
      // Defeat still reaches its rest pose, dimmed.
      expect(variants.defeat.opacity).toBeLessThan(1)
    }
    const timings = getTransformTimings('heavy', true)
    expect(timings.totalMs).toBe(REDUCED_MOTION_TRANSITION_MS)
    expect(timings.inDelayMs).toBe(0)
  })

  it('durations match useCreatureAnimation for hurt, transformation, attack and defeat', () => {
    const v = buildCreatureVariants({ formId: 'leviathan', hurtTier: 'medium' })
    expect(v.defeat.transition.default.duration * 1000).toBe(getPhaseDurationMs('defeat', 'medium', false))
    expect(v.attack.transition.scale.duration * 1000).toBe(getPhaseDurationMs('attack', 'none', false))
    expect(v.hurt.transition.scaleX?.duration ?? v.hurt.transition.rotate.duration).toBe(getPhaseDurationMs('hurt', 'medium', false) / 1000)
  })

  it('picks the variant from role and animation state', () => {
    expect(pickVariant('out', 'transformation')).toBe('transformOut')
    expect(pickVariant('in', 'transformation')).toBe('transformIn')
    expect(pickVariant('steady', 'idle')).toBe('idle')
    expect(pickVariant('steady', 'hurt')).toBe('hurt')
    expect(pickVariant('steady', 'attack')).toBe('attack')
    expect(pickVariant('steady', 'defeat')).toBe('defeat')
    expect(pickVariant('steady', 'dormant')).toBe('rest')
    expect(pickVariant('steady', 'unknown')).toBe('rest')
  })

  it('maps the composer idleAmplitude to a 0..1 factor', () => {
    expect(amplitudeFactorFromAura(12)).toBe(1)
    expect(amplitudeFactorFromAura(2)).toBeGreaterThan(0)
    expect(amplitudeFactorFromAura(2)).toBeLessThan(1)
    expect(amplitudeFactorFromAura(NaN)).toBe(1)
  })
})
