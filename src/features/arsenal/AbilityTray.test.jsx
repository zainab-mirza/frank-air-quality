import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AbilityTray, { SCROLL_CUE_TEXT, STAGED_NOT_APPLIED_TEXT, BATTLE_OVER_TEXT } from './AbilityTray.jsx'
import { getAbilityCardState, ABILITY_STATE_TEXT, ABILITY_ICON_CUE_GLYPH } from './AbilityCard.jsx'
import { ABILITY_STATE_FRAMES, ABILITY_UNAVAILABLE_FRAME } from './abilityTheme.js'
import { ABILITY_FLAVOUR } from '../../data/abilityFlavour.js'
import { INTERVENTIONS, DEFAULT_INTENSITY } from '../../data/interventions.js'

const IDS = INTERVENTIONS.map((i) => i.id)
const idle = () => Object.fromEntries(IDS.map((id) => [id, { active: false, intensity: DEFAULT_INTENSITY }]))

function setup(props = {}) {
  const handlers = {
    onToggle: vi.fn(),
    onIntensityChange: vi.fn(),
    onDeploy: vi.fn(),
    onWithdraw: vi.fn(),
  }
  const utils = render(
    <AbilityTray
      interventions={INTERVENTIONS}
      selections={idle()}
      deployed={{}}
      battleOver={false}
      stagedDiffersFromDeployed={false}
      {...handlers}
      {...props}
    />,
  )
  return { ...utils, ...handlers, user: userEvent.setup() }
}

describe('AbilityTray', () => {
  it('renders six cards with name, explanation, flavour and all controls', () => {
    setup()
    expect(screen.getAllByRole('listitem')).toHaveLength(6)
    for (const { id, name, description } of INTERVENTIONS) {
      const card = screen.getByTestId(`card-${id}`)
      expect(within(card).getByRole('heading', { name })).toBeInTheDocument()
      expect(within(card).getByText(description)).toBeVisible()
      expect(within(card).getByTestId(`flavour-${id}`)).toHaveTextContent(ABILITY_FLAVOUR[id])
      expect(within(card).getByRole('switch', { name: `${name} toggle` })).toBeInTheDocument()
      expect(within(card).getByRole('slider', { name: `${name} intensity` })).toBeInTheDocument()
      expect(within(card).getByTestId(`intensity-value-${id}`)).toHaveTextContent(`${DEFAULT_INTENSITY}%`)
      expect(within(card).getByRole('button', { name: `Deploy ${name} at ${DEFAULT_INTENSITY} percent` })).toBeInTheDocument()
      expect(within(card).getByRole('button', { name: `Withdraw ${name}` })).toBeInTheDocument()
      expect(within(card).getByTestId(`status-${id}`)).toHaveTextContent('Not deployed')
    }
  })

  it('keeps the flavour tag in its own element, never replacing the explanation', () => {
    setup()
    for (const { id, description } of INTERVENTIONS) {
      const flavour = screen.getByTestId(`flavour-${id}`)
      const explanation = within(screen.getByTestId(`card-${id}`)).getByText(description)
      expect(flavour).not.toBe(explanation)
      expect(explanation).not.toContainElement(flavour)
      expect(explanation.textContent).toBe(description)
    }
  })

  it('shows the scroll cue and the contained scrolling tray', () => {
    setup()
    expect(screen.getByTestId('scroll-cue')).toHaveTextContent(SCROLL_CUE_TEXT)
    const list = screen.getByTestId('ability-tray-list')
    expect(list.className).toMatch(/overflow-x-auto/)
    expect(list.className).toMatch(/md:grid/)
    expect(list.className).toMatch(/lg:grid-cols-3/)
  })

  it('keeps decorative parts hidden and the controls outside aria-hidden subtrees', () => {
    const { container } = setup()
    for (const el of container.querySelectorAll('button, input, [role="switch"]')) {
      expect(el.closest('[aria-hidden="true"]')).toBeNull()
    }
    for (const { id } of INTERVENTIONS) {
      const card = screen.getByTestId(`card-${id}`)
      expect(card.querySelector('[data-rune-frame]')).toHaveAttribute('aria-hidden', 'true')
      expect(card.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
      expect(screen.getByTestId(`emblem-${id}`)).toHaveAttribute('aria-hidden', 'true')
    }
  })

  it('tabs through every card control in order and reaches all six cards', async () => {
    const { user } = setup({ selections: Object.fromEntries(IDS.map((id) => [id, { active: true, intensity: 50 }])) })
    const seen = []
    for (let i = 0; i < 6 * 4; i += 1) {
      await user.tab()
      seen.push(document.activeElement.closest('li')?.dataset.testid)
    }
    expect(new Set(seen)).toEqual(new Set(IDS.map((id) => `card-${id}`)))
  })

  it('operates Deploy and Withdraw with Enter and Space, and keeps Withdraw focus moving to Deploy', async () => {
    const { id, name } = INTERVENTIONS[0]
    const { user, onDeploy, onWithdraw } = setup({
      selections: { ...idle(), [id]: { active: true, intensity: 60 } },
      deployed: { [id]: { intensity: 40 } },
    })
    const deploy = screen.getByRole('button', { name: `Deploy ${name} at 60 percent` })
    deploy.focus()
    await user.keyboard('{Enter}')
    expect(onDeploy).toHaveBeenCalledWith(id)
    const withdraw = screen.getByRole('button', { name: `Withdraw ${name}` })
    withdraw.focus()
    await user.keyboard(' ')
    expect(onWithdraw).toHaveBeenCalledWith(id)
    expect(deploy).toHaveFocus()
  })

  it('slider and toggle changes alone never call Deploy', async () => {
    const { id, name } = INTERVENTIONS[0]
    const { user, onDeploy, onToggle, onIntensityChange } = setup()
    await user.click(screen.getByRole('switch', { name: `${name} toggle` }))
    expect(onToggle).toHaveBeenCalledWith(id)
    const slider = screen.getByRole('slider', { name: `${name} intensity` })
    slider.focus()
    await user.keyboard('{ArrowRight}')
    expect(onDeploy).not.toHaveBeenCalled()
    expect(onIntensityChange).toBeDefined()
  })

  it('shows staged and battle-over messages', () => {
    setup({ stagedDiffersFromDeployed: true, battleOver: true })
    expect(screen.getByTestId('staged-not-applied')).toHaveTextContent(STAGED_NOT_APPLIED_TEXT)
    expect(screen.getByTestId('battle-over-text')).toHaveTextContent(BATTLE_OVER_TEXT)
  })

  it('battle over locks Deploy, Withdraw, Toggle and Slider with aria-disabled and keeps them focusable', async () => {
    const { id, name } = INTERVENTIONS[0]
    const { user, onDeploy, onWithdraw, onToggle, onIntensityChange } = setup({
      battleOver: true,
      selections: { ...idle(), [id]: { active: true, intensity: 60 } },
      deployed: { [id]: { intensity: 40 } },
    })
    const controls = [
      screen.getByRole('button', { name: `Deploy ${name} at 60 percent` }),
      screen.getByRole('button', { name: `Withdraw ${name}` }),
      screen.getByRole('switch', { name: `${name} toggle` }),
      screen.getByRole('slider', { name: `${name} intensity` }),
    ]
    for (const control of controls) {
      expect(control).toHaveAttribute('aria-disabled', 'true')
      expect(control).not.toBeDisabled()
      control.focus()
      expect(control).toHaveFocus()
      await user.click(control)
    }
    controls[3].focus()
    await user.keyboard('{ArrowRight}')
    expect(onDeploy).not.toHaveBeenCalled()
    expect(onWithdraw).not.toHaveBeenCalled()
    expect(onToggle).not.toHaveBeenCalled()
    expect(onIntensityChange).not.toHaveBeenCalled()
    expect(screen.getByTestId(`state-${id}`)).toHaveTextContent(ABILITY_STATE_TEXT.battleOver)
  })
})

describe('AbilityCard states', () => {
  const [a, b, c, d, e, f] = INTERVENTIONS.map((i) => i.id)
  const scenarios = [
    { state: 'notStaged', id: a, props: {} },
    { state: 'staged', id: b, props: { selections: { ...idle(), [b]: { active: true, intensity: 50 } } } },
    { state: 'deployed', id: c, props: { selections: { ...idle(), [c]: { active: true, intensity: 50 } }, deployed: { [c]: { intensity: 50 } } } },
    {
      state: 'deployedStagedChange',
      id: d,
      props: { selections: { ...idle(), [d]: { active: true, intensity: 70 } }, deployed: { [d]: { intensity: 50 } } },
    },
    { state: 'battleOver', id: e, props: { battleOver: true } },
    { state: 'unavailable', id: f, props: { unavailableIds: [f] } },
  ]

  it.each(scenarios)('$state shows text, icon cue and border style from the frame tokens', ({ state, id, props }) => {
    setup(props)
    const card = screen.getByTestId(`card-${id}`)
    const frame = state === 'unavailable' ? ABILITY_UNAVAILABLE_FRAME : ABILITY_STATE_FRAMES[state]
    expect(card).toHaveAttribute('data-card-state', state)
    const chip = within(card).getByTestId(`state-${id}`)
    expect(chip).toHaveTextContent(ABILITY_STATE_TEXT[state])
    expect(chip).toHaveAttribute('data-border-style', frame.borderStyle)
    expect(chip.querySelector('[data-icon-cue]')).toHaveAttribute('data-icon-cue', frame.iconCue)
    expect(ABILITY_ICON_CUE_GLYPH[frame.iconCue]).toBeTruthy()
    const rune = card.querySelector('[data-rune-frame]')
    expect(rune).toHaveAttribute('data-rune-frame', state)
    expect(rune).toHaveAttribute('data-border-style', frame.borderStyle)
  })

  it('the six task states have distinct border styles, widths or inner frames', () => {
    const sigs = scenarios.map(({ state }) => {
      const f = state === 'unavailable' ? ABILITY_UNAVAILABLE_FRAME : ABILITY_STATE_FRAMES[state]
      return [f.borderStyle, f.borderWidthPx, f.innerBorderStyle, f.cornerBrackets, f.iconCue].join('|')
    })
    expect(new Set(sigs).size).toBe(6)
  })

  it('an unavailable ability locks its controls with a reason and stays focusable', () => {
    setup({ unavailableIds: [f] })
    const name = INTERVENTIONS[5].name
    expect(screen.getByTestId(`unavailable-${f}`)).toHaveTextContent('This ability is unavailable.')
    for (const control of [
      screen.getByRole('switch', { name: `${name} toggle` }),
      screen.getByRole('slider', { name: `${name} intensity` }),
      screen.getByRole('button', { name: `Deploy ${name} at 50 percent` }),
      screen.getByRole('button', { name: `Withdraw ${name}` }),
    ]) {
      expect(control).toHaveAttribute('aria-disabled', 'true')
    }
  })

  it('derives state from ids and values only, with deploy glow cast pulse on deployed cards', () => {
    expect(getAbilityCardState({ active: false, intensity: 50 })).toBe('notStaged')
    expect(getAbilityCardState({ active: true, intensity: 50, deployedEntry: { intensity: 50 } })).toBe('deployed')
    expect(getAbilityCardState({ active: false, intensity: 20, deployedEntry: { intensity: 50 } })).toBe('deployed')
    expect(getAbilityCardState({ active: true, intensity: 50, battleOver: true, unavailable: true })).toBe('unavailable')
    const { container } = setup({ selections: { ...idle(), [c]: { active: true, intensity: 50 } }, deployed: { [c]: { intensity: 50 } } })
    expect(container.querySelectorAll('[data-cast-pulse]')).toHaveLength(1)
  })
})
