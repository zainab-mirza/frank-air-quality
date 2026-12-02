import { describe, it, expect, afterEach } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import ResponseEffectLayer from './ResponseEffectLayer.jsx'
import CityScene from '../CityScene.jsx'
import { RESPONSE_EFFECT_COMPONENTS, getResponseEffectComponent } from './registry.js'
import { RESPONSE_EFFECT_CONFIG, RESPONSE_EFFECT_IDS, getResponseEffectAccent } from './responseEffectConfig.js'
import { clampElementCount } from './ResponseEffectParts.jsx'
import { INTERVENTIONS } from '../../../data/interventions.js'
import { composeVisualState } from '../../../visuals/composeVisualState.js'
import {
  CREATURE_SMOKE_MAX,
  RESPONSE_EFFECT_DURATION_MS,
  RESPONSE_EFFECT_PARTICLE_MAX,
  TOTAL_PARTICLE_MAX,
} from '../../../visuals/constants.js'

afterEach(cleanup)

const IDS = INTERVENTIONS.map((i) => i.id)
const renderEffect = (id, animateLoops = true) =>
  render(
    <svg>
      <ResponseEffectLayer effect={{ id, token: 1 }} animateLoops={animateLoops} />
    </svg>,
  )

// Colour-stripped structure: tag names and geometry attributes only.
const COLOUR_ATTRS = /\s(fill|stroke|fill-opacity|stroke-opacity|opacity|stop-color|data-effect-[a-z]+|data-mode)="[^"]*"/g
const signature = (id) => {
  const { container, unmount } = renderEffect(id)
  const sig = container.innerHTML.replace(COLOUR_ATTRS, '').replace(/="[^"]*"/g, '')
  unmount()
  return sig
}
const tagsOf = (id) => {
  const { container, unmount } = renderEffect(id)
  const counts = {}
  for (const el of container.querySelectorAll('[data-response-particle]')) {
    const tag = el.tagName.toLowerCase()
    counts[tag] = (counts[tag] ?? 0) + 1
  }
  unmount()
  return Object.entries(counts).sort().join(';')
}

describe('response effect config and registry', () => {
  it('has a config and a registered component for all six stable intervention ids', () => {
    expect(IDS).toHaveLength(6)
    expect([...RESPONSE_EFFECT_IDS].sort()).toEqual([...IDS].sort())
    for (const id of IDS) {
      expect(RESPONSE_EFFECT_CONFIG[id]).toBeTruthy()
      expect(typeof getResponseEffectComponent(id)).toBe('function')
    }
    expect(new Set(Object.values(RESPONSE_EFFECT_COMPONENTS)).size).toBe(6)
    expect(getResponseEffectComponent('nope')).toBeNull()
  })

  it('every effect ends within RESPONSE_EFFECT_DURATION_MS (at most 1200) and stays inside the scene', () => {
    expect(RESPONSE_EFFECT_DURATION_MS).toBeLessThanOrEqual(1200)
    for (const id of IDS) {
      const { durationMs, anchor } = RESPONSE_EFFECT_CONFIG[id]
      expect(durationMs).toBeLessThanOrEqual(RESPONSE_EFFECT_DURATION_MS)
      expect(anchor.x).toBeGreaterThanOrEqual(0)
      expect(anchor.y).toBeGreaterThanOrEqual(0)
      expect(anchor.x + anchor.width).toBeLessThanOrEqual(800)
      expect(anchor.y + anchor.height).toBeLessThanOrEqual(300)
    }
  })

  it('uses a distinct shape, anchor and ability accent per effect', () => {
    const shapes = IDS.map((id) => RESPONSE_EFFECT_CONFIG[id].shape)
    const anchors = IDS.map((id) => JSON.stringify(RESPONSE_EFFECT_CONFIG[id].anchor))
    const accents = IDS.map(getResponseEffectAccent)
    expect(new Set(shapes).size).toBe(6)
    expect(new Set(anchors).size).toBe(6)
    expect(new Set(accents).size).toBe(6)
  })

  it('clamps the element count to the response-effect budget', () => {
    expect(clampElementCount(2, 999)).toBe(RESPONSE_EFFECT_PARTICLE_MAX - 2)
    expect(clampElementCount(1, NaN)).toBe(0)
    expect(clampElementCount(20, 5)).toBe(0)
  })
})

describe('six distinct visual identities', () => {
  it('has pairwise different colour-stripped markup', () => {
    const sigs = IDS.map(signature)
    expect(new Set(sigs).size).toBe(6)
  })

  it('has pairwise different shape-tag counts', () => {
    const mixes = IDS.map(tagsOf)
    expect(new Set(mixes).size).toBe(6)
  })
})

describe('each effect is a decorative one-shot', () => {
  it.each(IDS)('%s: aria-hidden, no pointer events, no text, within the particle maximum', (id) => {
    const { container } = renderEffect(id)
    const frame = screen.getByTestId('response-effect')
    expect(frame).toHaveAttribute('aria-hidden', 'true')
    expect(frame).toHaveAttribute('pointer-events', 'none')
    expect(frame).toHaveAttribute('data-effect-id', id)
    expect(frame).toHaveAttribute('data-mode', 'motion')
    expect(container.textContent).toBe('')
    expect(container.querySelector('foreignObject, button, a, input')).toBeNull()
    const n = container.querySelectorAll('[data-response-particle]').length
    expect(n).toBeGreaterThan(1)
    expect(n).toBeLessThanOrEqual(RESPONSE_EFFECT_PARTICLE_MAX)
  })

  it.each(IDS)('%s: reduced motion shows one static highlight and no motion element', (id) => {
    const { container } = renderEffect(id, false)
    expect(screen.getByTestId('response-effect')).toHaveAttribute('data-mode', 'highlight')
    expect(screen.getByTestId('response-effect')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getAllByTestId('response-effect-highlight')).toHaveLength(1)
    expect(container.querySelector('[data-response-particle]')).toBeNull()
    expect(container.querySelector('[style*="transform"]')).toBeNull()
    expect(container.innerHTML).not.toMatch(/animate/i)
  })

  it('renders nothing for no effect or an unknown id', () => {
    const { container } = render(
      <svg>
        <ResponseEffectLayer effect={null} animateLoops />
        <ResponseEffectLayer effect={{ id: 'unknown', token: 3 }} animateLoops />
      </svg>,
    )
    expect(container.querySelector('[data-testid="response-effect"]')).toBeNull()
  })
})

describe('CityScene mounts the response effect', () => {
  const city = composeVisualState(95, 0, { activeElementIds: [] }).city
  it('draws it inside the aria-hidden scene, and nothing when there is none', () => {
    const { rerender } = render(<CityScene city={city} transitionSec={0} animateLoops responseEffect={null} />)
    expect(screen.queryByTestId('response-effect')).toBeNull()
    rerender(<CityScene city={city} transitionSec={0} animateLoops responseEffect={{ id: 'greenSpaces', token: 1 }} />)
    const frame = screen.getByTestId('response-effect')
    expect(frame.closest('[data-testid="city-scene"]')).toHaveAttribute('aria-hidden', 'true')
    // The creature view is a later sibling in the stage, so it paints above the effect.
    expect(frame.closest('svg')).toBe(screen.getByTestId('city-scene').querySelector('svg'))
  })

  it('keeps the total particle budget with the maximum atmosphere and every effect', () => {
    const rendered = composeVisualState(100, 0, { activeElementIds: [] }).city
    for (const id of IDS) {
      cleanup()
      render(<CityScene city={rendered} transitionSec={0} animateLoops responseEffect={{ id, token: 1 }} />)
      const atmosphere = screen.queryAllByTestId('atmosphere-particle').length
      const effect = document.querySelectorAll('[data-response-particle]').length
      expect(effect).toBeLessThanOrEqual(RESPONSE_EFFECT_PARTICLE_MAX)
      expect(atmosphere + effect + CREATURE_SMOKE_MAX).toBeLessThanOrEqual(TOTAL_PARTICLE_MAX)
    }
  })
})
