import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useReducedMotionPreference } from './useReducedMotionPreference.js'

function installMatchMedia(matches) {
  const listeners = new Set()
  const query = {
    matches,
    addEventListener: (_t, fn) => listeners.add(fn),
    removeEventListener: (_t, fn) => listeners.delete(fn),
  }
  window.matchMedia = vi.fn(() => query)
  return (next) => listeners.forEach((fn) => fn({ matches: next }))
}

beforeEach(() => window.sessionStorage.clear())
afterEach(() => {
  vi.unstubAllEnvs()
  window.history.replaceState(null, '', '/')
  window.sessionStorage.clear()
})

describe('useReducedMotionPreference', () => {
  it('follows matchMedia change events when the override is off', () => {
    const fire = installMatchMedia(false)
    const { result } = renderHook(() => useReducedMotionPreference())
    expect(result.current).toBe(false)
    act(() => fire(true))
    expect(result.current).toBe(true)
    act(() => fire(false))
    expect(result.current).toBe(false)
  })

  it('returns false (motion allowed) in DEV with ?devMotion=force, even when the system reduces motion', () => {
    const fire = installMatchMedia(true)
    window.history.replaceState(null, '', '/?devMotion=force')
    const { result } = renderHook(() => useReducedMotionPreference())
    act(() => fire(true))
    expect(result.current).toBe(false)
  })

  it('ignores the override in production', () => {
    vi.stubEnv('DEV', false)
    const fire = installMatchMedia(true)
    window.history.replaceState(null, '', '/?devMotion=force')
    window.sessionStorage.setItem('frank.devMotion', 'force')
    const { result } = renderHook(() => useReducedMotionPreference())
    act(() => fire(true))
    expect(result.current).toBe(true)
  })
})
