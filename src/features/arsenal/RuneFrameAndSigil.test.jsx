import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import RuneFrame from './RuneFrame.jsx'
import AbilitySigil from './AbilitySigil.jsx'
import { ABILITY_CARD_STATES } from './abilityTheme.js'
import { INTERVENTIONS } from '../../data/interventions.js'

const INTERACTIVE = 'button, a, input, select, textarea, [tabindex], [role="button"]'

describe('RuneFrame', () => {
  it.each(ABILITY_CARD_STATES)('renders decorative and non-interactive in state %s', (state) => {
    const { container } = render(<RuneFrame state={state} />)
    const root = container.firstChild
    expect(root).toHaveAttribute('aria-hidden', 'true')
    expect(root).toHaveAttribute('data-rune-frame', state)
    expect(container.querySelector(INTERACTIVE)).toBeNull()
    expect(container.textContent).toBe('')
  })

  it('draws brackets and an inner frame only for deployed states', () => {
    const deployed = render(<RuneFrame state="deployed" />).container
    expect(deployed.querySelectorAll('[data-bracket]')).toHaveLength(4)
    expect(deployed.querySelector('[data-inner-frame="solid"]')).not.toBeNull()
    const changed = render(<RuneFrame state="deployedStagedChange" />).container
    expect(changed.querySelector('[data-inner-frame="dashed"]')).not.toBeNull()
    const plain = render(<RuneFrame state="staged" />).container
    expect(plain.querySelectorAll('[data-bracket]')).toHaveLength(0)
  })
})

describe('AbilitySigil', () => {
  it.each(INTERVENTIONS.map((i) => i.id))('renders %s decorative with a path', (id) => {
    const { container } = render(<AbilitySigil interventionId={id} state="deployed" />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg.querySelector('path').getAttribute('d').length).toBeGreaterThan(0)
    expect(container.querySelector(INTERACTIVE)).toBeNull()
    expect(container.textContent).toBe('')
  })

  it('renders nothing for an unknown id', () => {
    const { container } = render(<AbilitySigil interventionId="nope" />)
    expect(container.firstChild).toBeNull()
  })

  it('differs by state treatment', () => {
    const treat = (s) => render(<AbilitySigil interventionId="greenSpaces" state={s} />).container.querySelector('svg').dataset.sigilState
    expect(new Set(ABILITY_CARD_STATES.map(treat)).size).toBe(6)
  })
})
