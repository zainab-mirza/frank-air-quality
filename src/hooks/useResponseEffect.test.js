import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { act, cleanup, renderHook } from '@testing-library/react'
import { getResponseEffectDurationMs, useResponseEffect } from './useResponseEffect.js'
import { REDUCED_MOTION_TRANSITION_MS, RESPONSE_EFFECT_DURATION_MS, RESPONSE_EFFECT_MIN_GAP_MS } from '../visuals/constants.js'

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('useResponseEffect', () => {
  it('plays once for a Deploy that raises the contribution, then clears itself at the duration', () => {
    const { result } = renderHook(() => useResponseEffect(false))
    expect(result.current.effect).toBeNull()
    let played
    act(() => {
      played = result.current.trigger('trafficReduction', 0, 5)
    })
    expect(played).toBe(true)
    expect(result.current.effect).toMatchObject({ id: 'trafficReduction' })
    act(() => vi.advanceTimersByTime(RESPONSE_EFFECT_DURATION_MS - 1))
    expect(result.current.effect).not.toBeNull()
    act(() => vi.advanceTimersByTime(1))
    expect(result.current.effect).toBeNull()
    act(() => vi.advanceTimersByTime(5000))
    expect(result.current.effect).toBeNull()
  })

  it('RESPONSE_EFFECT_DURATION_MS stays within the 1200 ms limit', () => {
    expect(RESPONSE_EFFECT_DURATION_MS).toBeLessThanOrEqual(1200)
  })

  it.each([
    ['lowered', 5, 2],
    ['unchanged', 3, 3],
    ['not finite before', NaN, 3],
    ['not finite after', 1, Infinity],
  ])('plays nothing when the contribution %s', (_label, before, after) => {
    const { result } = renderHook(() => useResponseEffect(false))
    let played
    act(() => {
      played = result.current.trigger('greenSpaces', before, after)
    })
    expect(played).toBe(false)
    expect(result.current.effect).toBeNull()
  })

  it('rejects a missing id', () => {
    const { result } = renderHook(() => useResponseEffect(false))
    act(() => {
      expect(result.current.trigger(undefined, 0, 1)).toBe(false)
    })
    expect(result.current.effect).toBeNull()
  })

  it('a Deploy inside the minimum gap plays nothing and keeps the running effect; after the gap it plays again', () => {
    const { result } = renderHook(() => useResponseEffect(false))
    act(() => void result.current.trigger('trafficReduction', 0, 5))
    const first = result.current.effect
    act(() => vi.advanceTimersByTime(RESPONSE_EFFECT_MIN_GAP_MS - 1))
    let played
    act(() => {
      played = result.current.trigger('greenSpaces', 0, 4)
    })
    expect(played).toBe(false)
    expect(result.current.effect?.token ?? null).toBe(null) // the first effect ended at its own duration
    expect(RESPONSE_EFFECT_DURATION_MS).toBeLessThan(RESPONSE_EFFECT_MIN_GAP_MS)
    act(() => vi.advanceTimersByTime(1))
    act(() => void result.current.trigger('greenSpaces', 0, 4))
    expect(result.current.effect.id).toBe('greenSpaces')
    expect(result.current.effect.token).not.toBe(first.token)
  })

  it('flash safety: rapid accepted Deploys start at most one effect in any one second', () => {
    const { result } = renderHook(() => useResponseEffect(false))
    const starts = []
    // One accepted Deploy every 100 ms for 5 seconds.
    for (let t = 0; t < 5000; t += 100) {
      let played = false
      act(() => {
        played = result.current.trigger('trafficReduction', 0, 5)
      })
      if (played) starts.push(t)
      act(() => vi.advanceTimersByTime(100))
    }
    expect(starts.length).toBeGreaterThan(0)
    for (const start of starts) {
      expect(starts.filter((s) => s >= start && s < start + 1000).length).toBeLessThanOrEqual(1)
    }
    expect(starts[1] - starts[0]).toBeGreaterThanOrEqual(RESPONSE_EFFECT_MIN_GAP_MS)
  })

  it('clear() removes a running effect and its timer at once', () => {
    const { result } = renderHook(() => useResponseEffect(false))
    act(() => void result.current.trigger('wasteBurning', 0, 2))
    act(() => result.current.clear())
    expect(result.current.effect).toBeNull()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('clears its timer on unmount', () => {
    const { result, unmount } = renderHook(() => useResponseEffect(false))
    act(() => void result.current.trigger('wasteBurning', 0, 2))
    expect(vi.getTimerCount()).toBe(1)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('uses a highlight of at most 100 ms under reduced motion', () => {
    expect(getResponseEffectDurationMs(true)).toBe(REDUCED_MOTION_TRANSITION_MS)
    expect(REDUCED_MOTION_TRANSITION_MS).toBeLessThanOrEqual(100)
    const { result } = renderHook(() => useResponseEffect(true))
    act(() => void result.current.trigger('cleanerEnergy', 0, 3))
    expect(result.current.effect).not.toBeNull()
    act(() => vi.advanceTimersByTime(REDUCED_MOTION_TRANSITION_MS))
    expect(result.current.effect).toBeNull()
  })
})
