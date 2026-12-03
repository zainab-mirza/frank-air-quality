// Task 9.8: flash-rate safety of the Living_Scene (Requirements 36.9, 45.5, 45.6; Property 48).
// The onset times come from the REAL hooks (useCreatureAnimation, useResponseEffect, useDeployReaction) driven
// by Vitest fake timers, so every delay and gap is the real constant. Flash-capable onsets (design:
// "Flash-safety analysis"): the hurt entry (with its puff and fog pulse as one onset), each response effect and
// each Transformation_Burst. Lightning is checked separately: it stays suppressed while the battle is busy.
import { createElement, useEffect, useRef } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, renderHook } from '@testing-library/react'
import { useCreatureAnimation } from '../../hooks/useCreatureAnimation.js'
import { useResponseEffect } from '../../hooks/useResponseEffect.js'
import { useDeployReaction } from '../../hooks/useDeployReaction.js'
import BattleArena from './BattleArena.jsx'
import LightningGlow from './LightningGlow.jsx'
import { composeVisualState } from '../../visuals/composeVisualState.js'
import { getLightningStartTimes } from '../../visuals/lightningSchedule.js'
import {
  DEPLOY_DISPATCH_MIN_GAP_MS,
  DEPLOY_IMPACT_DELAY_MS,
  HURT_TIER_HEAVY_MIN,
  HURT_TIER_LIGHT_MIN,
  HURT_TIER_MEDIUM_MIN,
  LIGHTNING_MIN_INTERVAL_MS,
  LIGHTNING_MIN_TIER,
  PHASE_DURATIONS_MS,
  RESPONSE_EFFECT_MIN_GAP_MS,
} from '../../visuals/constants.js'

const WINDOW_MS = 1000
const MAX_ONSETS_PER_WINDOW = 3
const STEP_MS = 10
const START_FORM = 5
const MIN_FORM = 1
// A score decrease inside each hurt tier (score points).
const DECREASE_BY_TIER = { light: HURT_TIER_LIGHT_MIN + 1, medium: HURT_TIER_MEDIUM_MIN + 1, heavy: HURT_TIER_HEAVY_MIN + 1 }

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

/** Largest number of onsets inside any sliding window [t, t + WINDOW_MS) that starts at an onset. */
function maxOnsetsInWindow(onsets) {
  const times = onsets.map((o) => o.t).sort((a, b) => a - b)
  return Math.max(0, ...times.map((start) => times.filter((t) => t >= start && t < start + WINDOW_MS).length))
}

/**
 * Plays a script of Deploys against the real hooks and returns the flash-capable onsets.
 * script: [{ at, targetFormNumber, decrease, defeated?, effect? }] where effect true plays a response effect
 * (the App triggers it for an accepted Deploy whose contribution rose; the hook enforces the minimum gap).
 */
function playTimeline(script, totalMs) {
  const log = []
  const states = []
  const origin = { t0: 0 }
  const { result } = renderHook(() => {
    const creature = useCreatureAnimation(START_FORM, MIN_FORM, false)
    const fx = useResponseEffect(false)
    const { reactionId } = useDeployReaction(creature)
    const seen = useRef({ reaction: 0, token: 0, state: creature.animationState })
    useEffect(() => {
      const t = Date.now() - origin.t0
      const token = fx.effect?.token ?? 0
      if (reactionId > 0 && reactionId !== seen.current.reaction) log.push({ t, kind: 'hurt' })
      if (token > 0 && token !== seen.current.token) log.push({ t, kind: 'effect' })
      if (creature.animationState === 'transformation' && seen.current.state !== 'transformation') log.push({ t, kind: 'burst' })
      if (seen.current.state !== creature.animationState) states.push(creature.animationState)
      seen.current = { reaction: reactionId, token: token || seen.current.token, state: creature.animationState }
    })
    return { creature, fx }
  })
  origin.t0 = Date.now()
  for (let t = 0; t <= totalMs; t += STEP_MS) {
    for (const step of script.filter((s) => s.at === t)) {
      act(() => {
        if (step.effect !== false) result.current.fx.trigger('trafficReduction', 0, 1)
        result.current.creature.deployResolved(step.targetFormNumber, step.decrease, step.defeated === true)
      })
    }
    act(() => {
      vi.advanceTimersByTime(STEP_MS)
    })
  }
  return { onsets: log, states, finalState: result.current.creature.animationState }
}

const times = (onsets, kind) => onsets.filter((o) => o.kind === kind).map((o) => o.t)
const near = (actual, expected) => {
  expect(actual).toHaveLength(expected.length)
  actual.forEach((t, i) => expect(Math.abs(t - expected[i])).toBeLessThanOrEqual(STEP_MS))
}

describe('Feature: frank-battle-arena, Property 48: Combined flash budget', () => {
  it('worst case (light hurt, a Transformation, a second Deploy at the earliest allowed times) has the design onsets and at most 3 per second', () => {
    const second = RESPONSE_EFFECT_MIN_GAP_MS // earliest second response effect
    const { onsets } = playTimeline(
      [
        { at: 0, targetFormNumber: 4, decrease: DECREASE_BY_TIER.light },
        { at: second, targetFormNumber: 3, decrease: DECREASE_BY_TIER.light },
      ],
      3000,
    )
    const hurtMs = PHASE_DURATIONS_MS.hurt.light
    // Timeline: effect 0, hurt 450, burst 850, effect 1000, (hurt 1450 interrupts the burst: its decorative
    // puff and fog pulse are suppressed, so it is not an onset), burst 1850.
    near(times(onsets, 'effect'), [0, second])
    near(times(onsets, 'hurt'), [DEPLOY_IMPACT_DELAY_MS])
    near(times(onsets, 'burst'), [DEPLOY_IMPACT_DELAY_MS + hurtMs, second + DEPLOY_IMPACT_DELAY_MS + hurtMs])
    expect(onsets).toHaveLength(5)
    expect(maxOnsetsInWindow(onsets)).toBeLessThanOrEqual(MAX_ONSETS_PER_WINDOW)
  })

  it('a Deploy with no response effect at the minimum dispatch gap interrupts the Transformation and keeps the count at 3', () => {
    const { onsets } = playTimeline(
      [
        { at: 0, targetFormNumber: 4, decrease: DECREASE_BY_TIER.light },
        { at: DEPLOY_DISPATCH_MIN_GAP_MS, targetFormNumber: 3, decrease: DECREASE_BY_TIER.light, effect: false },
      ],
      3000,
    )
    expect(maxOnsetsInWindow(onsets)).toBeLessThanOrEqual(MAX_ONSETS_PER_WINDOW)
  })

  it('defeat case: the defeating Deploy gives a response effect and a hurt, the defeat itself is no onset, no burst', () => {
    const { onsets, finalState } = playTimeline(
      [{ at: 0, targetFormNumber: 1, decrease: DECREASE_BY_TIER.heavy, defeated: true }],
      3000,
    )
    expect(finalState).toBe('defeat')
    near(times(onsets, 'effect'), [0])
    near(times(onsets, 'hurt'), [DEPLOY_IMPACT_DELAY_MS])
    expect(times(onsets, 'burst')).toEqual([])
    expect(maxOnsetsInWindow(onsets)).toBeLessThanOrEqual(MAX_ONSETS_PER_WINDOW)
  })

  const SWEEP_GAPS = [0, 200, 500, DEPLOY_DISPATCH_MIN_GAP_MS, RESPONSE_EFFECT_MIN_GAP_MS, 1500]
  const SWEEP_TIERS = ['light', 'medium', 'heavy']
  it.each(SWEEP_TIERS.flatMap((tier) => SWEEP_GAPS.map((gap) => [tier, gap])))(
    'two Deploys %s hurt, %i ms apart, never exceed 3 onsets in any 1000 ms window',
    (tier, gap) => {
      const { onsets } = playTimeline(
        [
          { at: 0, targetFormNumber: 4, decrease: DECREASE_BY_TIER[tier] },
          { at: gap, targetFormNumber: 3, decrease: DECREASE_BY_TIER[tier] },
        ],
        4000,
      )
      expect(maxOnsetsInWindow(onsets)).toBeLessThanOrEqual(MAX_ONSETS_PER_WINDOW)
    },
  )

  // Three Deploys at 0, 500 and 1000 ms (light hurt, each lowering the form) would give effect 0, hurt 450,
  // burst 850, effect 1000, hurt 1250: 4 onsets in [450, 1450). The hurt at 1250 interrupts the Transformation,
  // so useDeployReaction skips its decorative puff and fog pulse (not counted as an onset: reactionId stays).
  it('three Deploys at 0, 500 and 1000 ms keep at most 3 onsets in any window (interrupting hurt puff suppressed)', () => {
    const { onsets } = playTimeline(
      [
        { at: 0, targetFormNumber: 4, decrease: DECREASE_BY_TIER.light },
        { at: 500, targetFormNumber: 3, decrease: DECREASE_BY_TIER.light },
        { at: 1000, targetFormNumber: 2, decrease: DECREASE_BY_TIER.light },
      ],
      4000,
    )
    near(times(onsets, 'hurt'), [DEPLOY_IMPACT_DELAY_MS])
    expect(maxOnsetsInWindow(onsets)).toBeLessThanOrEqual(MAX_ONSETS_PER_WINDOW)
  })

  it('is deterministic: the same script gives identical onsets twice', () => {
    const script = [
      { at: 0, targetFormNumber: 4, decrease: DECREASE_BY_TIER.light },
      { at: 500, targetFormNumber: 3, decrease: DECREASE_BY_TIER.light },
      { at: 1000, targetFormNumber: 2, decrease: DECREASE_BY_TIER.light },
    ]
    expect(playTimeline(script, 4000).onsets).toEqual(playTimeline(script, 4000).onsets)
  })

  const TRIPLE_GAPS = [0, 300, 500, DEPLOY_DISPATCH_MIN_GAP_MS, RESPONSE_EFFECT_MIN_GAP_MS]
  it.each(SWEEP_TIERS.flatMap((tier) => TRIPLE_GAPS.flatMap((g1) => TRIPLE_GAPS.map((g2) => [tier, g1, g2]))))(
    'three Deploys %s hurt, gaps %i and %i ms, never exceed 3 onsets in any 1000 ms window',
    (tier, g1, g2) => {
      const { onsets } = playTimeline(
        [
          { at: 0, targetFormNumber: 4, decrease: DECREASE_BY_TIER[tier] },
          { at: g1, targetFormNumber: 3, decrease: DECREASE_BY_TIER[tier] },
          { at: g1 + g2, targetFormNumber: 2, decrease: DECREASE_BY_TIER[tier] },
        ],
        5000,
      )
      expect(maxOnsetsInWindow(onsets)).toBeLessThanOrEqual(MAX_ONSETS_PER_WINDOW)
    },
  )
  it('a longer hurt only moves the burst later (never denser than the light worst case)', () => {
    const light = playTimeline([{ at: 0, targetFormNumber: 4, decrease: DECREASE_BY_TIER.light }], 2000).onsets
    const heavy = playTimeline([{ at: 0, targetFormNumber: 4, decrease: DECREASE_BY_TIER.heavy }], 2000).onsets
    expect(times(heavy, 'burst')[0]).toBeGreaterThan(times(light, 'burst')[0])
  })
})

describe('lightning stays suppressed while the battle is busy', () => {
  const tier = Math.max(LIGHTNING_MIN_TIER, 4)

  /** Advance in 50 ms steps, returning whether the glow was ever flashing. */
  function everFlashing(getEl, totalMs) {
    let flashing = false
    for (let t = 0; t < totalMs; t += 50) {
      act(() => {
        vi.advanceTimersByTime(50)
      })
      if (getEl()?.getAttribute('data-flashing') === 'true') flashing = true
    }
    return flashing
  }
  const FIRST_GLOW_MS = getLightningStartTimes(tier, 2)[1] + LIGHTNING_MIN_INTERVAL_MS

  it('LightningGlow shows no glow while suppressed and does glow when it is not (control)', () => {
    const { container, rerender } = render(createElement(LightningGlow, { tier, animateLoops: true, suppressed: true }))
    const el = () => container.querySelector('[data-testid="lightning-glow"]')
    expect(everFlashing(el, FIRST_GLOW_MS)).toBe(false)
    rerender(createElement(LightningGlow, { tier, animateLoops: true, suppressed: false }))
    expect(everFlashing(el, FIRST_GLOW_MS)).toBe(true)
  })

  const visual = composeVisualState(100, 0)
  const creatureOf = (animationState) => ({
    animationState,
    formNumber: 4,
    pendingFormNumber: animationState === 'transformation' || animationState === 'defeat' ? 3 : null,
    hurtTier: 'light',
    phaseToken: 1,
    displayFormNumber: animationState === 'defeat' ? 3 : 4,
  })
  const arena = (creature, responseEffect = null) =>
    createElement(BattleArena, {
      visualState: visual,
      severityLevel: 'Severe',
      creature,
      initialThreat: { dataType: 'modelled', isBestCategory: false },
      responseEffect,
    })

  it.each(['hurt', 'transformation', 'defeat'])('BattleArena in %s gives no lightning glow across several intervals', (state) => {
    expect(visual.city.cityAtmosphereTier).toBeGreaterThanOrEqual(LIGHTNING_MIN_TIER)
    const { container } = render(arena(creatureOf(state)))
    const el = () => container.querySelector('[data-testid="lightning-glow"]')
    expect(el()).not.toBeNull()
    expect(everFlashing(el, FIRST_GLOW_MS)).toBe(false)
  })

  it('BattleArena with a running response effect (idle creature) gives no lightning glow', () => {
    const { container } = render(arena(creatureOf('idle'), { id: 'trafficReduction', token: 1 }))
    const el = () => container.querySelector('[data-testid="lightning-glow"]')
    expect(everFlashing(el, FIRST_GLOW_MS)).toBe(false)
  })

  it('glow starts are at least LIGHTNING_MIN_INTERVAL_MS apart in the schedule', () => {
    const starts = getLightningStartTimes(tier, 12)
    for (let i = 1; i < starts.length; i += 1) expect(starts[i] - starts[i - 1]).toBeGreaterThanOrEqual(LIGHTNING_MIN_INTERVAL_MS)
  })
})
