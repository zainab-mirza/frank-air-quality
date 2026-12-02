import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App.jsx'
import omFixture from './providers/__fixtures__/openMeteo.pune.json'
import { demoProvider } from './providers/demo/demoProvider.js'
import { openMeteoProvider } from './providers/openMeteo/client.js'
import { INTERVENTIONS } from './data/interventions.js'
import { DORMANT_CAPTION_TEXT } from './features/arena/buildBattleAnnouncement.js'
import { LOCATION_STORAGE_KEY } from './utils/locationStorage.js'

const NOW = new Date('2026-11-24T05:00:00Z')
const CHAIN = { primary: null, secondary: 'openMeteo', last: 'demo' }
const SAVED = { [LOCATION_STORAGE_KEY]: JSON.stringify({ label: 'Pune, Maharashtra, India', countryCode: 'IN', lat: 18.52, lon: 73.86 }) }
const WAIT = { timeout: 4000 }

function modelledReading() {
  const out = openMeteoProvider.normalize({ ok: true, payload: omFixture }, { lat: 18.52, lon: 73.86, now: NOW })
  if (!out.ok) throw new Error('fixture must normalize')
  return out.reading
}

function scriptedOpenMeteo(results) {
  const queue = [...results]
  return {
    id: 'openMeteo',
    dataType: 'modelled',
    attribution: openMeteoProvider.attribution,
    fetchCurrent: vi.fn(async () => queue.shift() ?? { ok: false, code: 'unavailable' }),
    normalize: () => ({ ok: true, reading: modelledReading() }),
  }
}

function renderApp({ openMeteo, saved = true } = {}) {
  const data = saved ? { ...SAVED } : {}
  const storage = { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => void (data[k] = String(v)) }
  const airQualityOptions = { deps: { providers: { openMeteo, demo: demoProvider }, chain: CHAIN } }
  render(<App airQualityOptions={airQualityOptions} storage={storage} searchLocations={vi.fn()} />)
}

const creature = () => screen.getByTestId('battle-state').dataset
const caption = () => screen.getByTestId('battle-caption')
const toggleOf = (name) => screen.getByRole('switch', { name: new RegExp(name) })
const sliderOf = (name) => screen.getByRole('slider', { name: new RegExp(name) })
const deployOf = (name) => screen.getByRole('button', { name: new RegExp(`^Deploy ${name}`) })
const withdrawOf = (name) => screen.getByRole('button', { name: new RegExp(`^Withdraw ${name}`) })

function stageAndDeploy(name, intensity = 100) {
  fireEvent.click(toggleOf(name))
  fireEvent.change(sliderOf(name), { target: { value: String(intensity) } })
  fireEvent.click(deployOf(name))
}

async function renderWithModelledReading(results = [{ ok: true, payload: {} }]) {
  renderApp({ openMeteo: scriptedOpenMeteo(results) })
  await screen.findByTestId('actual-aqi')
  await waitFor(() => expect(creature().creatureState).toBe('idle'))
}

describe('Battle live region and caption', () => {
  it('is a polite status region, never assertive, and starts with the creature idle on the start form', async () => {
    await renderWithModelledReading()
    expect(caption()).toHaveAttribute('role', 'status')
    expect(caption()).toHaveAttribute('aria-live', 'polite')
    expect(document.querySelector('[aria-live="assertive"]')).toBeNull()
    expect(caption()).toBeVisible()
    expect(creature().creatureForm).toBe('3')
  })

  it('receives one combined message per Deploy, with no AQI or score, and no per-phase messages', async () => {
    await renderWithModelledReading()
    const { name } = INTERVENTIONS[0]
    stageAndDeploy(name, 100)
    const message = caption().textContent
    expect(message).toMatch(/^Deployed .+ at 100 percent in the simulated battle\./)
    expect(message).toMatch(/fictional/)
    expect(message).not.toMatch(/118|AQI|score/i)
    // Creature reacts after the impact delay, not at once.
    expect(creature().creatureState).toBe('idle')
    await waitFor(() => expect(creature().creatureState).not.toBe('idle'), WAIT)
    await waitFor(() => expect(creature().creatureState).toBe('idle'), WAIT)
    // The same single message is still shown after the whole animation. No per-phase announcement.
    expect(caption().textContent).toBe(message)
  })

  it('a Withdraw announces without any creature animation', async () => {
    await renderWithModelledReading()
    const { name } = INTERVENTIONS[0]
    stageAndDeploy(name, 100)
    await waitFor(() => expect(creature().creatureState).not.toBe('idle'), WAIT)
    await waitFor(() => expect(creature().creatureState).toBe('idle'), WAIT)

    fireEvent.click(withdrawOf(name))
    expect(caption().textContent).toBe(`Withdrew ${name} from the simulated battle.`)
    await new Promise((resolve) => setTimeout(resolve, 700))
    expect(creature().creatureState).toBe('idle')
  })

  it('a Reset cancels a pending creature reaction and announces the reset', async () => {
    await renderWithModelledReading()
    const { name } = INTERVENTIONS[0]
    stageAndDeploy(name, 100)
    fireEvent.click(screen.getByRole('button', { name: /reset/i }))
    expect(caption().textContent).toMatch(/^Battle reset\./)
    await new Promise((resolve) => setTimeout(resolve, 900))
    expect(creature()).toMatchObject({ creatureState: 'idle', creatureForm: '3', creaturePendingForm: '' })
  })

  it('an ignored Deploy reports nothing to the creature and does not change the caption', async () => {
    await renderWithModelledReading()
    const { name } = INTERVENTIONS[0]
    const before = caption().textContent
    fireEvent.click(deployOf(name)) // not selected
    expect(caption().textContent).toBe(before)
    await new Promise((resolve) => setTimeout(resolve, 600))
    expect(creature().creatureState).toBe('idle')
  })

  it('keeps the dormant caption when there is no reading, and a Deploy still announces', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(creature().creatureState).toBe('dormant')
    expect(screen.getByTestId('dormant-caption')).toHaveTextContent(DORMANT_CAPTION_TEXT)
    const { name } = INTERVENTIONS[0]
    await user.click(toggleOf(name))
    await user.click(deployOf(name))
    expect(caption().textContent).toMatch(/^Deployed .+ in the simulated battle\.$/)
    expect(caption().textContent).not.toMatch(/hurt|transformed|defeated/)
    expect(screen.getByTestId('dormant-caption')).toHaveTextContent(DORMANT_CAPTION_TEXT)
    await new Promise((resolve) => setTimeout(resolve, 600))
    expect(creature().creatureState).toBe('dormant')
  })
})

describe('Defeat and the creature pose source', () => {
  it('latches battle-over at once, then plays defeat with formNumber uncommitted and the target form pending', async () => {
    await renderWithModelledReading()
    const defeating = INTERVENTIONS.filter((i) => i.id !== 'greenSpaces')
    for (const { name } of defeating) stageAndDeploy(name, 100)

    // Latched immediately, while the creature has not reacted yet (impact delay).
    expect(creature().defeated).toBe('true')
    expect(creature().creatureState).toBe('idle')
    expect(caption().textContent).toMatch(/defeated \(fictional\)/)

    await waitFor(() => expect(creature().creatureState).toBe('defeat'), WAIT)
    expect(creature().creatureCommittedForm).toBe('3')
    expect(creature().creaturePendingForm).not.toBe('')
    // The pose source is the pending target, not the uncommitted formNumber.
    expect(creature().creatureForm).toBe(creature().creaturePendingForm)
    expect(Number(creature().creatureForm)).toBeLessThan(3)

    // Terminal: nothing changes while time passes.
    await new Promise((resolve) => setTimeout(resolve, 1300))
    expect(creature()).toMatchObject({ creatureState: 'defeat', creatureCommittedForm: '3' })

    // Reset returns to the start form.
    fireEvent.click(screen.getByRole('button', { name: /reset/i }))
    expect(creature()).toMatchObject({ creatureState: 'idle', creatureForm: '3', defeated: 'false' })
  }, 20000) // five full-App Deploys plus a 1.3 s wait; the themed cards make renders heavier under a parallel full run
})

describe('Retry for the same location', () => {
  it('rebases to the target form for the current improvement without a Transformation, and announces the start form', async () => {
    await renderWithModelledReading([{ ok: false, code: 'timeout' }, { ok: true, payload: {} }])
    // First reading failed: demo data is shown. Wait for the demo banner and the creature.
    await screen.findByTestId('demo-banner')
    await waitFor(() => expect(creature().creatureState).toBe('idle'))
    const { name } = INTERVENTIONS[0]
    stageAndDeploy(name, 100)
    await waitFor(() => expect(creature().creatureState).not.toBe('idle'), WAIT)
    await waitFor(() => expect(creature().creatureState).toBe('idle'), WAIT)

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Retry real data' }))
    await waitFor(() => expect(screen.queryByTestId('demo-banner')).toBeNull())
    await waitFor(() => expect(creature().creatureState).toBe('idle'))
    // Committed at once on the target form, no pending form, deployment kept.
    expect(creature().creatureCommittedForm).toBe(creature().targetForm)
    expect(creature().creaturePendingForm).toBe('')
    expect(caption().textContent).toMatch(/^New starting point for the simulated battle\./)
    expect(screen.getByTestId(`status-${INTERVENTIONS[0].id}`)).toHaveTextContent('Deployed at 100 percent')
  })
})
