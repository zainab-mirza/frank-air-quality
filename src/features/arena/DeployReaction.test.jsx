import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'

const startCalls = []
const wrapped = new WeakSet()
vi.mock('framer-motion', async () => {
  const actual = await vi.importActual('framer-motion')
  return {
    ...actual,
    useAnimationControls: () => {
      const controls = actual.useAnimationControls()
      if (!wrapped.has(controls)) {
        wrapped.add(controls)
        const start = controls.start.bind(controls)
        controls.start = (def) => (startCalls.push(def), start(def))
      }
      return controls
    },
  }
})

import CreatureView from './CreatureView.jsx'
import CityFogBanks from './CityFogBanks.jsx'
import BattleArena from './BattleArena.jsx'
import { composeVisualState } from '../../visuals/composeVisualState.js'
import { CREATURE_SMOKE_MAX } from '../../visuals/constants.js'
import { DEPLOY_FOG_PULSE_DELTA, DEPLOY_FOG_PULSE_MS, DEPLOY_PUFF_ELEMENT_COUNT } from '../../visuals/livingSceneConstants.js'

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
const viewOf = (creature, props = {}) => (
  <CreatureView creature={creature} aura={visual.frank} power={50} effectiveThreat={visual.effectiveThreat} {...props} />
)
const puffs = () => screen.queryAllByTestId('scene-smoke-puff')
const elements = () => screen.queryAllByTestId('scene-smoke-puff-element')

beforeEach(() => {
  startCalls.length = 0
})

describe('Deploy puff (CreatureView)', () => {
  it('renders no puff at rest and one puff with the budgeted element count on a reaction', () => {
    const { rerender } = render(viewOf(creatureOf(), { reactionId: 0 }))
    expect(puffs()).toHaveLength(0)
    rerender(viewOf(creatureOf({ animationState: 'hurt' }), { reactionId: 1 }))
    expect(puffs()).toHaveLength(1)
    expect(elements()).toHaveLength(DEPLOY_PUFF_ELEMENT_COUNT)
    expect(elements().length).toBeLessThanOrEqual(3)
    const puff = puffs()[0]
    expect(puff).toHaveAttribute('aria-hidden', 'true')
    expect(puff.textContent).toBe('')
    expect(puff.className.baseVal ?? puff.getAttribute('class')).toContain('pointer-events-none')
    expect(puff.querySelector('[tabindex]')).toBeNull()
  })

  it('scales by Hurt_Tier and never changes the element count', () => {
    const scales = {}
    for (const tier of ['light', 'medium', 'heavy']) {
      const { unmount } = render(viewOf(creatureOf({ animationState: 'hurt', hurtTier: tier }), { reactionId: 1 }))
      scales[tier] = Number(puffs()[0].dataset.puffScale)
      expect(elements()).toHaveLength(DEPLOY_PUFF_ELEMENT_COUNT)
      unmount()
    }
    expect(scales).toEqual({ light: 0.7, medium: 1, heavy: 1.3 })
  })

  it('replaces a running puff with one puff when the reaction id changes', () => {
    const { rerender } = render(viewOf(creatureOf({ animationState: 'hurt' }), { reactionId: 1 }))
    const first = puffs()[0]
    rerender(viewOf(creatureOf({ animationState: 'hurt', phaseToken: 2 }), { reactionId: 2 }))
    expect(puffs()).toHaveLength(1)
    expect(puffs()[0]).not.toBe(first)
  })

  it.each(['transformation', 'defeat'])('removes the puff at once on %s and does not bring it back at idle', (state) => {
    const { rerender } = render(viewOf(creatureOf({ animationState: 'hurt' }), { reactionId: 1 }))
    expect(puffs()).toHaveLength(1)
    rerender(viewOf(creatureOf({ animationState: state, pendingFormNumber: 2 }), { reactionId: 1 }))
    expect(puffs()).toHaveLength(0)
    rerender(viewOf(creatureOf({ animationState: 'idle' }), { reactionId: 1 }))
    expect(puffs()).toHaveLength(0)
  })

  it('shows a new puff after a Reset (reaction id back to 0) and a new hurt', () => {
    const { rerender } = render(viewOf(creatureOf({ animationState: 'hurt' }), { reactionId: 1 }))
    rerender(viewOf(creatureOf({ animationState: 'transformation', pendingFormNumber: 2 }), { reactionId: 1 }))
    rerender(viewOf(creatureOf({ animationState: 'dormant', displayFormNumber: null }), { reactionId: 0 }))
    rerender(viewOf(creatureOf({ animationState: 'hurt' }), { reactionId: 1 }))
    expect(puffs()).toHaveLength(1)
  })

  it('renders no puff under reduced motion', () => {
    render(viewOf(creatureOf({ animationState: 'hurt' }), { reactionId: 1, reduceMotion: true }))
    expect(puffs()).toHaveLength(0)
  })

  it('keeps aura smoke plus puff within CREATURE_SMOKE_MAX', () => {
    const aura = { ...visual.frank, smokeCount: CREATURE_SMOKE_MAX }
    const { container, rerender } = render(viewOf(creatureOf(), { reactionId: 0, aura }))
    const smokeOf = () => Number(container.querySelector('[data-testid="creature-renderer-3"] svg').getAttribute('data-particle-count'))
    expect(smokeOf()).toBe(CREATURE_SMOKE_MAX)
    rerender(viewOf(creatureOf({ animationState: 'hurt' }), { reactionId: 1, aura }))
    expect(smokeOf() + elements().length).toBeLessThanOrEqual(CREATURE_SMOKE_MAX)
  })

  it('does not change the creature state, so a Deploy produces no attack state', () => {
    render(viewOf(creatureOf({ animationState: 'hurt' }), { reactionId: 1 }))
    expect(screen.getByTestId('creature-view')).toHaveAttribute('data-animation-state', 'hurt')
  })
})

describe('Deploy fog pulse (CityFogBanks)', () => {
  const fog = (props) => (
    <svg>
      <CityFogBanks smogOpacity={0.5} tier={3} transitionSec={0.5} animateLoops {...props} />
    </svg>
  )

  it('does not pulse at id 0 and swells then returns when the id changes', () => {
    const { rerender } = render(fog({ reactionId: 0 }))
    expect(startCalls).toHaveLength(0)
    rerender(fog({ reactionId: 1 }))
    expect(startCalls).toHaveLength(1)
    expect(startCalls[0].opacity).toEqual([0, DEPLOY_FOG_PULSE_DELTA, 0])
    expect(startCalls[0].transition.duration).toBeCloseTo(DEPLOY_FOG_PULSE_MS / 1000)
    rerender(fog({ reactionId: 1 }))
    expect(startCalls).toHaveLength(1)
    rerender(fog({ reactionId: 2 }))
    expect(startCalls).toHaveLength(2)
  })

  it('renders no veil and starts no pulse under reduced motion', () => {
    const { rerender } = render(fog({ reactionId: 0, animateLoops: false }))
    rerender(fog({ reactionId: 1, animateLoops: false }))
    expect(screen.queryByTestId('fog-pulse-veil')).toBeNull()
    expect(startCalls).toHaveLength(0)
  })
})

describe('BattleArena wiring', () => {
  const arena = (creature) => (
    <BattleArena
      visualState={visual}
      severityLevel="Moderate"
      creature={creature}
      initialThreat={{ dataType: 'modelled', isBestCategory: false }}
    />
  )

  it('passes the derived reaction id to the creature puff and the city veil, without any timer', () => {
    vi.useFakeTimers()
    try {
      const { rerender } = render(arena(creatureOf()))
      expect(puffs()).toHaveLength(0)
      expect(startCalls).toHaveLength(0)
      const before = vi.getTimerCount()
      rerender(arena(creatureOf({ animationState: 'hurt', phaseToken: 2 })))
      expect(puffs()).toHaveLength(1)
      expect(startCalls).toHaveLength(1)
      expect(vi.getTimerCount()).toBe(before)
      rerender(arena(creatureOf({ animationState: 'idle', phaseToken: 2 })))
      expect(startCalls).toHaveLength(1)
    } finally {
      vi.useRealTimers()
    }
  })
})


