import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import {
  getCreatureDisplay,
  getPhaseDurationMs,
  mergePendingDeploys,
  useCreatureAnimation,
} from './useCreatureAnimation.js'
import { createCreatureState, creatureReducer } from '../visuals/creatureStateMachine.js'
import {
  ATTACK_INTERVAL_MS,
  BATTLE_SEQUENCE_MAX_MS,
  DEPLOY_DISPATCH_MIN_GAP_MS,
  DEPLOY_IMPACT_DELAY_MS,
  PHASE_DURATIONS_MS,
  REDUCED_MOTION_TRANSITION_MS,
} from '../visuals/constants.js'

const MIN_FORM = 1
const HEAVY = 20 // score points, heavy hurt tier
const MEDIUM = 8 // score points, medium hurt tier

// React only re-renders (and re-arms effects) when act() returns, so the clock is advanced in small
// steps. This mirrors real time, where each state change commits before the next timer is due.
const advance = (ms) => {
  if (ms === 0) act(() => { vi.advanceTimersByTime(0) })
  const step = ms > 3000 ? 100 : 1
  for (let left = ms; left > 0; left -= step) {
    act(() => {
      vi.advanceTimersByTime(Math.min(step, left))
    })
  }
}

function setup(start = 3, reduceMotion = false) {
  return renderHook(({ s, r }) => useCreatureAnimation(s, MIN_FORM, r), { initialProps: { s: start, r: reduceMotion } })
}

/** Steps the clock and records every animation state seen. */
function stepAndRecord(hook, totalMs, stepMs = 50) {
  const seen = new Set([hook.result.current.animationState])
  for (let t = 0; t < totalMs; t += stepMs) {
    advance(stepMs)
    seen.add(hook.result.current.animationState)
  }
  return seen
}

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('useCreatureAnimation: initial state and helpers', () => {
  it('starts idle on the start form, dormant for null', () => {
    expect(setup(3).result.current).toMatchObject({ animationState: 'idle', formNumber: 3, displayFormNumber: 3, isDefeat: false })
    expect(setup(null).result.current).toMatchObject({ animationState: 'dormant', displayFormNumber: null })
  })

  it('uses reduced durations (at most REDUCED_MOTION_TRANSITION_MS) for every phase', () => {
    for (const phase of ['hurt', 'transformation', 'defeat', 'attack']) {
      expect(getPhaseDurationMs(phase, 'heavy', true)).toBeLessThanOrEqual(REDUCED_MOTION_TRANSITION_MS)
    }
    expect(getPhaseDurationMs('hurt', 'heavy', false)).toBe(PHASE_DURATIONS_MS.hurt.heavy)
  })

  it('merges pending deploys: lower target, summed decrease, OR-ed defeated', () => {
    expect(
      mergePendingDeploys(
        { targetFormNumber: 3, scoreDecrease: 2, defeated: false },
        { targetFormNumber: 2, scoreDecrease: 4, defeated: true },
      ),
    ).toEqual({ targetFormNumber: 2, scoreDecrease: 6, defeated: true })
  })

  it('picks the defeat form from pendingFormNumber and never assumes formNumber is committed', () => {
    const defeat = { animationState: 'defeat', formNumber: 4, pendingFormNumber: 2 }
    expect(getCreatureDisplay(defeat)).toEqual({ isDefeat: true, displayFormNumber: 2 })
    expect(getCreatureDisplay({ ...defeat, pendingFormNumber: null }).displayFormNumber).toBe(4)
    expect(getCreatureDisplay({ animationState: 'transformation', formNumber: 4, pendingFormNumber: 2 })).toEqual({
      isDefeat: false,
      displayFormNumber: 4,
    })
  })
})

describe('useCreatureAnimation: Deploy timing', () => {
  it('delays the deployResolved dispatch by DEPLOY_IMPACT_DELAY_MS', () => {
    const hook = setup(3)
    act(() => hook.result.current.deployResolved(2, HEAVY, false))
    advance(DEPLOY_IMPACT_DELAY_MS - 1)
    expect(hook.result.current.animationState).toBe('idle')
    advance(1)
    expect(hook.result.current).toMatchObject({ animationState: 'hurt', hurtTier: 'heavy', pendingFormNumber: 2, formNumber: 3 })
  })

  it('merges pending deploys into one dispatch at the original time', () => {
    const hook = setup(4)
    act(() => hook.result.current.deployResolved(3, 3, false))
    advance(200)
    act(() => hook.result.current.deployResolved(2, 4, false))
    advance(DEPLOY_IMPACT_DELAY_MS - 200 - 1)
    expect(hook.result.current.animationState).toBe('idle')
    advance(1)
    // 3 + 4 = 7 score points is the medium tier. One dispatch means the token moved by exactly one.
    expect(hook.result.current).toMatchObject({ animationState: 'hurt', hurtTier: 'medium', pendingFormNumber: 2, phaseToken: 1 })
  })

  it('keeps DEPLOY_DISPATCH_MIN_GAP_MS between dispatches while a phase is active', () => {
    const hook = setup(5)
    act(() => hook.result.current.deployResolved(4, MEDIUM, false))
    advance(DEPLOY_IMPACT_DELAY_MS + 50) // first dispatch happened 50 ms ago, hurt is running
    expect(hook.result.current.animationState).toBe('hurt')
    act(() => hook.result.current.deployResolved(3, HEAVY, false))
    // Without the gap the dispatch would land at +450 ms. With it, at 800 ms after the first dispatch.
    const firstDispatchAt = DEPLOY_IMPACT_DELAY_MS
    const secondAt = firstDispatchAt + DEPLOY_DISPATCH_MIN_GAP_MS
    advance(secondAt - (DEPLOY_IMPACT_DELAY_MS + 50) - 1)
    expect(hook.result.current.hurtTier).toBe('medium')
    advance(1)
    // Interrupt: pending form 4 committed, queue discarded, new heavy hurt towards form 3.
    expect(hook.result.current).toMatchObject({ animationState: 'hurt', hurtTier: 'heavy', formNumber: 4, pendingFormNumber: 3 })
  })

  it('ignores a timer carrying an outdated phase token (interrupted hurt does not end early)', () => {
    const hook = setup(5)
    act(() => hook.result.current.deployResolved(4, MEDIUM, false))
    advance(DEPLOY_IMPACT_DELAY_MS + 50)
    act(() => hook.result.current.deployResolved(3, HEAVY, false))
    advance(DEPLOY_DISPATCH_MIN_GAP_MS - 50) // second dispatch fires, new hurt token
    const token = hook.result.current.phaseToken
    // The first hurt's timer would have ended at this point. The new heavy hurt must still be running.
    advance(PHASE_DURATIONS_MS.hurt.heavy - 1)
    expect(hook.result.current).toMatchObject({ animationState: 'hurt', phaseToken: token })
    advance(1)
    expect(hook.result.current.animationState).toBe('transformation')

    // The pure reducer also drops a stale token.
    const state = createCreatureState(3, MIN_FORM)
    expect(creatureReducer(state, { type: 'phaseEnded', phaseToken: 99 })).toBe(state)
  })

  it('re-arms the phase timer when the queue advances from hurt to transformation', () => {
    const hook = setup(5)
    act(() => hook.result.current.deployResolved(4, HEAVY, false))
    advance(DEPLOY_IMPACT_DELAY_MS)
    const hurtToken = hook.result.current.phaseToken
    advance(PHASE_DURATIONS_MS.hurt.heavy)
    // Same token, new phase: only an animationState-keyed timer can end the transformation.
    expect(hook.result.current).toMatchObject({ animationState: 'transformation', phaseToken: hurtToken })
    advance(PHASE_DURATIONS_MS.transformation.heavy - 1)
    expect(hook.result.current.animationState).toBe('transformation')
    advance(1)
    expect(hook.result.current).toMatchObject({ animationState: 'idle', formNumber: 4, pendingFormNumber: null })
  })

  it('worst-case sequence is 1950 ms without Defeat, within BATTLE_SEQUENCE_MAX_MS', () => {
    expect(DEPLOY_IMPACT_DELAY_MS + PHASE_DURATIONS_MS.hurt.heavy + PHASE_DURATIONS_MS.transformation.heavy).toBe(1950)
    expect(1950).toBeLessThanOrEqual(BATTLE_SEQUENCE_MAX_MS)
    const hook = setup(5)
    act(() => hook.result.current.deployResolved(4, HEAVY, false))
    advance(1949)
    expect(hook.result.current.animationState).toBe('transformation')
    advance(1)
    expect(hook.result.current).toMatchObject({ animationState: 'idle', formNumber: 4 })
  })

  it('worst-case sequence with Defeat is 2250 ms, defeat holds, and the form stays uncommitted', () => {
    expect(DEPLOY_IMPACT_DELAY_MS + PHASE_DURATIONS_MS.hurt.heavy + PHASE_DURATIONS_MS.defeat.heavy).toBe(2250)
    expect(2250).toBeLessThanOrEqual(BATTLE_SEQUENCE_MAX_MS)
    const hook = setup(5)
    act(() => hook.result.current.deployResolved(1, HEAVY, true))
    advance(DEPLOY_IMPACT_DELAY_MS + PHASE_DURATIONS_MS.hurt.heavy)
    expect(hook.result.current).toMatchObject({
      animationState: 'defeat',
      isDefeat: true,
      formNumber: 5,
      pendingFormNumber: 1,
      displayFormNumber: 1,
    })
    advance(PHASE_DURATIONS_MS.defeat.heavy + 5000) // defeat is terminal: its phaseEnded changes nothing
    expect(hook.result.current).toMatchObject({ animationState: 'defeat', formNumber: 5, pendingFormNumber: 1, displayFormNumber: 1 })
  })

  it('does not hurt, transform or animate when the decrease is at or below 0.05 and the form is unchanged', () => {
    const hook = setup(3)
    act(() => hook.result.current.deployResolved(3, 0.05, false))
    advance(2000)
    expect(hook.result.current).toMatchObject({ animationState: 'idle', formNumber: 3 })
  })

  it('ignores a negative score decrease (a Deploy that raised the burden)', () => {
    const hook = setup(3)
    act(() => hook.result.current.deployResolved(3, -30, false))
    advance(2000)
    expect(hook.result.current).toMatchObject({ animationState: 'idle', formNumber: 3 })
  })
})

describe('useCreatureAnimation: cancel', () => {
  it('Reset or a new location (rebase) cancels a pending dispatch', () => {
    const hook = setup(4)
    act(() => hook.result.current.deployResolved(2, HEAVY, false))
    advance(200)
    act(() => hook.result.current.rebase(4))
    advance(5000)
    expect(hook.result.current).toMatchObject({ animationState: 'idle', formNumber: 4, pendingFormNumber: null })
  })

  it('rebase during a running phase returns to idle at once on the given form, and the old phase timer is dead', () => {
    const hook = setup(5)
    act(() => hook.result.current.deployResolved(4, HEAVY, false))
    advance(DEPLOY_IMPACT_DELAY_MS + 100)
    expect(hook.result.current.animationState).toBe('hurt')
    act(() => hook.result.current.rebase(5))
    expect(hook.result.current).toMatchObject({ animationState: 'idle', formNumber: 5, pendingFormNumber: null, phaseToken: 0 })
    advance(5000)
    expect(hook.result.current).toMatchObject({ formNumber: 5, pendingFormNumber: null })
  })

  it('rebase(null) gives a dormant creature', () => {
    const hook = setup(3)
    act(() => hook.result.current.rebase(null))
    expect(hook.result.current).toMatchObject({ animationState: 'dormant', displayFormNumber: null })
  })

  it('a rebase that follows a dispatch resets the gap, so the next Deploy is only impact-delayed', () => {
    const hook = setup(5)
    act(() => hook.result.current.deployResolved(4, MEDIUM, false))
    advance(DEPLOY_IMPACT_DELAY_MS + 10)
    act(() => hook.result.current.rebase(5))
    act(() => hook.result.current.deployResolved(4, MEDIUM, false))
    advance(DEPLOY_IMPACT_DELAY_MS)
    expect(hook.result.current.animationState).toBe('hurt')
  })

  it('clears every timer on unmount', () => {
    const hook = setup(3)
    act(() => hook.result.current.deployResolved(2, HEAVY, false))
    hook.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('useCreatureAnimation: attack', () => {
  it('attacks periodically only while idle and returns to idle', () => {
    const hook = setup(3)
    advance(ATTACK_INTERVAL_MS - 1)
    expect(hook.result.current.animationState).toBe('idle')
    advance(1)
    expect(hook.result.current.animationState).toBe('attack')
    advance(PHASE_DURATIONS_MS.attack.none - 1)
    expect(hook.result.current.animationState).toBe('attack')
    advance(1)
    expect(hook.result.current).toMatchObject({ animationState: 'idle', formNumber: 3 })
    // The interval restarts when idle returns.
    advance(ATTACK_INTERVAL_MS - 1)
    expect(hook.result.current.animationState).toBe('idle')
    advance(1)
    expect(hook.result.current.animationState).toBe('attack')
  })

  it('schedules no attack for a dormant creature', () => {
    const hook = setup(null)
    expect(stepAndRecord(hook, ATTACK_INTERVAL_MS * 2, 1000)).toEqual(new Set(['dormant']))
  })

  it('a Deploy causes no attackTick, and the next attack is a full interval after idle returns', () => {
    const hook = setup(5)
    act(() => hook.result.current.deployResolved(4, HEAVY, false))
    const seen = stepAndRecord(hook, 1950)
    expect(seen).toEqual(new Set(['idle', 'hurt', 'transformation']))
    expect(hook.result.current.animationState).toBe('idle')
    advance(ATTACK_INTERVAL_MS - 1)
    expect(hook.result.current.animationState).toBe('idle')
    advance(1)
    expect(hook.result.current.animationState).toBe('attack')
  })
})

describe('useCreatureAnimation: reduced motion', () => {
  it('dispatches no attackTick', () => {
    const hook = setup(3, true)
    expect(stepAndRecord(hook, ATTACK_INTERVAL_MS * 3, 1000)).toEqual(new Set(['idle']))
  })

  it('has no impact delay and short phases, and the state still changes', () => {
    const hook = setup(4, true)
    act(() => hook.result.current.deployResolved(3, HEAVY, false))
    advance(0)
    expect(hook.result.current).toMatchObject({ animationState: 'hurt', pendingFormNumber: 3 })
    advance(REDUCED_MOTION_TRANSITION_MS)
    expect(hook.result.current.animationState).toBe('transformation')
    advance(REDUCED_MOTION_TRANSITION_MS)
    expect(hook.result.current).toMatchObject({ animationState: 'idle', formNumber: 3 })
  })

  it('reaches defeat after one reduced hurt and holds the rest pose', () => {
    const hook = setup(4, true)
    act(() => hook.result.current.deployResolved(1, HEAVY, true))
    advance(0)
    expect(hook.result.current.animationState).toBe('hurt')
    advance(REDUCED_MOTION_TRANSITION_MS)
    expect(hook.result.current).toMatchObject({ animationState: 'defeat', isDefeat: true, displayFormNumber: 1, formNumber: 4 })
  })

  it('applies a preference change without a remount: attack interval stops', () => {
    const hook = setup(3, false)
    advance(ATTACK_INTERVAL_MS - 10)
    hook.rerender({ s: 3, r: true })
    expect(stepAndRecord(hook, ATTACK_INTERVAL_MS * 2, 1000)).toEqual(new Set(['idle']))
  })
})
