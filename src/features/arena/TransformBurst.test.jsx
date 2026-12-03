// Task 9.6: TransformBurst and the out and in alignment (Requirements 43.1 to 43.10, 45.5, 45.7, 45.10).
// framer-motion is replaced by a mock that renders plain elements and exposes the initial, animate, exit
// and transition props as JSON data attributes, so the timing values can be read back.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { render, screen } from '@testing-library/react'

vi.mock('framer-motion', async (importOriginal) => {
  const React = await import('react')
  const actual = await importOriginal()
  const MOTION_ONLY = ['initial', 'animate', 'exit', 'transition', 'variants', 'onAnimationComplete', 'style']
  const cache = new Map()
  const make = (tag) =>
    React.forwardRef(function MockMotion(props, ref) {
      const rest = Object.fromEntries(Object.entries(props).filter(([k]) => !MOTION_ONLY.includes(k)))
      return React.createElement(tag, {
        ...rest,
        ref,
        'data-initial': JSON.stringify(props.initial ?? null),
        'data-animate': JSON.stringify(props.animate ?? null),
        'data-exit': JSON.stringify(props.exit ?? null),
        'data-transition': JSON.stringify(props.transition ?? null),
      })
    })
  const motion = new Proxy({}, { get: (_t, tag) => cache.get(tag) ?? (cache.set(tag, make(tag)), cache.get(tag)) })
  return { ...actual, motion, AnimatePresence: ({ children }) => React.createElement(React.Fragment, null, children) }
})

import CreatureView from './CreatureView.jsx'
import { composeVisualState } from '../../visuals/composeVisualState.js'
import {
  CREATURE_SMOKE_MAX,
  PHASE_DURATIONS_MS,
  REDUCED_MOTION_TRANSITION_MS,
  STATE_TRANSITION_MS,
  TRANSFORM_LEAVE_FRACTION,
  BATTLE_SEQUENCE_MAX_MS,
} from '../../visuals/constants.js'
import { BURST_COVER_OPACITY_MIN, BURST_MAX_OPACITY, BURST_PUFF_COUNT, BURST_RING_COUNT } from '../../visuals/livingSceneConstants.js'

const visual = composeVisualState(100, 0)
const creatureOf = (over = {}) => ({
  animationState: 'idle',
  formNumber: 4,
  pendingFormNumber: null,
  hurtTier: 'medium',
  phaseToken: 1,
  displayFormNumber: 4,
  ...over,
})
const transforming = (over = {}) => creatureOf({ animationState: 'transformation', pendingFormNumber: 2, ...over })
const viewOf = (creature, props = {}) => (
  <CreatureView creature={creature} aura={visual.frank} power={50} effectiveThreat={visual.effectiveThreat} {...props} />
)
const bursts = () => screen.queryAllByTestId('transform-burst')
const puffs = () => screen.queryAllByTestId('transform-burst-puff')
const rings = () => screen.queryAllByTestId('transform-burst-ring')
const json = (el, attr) => JSON.parse(el.getAttribute(attr))
const layer = (role) => screen.getAllByTestId('creature-layer').find((l) => l.dataset.layerRole === role)
const PHASE_MS = PHASE_DURATIONS_MS.transformation.medium

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('TransformBurst lifecycle', () => {
  it('mounts once per transformation phase and unmounts at the phase end', () => {
    const { rerender } = render(viewOf(creatureOf()))
    expect(bursts()).toHaveLength(0)
    rerender(viewOf(transforming()))
    expect(bursts()).toHaveLength(1)
    rerender(viewOf(transforming()))
    expect(bursts()).toHaveLength(1)
    rerender(viewOf(creatureOf({ formNumber: 2, displayFormNumber: 2 })))
    expect(bursts()).toHaveLength(0)
  })

  it('is removed at once on interruption by a new hurt, and a later phase mounts a fresh burst', () => {
    const { rerender } = render(viewOf(creatureOf()))
    rerender(viewOf(transforming()))
    const first = bursts()[0]
    rerender(viewOf(creatureOf({ animationState: 'hurt', phaseToken: 2 })))
    expect(bursts()).toHaveLength(0)
    rerender(viewOf(transforming({ phaseToken: 3 })))
    expect(bursts()).toHaveLength(1)
    expect(bursts()[0]).not.toBe(first)
  })

  it('a multi-threshold jump (form 4 to 1) shows one burst, two layers and no intermediate form', () => {
    const { rerender } = render(viewOf(creatureOf()))
    rerender(viewOf(transforming({ pendingFormNumber: 1 })))
    expect(bursts()).toHaveLength(1)
    expect(screen.getAllByTestId('creature-layer')).toHaveLength(2)
    expect(screen.queryByTestId('creature-renderer-3')).toBeNull()
    expect(screen.queryByTestId('creature-renderer-2')).toBeNull()
  })

  it('shares one Roam_Layer element with both creature layers', () => {
    const { rerender } = render(viewOf(creatureOf()))
    rerender(viewOf(transforming()))
    const burst = bursts()[0]
    expect(layer('out').parentElement).toBe(burst.parentElement)
    expect(layer('in').parentElement).toBe(burst.parentElement)
  })

  it('renders no burst under reduced motion', () => {
    const { rerender } = render(viewOf(creatureOf(), { reduceMotion: true }))
    rerender(viewOf(transforming(), { reduceMotion: true }))
    expect(bursts()).toHaveLength(0)
    expect(screen.getAllByTestId('creature-layer')).toHaveLength(2)
  })
})

describe('TransformBurst content', () => {
  it('uses no timer or randomness', () => {
    const text = fs.readFileSync(path.join(__dirname, 'TransformBurst.jsx'), 'utf8')
    expect(text).not.toMatch(/setTimeout|setInterval|Math\.random|Date\.now/)
  })

  const mounted = () => {
    const utils = render(viewOf(creatureOf()))
    utils.rerender(viewOf(transforming()))
    return utils
  }

  it('has the budgeted ring and puff counts, is decorative and holds no text', () => {
    mounted()
    expect(rings()).toHaveLength(BURST_RING_COUNT)
    expect(puffs()).toHaveLength(BURST_PUFF_COUNT)
    const burst = bursts()[0]
    expect(burst).toHaveAttribute('aria-hidden', 'true')
    expect(burst.getAttribute('class')).toContain('pointer-events-none')
    expect(burst.textContent).toBe('')
    expect(burst.querySelector('[tabindex], [aria-live], [role]')).toBeNull()
  })

  it('covers by the leave point, peaks at most BURST_MAX_OPACITY and ends with the phase', () => {
    mounted()
    for (const puff of puffs()) {
      const { opacity } = json(puff, 'data-animate')
      const { times, duration } = json(puff, 'data-transition')
      expect(duration * 1000).toBe(PHASE_MS)
      expect(times).toHaveLength(opacity.length)
      expect(Math.max(...opacity)).toBeLessThanOrEqual(BURST_MAX_OPACITY)
      const atLeave = opacity[times.indexOf(TRANSFORM_LEAVE_FRACTION)]
      expect(atLeave).toBeGreaterThanOrEqual(BURST_COVER_OPACITY_MIN)
      expect(opacity[0]).toBe(0)
      expect(opacity[opacity.length - 1]).toBe(0)
      expect(times[times.length - 1]).toBe(1)
    }
    const ring = json(rings()[0], 'data-animate')
    expect(json(rings()[0], 'data-initial').opacity).toBeLessThanOrEqual(BURST_MAX_OPACITY)
    expect(ring.opacity).toBe(0)
  })

  it('uses dark colours only (no bright fill or stroke)', () => {
    mounted()
    const luminance = (hex) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
      return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
    }
    for (const puff of puffs()) expect(luminance(puff.getAttribute('fill'))).toBeLessThan(0.2)
    expect(rings()[0].getAttribute('fill')).toBe('none')
    expect(luminance(rings()[0].getAttribute('stroke'))).toBeLessThan(0.2)
  })

  it('counts burst elements in the smoke budget', () => {
    const aura = { ...visual.frank, smokeCount: CREATURE_SMOKE_MAX }
    const { rerender } = render(viewOf(creatureOf(), { aura }))
    const smokeOf = (n) => Number(screen.getByTestId(`creature-renderer-${n}`).querySelector('svg').getAttribute('data-particle-count'))
    expect(smokeOf(4)).toBe(CREATURE_SMOKE_MAX)
    rerender(viewOf(transforming(), { aura }))
    expect(smokeOf(4) + rings().length + puffs().length).toBeLessThanOrEqual(CREATURE_SMOKE_MAX)
  })
})

describe('out and in layer alignment', () => {
  it('leaving layer dissolves over the leave fraction and is removed at once on exit', () => {
    const { rerender } = render(viewOf(creatureOf()))
    rerender(viewOf(transforming()))
    const out = layer('out')
    expect(json(out, 'data-animate').opacity).toBe(0)
    expect(json(out, 'data-transition').duration * 1000).toBeCloseTo(PHASE_MS * TRANSFORM_LEAVE_FRACTION)
    expect(json(out, 'data-exit').transition.duration).toBe(0)
  })

  it('entering layer starts at opacity 0, emerges after the leave fraction and is full by the phase end', () => {
    const { rerender } = render(viewOf(creatureOf()))
    rerender(viewOf(transforming()))
    const entering = layer('in')
    expect(json(entering, 'data-initial').opacity).toBe(0)
    expect(json(entering, 'data-animate').opacity).toBe(1)
    const t = json(entering, 'data-transition')
    expect(t.delay * 1000).toBeCloseTo(TRANSFORM_LEAVE_FRACTION * PHASE_MS)
    expect((t.delay + t.duration) * 1000).toBeCloseTo(PHASE_MS)
    // The motion layers keep their transformOut / transformIn variants.
    expect(entering.querySelector('[data-testid="creature-motion-layer"]')).toHaveAttribute('data-motion-variant', 'transformIn')
    expect(layer('out').querySelector('[data-testid="creature-motion-layer"]')).toHaveAttribute('data-motion-variant', 'transformOut')
  })

  it('reduced motion fades both layers within REDUCED_MOTION_TRANSITION_MS with no delay', () => {
    const { rerender } = render(viewOf(creatureOf(), { reduceMotion: true }))
    rerender(viewOf(transforming(), { reduceMotion: true }))
    for (const role of ['out', 'in']) {
      const t = json(layer(role), 'data-transition')
      expect(t.duration * 1000).toBeLessThanOrEqual(REDUCED_MOTION_TRANSITION_MS)
      expect(t.delay ?? 0).toBe(0)
    }
  })

  it('keeps the 700 ms phase, the leave fraction and the sequence bound unchanged', () => {
    expect(PHASE_DURATIONS_MS.transformation).toEqual({ none: 700, light: 700, medium: 700, heavy: 700 })
    expect(STATE_TRANSITION_MS).toBe(700)
    expect(TRANSFORM_LEAVE_FRACTION).toBe(0.4)
    expect(BATTLE_SEQUENCE_MAX_MS).toBe(3500)
  })
})
