// Task 9.2: creature Emergence (Requirements 39.1 to 39.10, 45.1, 45.3, 45.4, 45.10; Property 43).
// framer-motion is replaced by a small mock that renders plain elements, exposes the animate target and
// transition as data attributes, and completes an animation after its transition duration on (fake) timers.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'

vi.mock('framer-motion', async (importOriginal) => {
  const React = await import('react')
  const actual = await importOriginal()
  const MOTION_ONLY = ['initial', 'animate', 'exit', 'transition', 'variants', 'onAnimationComplete']
  const cache = new Map()
  const make = (tag) =>
    React.forwardRef(function MockMotion(props, ref) {
      const { animate, transition, onAnimationComplete, style } = props
      const rest = Object.fromEntries(Object.entries(props).filter(([k]) => !MOTION_ONLY.includes(k) && k !== 'style'))
      const cssVars = Object.fromEntries(Object.entries(style ?? {}).filter(([k]) => k.startsWith('--')))
      const callback = React.useRef(onAnimationComplete)
      callback.current = onAnimationComplete
      const animateKey = JSON.stringify(animate ?? null)
      const durationSec = transition?.duration ?? transition?.default?.duration ?? 0
      React.useEffect(() => {
        if (!callback.current) return undefined
        const id = setTimeout(() => callback.current?.(), durationSec * 1000)
        return () => clearTimeout(id)
      }, [animateKey, durationSec])
      return React.createElement(tag, {
        ...rest,
        ref,
        style: cssVars,
        'data-animate': typeof animate === 'string' ? animate : animateKey,
        'data-transition-sec': String(durationSec),
      })
    })
  const motion = new Proxy({}, { get: (_t, tag) => cache.get(tag) ?? (cache.set(tag, make(tag)), cache.get(tag)) })
  return { ...actual, motion, AnimatePresence: ({ children }) => React.createElement(React.Fragment, null, children) }
})

import CreatureView, { DORMANT_CREATURE } from './CreatureView.jsx'
import { buildEmergenceTarget } from './creatureMotionVariants.js'
import { composeVisualState } from '../../visuals/composeVisualState.js'
import { REDUCED_MOTION_TRANSITION_MS } from '../../visuals/constants.js'
import { EMERGENCE_EYES_FRACTION, EMERGENCE_FOG_ELEMENT_COUNT, EMERGENCE_MS, EMERGENCE_RISE_FRACTION } from '../../visuals/livingSceneConstants.js'
import { useCreatureAnimation } from '../../hooks/useCreatureAnimation.js'
import { DATA_TYPES } from '../air-quality/airQualityView.js'

const visual = composeVisualState(70, 0)
const creatureOf = (over = {}) => ({
  animationState: 'idle',
  formNumber: 3,
  pendingFormNumber: null,
  hurtTier: 'none',
  phaseToken: 1,
  displayFormNumber: 3,
  ...over,
})
const viewOf = (creature, props = {}) => (
  <CreatureView creature={creature} aura={visual.frank} power={visual.frankPowerLevel} effectiveThreat={visual.effectiveThreat} {...props} />
)
const steadyLayer = () => screen.getAllByTestId('creature-layer').find((l) => l.dataset.layerRole === 'steady')
const fog = () => screen.queryByTestId('creature-emergence-fog')
const isEmerging = () => steadyLayer()?.dataset.emerging === 'true'
const advance = (ms) => act(() => vi.advanceTimersByTime(ms))

/** Mounts dormant, then shows the creature (the first reading after load, or dormant to form). */
function renderEmerging(creature = creatureOf(), props = {}) {
  const utils = render(viewOf(DORMANT_CREATURE, props))
  utils.rerender(viewOf(creature, props))
  return utils
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('buildEmergenceTarget', () => {
  it('rises from below the ground line and fades in over EMERGENCE_MS through animate keyframes', () => {
    const t = buildEmergenceTarget({ emerging: true, fadeSec: 0.5 })
    expect(t.animate.opacity).toEqual([0, 1])
    expect(t.animate.y).toEqual([`${EMERGENCE_RISE_FRACTION * 100}%`, '0%'])
    expect(t.transition.duration).toBe(EMERGENCE_MS / 1000)
  })
  it('a cut settles with a zero-duration transition, otherwise the normal fade', () => {
    expect(buildEmergenceTarget({ cut: true, fadeSec: 0.5 })).toEqual({ animate: { opacity: 1, y: '0%' }, transition: { duration: 0 } })
    expect(buildEmergenceTarget({ fadeSec: 0.5 }).transition.duration).toBe(0.5)
  })
  it('reduced motion never rises: settled values with a fade of at most REDUCED_MOTION_TRANSITION_MS', () => {
    for (const input of [{ emerging: true }, { emerging: false }, { cut: true }]) {
      const t = buildEmergenceTarget({ ...input, reduceMotion: true, fadeSec: 2 })
      expect(t.animate).toEqual({ opacity: 1, y: '0%' })
      expect(t.transition.duration).toBeLessThanOrEqual(REDUCED_MOTION_TRANSITION_MS / 1000)
    }
  })
})

describe('CreatureView: Emergence plays when a steady form layer mounts while idle', () => {
  it('dormant to form (first reading after load): rise, fog and late eyes, then settles after EMERGENCE_MS', () => {
    renderEmerging(creatureOf(), { dataTypeBadge: DATA_TYPES.modelled })
    expect(isEmerging()).toBe(true)
    expect(JSON.parse(steadyLayer().dataset.animate).y).toEqual([`${EMERGENCE_RISE_FRACTION * 100}%`, '0%'])
    expect(fog()).not.toBeNull()
    expect(screen.getAllByTestId('creature-emergence-fog-ellipse')).toHaveLength(EMERGENCE_FOG_ELEMENT_COUNT)

    // Late eyes: the motion layer carries the cue and the timing variables come from the constants.
    const motionLayer = screen.getByTestId('creature-motion-layer')
    expect(motionLayer).toHaveAttribute('data-emerging', 'true')
    expect(motionLayer.style.getPropertyValue('--emergence-face-delay')).toBe(`${EMERGENCE_EYES_FRACTION * EMERGENCE_MS}ms`)
    expect(motionLayer.style.getPropertyValue('--emergence-face-ms')).toBe(`${EMERGENCE_MS * (1 - EMERGENCE_EYES_FRACTION)}ms`)

    // Text alternative and labels are present from mount.
    expect(screen.getByTestId('creature-text-alternative')).toHaveTextContent(/Wraith, form 3 of 5/)
    expect(screen.getByTestId('creature-form-label')).toHaveTextContent('Wraith · Form 3 of 5')
    expect(screen.getByTestId('creature-data-type-label')).toHaveTextContent('Modelled')

    advance(EMERGENCE_MS - 1)
    expect(isEmerging()).toBe(true)
    advance(1)
    expect(isEmerging()).toBe(false)
    expect(fog()).toBeNull()
    expect(screen.getByTestId('creature-motion-layer')).not.toHaveAttribute('data-emerging')
  })

  it('the fog group is decorative: aria-hidden, no pointer events, no text, not focusable, no live region', () => {
    renderEmerging()
    expect(fog()).toHaveAttribute('aria-hidden', 'true')
    expect(fog()).toHaveAttribute('focusable', 'false')
    expect(fog().getAttribute('class')).toMatch(/pointer-events-none/)
    expect(fog().textContent).toBe('')
    expect(screen.getByTestId('creature-view').querySelector('[aria-live], [role="status"], [role="alert"]')).toBeNull()
  })

  it('Reset or a location change (sceneEpoch) re-emerges the same form with a new layer key', () => {
    const { rerender } = renderEmerging(creatureOf(), { sceneEpoch: 0 })
    advance(EMERGENCE_MS)
    expect(steadyLayer()).toHaveAttribute('data-layer-key', 'wraith:0')
    expect(isEmerging()).toBe(false)

    rerender(viewOf(creatureOf({ phaseToken: 0 }), { sceneEpoch: 1 }))
    expect(steadyLayer()).toHaveAttribute('data-layer-key', 'wraith:1')
    expect(isEmerging()).toBe(true)
    expect(fog()).not.toBeNull()
    advance(EMERGENCE_MS)
    expect(isEmerging()).toBe(false)
  })

  it('a retry that changes the form id re-emerges', () => {
    const { rerender } = renderEmerging()
    advance(EMERGENCE_MS)
    rerender(viewOf(creatureOf({ formNumber: 2, displayFormNumber: 2 })))
    expect(steadyLayer()).toHaveAttribute('data-layer-key', 'haze:0')
    expect(isEmerging()).toBe(true)
  })
})

describe('CreatureView: no Emergence replay', () => {
  it('none after a Transformation completes (the entering layer keeps its key)', () => {
    const { rerender } = renderEmerging(creatureOf({ formNumber: 4, displayFormNumber: 4 }))
    advance(EMERGENCE_MS)
    rerender(viewOf(creatureOf({ animationState: 'hurt', hurtTier: 'heavy', formNumber: 4, pendingFormNumber: 2, displayFormNumber: 4 })))
    rerender(viewOf(creatureOf({ animationState: 'transformation', hurtTier: 'heavy', formNumber: 4, pendingFormNumber: 2, displayFormNumber: 4 })))
    const entering = screen.getAllByTestId('creature-layer').find((l) => l.dataset.layerRole === 'in')
    expect(entering).toHaveAttribute('data-layer-key', 'haze:0')
    expect(fog()).toBeNull()
    rerender(viewOf(creatureOf({ formNumber: 2, displayFormNumber: 2 })))
    expect(steadyLayer()).toHaveAttribute('data-layer-key', 'haze:0')
    expect(isEmerging()).toBe(false)
    expect(fog()).toBeNull()
  })

  it('none on a same-key rerender (power or aura change)', () => {
    const { rerender } = renderEmerging()
    advance(EMERGENCE_MS)
    const calmer = composeVisualState(40, 30)
    rerender(viewOf(creatureOf(), { aura: calmer.frank, power: calmer.frankPowerLevel }))
    expect(isEmerging()).toBe(false)
    expect(fog()).toBeNull()
  })

  it('none on a reduced-motion change, and reduced motion renders no fog and no rise', () => {
    const { rerender } = renderEmerging(creatureOf(), { reduceMotion: true })
    expect(isEmerging()).toBe(false)
    expect(fog()).toBeNull()
    expect(JSON.parse(steadyLayer().dataset.animate)).toEqual({ opacity: 1, y: '0%' })
    expect(Number(steadyLayer().dataset.transitionSec)).toBeLessThanOrEqual(REDUCED_MOTION_TRANSITION_MS / 1000)
    expect(screen.getByTestId('creature-text-alternative')).toHaveTextContent(/Wraith, form 3 of 5/)

    rerender(viewOf(creatureOf(), { reduceMotion: false }))
    expect(isEmerging()).toBe(false)
    expect(fog()).toBeNull()
  })

  it('a hurt state cuts the Emergence (zero-duration settle) and it does not replay when idle returns', () => {
    const { rerender } = renderEmerging()
    advance(EMERGENCE_MS / 4)
    expect(isEmerging()).toBe(true)
    rerender(viewOf(creatureOf({ animationState: 'hurt', hurtTier: 'light', phaseToken: 2 })))
    expect(isEmerging()).toBe(false)
    expect(fog()).toBeNull()
    expect(JSON.parse(steadyLayer().dataset.animate)).toEqual({ opacity: 1, y: '0%' })
    expect(steadyLayer().dataset.transitionSec).toBe('0')
    expect(screen.getByTestId('creature-motion-layer')).toHaveAttribute('data-motion-variant', 'hurt')
    rerender(viewOf(creatureOf({ phaseToken: 2 })))
    expect(isEmerging()).toBe(false)
    advance(EMERGENCE_MS * 2)
    expect(isEmerging()).toBe(false)
    expect(fog()).toBeNull()
  })

  // Property 43 (deterministic sweep, no randomness): over every sequence of three events after a steady
  // layer mounts, `emerging` is true only while the key is new, the state is idle and motion is allowed, and
  // once a key has left idle (or completed) it never emerges again.
  const EVENTS = ['idle', 'hurt', 'attack', 'complete', 'epoch', 'form']
  // One test per first event keeps each sweep small.
  it.each(EVENTS)('Property 43: emergence is mount-derived and a cut never replays (sequences starting with %s)', (first) => {
    const sequences = EVENTS.flatMap((b) => EVENTS.map((c) => [first, b, c]))
    for (const seq of sequences) {
      let epoch = 0
      let form = 3
      let state = 'idle'
      const settled = new Set()
      const props = () => [creatureOf({ animationState: state, formNumber: form, displayFormNumber: form }), { sceneEpoch: epoch }]
      const { rerender, unmount } = renderEmerging(...props())
      expect(isEmerging()).toBe(true)
      let prevKey = steadyLayer().dataset.layerKey
      for (const event of seq) {
        if (event === 'complete') {
          advance(EMERGENCE_MS)
          settled.add(steadyLayer().dataset.layerKey)
        } else if (event === 'epoch') (epoch += 1), (state = 'idle')
        else if (event === 'form') (form = form === 3 ? 2 : 3), (state = 'idle')
        else state = event
        rerender(viewOf(...props()))
        const key = steadyLayer().dataset.layerKey
        if (key !== prevKey) settled.delete(key) // a key change mounts a new steady layer
        prevKey = key
        if (state !== 'idle') settled.add(key)
        const label = `${seq.join(',')} at ${event}`
        expect(isEmerging(), label).toBe(!settled.has(key))
        expect(Boolean(fog()), label).toBe(isEmerging())
      }
      unmount()
    }
  })
})

describe('Emergence never changes the creature state machine or its timers', () => {
  // Harness: the real hook drives the view (or no view). Starts dormant, a reading arrives (rebase), and a
  // Deploy resolves during the Emergence.
  function runScript(withView) {
    const latest = { current: null }
    function Harness() {
      const creature = useCreatureAnimation(null, 1, false)
      latest.current = creature
      return withView ? viewOf(creature) : null
    }
    const { unmount } = render(<Harness />)
    const trace = []
    const record = () => {
      const c = latest.current
      trace.push(`${c.animationState}:${c.formNumber}:${c.pendingFormNumber}:${c.hurtTier}:${c.phaseToken}`)
    }
    act(() => latest.current.rebase(4))
    record()
    if (withView) expect(isEmerging()).toBe(true)
    act(() => vi.advanceTimersByTime(200))
    record()
    act(() => latest.current.deployResolved(2, 40, false))
    for (let t = 0; t < 8000; t += 50) {
      act(() => vi.advanceTimersByTime(50))
      record()
    }
    unmount()
    return trace
  }

  it('the reducer state sequence and the hook timer schedule are identical with and without the Emergence', () => {
    const without = runScript(false)
    const withView = runScript(true)
    expect(withView).toEqual(without)
    expect(new Set(without).size).toBeGreaterThan(2) // the script really reached hurt and later phases
  })
})
