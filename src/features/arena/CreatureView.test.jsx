import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { render, screen, waitFor, within } from '@testing-library/react'
import CreatureView from './CreatureView.jsx'
import CreatureMotionLayer from './CreatureMotionLayer.jsx'
import { CREATURE_FORMS } from '../../data/creatureForms.js'
import { DATA_TYPES } from '../air-quality/airQualityView.js'
import { DORMANT_CAPTION_TEXT } from './buildBattleAnnouncement.js'
import { composeVisualState } from '../../visuals/composeVisualState.js'
import { CREATURE_SMOKE_MAX } from '../../visuals/constants.js'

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
  <CreatureView
    creature={creature}
    aura={visual.frank}
    power={visual.frankPowerLevel}
    effectiveThreat={visual.effectiveThreat}
    {...props}
  />
)
const root = () => screen.getByTestId('creature-view')
const textAlt = () => screen.getByTestId('creature-text-alternative').textContent
const renderers = () => screen.queryAllByTestId(/^creature-renderer-/)
const svgOf = (testId) => screen.getByTestId(testId).querySelector('svg')

describe('CreatureView: renderer per form', () => {
  it.each(CREATURE_FORMS)('draws $name (form $formNumber) with its own renderer, name and number as text', (form) => {
    render(viewOf(creatureOf({ formNumber: form.formNumber, displayFormNumber: form.formNumber })))
    expect(renderers()).toHaveLength(1)
    expect(svgOf(`creature-renderer-${form.formNumber}`)).toHaveAttribute('data-form', form.id)
    expect(root()).toHaveAttribute('data-form-number', String(form.formNumber))
    expect(root()).toHaveAttribute('data-form-id', form.id)
    expect(screen.getByTestId('creature-form-label')).toHaveTextContent(`${form.name} · Form ${form.formNumber} of 5`)
    // The SVG art is hidden from assistive technology and holds no text.
    expect(svgOf(`creature-renderer-${form.formNumber}`)).toHaveAttribute('aria-hidden', 'true')
    expect(svgOf(`creature-renderer-${form.formNumber}`).textContent).toBe('')
  })

  it('passes the composed aura numbers to the renderer (smoke is bounded by the composer value)', () => {
    const heavy = composeVisualState(100, 0)
    render(viewOf(creatureOf({ formNumber: 5, displayFormNumber: 5 }), { aura: heavy.frank }))
    const count = Number(svgOf('creature-renderer-5').dataset.particleCount)
    expect(count).toBe(Math.min(CREATURE_SMOKE_MAX, heavy.frank.smokeCount))
    expect(count).toBeGreaterThan(0)
  })

  it('does not scale the art by relativeSize a second time (the renderer already applies it)', () => {
    render(viewOf(creatureOf()))
    const layer = screen.getByTestId('creature-motion-layer')
    expect(layer.style.transform).not.toMatch(/scale\(0\./)
    expect(svgOf('creature-renderer-3')).toHaveAttribute('data-relative-size', String(CREATURE_FORMS[2].identity.relativeSize))
  })
})

describe('CreatureView: text alternative', () => {
  it('states form name, number of five, Simulated power, state and "fictional", and updates on change', () => {
    const { rerender } = render(viewOf(creatureOf()))
    expect(textAlt()).toMatch(/Fictional creature: Wraith/)
    expect(textAlt()).toMatch(/form 3 of 5/)
    expect(textAlt()).toMatch(/Simulated power 70/)
    expect(textAlt()).toMatch(/State: idle/)
    expect(textAlt()).toMatch(/Fictional/i)

    rerender(viewOf(creatureOf({ formNumber: 2, displayFormNumber: 2 })))
    expect(textAlt()).toMatch(/Haze, form 2 of 5/)

    rerender(viewOf(creatureOf({ animationState: 'defeat', formNumber: 2, pendingFormNumber: 1, displayFormNumber: 1 })))
    expect(textAlt()).toMatch(/Wisp, form 1 of 5/)
    expect(textAlt()).toMatch(/State: defeated/)
  })

  it('is plain text, not a live region, and the creature stays out of the accessibility tree', () => {
    render(viewOf(creatureOf()))
    expect(screen.getByTestId('creature-text-alternative')).toHaveClass('sr-only')
    expect(root().querySelector('[aria-live], [role="status"], [role="alert"]')).toBeNull()
  })

  it('shows an edited form name everywhere without other code changes', () => {
    const forms = CREATURE_FORMS.map((f) => (f.id === 'wraith' ? { ...f, name: 'Smog Spectre' } : f))
    render(viewOf(creatureOf(), { forms }))
    expect(screen.getByTestId('creature-form-label')).toHaveTextContent('Smog Spectre · Form 3 of 5')
    expect(textAlt()).toMatch(/Smog Spectre, form 3 of 5/)
  })
})

describe('CreatureView: dormant', () => {
  it('shows the dormant renderer and text, never a creature, when no location or category exists', () => {
    render(viewOf(undefined))
    expect(root()).toHaveAttribute('data-form-number', '')
    expect(root()).toHaveAttribute('data-animation-state', 'dormant')
    expect(screen.getByTestId('creature-renderer-dormant').querySelector('svg')).toHaveAttribute('data-renderer', 'dormant')
    expect(root().querySelector('[data-form]')).toBeNull()
    expect(screen.queryByTestId('creature-form-label')).toBeNull()
    expect(screen.getByTestId('dormant-caption')).toHaveTextContent(DORMANT_CAPTION_TEXT)
    expect(textAlt()).toMatch(/dormant/)
    expect(textAlt()).toMatch(/Fictional/)
  })

  it('treats a missing display form as dormant even if the state says idle', () => {
    render(viewOf(creatureOf({ displayFormNumber: null })))
    expect(screen.getByTestId('creature-renderer-dormant')).toBeInTheDocument()
    expect(screen.getByTestId('dormant-caption')).toBeInTheDocument()
  })

  it('falls back to the dormant renderer for a form number without config, still with the text alternative', () => {
    render(viewOf(creatureOf({ formNumber: 9, displayFormNumber: 9 })))
    expect(screen.getByTestId('creature-renderer-dormant')).toBeInTheDocument()
    expect(textAlt()).toMatch(/dormant/)
  })
})

describe('CreatureView: labels', () => {
  it('shows the Modelled and Demo Data labels next to the form, and none for other readings', () => {
    const { rerender } = render(viewOf(creatureOf(), { dataTypeBadge: DATA_TYPES.modelled }))
    expect(screen.getByTestId('creature-data-type-label')).toHaveTextContent('Modelled')
    rerender(viewOf(creatureOf(), { dataTypeBadge: DATA_TYPES.demo }))
    expect(screen.getByTestId('creature-data-type-label')).toHaveTextContent('Demo Data')
    rerender(viewOf(creatureOf(), { dataTypeBadge: null }))
    expect(screen.queryByTestId('creature-data-type-label')).toBeNull()
  })

  it('shows no visible power label (the HUD owns it) but keeps the text alternative that says Simulated power', () => {
    for (const animationState of ['dormant', 'idle', 'hurt', 'defeat']) {
      const { unmount } = render(viewOf(creatureOf({ animationState })))
      expect(screen.queryByTestId('frank-power-label')).toBeNull()
      expect(screen.getByTestId('creature-text-alternative')).toHaveTextContent(/Simulated power/)
      unmount()
    }
  })

  it('shows the victory message only when defeated', () => {
    const { rerender } = render(viewOf(creatureOf(), { victoryMessage: 'Victory in the fictional simulation.' }))
    expect(screen.queryByTestId('victory-message')).toBeNull()
    rerender(viewOf(creatureOf({ animationState: 'defeat', pendingFormNumber: 2, displayFormNumber: 2 }), { defeated: true, victoryMessage: 'Victory in the fictional simulation.' }))
    expect(screen.getByTestId('victory-message')).toHaveTextContent('Victory in the fictional simulation.')
  })
})

describe('CreatureView: states pick the right renderer', () => {
  it('hurt draws the current form only', () => {
    render(viewOf(creatureOf({ animationState: 'hurt', hurtTier: 'heavy', formNumber: 4, pendingFormNumber: 2, displayFormNumber: 4 })))
    expect(renderers()).toHaveLength(1)
    expect(svgOf('creature-renderer-4')).toHaveAttribute('data-form', 'banshee')
    expect(svgOf('creature-renderer-4')).toHaveAttribute('data-animation-state', 'hurt')
    expect(svgOf('creature-renderer-4')).toHaveAttribute('data-hurt-tier', 'heavy')
    expect(screen.getByTestId('creature-motion-layer')).toHaveAttribute('data-motion-variant', 'hurt')
  })

  it('attack draws the current form only', () => {
    render(viewOf(creatureOf({ animationState: 'attack', formNumber: 5, displayFormNumber: 5 })))
    expect(renderers()).toHaveLength(1)
    expect(screen.getByTestId('creature-motion-layer')).toHaveAttribute('data-motion-variant', 'attack')
  })

  it('transformation mounts the current and the target renderer, and only for the phase', async () => {
    const { rerender } = render(viewOf(creatureOf({ formNumber: 4, displayFormNumber: 4 })))
    expect(renderers()).toHaveLength(1)

    rerender(viewOf(creatureOf({ animationState: 'transformation', formNumber: 4, pendingFormNumber: 2, displayFormNumber: 4 })))
    expect(renderers()).toHaveLength(2)
    expect(root()).toHaveAttribute('data-transforming', 'true')
    const [out, entering] = screen.getAllByTestId('creature-layer')
    expect(out).toHaveAttribute('data-layer-role', 'out')
    expect(entering).toHaveAttribute('data-layer-role', 'in')
    // The current renderer is told the target form id. The intermediate form (3) is never mounted.
    expect(within(out).getByTestId('creature-renderer-4').querySelector('svg')).toHaveAttribute('data-target-form', 'haze')
    expect(within(entering).getByTestId('creature-renderer-2').querySelector('svg')).not.toHaveAttribute('data-target-form')
    expect(screen.queryByTestId('creature-renderer-3')).toBeNull()
    expect(within(out).getByTestId('creature-motion-layer')).toHaveAttribute('data-motion-variant', 'transformOut')
    expect(within(entering).getByTestId('creature-motion-layer')).toHaveAttribute('data-motion-variant', 'transformIn')

    // Phase ends: the target is committed and the old renderer unmounts.
    rerender(viewOf(creatureOf({ animationState: 'idle', formNumber: 2, displayFormNumber: 2 })))
    await waitFor(() => expect(renderers()).toHaveLength(1))
    expect(screen.getByTestId('creature-renderer-2')).toBeInTheDocument()
    expect(root()).toHaveAttribute('data-transforming', 'false')
    expect(screen.getByTestId('creature-motion-layer')).toHaveAttribute('data-motion-variant', 'idle')
  })

  it('defeat draws the pending (target) form while formNumber is still uncommitted', () => {
    render(viewOf(creatureOf({ animationState: 'defeat', formNumber: 4, pendingFormNumber: 1, displayFormNumber: 1 })))
    expect(renderers()).toHaveLength(1)
    expect(svgOf('creature-renderer-1')).toHaveAttribute('data-form', 'wisp')
    expect(screen.queryByTestId('creature-renderer-4')).toBeNull()
    expect(root()).toHaveAttribute('data-form-number', '1')
    expect(screen.getByTestId('creature-motion-layer')).toHaveAttribute('data-motion-variant', 'defeat')
    expect(screen.getByTestId('creature-motion-layer')).toHaveAttribute('data-rest-pose', 'dark-lantern-outline')
  })

  it('a rebase (Reset or new location) swaps to the start form with a single steady layer, no transformation', async () => {
    const { rerender } = render(viewOf(creatureOf({ formNumber: 2, displayFormNumber: 2 })))
    rerender(viewOf(creatureOf({ formNumber: 5, displayFormNumber: 5, phaseToken: 0 })))
    expect(root()).toHaveAttribute('data-transforming', 'false')
    expect(root()).toHaveAttribute('data-form-number', '5')
    await waitFor(() => expect(renderers()).toHaveLength(1))
    expect(screen.getByTestId('creature-renderer-5')).toBeInTheDocument()
    for (const layer of screen.getAllByTestId('creature-layer')) expect(layer).toHaveAttribute('data-layer-role', 'steady')
  })
})

describe('CreatureView: reduced motion', () => {
  it('renders no looping class while idle, and loops when motion is allowed', () => {
    const { unmount } = render(viewOf(creatureOf(), { reduceMotion: false }))
    expect(screen.getByTestId('creature-motion-layer')).toHaveClass('creature-loop')
    expect(screen.getByTestId('creature-motion-layer')).toHaveAttribute('data-idle-style', 'glide-sway')
    unmount()

    render(viewOf(creatureOf(), { reduceMotion: true }))
    expect(root().querySelector('.creature-loop')).toBeNull()
    expect(screen.getByTestId('creature-motion-layer')).toHaveAttribute('data-looping', 'false')
    expect(root()).toHaveAttribute('data-reduce-motion', 'true')
  })

  it('still changes form and state under reduced motion', async () => {
    const { rerender } = render(viewOf(creatureOf({ formNumber: 4, displayFormNumber: 4 }), { reduceMotion: true }))
    rerender(viewOf(creatureOf({ animationState: 'transformation', formNumber: 4, pendingFormNumber: 3, displayFormNumber: 4 }), { reduceMotion: true }))
    expect(renderers()).toHaveLength(2)
    rerender(viewOf(creatureOf({ animationState: 'idle', formNumber: 3, displayFormNumber: 3 }), { reduceMotion: true }))
    await waitFor(() => expect(renderers()).toHaveLength(1))
    expect(root()).toHaveAttribute('data-form-number', '3')
    rerender(viewOf(creatureOf({ animationState: 'defeat', formNumber: 3, pendingFormNumber: 1, displayFormNumber: 1 }), { reduceMotion: true }))
    expect(root()).toHaveAttribute('data-animation-state', 'defeat')
    expect(root().querySelector('.creature-loop')).toBeNull()
  })
})

describe('CreatureMotionLayer', () => {
  const layer = (props) =>
    render(
      <CreatureMotionLayer animationState="idle" {...props}>
        <span data-testid="child" />
      </CreatureMotionLayer>,
    )

  it('loops only while idle, with a profile and reduced motion off', () => {
    const { unmount } = layer({ formId: 'wisp' })
    expect(screen.getByTestId('creature-motion-layer')).toHaveClass('creature-loop')
    unmount()
    const hurt = layer({ formId: 'wisp', animationState: 'hurt', hurtTier: 'light' })
    expect(screen.getByTestId('creature-motion-layer')).not.toHaveClass('creature-loop')
    hurt.unmount()
    layer({ formId: 'wisp', reduceMotion: true })
    expect(screen.getByTestId('creature-motion-layer')).not.toHaveClass('creature-loop')
  })

  it('exposes the profile style keys as data attributes for the stylesheet, without form names', () => {
    layer({ formId: 'wraith', role: 'in', animationState: 'transformation' })
    const el = screen.getByTestId('creature-motion-layer')
    expect(el).toHaveAttribute('data-idle-style', 'glide-sway')
    expect(el).toHaveAttribute('data-transform-in-style', 'gather-cloak')
    expect(el).toHaveAttribute('data-in-eyes-last', 'true')
    expect(el).toHaveAttribute('data-phase', 'in')
    expect(el).toHaveAttribute('data-motion-variant', 'transformIn')
    expect(screen.getByTestId('child')).toBeInTheDocument()
  })

  it('does not loop for an unknown form id', () => {
    layer({ formId: 'nope' })
    expect(screen.getByTestId('creature-motion-layer')).not.toHaveClass('creature-loop')
  })
})

describe('boundaries', () => {
  const FILES = ['CreatureView.jsx', 'CreatureMotionLayer.jsx', 'creatureMotionVariants.js', 'creatureRenderers/DormantRenderer.jsx']
  const importsOf = (text) => [...text.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)].map((m) => m[1])

  it.each(FILES)('%s imports nothing from providers, simulation or ai', (file) => {
    const text = fs.readFileSync(path.join(__dirname, file), 'utf8')
    for (const spec of importsOf(text)) expect(spec).not.toMatch(/(^|\/)(providers|simulation|ai)(\/|$)/)
  })

  it.each(FILES)('%s has no form-name conditionals', (file) => {
    const text = fs.readFileSync(path.join(__dirname, file), 'utf8')
    for (const id of CREATURE_FORMS.map((f) => f.id)) expect(text).not.toMatch(new RegExp(`['"]${id}['"]`))
  })

  it('nothing outside the registry imports a specific renderer', () => {
    for (const file of FILES.slice(0, 3)) {
      const text = fs.readFileSync(path.join(__dirname, file), 'utf8')
      expect(importsOf(text).filter((s) => /Renderer\.jsx$/.test(s))).toEqual([])
    }
  })
})
