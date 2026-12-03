// Task 9.3: Roam_Layer (Requirements 40.1 to 40.13, 45.1, 45.3, 45.10, 45.11; Properties 40, 41, 42).
// framer-motion is partly mocked: `animate` is recorded (no frame loop, no timers), `useTransform` is
// synchronous, and motion elements render plain tags while the roam style values are captured.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

const fm = vi.hoisted(() => ({ calls: [], styles: [] }))

vi.mock('framer-motion', async (importOriginal) => {
  const React = await import('react')
  const actual = await importOriginal()
  const MOTION_ONLY = ['initial', 'animate', 'exit', 'transition', 'variants', 'onAnimationComplete', 'style']
  const cache = new Map()
  const make = (tag) =>
    React.forwardRef(function MockMotion(props, ref) {
      const rest = Object.fromEntries(Object.entries(props).filter(([k]) => !MOTION_ONLY.includes(k)))
      if (props['data-testid'] === 'creature-roam-layer') fm.styles.push(props.style)
      return React.createElement(tag, { ...rest, ref })
    })
  const motion = new Proxy({}, { get: (_t, tag) => cache.get(tag) ?? (cache.set(tag, make(tag)), cache.get(tag)) })
  const animate = (target, to, opts) => {
    const call = { target, to, opts, stopped: false }
    fm.calls.push(call)
    return { stop: () => { call.stopped = true } }
  }
  const useTransform = (inputs, fn) => ({ get: () => fn(inputs.map((v) => v.get())) })
  return { ...actual, motion, animate, useTransform, AnimatePresence: ({ children }) => React.createElement(React.Fragment, null, children) }
})

import CreatureRoamLayer from './CreatureRoamLayer.jsx'
import CreatureView from './CreatureView.jsx'
import { composeVisualState } from '../../visuals/composeVisualState.js'
import { CREATURE_MOTION_FORM_IDS, getMotionProfile } from '../../visuals/creatureMotionProfiles.js'
import { getRoamOffsetPx, getRoamPose, resolveRoamAmplitudes } from '../../visuals/livingScene.js'
import { ROAM_MIN_STAGE_WIDTH_PX, ROAM_RECENTRE_MS } from '../../visuals/livingSceneConstants.js'

const STAGES = [
  { width: 1392, height: 448 },
  { width: 1232, height: 448 },
  { width: 976, height: 448 },
]
const STAGE = STAGES[0]
const layer = () => screen.getByTestId('creature-roam-layer')
const mode = () => layer().dataset.roamMode
const lastStyle = () => fm.styles[fm.styles.length - 1]
const phaseCall = () => [...fm.calls].reverse().find((c) => c.opts.ease === 'linear')
const blendCalls = () => fm.calls.filter((c) => c.opts.ease === 'easeOut')
const lastBlend = () => blendCalls()[blendCalls().length - 1]
const roamOf = (id) => getMotionProfile(id).roam

const ui = (props = {}) => (
  <CreatureRoamLayer formId="wraith" animationState="idle" stageSize={STAGE} {...props}>
    <span data-testid="child" />
  </CreatureRoamLayer>
)

beforeEach(() => {
  fm.calls.length = 0
  fm.styles.length = 0
})
afterEach(() => vi.restoreAllMocks())

describe('CreatureRoamLayer mode', () => {
  const table = [
    ['idle', {}, 'run'],
    ['attack', {}, 'hold'],
    ['hurt', {}, 'centre'],
    ['transformation', {}, 'centre'],
    ['defeat', {}, 'centre'],
    ['dormant', {}, 'off'],
    ['idle', { victory: true }, 'centre'],
    ['idle', { emerging: true }, 'centre'],
    ['idle', { responseEffectActive: true }, 'centre'],
    ['attack', { responseEffectActive: true }, 'centre'],
    ['idle', { reduceMotion: true }, 'off'],
    ['idle', { formId: null }, 'off'],
  ]
  it.each(table)('state %s with %j gives %s', (animationState, flags, expected) => {
    render(ui({ animationState, ...flags }))
    expect(mode()).toBe(expected)
  })

  it('is off for a narrow or unknown Stage', () => {
    const { unmount } = render(ui({ stageSize: { width: ROAM_MIN_STAGE_WIDTH_PX - 1, height: 448 } }))
    expect(mode()).toBe('off')
    unmount()
    render(ui({ stageSize: undefined })) // jsdom: no ResizeObserver, no layout
    expect(mode()).toBe('off')
  })

  it('off renders a plain wrapper with no transform, still around its children', () => {
    render(ui({ reduceMotion: true }))
    expect(lastStyle()).toBeUndefined()
    expect(layer()).toContainElement(screen.getByTestId('child'))
  })

  it('is decorative: pointer-events none and no text', () => {
    render(ui())
    expect(layer()).toHaveClass('pointer-events-none')
    expect(layer().textContent).toBe('')
  })

  it('switches off and on when the reduced-motion flag changes', () => {
    const { rerender } = render(ui())
    expect(mode()).toBe('run')
    rerender(ui({ reduceMotion: true }))
    expect(mode()).toBe('off')
    rerender(ui({ reduceMotion: false }))
    expect(mode()).toBe('run')
  })
})

describe('CreatureRoamLayer driving (animate only, no timers)', () => {
  it('run loops the phase for the form period and raises blend over ROAM_RECENTRE_MS', () => {
    render(ui())
    expect(phaseCall().to).toBe(1)
    expect(phaseCall().opts.duration).toBeCloseTo(roamOf('wraith').periodMs / 1000)
    expect(lastBlend().to).toBe(1)
    expect(lastBlend().opts.duration).toBe(ROAM_RECENTRE_MS / 1000)
  })

  it('hold stops the phase animation without recentring, then resumes from the held phase', () => {
    const { rerender } = render(ui())
    const first = phaseCall()
    first.target.set(0.4)
    rerender(ui({ animationState: 'attack' }))
    expect(mode()).toBe('hold')
    expect(first.stopped).toBe(true)
    expect(blendCalls().some((c) => c.to === 0)).toBe(false)
    expect(first.target.get()).toBe(0.4)
    const before = fm.calls.length
    rerender(ui({ animationState: 'idle' }))
    const resumed = fm.calls.slice(before).find((c) => c.opts.ease === 'linear')
    expect(resumed.opts.duration).toBeCloseTo((roamOf('wraith').periodMs / 1000) * 0.6)
    expect(resumed.target.get()).toBe(0.4)
  })

  it.each([
    ['hurt', {}],
    ['transformation', {}],
    ['defeat', {}],
    ['idle', { responseEffectActive: true }],
    ['idle', { emerging: true }],
    ['idle', { victory: true }],
  ])('recentres in ROAM_RECENTRE_MS for %s %j and freezes the phase', (animationState, flags) => {
    const { rerender } = render(ui())
    const loop = phaseCall()
    rerender(ui({ animationState, ...flags }))
    expect(mode()).toBe('centre')
    expect(loop.stopped).toBe(true)
    expect(lastBlend().to).toBe(0)
    expect(lastBlend().opts.duration).toBe(ROAM_RECENTRE_MS / 1000)
  })

  it('resumes from the frozen phase after hurt with blend rising to 1 (it starts at 0)', () => {
    const { rerender } = render(ui())
    phaseCall().target.set(0.3)
    rerender(ui({ animationState: 'hurt' }))
    const before = fm.calls.length
    rerender(ui({ animationState: 'idle' }))
    const added = fm.calls.slice(before)
    expect(added.find((c) => c.opts.ease === 'linear').target.get()).toBe(0.3)
    expect(added.find((c) => c.opts.ease === 'easeOut').to).toBe(1)
  })

  it('pose matches getRoamOffsetPx for a mocked phase and blend', () => {
    render(ui())
    const { target: phase } = phaseCall()
    const blend = lastBlend().target
    const roam = roamOf('wraith')
    const amps = resolveRoamAmplitudes({ stageWidthPx: STAGE.width, stageHeightPx: STAGE.height, artSizePx: STAGE.height }, roam)
    for (const p of [0, 0.1, 0.3, 0.6, 0.9, 1]) {
      phase.set(p)
      blend.set(1)
      const expected = getRoamOffsetPx(amps, getRoamPose(roam, p))
      const style = lastStyle()
      expect(style.x.get()).toBeCloseTo(expected.dx)
      expect(style.y.get()).toBeCloseTo(expected.dy)
      expect(style.scaleX.get()).toBeCloseTo(expected.scaleX)
    }
    blend.set(0)
    phase.set(0.3)
    expect(lastStyle().x.get()).toBeCloseTo(0)
    expect(lastStyle().y.get()).toBeCloseTo(0)
    expect(lastStyle().scaleX.get()).toBe(1)
  })

  it('offsets for every form at the three desktop widths stay inside the clamp', () => {
    for (const formId of CREATURE_MOTION_FORM_IDS) {
      for (const stage of STAGES) {
        fm.styles.length = 0
        const { unmount } = render(ui({ formId, stageSize: stage }))
        const { target: phase } = phaseCall()
        const blend = lastBlend().target
        blend.set(1)
        const amps = resolveRoamAmplitudes({ stageWidthPx: stage.width, stageHeightPx: stage.height, artSizePx: stage.height }, roamOf(formId))
        for (let i = 0; i <= 100; i += 1) {
          phase.set(i / 100)
          const style = lastStyle()
          expect(style.x.get()).toBeGreaterThanOrEqual(-amps.leftPx - 1e-9)
          expect(style.x.get()).toBeLessThanOrEqual(amps.rightPx + 1e-9)
          expect(Math.abs(style.y.get())).toBeLessThanOrEqual(amps.downPx + 1e-9)
        }
        unmount()
      }
    }
  })

  it('is deterministic: the same inputs give the same pose and no timer is started', () => {
    const timers = vi.spyOn(globalThis, 'setTimeout')
    const intervals = vi.spyOn(globalThis, 'setInterval')
    const poseAt = () => {
      const { unmount } = render(ui())
      phaseCall().target.set(0.37)
      lastBlend().target.set(1)
      const out = [lastStyle().x.get(), lastStyle().y.get(), lastStyle().scaleX.get()]
      unmount()
      return out
    }
    const a = poseAt()
    expect(poseAt()).toEqual(a)
    const roamTimers = timers.mock.calls.length + intervals.mock.calls.length
    expect(roamTimers).toBe(0)
  })
})

describe('CreatureView with the Roam_Layer', () => {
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
  const view = (creature, props = {}) => (
    <CreatureView
      creature={creature}
      aura={visual.frank}
      power={visual.frankPowerLevel}
      effectiveThreat={visual.effectiveThreat}
      stageSize={STAGE}
      {...props}
    />
  )

  it('wraps the leaving and entering Transformation layers in one Roam_Layer, centred', () => {
    render(view(creatureOf({ animationState: 'transformation', pendingFormNumber: 4 })))
    const layers = screen.getAllByTestId('creature-layer')
    expect(layers.map((l) => l.dataset.layerRole).sort()).toEqual(['in', 'out'])
    expect(screen.getAllByTestId('creature-roam-layer')).toHaveLength(1)
    for (const l of layers) expect(layer()).toContainElement(l)
    expect(mode()).toBe('centre')
  })

  it('victory (defeated) centres the creature while the message shows', () => {
    render(view(creatureOf({ animationState: 'defeat' }), { defeated: true, victoryMessage: 'Calm.' }))
    expect(screen.getByTestId('victory-message')).toBeInTheDocument()
    expect(mode()).toBe('centre')
  })

  it('a running response effect centres, and the Roam_Layer sits inside the aria-hidden Art_Box', () => {
    render(view(creatureOf(), { responseEffectActive: true }))
    expect(mode()).toBe('centre')
    expect(layer().closest('[aria-hidden="true"]')).not.toBeNull()
  })

  it('dormant renders the Roam_Layer off', () => {
    render(view(undefined))
    expect(mode()).toBe('off')
  })
})
