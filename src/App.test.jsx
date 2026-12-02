import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App.jsx'
import { INTERVENTIONS } from './data/interventions.js'

const byName = (name) => new RegExp(name)
const score = () => Number(screen.getByTestId('simulated-score').dataset.value)
const toggleOf = (name) => screen.getByRole('switch', { name: byName(name) })
const sliderOf = (name) => screen.getByRole('slider', { name: byName(name) })
const deployOf = (name) => screen.getByRole('button', { name: new RegExp(`^Deploy ${name}`) })
const withdrawOf = (name) => screen.getByRole('button', { name: new RegExp(`^Withdraw ${name}`) })

async function stage(user, name, intensity) {
  await user.click(toggleOf(name))
  if (intensity !== undefined) fireEvent.change(sliderOf(name), { target: { value: String(intensity) } })
}

/** Everything the user could see that must not move while only staging. */
function snapshotBattle() {
  return {
    score: screen.getByTestId('simulated-score').dataset.value,
    improvement: screen.getByTestId('improvement-percentage').dataset.value,
    severity: screen.getByTestId('severity-level').textContent,
    dashboard: screen.getByTestId('results-live-region').textContent,
    chartOrEmpty: screen.queryByTestId('chart-empty') ? 'empty' : 'chart',
    menace: screen.getByTestId('creature-view').dataset.menace,
    windows: screen.getByTestId('city-windows').dataset.lit,
    smog: screen.getByTestId('city-scene').dataset.smogOpacity,
    elements: screen.queryAllByTestId(/^intervention-element-/).length,
    targetForm: screen.getByTestId('battle-state').dataset.targetForm,
    defeated: screen.getByTestId('battle-state').dataset.defeated,
  }
}

describe('Arena interactions', () => {
  it('renders six cards with disabled sliders at 0 and nothing deployed', () => {
    render(<App />)
    for (const { name } of INTERVENTIONS) {
      const slider = sliderOf(name)
      expect(slider).toBeDisabled()
      expect(slider).toHaveAttribute('min', '0')
      expect(slider).toHaveAttribute('max', '100')
      expect(slider).toHaveValue('0')
    }
    expect(screen.getAllByText('Not deployed')).toHaveLength(INTERVENTIONS.length)
    expect(screen.queryByTestId('staged-not-applied')).toBeNull()
  })

  it('toggle and slider changes leave score, dashboard, chart, city and creature inputs unchanged', async () => {
    const user = userEvent.setup()
    render(<App />)
    const before = snapshotBattle()
    const name = INTERVENTIONS[0].name

    await stage(user, name)
    expect(snapshotBattle()).toEqual(before)
    fireEvent.change(sliderOf(name), { target: { value: '90' } })
    expect(sliderOf(name)).toHaveValue('90')
    expect(snapshotBattle()).toEqual(before)
    expect(screen.getByTestId('staged-not-applied')).toHaveTextContent(
      'Staged changes are not applied until you press Deploy',
    )
    expect(screen.getByTestId('dashboard-empty')).toBeInTheDocument()
  })

  it('Deploy updates the score, dashboard, chart, city and creature visual inputs; Withdraw removes them', async () => {
    const user = userEvent.setup()
    render(<App />)
    const name = INTERVENTIONS[0].name
    const id = INTERVENTIONS[0].id
    const initial = snapshotBattle()

    await stage(user, name, 80)
    await user.click(deployOf(name))

    const deployedSnap = snapshotBattle()
    expect(Number(deployedSnap.score)).toBeLessThan(Number(initial.score))
    expect(Number(deployedSnap.menace)).toBeLessThan(Number(initial.menace))
    expect(deployedSnap.chartOrEmpty).toBe('chart')
    expect(screen.getByTestId('active-list')).toHaveTextContent(`${name}: intensity 80`)
    expect(screen.getByTestId(`intervention-element-${id}`)).toBeInTheDocument()
    expect(screen.getByTestId(`status-${id}`)).toHaveTextContent('Deployed at 80 percent')
    expect(screen.queryByTestId('staged-not-applied')).toBeNull()

    await user.click(withdrawOf(name))
    await waitFor(() => expect(screen.queryByTestId(`intervention-element-${id}`)).toBeNull())
    expect(screen.getByTestId('simulated-score').dataset.value).toBe(initial.score)
    expect(screen.getByTestId('dashboard-empty')).toBeInTheDocument()
    expect(screen.getByTestId('chart-empty')).toBeInTheDocument()
    expect(screen.getByTestId(`status-${id}`)).toHaveTextContent('Not deployed')
    // Withdraw keeps the staged selection.
    expect(toggleOf(name)).toBeChecked()
    expect(sliderOf(name)).toHaveValue('80')
  })

  it('shows "staged change not applied" for a deployed intervention and redeploy replaces the intensity', async () => {
    const user = userEvent.setup()
    render(<App />)
    const { name, id } = INTERVENTIONS[1]
    await stage(user, name, 40)
    await user.click(deployOf(name))
    const first = score()
    fireEvent.change(sliderOf(name), { target: { value: '90' } })
    expect(score()).toBe(first)
    expect(screen.getByTestId(`status-${id}`)).toHaveTextContent('Deployed at 40 percent, staged change not applied')
    await user.click(deployOf(name))
    expect(screen.getByTestId(`status-${id}`)).toHaveTextContent('Deployed at 90 percent')
    expect(score()).toBeLessThan(first)
  })

  it('Reset clears staged and deployed state and issues no request', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(() => {
      throw new Error('no network expected')
    })
    const user = userEvent.setup()
    render(<App />)
    const initial = snapshotBattle()
    const { name, id } = INTERVENTIONS[0]
    await stage(user, name, 100)
    await user.click(deployOf(name))
    await user.click(withdrawOf(name))
    await user.click(deployOf(name))
    expect(score()).toBeLessThan(Number(initial.score))

    await user.click(screen.getByRole('button', { name: /reset/i }))
    await waitFor(() => expect(screen.queryByTestId(`intervention-element-${id}`)).toBeNull())
    expect(snapshotBattle()).toEqual(initial)
    expect(toggleOf(name)).not.toBeChecked()
    expect(sliderOf(name)).toHaveValue('0')
    expect(screen.getByTestId(`status-${id}`)).toHaveTextContent('Not deployed')
    expect(fetchSpy).not.toHaveBeenCalled()
    fetchSpy.mockRestore()
  })

  it('toggle on enables the slider at 50 but leaves Frank unchanged until Deploy', async () => {
    const user = userEvent.setup()
    render(<App />)
    const before = screen.getByTestId('creature-view').dataset.menace
    const name = INTERVENTIONS[1].name
    const sw = toggleOf(name)
    sw.focus()
    await user.keyboard(' ')
    expect(sw).toBeChecked()
    expect(sliderOf(name)).toBeEnabled()
    expect(sliderOf(name)).toHaveValue('50')
    expect(screen.getByTestId('creature-view').dataset.menace).toBe(before)
    await user.click(deployOf(name))
    expect(Number(screen.getByTestId('creature-view').dataset.menace)).toBeLessThan(Number(before))
  })

  it('dormant creature (no reading) still lets Deploy update the results', async () => {
    const user = userEvent.setup()
    render(<App />)
    const state = screen.getByTestId('battle-state')
    expect(state.dataset.targetForm).toBe('')
    const initialScore = score()
    await stage(user, INTERVENTIONS[3].name, 70)
    await user.click(deployOf(INTERVENTIONS[3].name))
    expect(score()).toBeLessThan(initialScore)
    expect(state.dataset.targetForm).toBe('')
    expect(state.dataset.defeated).toBe('false')
  })
})

describe('Deploy and Withdraw controls', () => {
  it('has accessible names with the intervention name and staged intensity', async () => {
    const user = userEvent.setup()
    render(<App />)
    const { name } = INTERVENTIONS[0]
    await stage(user, name, 50)
    expect(
      screen.getByRole('button', { name: `Deploy ${name} at 50 percent` }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: `Withdraw ${name}` })).toBeInTheDocument()
  })

  it('uses aria-disabled with focus and described-by reason text where Deploy or Withdraw does not apply', async () => {
    const user = userEvent.setup()
    render(<App />)
    const { name, id } = INTERVENTIONS[0]
    const deploy = deployOf(name)
    expect(deploy).toHaveAttribute('aria-disabled', 'true')
    expect(deploy).toBeEnabled()
    expect(deploy).toHaveAccessibleDescription('Turn this intervention on to deploy it.')
    expect(withdrawOf(name)).toHaveAttribute('aria-disabled', 'true')
    expect(withdrawOf(name)).toHaveAccessibleDescription(/nothing to withdraw/)

    await user.click(toggleOf(name))
    await user.click(deployOf(name))
    expect(deployOf(name)).toHaveAttribute('aria-disabled', 'true')
    expect(deployOf(name)).toHaveAccessibleDescription('Already deployed at this intensity.')
    expect(withdrawOf(name)).not.toHaveAttribute('aria-disabled')
    expect(screen.queryByTestId(`withdraw-reason-${id}`)).toBeNull()
    deployOf(name).focus()
    expect(deployOf(name)).toHaveFocus()
  })

  it('operates with Enter and Space, keeps focus on Deploy, and moves focus to Deploy after Withdraw', async () => {
    const user = userEvent.setup()
    render(<App />)
    const { name, id } = INTERVENTIONS[2]
    await user.click(toggleOf(name))

    deployOf(name).focus()
    await user.keyboard('{Enter}')
    expect(screen.getByTestId(`status-${id}`)).toHaveTextContent('Deployed at 50 percent')
    expect(deployOf(name)).toHaveFocus()

    fireEvent.change(sliderOf(name), { target: { value: '60' } })
    deployOf(name).focus()
    await user.keyboard(' ')
    expect(screen.getByTestId(`status-${id}`)).toHaveTextContent('Deployed at 60 percent')
    expect(deployOf(name)).toHaveFocus()

    withdrawOf(name).focus()
    await user.keyboard(' ')
    expect(screen.getByTestId(`status-${id}`)).toHaveTextContent('Not deployed')
    expect(deployOf(name)).toHaveFocus()
  })

  it('shows deployment status with an icon and a border style, not colour only', async () => {
    const user = userEvent.setup()
    render(<App />)
    const { name, id } = INTERVENTIONS[0]
    const status = screen.getByTestId(`status-${id}`)
    expect(status.className).toMatch(/border-dashed/)
    expect(status).toHaveTextContent('○')
    await user.click(toggleOf(name))
    await user.click(deployOf(name))
    expect(status.className).toMatch(/border-solid/)
    expect(status).toHaveTextContent('✔')
  })

  it('ignores Deploy when not selected, at intensity 0 or at the same intensity, and never locks', async () => {
    const user = userEvent.setup()
    render(<App />)
    const { name, id } = INTERVENTIONS[0]
    const initial = snapshotBattle()

    await user.click(deployOf(name)) // not selected
    expect(snapshotBattle()).toEqual(initial)

    await user.click(toggleOf(name))
    fireEvent.change(sliderOf(name), { target: { value: '0' } })
    expect(deployOf(name)).toHaveAccessibleDescription('Set an intensity above 0 to deploy.')
    await user.click(deployOf(name)) // intensity 0
    expect(snapshotBattle()).toEqual(initial)

    fireEvent.change(sliderOf(name), { target: { value: '100' } })
    await user.click(deployOf(name))
    const afterDeploy = snapshotBattle()
    await user.click(deployOf(name)) // same intensity
    expect(snapshotBattle()).toEqual(afterDeploy)
    expect(screen.queryByTestId('battle-over-text')).toBeNull()
    expect(toggleOf(name)).not.toHaveAttribute('aria-disabled')
    expect(screen.getByTestId(`status-${id}`)).toHaveTextContent('Deployed at 100 percent')
  })
})

describe('Battle-over lock-out', () => {
  const DEFEATING = INTERVENTIONS.filter((i) => i.id !== 'greenSpaces')

  async function defeatFrank(user) {
    for (const { name } of DEFEATING) {
      await stage(user, name, 100)
      await user.click(deployOf(name))
    }
  }

  it('a defeating Deploy locks Deploy, Withdraw, Toggles and Sliders until Reset', async () => {
    const user = userEvent.setup()
    render(<App />)
    // Not locked before the last Deploy.
    const [last, ...rest] = [...DEFEATING].reverse()
    for (const { name } of rest.reverse()) {
      await stage(user, name, 100)
      await user.click(deployOf(name))
    }
    expect(screen.queryByTestId('battle-over-text')).toBeNull()
    expect(screen.getByTestId('battle-state').dataset.defeated).toBe('false')

    await stage(user, last.name, 100)
    await user.click(deployOf(last.name))
    expect(screen.getByTestId('battle-state').dataset.defeated).toBe('true')
    expect(screen.getByTestId('severity-level')).toHaveTextContent('Minimal')
    expect(screen.getByTestId('battle-over-text')).toHaveTextContent(/fictional battle is over/i)

    for (const { name } of INTERVENTIONS) {
      expect(toggleOf(name)).toHaveAttribute('aria-disabled', 'true')
      expect(sliderOf(name)).toHaveAttribute('aria-disabled', 'true')
      expect(deployOf(name)).toHaveAttribute('aria-disabled', 'true')
      expect(withdrawOf(name)).toHaveAttribute('aria-disabled', 'true')
      expect(toggleOf(name)).toHaveAccessibleDescription(/fictional battle is over/i)
    }

    // Ignored: toggle, slider, deploy, withdraw.
    const locked = snapshotBattle()
    const green = INTERVENTIONS.find((i) => i.id === 'greenSpaces').name
    await user.click(toggleOf(green))
    expect(toggleOf(green)).not.toBeChecked()
    fireEvent.change(sliderOf(DEFEATING[0].name), { target: { value: '10' } })
    expect(sliderOf(DEFEATING[0].name)).toHaveValue('100')
    await user.click(withdrawOf(DEFEATING[0].name))
    await user.click(deployOf(green))
    expect(snapshotBattle()).toEqual(locked)

    // Reset stays operable and clears the lock.
    await user.click(screen.getByRole('button', { name: /reset/i }))
    expect(screen.queryByTestId('battle-over-text')).toBeNull()
    expect(screen.getByTestId('battle-state').dataset.defeated).toBe('false')
    expect(toggleOf(green)).not.toHaveAttribute('aria-disabled')
    await user.click(toggleOf(green))
    expect(toggleOf(green)).toBeChecked()
  })

  it('keeps inactive sliders focusable but aria-disabled while the battle is over', async () => {
    const user = userEvent.setup()
    render(<App />)
    await defeatFrank(user)
    const green = INTERVENTIONS.find((i) => i.id === 'greenSpaces').name
    expect(sliderOf(green)).toBeEnabled()
    expect(sliderOf(green)).toHaveAttribute('aria-disabled', 'true')
    const card = screen.getByTestId('card-greenSpaces')
    expect(within(card).getByTestId('withdraw-reason-greenSpaces')).toHaveTextContent(/fictional battle is over/i)
  })
})
