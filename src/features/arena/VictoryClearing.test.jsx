// Task 9.7: victory retreat, fog clear and VictoryGlow (Requirements 44.1 to 44.9, 45.1, 45.3, 45.5, 45.7).
// framer-motion is replaced by a mock that renders plain elements and exposes initial, animate, exit and
// transition as JSON data attributes (animations complete instantly, so timing is read from the props).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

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
        'data-style': JSON.stringify(props.style ?? null),
      })
    })
  const motion = new Proxy({}, { get: (_t, tag) => cache.get(tag) ?? (cache.set(tag, make(tag)), cache.get(tag)) })
  return { ...actual, motion, AnimatePresence: ({ children }) => React.createElement(React.Fragment, null, children) }
})

import CreatureView from './CreatureView.jsx'
import CityScene from './CityScene.jsx'
import VictoryGlow, { VICTORY_GLOW_AMBER, VICTORY_GLOW_GOLD } from './VictoryGlow.jsx'
import { composeVisualState } from '../../visuals/composeVisualState.js'
import { CREATURE_SMOKE_MAX, PHASE_DURATIONS_MS, REDUCED_MOTION_TRANSITION_MS, STATE_TRANSITION_MS } from '../../visuals/constants.js'
import { clampAuraSmoke } from '../../visuals/livingScene.js'
import {
  FOG_CLEAR_MS,
  RETREAT_DELAY_MS,
  RETREAT_MS,
  RETREAT_PUFF_COUNT,
  RETREAT_REDUCED_OPACITY,
  RETREAT_SCALE_END,
  RETREAT_SINK_FRACTION,
  VICTORY_GLOW_PEAK_OPACITY,
  VICTORY_GLOW_RAMP_MS,
  VICTORY_GLOW_REDUCED_OPACITY,
} from '../../visuals/livingSceneConstants.js'

afterEach(cleanup)

const visual = composeVisualState(100, 0)
const creatureOf = (over = {}) => ({
  animationState: 'idle',
  formNumber: 3,
  pendingFormNumber: null,
  hurtTier: 'medium',
  phaseToken: 1,
  displayFormNumber: 3,
  ...over,
})
const defeat = creatureOf({ animationState: 'defeat', formNumber: 3, pendingFormNumber: 1, displayFormNumber: 1 })
const view = (creature, props = {}) => (
  <CreatureView creature={creature} aura={visual.frank} power={20} effectiveThreat={visual.effectiveThreat} {...props} />
)
const json = (el, attr) => JSON.parse(el.getAttribute(attr))
const retreatWrapper = () => screen.getAllByTestId('creature-retreat')[0]
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255)
const luminance = (c) => {
  const [r, g, b] = hex(c).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

describe('retreat values', () => {
  it('delay equals the defeat duration', () => {
    expect(RETREAT_DELAY_MS).toBe(PHASE_DURATIONS_MS.defeat.none)
  })

  it('sinks, shrinks and fades after the defeat duration over RETREAT_MS', () => {
    render(view(defeat))
    const el = retreatWrapper()
    expect(json(el, 'data-animate')).toEqual({ opacity: 0, y: `${RETREAT_SINK_FRACTION * 100}%`, scale: RETREAT_SCALE_END })
    const t = json(el, 'data-transition')
    expect(t.duration).toBe(RETREAT_MS / 1000)
    expect(t.delay).toBe(PHASE_DURATIONS_MS.defeat.none / 1000)
    expect(json(el, 'data-style').transformOrigin).toBe('50% 100%')
  })

  it('sets data-retreating only in defeat and keeps rest-pose attributes and test ids', () => {
    const { rerender } = render(view(creatureOf()))
    expect(screen.getByTestId('creature-view').dataset.retreating).toBe('false')
    expect(json(retreatWrapper(), 'data-animate')).toEqual({ opacity: 1, y: '0%', scale: 1 })
    rerender(view(defeat, { defeated: true, victoryMessage: 'Victory' }))
    const root = screen.getByTestId('creature-view')
    expect(root.dataset.retreating).toBe('true')
    expect(retreatWrapper().dataset.retreating).toBe('true')
    expect(root.dataset.animationState).toBe('defeat')
    expect(root.dataset.formNumber).toBe('1')
    expect(screen.getByTestId('creature-renderer-1')).toBeTruthy()
    expect(screen.getByTestId('creature-form-label')).toBeTruthy()
    expect(screen.getByTestId('creature-text-alternative').textContent).not.toBe('')
    expect(screen.getByTestId('victory-message').textContent).toBe('Victory')
    expect(root.querySelector('[data-rest-pose]')).toBeTruthy()
  })

  it('leaving defeat (Reset) returns a normal emerging creature with no retreat or puff', () => {
    const { rerender } = render(view(defeat))
    expect(screen.getAllByTestId('scene-retreat-puff-element')).toHaveLength(RETREAT_PUFF_COUNT)
    rerender(view(creatureOf({ formNumber: 5, displayFormNumber: 5 }), { sceneEpoch: 1 }))
    expect(screen.getByTestId('creature-view').dataset.retreating).toBe('false')
    expect(screen.queryAllByTestId('scene-retreat-puff-element')).toHaveLength(0)
    expect(json(retreatWrapper(), 'data-animate')).toEqual({ opacity: 1, y: '0%', scale: 1 })
    expect(screen.getAllByTestId('creature-layer').some((l) => l.dataset.emerging === 'true')).toBe(true)
  })
})

describe('retreat puff', () => {
  it('renders RETREAT_PUFF_COUNT dark elements after the defeat delay within the smoke budget', () => {
    render(view(defeat))
    const puff = screen.getByTestId('scene-retreat-puff')
    expect(puff.dataset.puffKind).toBe('retreat')
    expect(puff.getAttribute('aria-hidden')).toBe('true')
    const els = screen.getAllByTestId('scene-retreat-puff-element')
    expect(els).toHaveLength(RETREAT_PUFF_COUNT)
    expect(RETREAT_PUFF_COUNT).toBeLessThanOrEqual(4)
    for (const el of els) {
      expect(luminance(el.getAttribute('fill'))).toBeLessThanOrEqual(0.1)
      const t = json(el, 'data-transition')
      expect(t.delay).toBe(RETREAT_DELAY_MS / 1000)
      expect(t.duration).toBe(RETREAT_MS / 1000)
    }
    expect(clampAuraSmoke(CREATURE_SMOKE_MAX, RETREAT_PUFF_COUNT) + RETREAT_PUFF_COUNT).toBeLessThanOrEqual(CREATURE_SMOKE_MAX)
  })

  it('is not rendered before defeat', () => {
    render(view(creatureOf()))
    expect(screen.queryByTestId('scene-retreat-puff')).toBeNull()
  })
})

describe('reduced motion', () => {
  it('shows a dimmed rest pose with a fade of at most REDUCED_MOTION_TRANSITION_MS and no puff', () => {
    render(view(defeat, { reduceMotion: true }))
    const el = retreatWrapper()
    expect(json(el, 'data-animate')).toEqual({ opacity: RETREAT_REDUCED_OPACITY, y: '0%', scale: 1 })
    const t = json(el, 'data-transition')
    expect(t.duration * 1000).toBeLessThanOrEqual(REDUCED_MOTION_TRANSITION_MS)
    expect(t.delay ?? 0).toBe(0)
    expect(screen.queryByTestId('scene-retreat-puff')).toBeNull()
    expect(screen.getByTestId('creature-view').dataset.animationState).toBe('defeat')
  })

  it('glow is a steady tint with a short fade', () => {
    render(<VictoryGlow active reduceMotion />)
    const el = screen.getByTestId('victory-glow')
    expect(json(el, 'data-animate').opacity).toBe(VICTORY_GLOW_REDUCED_OPACITY)
    expect(json(el, 'data-transition').duration * 1000).toBeLessThanOrEqual(REDUCED_MOTION_TRANSITION_MS)
  })
})

describe('fog clear and glow in the city scene', () => {
  const city = visual.city
  const scene = (sceneVictory, animateLoops = true) => (
    <CityScene city={city} transitionSec={0.7} animateLoops={animateLoops} sceneVictory={sceneVictory} />
  )

  it('clears the banks only in victory and restores them after Reset', () => {
    const { rerender } = render(scene(false))
    const banks = () => screen.getAllByTestId(/^fog-bank-(?!drift)/).filter((b) => b.dataset.opacity !== undefined)
    expect(screen.getByTestId('city-haze').dataset.fogCleared).toBe('false')
    expect(json(banks()[0], 'data-animate').opacity).toBeGreaterThan(0)
    rerender(scene(true))
    expect(screen.getByTestId('city-haze').dataset.fogCleared).toBe('true')
    for (const b of banks()) {
      expect(json(b, 'data-animate').opacity).toBe(0)
      expect(json(b, 'data-transition').duration).toBe(FOG_CLEAR_MS / 1000)
    }
    rerender(scene(false))
    expect(json(banks()[0], 'data-animate').opacity).toBeGreaterThan(0)
    expect(screen.queryByTestId('victory-glow')).toBeNull()
  })

  it('renders the glow only in victory, ramping slowly to a low steady opacity with no loop', () => {
    const { rerender } = render(scene(false))
    expect(screen.queryByTestId('victory-glow')).toBeNull()
    rerender(scene(true))
    const glow = screen.getByTestId('victory-glow')
    expect(json(glow, 'data-initial').opacity).toBe(0)
    expect(json(glow, 'data-animate')).toEqual({ opacity: VICTORY_GLOW_PEAK_OPACITY })
    const t = json(glow, 'data-transition')
    expect(t.duration * 1000).toBeGreaterThanOrEqual(1500)
    expect(t.duration * 1000).toBe(VICTORY_GLOW_RAMP_MS)
    expect(t.repeat).toBeUndefined()
    expect(json(glow, 'data-animate').opacity).toBeLessThanOrEqual(0.2)
    expect(json(glow, 'data-exit').transition.duration * 1000).toBe(STATE_TRANSITION_MS)
    rerender(scene(false))
    expect(screen.queryByTestId('victory-glow')).toBeNull()
  })

  it('glow is decorative and warm (amber to gold, hue 30 to 60, bright enough to read as warm)', () => {
    render(scene(true))
    const glow = screen.getByTestId('victory-glow')
    expect(glow.getAttribute('aria-hidden')).toBe('true')
    expect(glow.className).toContain('pointer-events-none')
    expect(glow.textContent).toBe('')
    expect(glow.querySelector('[tabindex],button,a,input')).toBeNull()
    const style = json(glow, 'data-style')
    expect(style.backgroundImage).toContain('to top')
    expect(style.backgroundImage.indexOf(VICTORY_GLOW_AMBER)).toBeLessThan(style.backgroundImage.indexOf(VICTORY_GLOW_GOLD))
    for (const c of [VICTORY_GLOW_AMBER, VICTORY_GLOW_GOLD]) {
      const [r, g, b] = hex(c)
      const max = Math.max(r, g, b)
      const d = max - Math.min(r, g, b)
      const hue = (60 * (((g - b) / d) % 6) + 360) % 360
      expect(r).toBe(max)
      expect(hue).toBeGreaterThanOrEqual(30)
      expect(hue).toBeLessThanOrEqual(60)
      expect(b).toBeLessThan(0.5)
    }
  })

  it('lights keep following lightLevel while the victory scene is shown', () => {
    render(scene(true))
    expect(screen.getByTestId('city-scene').dataset.lightLevel).toBe(city.lightLevel.toFixed(2))
  })
})
