// Task 9.8: Living_Scene safety pass (Requirements 36.7 to 36.9, 39.8, 40.11, 41.6, 42.8, 43.9, 44.7,
// 45.1 to 45.13; Properties 40 to 49). Reduced-motion sweep, matchMedia change, decorative and live-region
// sweeps, determinism, budgets and the desktop Stage sizes.
// framer-motion is replaced by a mock that renders plain elements and exposes initial, animate, exit,
// transition, variants and style as JSON data attributes, so every duration can be read back. The real
// `animate`, `useMotionValue` and `useTransform` stay (the Roam_Layer drives its motion values with them).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { act, cleanup, render, renderHook, screen } from '@testing-library/react'

const hoisted = vi.hoisted(() => ({ reduce: false }))

vi.mock('framer-motion', async (importOriginal) => {
  const React = await import('react')
  const actual = await importOriginal()
  const MOTION_ONLY = ['initial', 'animate', 'exit', 'transition', 'variants', 'onAnimationComplete', 'style']
  // Motion values (and anything with a get function) are read, so JSON.stringify never meets a cycle.
  const replacer = (_k, v) => (v && typeof v === 'object' && typeof v.get === 'function' ? v.get() : v)
  const json = (v) => JSON.stringify(v ?? null, replacer)
  const cache = new Map()
  const make = (tag) =>
    React.forwardRef(function MockMotion(props, ref) {
      const rest = Object.fromEntries(Object.entries(props).filter(([k]) => !MOTION_ONLY.includes(k)))
      return React.createElement(tag, {
        ...rest,
        ref,
        'data-initial': json(props.initial),
        'data-animate': typeof props.animate === 'string' ? JSON.stringify(props.animate) : json(props.animate),
        'data-exit': json(props.exit),
        'data-transition': json(props.transition),
        'data-variants': json(props.variants),
        'data-style': json(props.style),
      })
    })
  const motion = new Proxy({}, { get: (_t, tag) => cache.get(tag) ?? (cache.set(tag, make(tag)), cache.get(tag)) })
  return {
    ...actual,
    motion,
    AnimatePresence: ({ children }) => React.createElement(React.Fragment, null, children),
    useAnimationControls: () => ({ start: () => Promise.resolve(), stop: () => {}, set: () => {} }),
    useReducedMotion: () => hoisted.reduce,
  }
})

import App from '../../App.jsx'
import BattleArena from './BattleArena.jsx'
import CityScene from './CityScene.jsx'
import CreatureView from './CreatureView.jsx'
import { composeVisualState } from '../../visuals/composeVisualState.js'
import { CREATURE_FORMS } from '../../data/creatureForms.js'
import { INTERVENTIONS } from '../../data/interventions.js'
import { CREATURE_MOTION_PROFILES } from '../../visuals/creatureMotionProfiles.js'
import { clampAuraSmoke, getRoamOffsetPx, getRoamPose, resolveRoamAmplitudes } from '../../visuals/livingScene.js'
import {
  CREATURE_SMOKE_MAX,
  REDUCED_MOTION_TRANSITION_MS,
  TOTAL_PARTICLE_MAX,
  RESPONSE_EFFECT_PARTICLE_MAX,
} from '../../visuals/constants.js'
import {
  BURST_PUFF_COUNT,
  BURST_RING_COUNT,
  DEPLOY_PUFF_ELEMENT_COUNT,
  FOG_BANK_COUNT_MAX,
  LIVING_SCENE_LAYER_MAX,
  RETREAT_PUFF_COUNT,
  RETREAT_REDUCED_OPACITY,
  ROAM_CORE_FRACTION,
  ROAM_IDLE_MARGIN_FRACTION,
  ROAM_LABEL_RESERVE_PX,
  ROAM_STAGE_MARGIN_PX,
  VICTORY_GLOW_PEAK_OPACITY,
  VICTORY_GLOW_RAMP_MS,
  VICTORY_GLOW_REDUCED_OPACITY,
} from '../../visuals/livingSceneConstants.js'
import { REDUCED_MOTION_QUERY } from '../../hooks/useReducedMotionPreference.js'
import omFixture from '../../providers/__fixtures__/openMeteo.pune.json'
import { demoProvider } from '../../providers/demo/demoProvider.js'
import { openMeteoProvider } from '../../providers/openMeteo/client.js'
import { LOCATION_STORAGE_KEY } from '../../utils/locationStorage.js'

const STAGE_H = 448
const DESKTOP_STAGES = [
  { label: '1440 by 900', width: 1392, height: STAGE_H },
  { label: '1280 by 800', width: 1232, height: STAGE_H },
  { label: '1024 by 768', width: 976, height: STAGE_H },
  // Widths measured in the real app (the page column caps the Stage at 1056 px at 1440 and 1280, 928 px at 1024).
  { label: '1440 and 1280 measured', width: 1056, height: STAGE_H },
  { label: '1024 measured', width: 928, height: STAGE_H },
]

beforeEach(() => {
  hoisted.reduce = false
  // jsdom has no layout: report the 1440 by 900 Stage to the Roam_Layer.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(cb) {
        this.cb = cb
      }
      observe() {
        this.cb([{ contentRect: { width: 1392, height: STAGE_H } }])
      }
      disconnect() {}
    },
  )
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

// ---- helpers -------------------------------------------------------------------------------------------------

const visual = composeVisualState(100, 0)
const creatureOf = (animationState, formNumber, over = {}) => ({
  animationState,
  formNumber,
  pendingFormNumber: animationState === 'transformation' ? formNumber - 1 : animationState === 'defeat' ? 1 : null,
  hurtTier: 'medium',
  phaseToken: 1,
  displayFormNumber: animationState === 'defeat' ? 1 : formNumber,
  ...over,
})
const arena = (creature, props = {}) => (
  <BattleArena
    visualState={visual}
    severityLevel={creature.animationState === 'defeat' ? 'Minimal' : 'Severe'}
    creature={creature}
    initialThreat={{ dataType: 'modelled', isBestCategory: false }}
    {...props}
  />
)
const ids = (testId) => screen.queryAllByTestId(testId)
const attr = (el, name) => JSON.parse(el.getAttribute(name))

/** Every `duration`, `delay` and `repeat` found anywhere inside a parsed motion prop. */
function timingsIn(value, out = { durations: [], delays: [], repeats: [] }) {
  if (Array.isArray(value)) value.forEach((v) => timingsIn(v, out))
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if (k === 'duration' && typeof v === 'number') out.durations.push(v)
      else if (k === 'delay' && typeof v === 'number') out.delays.push(v)
      else if (k === 'repeat') out.repeats.push(v)
      else timingsIn(v, out)
    }
  }
  return out
}

const LIVING_TEST_IDS = ['creature-layer', 'creature-retreat', 'creature-motion-layer', 'victory-glow']
function motionElements(container) {
  const byId = LIVING_TEST_IDS.flatMap((id) => [...container.querySelectorAll(`[data-testid="${id}"]`)])
  const fog = [...container.querySelectorAll('[data-testid^="fog-bank-"]')]
  return [...byId, ...fog]
}

// ---- 1. Reduced-motion sweep (Property 47, reduced-motion part) ------------------------------------------------

describe('reduced motion: every Living_Scene effect over all five forms', () => {
  const ALL = CREATURE_FORMS.map((f) => f.formNumber)

  function assertStatic(container, { state, formNumber }) {
    const view = screen.getByTestId('creature-view')
    // Form and state still change.
    expect(view.dataset.animationState).toBe(state)
    expect(view.dataset.formNumber).toBe(String(formNumber))
    // No loop class, no roam, no drift, no puff, no burst, no emergence fog, no pulse.
    expect(container.querySelector('.creature-loop')).toBeNull()
    for (const layer of ids('creature-motion-layer')) expect(layer.dataset.looping).toBe('false')
    expect(screen.getByTestId('creature-roam-layer').dataset.roamMode).toBe('off')
    for (const id of ['creature-emergence-fog', 'scene-smoke-puff', 'scene-retreat-puff', 'transform-burst', 'fog-pulse-veil', 'lightning-glow']) {
      expect(ids(id), id).toHaveLength(0)
    }
    expect(container.querySelector('[data-testid^="fog-bank-drift-"]')).toBeNull()
    // Every duration is at most REDUCED_MOTION_TRANSITION_MS, no delay, no repeat.
    for (const el of motionElements(container)) {
      for (const name of ['data-transition', 'data-exit', 'data-variants', 'data-animate']) {
        const t = timingsIn(attr(el, name))
        for (const d of t.durations) expect(d * 1000, `${el.dataset.testid} ${name}`).toBeLessThanOrEqual(REDUCED_MOTION_TRANSITION_MS)
        for (const d of t.delays) expect(d, `${el.dataset.testid} ${name} delay`).toBe(0)
        expect(t.repeats, `${el.dataset.testid} ${name} repeat`).toEqual([])
      }
    }
    // The roam wrapper carries no transform at all.
    expect(attr(screen.getByTestId('creature-roam-layer'), 'data-style')).toBeNull()
  }

  it.each(ALL)('form %i: idle, hurt, transformation, idle again and defeat are all static', (n) => {
    hoisted.reduce = true
    const { container, rerender } = render(arena(creatureOf('idle', n)))
    assertStatic(container, { state: 'idle', formNumber: n })

    rerender(arena(creatureOf('hurt', n, { phaseToken: 2 })))
    assertStatic(container, { state: 'hurt', formNumber: n })

    if (n > 1) {
      rerender(arena(creatureOf('transformation', n, { phaseToken: 2 })))
      assertStatic(container, { state: 'transformation', formNumber: n })
      rerender(arena(creatureOf('idle', n - 1, { phaseToken: 2 })))
      assertStatic(container, { state: 'idle', formNumber: n - 1 })
    }

    rerender(arena(creatureOf('defeat', n, { phaseToken: 3 })))
    assertStatic(container, { state: 'defeat', formNumber: 1 })
    // Static end state: dimmed rest pose, cleared banks, steady tint.
    expect(attr(ids('creature-retreat')[0], 'data-animate')).toEqual({ opacity: RETREAT_REDUCED_OPACITY, y: '0%', scale: 1 })
    expect(attr(screen.getByTestId('victory-glow'), 'data-animate').opacity).toBe(VICTORY_GLOW_REDUCED_OPACITY)
    for (const bank of container.querySelectorAll('[data-testid^="fog-bank-"][data-opacity]')) {
      expect(attr(bank, 'data-animate').opacity).toBe(0)
    }
    expect(screen.getByTestId('creature-view').dataset.retreating).toBe('true')
  })

  it('reduced motion also renders no emergence when a creature first appears (dormant to form)', () => {
    hoisted.reduce = true
    const { container, rerender } = render(arena({ animationState: 'dormant', formNumber: 1, pendingFormNumber: null, hurtTier: 'none', phaseToken: 0, displayFormNumber: null }))
    rerender(arena(creatureOf('idle', 3, { hurtTier: 'none', phaseToken: 0 })))
    assertStatic(container, { state: 'idle', formNumber: 3 })
    for (const layer of ids('creature-layer')) expect(layer.dataset.emerging).toBe('false')
  })

  it('the same sweep with motion allowed shows the effects (so the static results above are not vacuous)', () => {
    const { container, rerender } = render(arena(creatureOf('idle', 4)))
    expect(screen.getByTestId('creature-roam-layer').dataset.roamMode).toBe('run')
    expect(container.querySelector('[data-testid^="fog-bank-drift-"]')).not.toBeNull()
    expect(ids('fog-pulse-veil')).toHaveLength(1)
    rerender(arena(creatureOf('hurt', 4, { phaseToken: 2 })))
    expect(ids('scene-smoke-puff')).toHaveLength(1)
    rerender(arena(creatureOf('transformation', 4, { phaseToken: 2 })))
    expect(ids('transform-burst')).toHaveLength(1)
    rerender(arena(creatureOf('defeat', 4, { phaseToken: 3 })))
    expect(ids('scene-retreat-puff')).toHaveLength(1)
    const glow = attr(screen.getByTestId('victory-glow'), 'data-animate')
    expect(glow.opacity).toBe(VICTORY_GLOW_PEAK_OPACITY)
    expect(attr(screen.getByTestId('victory-glow'), 'data-transition').duration * 1000).toBe(VICTORY_GLOW_RAMP_MS)
  })
})

// ---- 2. A reduced-motion change during a session applies without a reload (Requirement 45.4) -------------------

describe('prefers-reduced-motion change applies to every Living_Scene effect without a reload', () => {
  function stubMatchMedia(initial) {
    let matches = initial
    const listeners = new Set()
    const mql = {
      get matches() {
        return matches
      },
      media: REDUCED_MOTION_QUERY,
      addEventListener: (_t, fn) => listeners.add(fn),
      removeEventListener: (_t, fn) => listeners.delete(fn),
      addListener: (fn) => listeners.add(fn),
      removeListener: (fn) => listeners.delete(fn),
    }
    vi.stubGlobal('matchMedia', vi.fn(() => mql))
    return {
      set(value) {
        matches = value
        act(() => listeners.forEach((fn) => fn({ matches: value })))
      },
    }
  }

  it('roaming, drift, pulse veil, puff, burst and retreat puff switch off and back on', () => {
    const media = stubMatchMedia(false)
    const { container, rerender } = render(arena(creatureOf('idle', 4)))
    const roam = () => screen.getByTestId('creature-roam-layer').dataset.roamMode
    const drift = () => container.querySelectorAll('[data-testid^="fog-bank-drift-"]').length
    expect(roam()).toBe('run')
    expect(drift()).toBeGreaterThan(0)
    expect(ids('fog-pulse-veil')).toHaveLength(1)
    expect(screen.getByTestId('creature-view').dataset.reduceMotion).toBe('false')

    media.set(true)
    expect(screen.getByTestId('creature-view').dataset.reduceMotion).toBe('true')
    expect(roam()).toBe('off')
    expect(drift()).toBe(0)
    expect(ids('fog-pulse-veil')).toHaveLength(0)
    expect(container.querySelector('.creature-loop')).toBeNull()

    media.set(false)
    expect(roam()).toBe('run')
    expect(drift()).toBeGreaterThan(0)

    // Transient smoke unmounts when the preference turns on mid-effect.
    rerender(arena(creatureOf('hurt', 4, { phaseToken: 2 })))
    expect(ids('scene-smoke-puff')).toHaveLength(1)
    media.set(true)
    expect(ids('scene-smoke-puff')).toHaveLength(0)
    media.set(false)
    rerender(arena(creatureOf('transformation', 4, { phaseToken: 2 })))
    expect(ids('transform-burst')).toHaveLength(1)
    media.set(true)
    expect(ids('transform-burst')).toHaveLength(0)
    expect(screen.getByTestId('creature-view').dataset.animationState).toBe('transformation')
    media.set(false)
    rerender(arena(creatureOf('defeat', 4, { phaseToken: 3 })))
    expect(ids('scene-retreat-puff')).toHaveLength(1)
    media.set(true)
    expect(ids('scene-retreat-puff')).toHaveLength(0)
    expect(attr(screen.getByTestId('victory-glow'), 'data-animate').opacity).toBe(VICTORY_GLOW_REDUCED_OPACITY)
    expect(screen.getByTestId('creature-view').dataset.animationState).toBe('defeat')
  })

  it('the preference hook is the single source (reuses useReducedMotionPreference)', async () => {
    const media = stubMatchMedia(false)
    const { useReducedMotionPreference } = await import('../../hooks/useReducedMotionPreference.js')
    const { result } = renderHook(() => useReducedMotionPreference())
    expect(result.current).toBe(false)
    media.set(true)
    expect(result.current).toBe(true)
  })
})

// ---- 3. Decorative and silent (Property 49) ------------------------------------------------------------------

const NEW_ELEMENTS = [
  'creature-roam-layer',
  'creature-emergence-fog',
  'scene-smoke-puff',
  'scene-retreat-puff',
  'transform-burst',
  'city-haze',
  'fog-pulse-veil',
  'victory-glow',
]
const FOCUSABLE = 'a[href],button,input,select,textarea,[tabindex],[contenteditable],foreignObject,summary'
const SIGNALS = '[aria-live],[role]'

function assertDecorative(el, label) {
  expect(el.closest('[aria-hidden="true"]'), `${label} aria-hidden`).not.toBeNull()
  expect(el.closest('.pointer-events-none, [pointer-events="none"]'), `${label} pointer-events none`).not.toBeNull()
  expect(el.textContent, `${label} text`).toBe('')
  expect(el.matches(FOCUSABLE), `${label} focusable`).toBe(false)
  expect(el.querySelector(FOCUSABLE), `${label} focusable child`).toBeNull()
  expect(el.matches(SIGNALS), `${label} role`).toBe(false)
  expect(el.querySelector(SIGNALS), `${label} role child`).toBeNull()
}

describe('Property 49: the Living_Scene is decorative and silent', () => {
  const SCENARIOS = [
    ['emerging (dormant to form)', (r) => r.rerender(arena(creatureOf('idle', 4, { phaseToken: 0, hurtTier: 'none' })))],
    ['hurt with puff', (r) => r.rerender(arena(creatureOf('hurt', 4, { phaseToken: 2 })))],
    ['transformation with burst', (r) => r.rerender(arena(creatureOf('transformation', 4, { phaseToken: 2 })))],
    ['defeat with retreat and glow', (r) => r.rerender(arena(creatureOf('defeat', 4, { phaseToken: 3 })))],
  ]
  const dormant = { animationState: 'dormant', formNumber: 1, pendingFormNumber: null, hurtTier: 'none', phaseToken: 0, displayFormNumber: null }

  it.each([false, true])('every new element in every animation state (reduced motion %s)', (reduce) => {
    hoisted.reduce = reduce
    const seen = new Set()
    const r = render(arena(dormant))
    for (const [name, go] of SCENARIOS) {
      go(r)
      for (const id of NEW_ELEMENTS) for (const el of r.container.querySelectorAll(`[data-testid="${id}"]`)) {
        assertDecorative(el, `${name} ${id}`)
        seen.add(id)
      }
      expect(r.container.querySelectorAll('[aria-live],[role="status"],[role="alert"]'), name).toHaveLength(0)
    }
    // Sanity: the sweep reached the elements that this motion mode renders.
    for (const id of ['creature-roam-layer', 'city-haze', 'victory-glow']) expect(seen.has(id), id).toBe(true)
    if (!reduce) for (const id of NEW_ELEMENTS) expect(seen.has(id), id).toBe(true)
  })

  it('the new source files declare no live region, role or tabindex', () => {
    const files = [
      'features/arena/CreatureRoamLayer.jsx',
      'features/arena/CreatureEmergenceFog.jsx',
      'features/arena/SceneSmokePuff.jsx',
      'features/arena/TransformBurst.jsx',
      'features/arena/CityFogBanks.jsx',
      'features/arena/VictoryGlow.jsx',
    ]
    for (const f of files) {
      const text = fs.readFileSync(path.resolve(__dirname, '..', '..', f), 'utf8')
      expect(text, f).not.toMatch(/aria-live|role=|tabIndex|tabindex|<button|<a\s|<input/)
      expect(text, f).toMatch(/aria-hidden|pointerEvents|pointer-events/)
    }
  })

  it('only App.jsx declares the battle live region (exactly one in the Arena sources)', () => {
    const src = path.resolve(__dirname, '..', '..')
    const hits = []
    const walk = (dir) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name)
        if (e.isDirectory()) walk(full)
        else if (/\.jsx$/.test(e.name) && !/\.test\.jsx$/.test(e.name) && /features[\\/]arena/.test(full) && /aria-live|role="status"|role="alert"/.test(fs.readFileSync(full, 'utf8'))) hits.push(full)
      }
    }
    walk(src)
    expect(hits).toEqual([])
  })
})

// ---- 4. Determinism (Requirement 45.8) -----------------------------------------------------------------------

describe('determinism', () => {
  const ROOT = path.resolve(__dirname, '..', '..')
  const MODULES = [
    'visuals/livingScene.js',
    'visuals/livingSceneConstants.js',
    'visuals/creatureMotionProfiles.js',
    'hooks/useDeployReaction.js',
    'features/arena/CreatureRoamLayer.jsx',
    'features/arena/CreatureEmergenceFog.jsx',
    'features/arena/SceneSmokePuff.jsx',
    'features/arena/TransformBurst.jsx',
    'features/arena/CityFogBanks.jsx',
    'features/arena/VictoryGlow.jsx',
    'features/arena/CreatureView.jsx',
    'features/arena/CreatureMotionLayer.jsx',
    'features/arena/creatureMotionVariants.js',
    'features/arena/BattleArena.jsx',
    'features/arena/CityScene.jsx',
  ]
  // Comments are stripped first, so a sentence such as "no setTimeout" does not count.
  const code = (file) =>
    fs
      .readFileSync(path.join(ROOT, file), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(^|[^:])\/\/.*$/gm, '$1')
      .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')

  it.each(MODULES)('%s has no randomness, clock read or timer', (file) => {
    expect(code(file)).not.toMatch(/Math\.random|Date\.now|new Date|performance\.now|setTimeout|setInterval|requestAnimationFrame|getRandomValues/)
  })

  it('no Living_Scene module reads a measured, modelled or demo AQI, a category or a pollutant field', () => {
    for (const file of MODULES) {
      expect(code(file), file).not.toMatch(/measuredAqi|modelledAqi|demoAqi|reportedAqi|aqiCategory|pollutant|providerId|dataType\b.*(?:aqi)/i)
    }
  })

  const normalise = (html) => html.replace(/:r[0-9a-z]+:/g, ':id:')
  const SCENES = [
    creatureOf('idle', 3),
    creatureOf('hurt', 4, { phaseToken: 2 }),
    creatureOf('transformation', 5, { phaseToken: 2 }),
    creatureOf('defeat', 2, { phaseToken: 3 }),
  ]
  it.each([false, true])('rendering the same scene twice gives identical output (reduced motion %s)', (reduce) => {
    hoisted.reduce = reduce
    for (const creature of SCENES) {
      const first = render(arena(creature))
      const a = normalise(first.container.innerHTML)
      first.unmount()
      const second = render(arena(creature))
      expect(normalise(second.container.innerHTML), creature.animationState).toBe(a)
      second.unmount()
    }
  })
})

// ---- 5. Budgets (Property 45) ----------------------------------------------------------------------------------

describe('budgets', () => {
  const transientCount = () =>
    ids('scene-smoke-puff-element').length +
    ids('transform-burst-ring').length +
    ids('transform-burst-puff').length +
    ids('scene-retreat-puff-element').length

  it.each([
    ['hurt', DEPLOY_PUFF_ELEMENT_COUNT],
    ['transformation', BURST_RING_COUNT + BURST_PUFF_COUNT],
    ['defeat', RETREAT_PUFF_COUNT],
  ])('%s: aura smoke plus the transient stays within CREATURE_SMOKE_MAX at the maximum smoke count', (state, expected) => {
    const maxed = { ...visual, frank: { ...visual.frank, smokeCount: CREATURE_SMOKE_MAX } }
    const { container } = render(
      <BattleArena visualState={maxed} severityLevel="Severe" creature={creatureOf(state, 4, { phaseToken: 2 })} initialThreat={{ dataType: 'modelled', isBestCategory: false }} />,
    )
    expect(transientCount()).toBe(expected)
    const aura = container.querySelectorAll('[data-particle]').length
    expect(aura + transientCount()).toBeLessThanOrEqual(CREATURE_SMOKE_MAX)
    expect(aura).toBe(clampAuraSmoke(CREATURE_SMOKE_MAX, expected))
  })

  it('at most one transient kind exists at a time', () => {
    const { rerender } = render(arena(creatureOf('hurt', 4, { phaseToken: 2 })))
    for (const state of ['hurt', 'transformation', 'defeat', 'idle']) {
      rerender(arena(creatureOf(state, 4, { phaseToken: 2 })))
      const kinds = ['scene-smoke-puff', 'transform-burst', 'scene-retreat-puff'].filter((id) => ids(id).length > 0)
      expect(kinds.length, state).toBeLessThanOrEqual(1)
    }
  })

  it('particles plus creature smoke plus response effect stay within TOTAL_PARTICLE_MAX, layers within LIVING_SCENE_LAYER_MAX', () => {
    for (const { id } of INTERVENTIONS) {
      for (const state of ['hurt', 'defeat']) {
        const { container, unmount } = render(arena(creatureOf(state, 5, { phaseToken: 2 }), { responseEffect: { id, token: 1 } }))
        const atmosphere = ids('atmosphere-particle').length
        const response = container.querySelectorAll('[data-response-particle]').length
        const smoke = container.querySelectorAll('[data-particle]').length + transientCount()
        expect(response).toBeLessThanOrEqual(RESPONSE_EFFECT_PARTICLE_MAX)
        expect(smoke).toBeLessThanOrEqual(CREATURE_SMOKE_MAX)
        expect(atmosphere + response + smoke, `${id} ${state}`).toBeLessThanOrEqual(TOTAL_PARTICLE_MAX)
        // Layers: banks, the pulse veil, the emergence fog group and the glow.
        const layers =
          container.querySelectorAll('[data-testid^="fog-bank-"][data-opacity]').length +
          ids('fog-pulse-veil').length +
          ids('creature-emergence-fog').length +
          ids('victory-glow').length
        expect(layers).toBeLessThanOrEqual(LIVING_SCENE_LAYER_MAX)
        expect(container.querySelectorAll('[data-testid^="fog-bank-"][data-opacity]').length).toBeLessThanOrEqual(FOG_BANK_COUNT_MAX)
        unmount()
      }
    }
  })

  it('the emergence fog adds at most one layer on top of the banks, veil and glow', () => {
    const dormant = { animationState: 'dormant', formNumber: 1, pendingFormNumber: null, hurtTier: 'none', phaseToken: 0, displayFormNumber: null }
    const { container, rerender } = render(arena(dormant))
    rerender(arena(creatureOf('idle', 5, { phaseToken: 0, hurtTier: 'none' })))
    expect(ids('creature-emergence-fog')).toHaveLength(1)
    const layers =
      container.querySelectorAll('[data-testid^="fog-bank-"][data-opacity]').length + ids('fog-pulse-veil').length + ids('creature-emergence-fog').length + ids('victory-glow').length
    expect(layers).toBeLessThanOrEqual(LIVING_SCENE_LAYER_MAX)
  })
})

// ---- 6. Desktop Stage sizes (Requirement 45.11) -----------------------------------------------------------------

describe('desktop Stage sizes 1440 by 900, 1280 by 800 and 1024 by 768', () => {
  // Design table ("Creature roaming"): wisp amplitudes at the three computed Stage widths.
  const WISP_TABLE = { 1392: [178, 251], 1232: [108, 222], 1056: [30, 190], 976: [0, 176], 928: [0, 167] }
  const PHASES = Array.from({ length: 101 }, (_, i) => i / 100)

  it.each(DESKTOP_STAGES)('$label ($width x $height): amplitudes match the design table and the core clears the label stack', ({ width, height }) => {
    const wisp = resolveRoamAmplitudes({ stageWidthPx: width, stageHeightPx: height, artSizePx: height }, CREATURE_MOTION_PROFILES.wisp.roam)
    expect([Math.round(wisp.leftPx), Math.round(wisp.rightPx)]).toEqual(WISP_TABLE[width])
    const coreHalf = (ROAM_CORE_FRACTION * height) / 2
    const idle = ROAM_IDLE_MARGIN_FRACTION * width
    for (const [id, profile] of Object.entries(CREATURE_MOTION_PROFILES)) {
      const amps = resolveRoamAmplitudes({ stageWidthPx: width, stageHeightPx: height, artSizePx: height }, profile.roam)
      for (const phase of PHASES) {
        const { dx, dy } = getRoamOffsetPx(amps, getRoamPose(profile.roam, phase))
        expect(width / 2 - coreHalf + dx - idle, `${id} left ${phase}`).toBeGreaterThanOrEqual(Math.min(ROAM_LABEL_RESERVE_PX, width / 2 - coreHalf - idle) - 1e-9)
        if (dx < 0) expect(width / 2 - coreHalf + dx - idle).toBeGreaterThanOrEqual(ROAM_LABEL_RESERVE_PX - 1e-9)
        expect(width / 2 + coreHalf + dx + idle, `${id} right ${phase}`).toBeLessThanOrEqual(width - ROAM_STAGE_MARGIN_PX + 1e-9)
        expect(0.95 * height + dy, `${id} ground ${phase}`).toBeLessThanOrEqual(height + 1e-9)
      }
    }
  })

  it.each(DESKTOP_STAGES)('$label: the real CreatureView roams (mode run) and the Roam_Layer wraps the art', ({ width, height }) => {
    render(
      <CreatureView creature={creatureOf('idle', 3)} aura={visual.frank} power={20} effectiveThreat={visual.effectiveThreat} stageSize={{ width, height }} />,
    )
    const roam = screen.getByTestId('creature-roam-layer')
    expect(roam.dataset.roamMode).toBe('run')
    expect(roam).toContainElement(screen.getByTestId('creature-renderer-3'))
    expect(screen.getByTestId('creature-labels')).not.toBeNull()
  })
})

// ---- 7. App level: no new live region, focus and the effects together -------------------------------------------

describe('App: live regions and keyboard focus are unchanged by the effects', () => {
  const NOW = new Date('2026-11-24T05:00:00Z')
  const SAVED = { [LOCATION_STORAGE_KEY]: JSON.stringify({ label: 'Pune, Maharashtra, India', countryCode: 'IN', lat: 18.52, lon: 73.86 }) }
  const LIVE = '[aria-live], [role="status"], [role="alert"]'

  function renderApp() {
    const out = openMeteoProvider.normalize({ ok: true, payload: omFixture }, { lat: 18.52, lon: 73.86, now: NOW })
    const reading = { ...out.reading, reportedAqi: { ...out.reading.reportedAqi, value: 175 } }
    const openMeteo = {
      id: 'openMeteo',
      dataType: 'modelled',
      attribution: openMeteoProvider.attribution,
      fetchCurrent: vi.fn(async () => ({ ok: true, payload: {} })),
      normalize: () => ({ ok: true, reading }),
    }
    const data = { ...SAVED }
    const storage = { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => void (data[k] = String(v)) }
    const chain = { primary: null, secondary: 'openMeteo', last: 'demo' }
    render(<App airQualityOptions={{ deps: { providers: { openMeteo, demo: demoProvider }, chain } }} storage={storage} searchLocations={vi.fn()} />)
  }

  it('one battle live region before and during a Deploy (puff, pulse and response effect), focus stays on the Deploy button', async () => {
    const { waitFor, fireEvent } = await import('@testing-library/react')
    renderApp()
    await waitFor(() => expect(screen.getByTestId('creature-view').dataset.formNumber).toBe('4'), { timeout: 4000 })
    await waitFor(() => expect(screen.getAllByTestId('creature-motion-layer')).toHaveLength(1), { timeout: 4000 })
    const liveBefore = document.querySelectorAll(LIVE).length
    expect(screen.getByTestId('battle-state').querySelectorAll('[aria-live], [role="status"]')).toHaveLength(1)

    const { name } = INTERVENTIONS[0]
    fireEvent.click(screen.getByRole('switch', { name: new RegExp(name) }))
    fireEvent.change(screen.getByRole('slider', { name: new RegExp(name) }), { target: { value: '100' } })
    const deploy = screen.getByRole('button', { name: new RegExp(`^Deploy ${name}`) })
    deploy.focus()
    fireEvent.click(deploy)
    await waitFor(() => expect(screen.getByTestId('creature-view').dataset.animationState).not.toBe('idle'), { timeout: 4000 })
    await waitFor(() => expect(ids('scene-smoke-puff').length + ids('transform-burst').length).toBeGreaterThan(0), { timeout: 4000 })
    expect(document.querySelectorAll(LIVE).length).toBe(liveBefore)
    expect(screen.getByTestId('battle-state').querySelectorAll('[aria-live], [role="status"]')).toHaveLength(1)
    expect(document.activeElement).toBe(deploy)
    expect(document.querySelectorAll('[aria-live="assertive"], [role="alert"]')).toHaveLength(0)
    for (const id of NEW_ELEMENTS) for (const el of document.querySelectorAll(`[data-testid="${id}"]`)) assertDecorative(el, id)
  })
})
