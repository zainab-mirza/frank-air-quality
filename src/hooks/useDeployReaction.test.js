import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { isHurtEntry, useDeployReaction } from './useDeployReaction.js'
import { useCreatureAnimation } from './useCreatureAnimation.js'
import { DEPLOY_IMPACT_DELAY_MS } from '../visuals/constants.js'

const c = (animationState, phaseToken = 1, hurtTier = 'medium') => ({ animationState, phaseToken, hurtTier })

describe('isHurtEntry', () => {
  it.each([
    [c('idle'), c('hurt', 2), true],
    [null, c('hurt', 1), true],
    [c('hurt', 2), c('hurt', 3), true],
    [c('hurt', 2), c('hurt', 2), false],
    [c('hurt', 2), c('transformation', 2), false],
    [c('hurt', 2), c('idle', 2), false],
    [c('idle'), c('attack', 2), false],
    [c('idle'), c('transformation', 2), false],
    [c('idle'), c('defeat', 2), false],
    [c('idle'), c('idle', 1), false],
    [c('idle'), null, false],
  ])('%j -> %j is %s', (prev, next, expected) => {
    expect(isHurtEntry(prev, next)).toBe(expected)
  })
})

describe('useDeployReaction with a scripted creature', () => {
  const run = (initial) => renderHook(({ creature }) => useDeployReaction(creature), { initialProps: { creature: initial } })

  it('increments once per hurt entry and not on re-render, idle, attack or transformation', () => {
    const { result, rerender } = run(c('idle', 0, 'none'))
    expect(result.current.reactionId).toBe(0)
    rerender({ creature: c('attack', 1) })
    rerender({ creature: c('idle', 1) })
    rerender({ creature: c('transformation', 2) })
    expect(result.current.reactionId).toBe(0)
    rerender({ creature: c('idle', 2) })
    rerender({ creature: c('hurt', 3, 'heavy') })
    expect(result.current).toEqual({ reactionId: 1, hurtTier: 'heavy' })
    rerender({ creature: c('hurt', 3, 'heavy') })
    expect(result.current.reactionId).toBe(1)
    rerender({ creature: c('transformation', 3) })
    rerender({ creature: c('idle', 3) })
    expect(result.current.reactionId).toBe(1)
  })

  it('increments for an interrupting hurt with a new phase token, and resets to 0 when dormant', () => {
    const { result, rerender } = run(c('idle', 0))
    rerender({ creature: c('hurt', 1) })
    rerender({ creature: c('hurt', 2) })
    expect(result.current.reactionId).toBe(2)
    rerender({ creature: c('dormant', 0, 'none') })
    expect(result.current.reactionId).toBe(0)
    rerender({ creature: c('idle', 0, 'none') })
    rerender({ creature: c('hurt', 1) })
    expect(result.current.reactionId).toBe(1)
  })

  it('suppresses the decorative reaction for a hurt that interrupts a transformation, but not from idle', () => {
    const { result, rerender } = run(c('idle', 0))
    rerender({ creature: c('hurt', 1) })
    expect(result.current.reactionId).toBe(1)
    rerender({ creature: c('transformation', 1) })
    rerender({ creature: c('hurt', 2) })
    expect(result.current.reactionId).toBe(1)
    rerender({ creature: c('idle', 2) })
    rerender({ creature: c('hurt', 3) })
    expect(result.current.reactionId).toBe(2)
  })

  it('is safe without a creature', () => {
    const { result } = renderHook(() => useDeployReaction(undefined))
    expect(result.current).toEqual({ reactionId: 0, hurtTier: 'none' })
  })
})

describe('useDeployReaction with useCreatureAnimation (fake timers)', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  const setup = () =>
    renderHook(() => {
      const creature = useCreatureAnimation(3, 1, false)
      return { creature, reaction: useDeployReaction(creature) }
    })

  it('counts a hurt entry exactly after the impact delay, never before, and starts no attack', () => {
    const { result } = setup()
    act(() => result.current.creature.deployResolved(3, 6, false))
    act(() => vi.advanceTimersByTime(DEPLOY_IMPACT_DELAY_MS - 1))
    expect(result.current.reaction.reactionId).toBe(0)
    expect(result.current.creature.animationState).toBe('idle')
    act(() => vi.advanceTimersByTime(1))
    expect(result.current.creature.animationState).toBe('hurt')
    expect(result.current.reaction.reactionId).toBe(1)
    expect(result.current.reaction.hurtTier).toBe('medium')
    act(() => vi.advanceTimersByTime(5000))
    expect(result.current.creature.animationState).not.toBe('attack')
    expect(result.current.reaction.reactionId).toBe(1)
  })

  it('does not count a Deploy with Hurt_Tier none, a form-only change, or a defeat without hurt', () => {
    const { result } = setup()
    act(() => result.current.creature.deployResolved(3, 0, false))
    act(() => vi.advanceTimersByTime(DEPLOY_IMPACT_DELAY_MS))
    expect(result.current.reaction.reactionId).toBe(0)
    act(() => result.current.creature.deployResolved(2, 0, false))
    act(() => vi.advanceTimersByTime(DEPLOY_IMPACT_DELAY_MS))
    expect(result.current.creature.animationState).toBe('transformation')
    expect(result.current.reaction.reactionId).toBe(0)
  })

  it('counts a hurt followed by a transformation once, and nothing in the defeat lock', () => {
    const { result } = setup()
    act(() => result.current.creature.deployResolved(2, 20, true))
    act(() => vi.advanceTimersByTime(DEPLOY_IMPACT_DELAY_MS))
    expect(result.current.reaction.reactionId).toBe(1)
    act(() => vi.advanceTimersByTime(800 + 700))
    expect(result.current.creature.animationState).toBe('defeat')
    expect(result.current.reaction.reactionId).toBe(1)
    act(() => result.current.creature.deployResolved(1, 20, true))
    act(() => vi.advanceTimersByTime(2000))
    expect(result.current.reaction.reactionId).toBe(1)
  })

  it('counts an interrupting Deploy, and resets on rebase to a dormant creature', () => {
    const { result } = setup()
    act(() => result.current.creature.deployResolved(3, 6, false))
    act(() => vi.advanceTimersByTime(DEPLOY_IMPACT_DELAY_MS))
    act(() => vi.advanceTimersByTime(100))
    act(() => result.current.creature.deployResolved(3, 6, false))
    act(() => vi.advanceTimersByTime(DEPLOY_IMPACT_DELAY_MS + 800))
    expect(result.current.reaction.reactionId).toBe(2)
    act(() => result.current.creature.rebase(null))
    expect(result.current.reaction.reactionId).toBe(0)
  })

  it('does not count a rebase to a living form (Reset or location change)', () => {
    const { result } = setup()
    act(() => result.current.creature.rebase(4))
    expect(result.current.reaction.reactionId).toBe(0)
  })

  it('starts no timer of its own: the pending timer count matches the creature hook alone', () => {
    const alone = renderHook(() => useCreatureAnimation(3, 1, false))
    const pendingAlone = vi.getTimerCount()
    alone.unmount()
    const { unmount } = setup()
    expect(vi.getTimerCount()).toBe(pendingAlone)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
