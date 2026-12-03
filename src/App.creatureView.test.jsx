import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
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

function modelledReading(aqiValue) {
  const out = openMeteoProvider.normalize({ ok: true, payload: omFixture }, { lat: 18.52, lon: 73.86, now: NOW })
  if (!out.ok) throw new Error('fixture must normalize')
  return { ...out.reading, reportedAqi: { ...out.reading.reportedAqi, value: aqiValue } }
}

function renderAppWithAqi(aqiValue) {
  const openMeteo = {
    id: 'openMeteo',
    dataType: 'modelled',
    attribution: openMeteoProvider.attribution,
    fetchCurrent: vi.fn(async () => ({ ok: true, payload: {} })),
    normalize: () => ({ ok: true, reading: modelledReading(aqiValue) }),
  }
  const data = { ...SAVED }
  const storage = { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => void (data[k] = String(v)) }
  const airQualityOptions = { deps: { providers: { openMeteo, demo: demoProvider }, chain: CHAIN } }
  return render(<App airQualityOptions={airQualityOptions} storage={storage} searchLocations={vi.fn()} />)
}

const view = () => screen.getByTestId('creature-view')
const battle = () => screen.getByTestId('battle-state').dataset
const toggleOf = (name) => screen.getByRole('switch', { name: new RegExp(name) })
const sliderOf = (name) => screen.getByRole('slider', { name: new RegExp(name) })
const deployOf = (name) => screen.getByRole('button', { name: new RegExp(`^Deploy ${name}`) })
function stageAndDeploy(name, intensity = 100) {
  fireEvent.click(toggleOf(name))
  fireEvent.change(sliderOf(name), { target: { value: String(intensity) } })
  fireEvent.click(deployOf(name))
}
async function waitForStartForm(formNumber) {
  await waitFor(() => expect(view().dataset.formNumber).toBe(String(formNumber)), WAIT)
  await waitFor(() => expect(battle().creatureState).toBe('idle'), WAIT)
}

// One AQI value inside each US EPA category.
const CATEGORY_CASES = [
  ['Good', 25, 1, 'Wisp'],
  ['Moderate', 75, 2, 'Haze'],
  ['Unhealthy for Sensitive Groups', 125, 3, 'Wraith'],
  ['Unhealthy', 175, 4, 'Banshee'],
  ['Very Unhealthy', 250, 5, 'Leviathan'],
  ['Hazardous', 400, 5, 'Leviathan'],
]

describe('Arena draws the creature chosen by the initial threat', () => {
  it.each(CATEGORY_CASES)('%s (AQI %i) starts as form %i, %s, labelled Modelled', async (_category, aqi, formNumber, name) => {
    renderAppWithAqi(aqi)
    await waitForStartForm(formNumber)
    expect(screen.getByTestId(`creature-renderer-${formNumber}`)).toBeInTheDocument()
    // The dormant layer cross-fades out, so wait for the single steady layer.
    await waitFor(() => expect(screen.getAllByTestId(/^creature-renderer-/)).toHaveLength(1), WAIT)
    expect(screen.getByTestId('creature-form-label')).toHaveTextContent(`${name} · Form ${formNumber} of 5`)
    expect(screen.getByTestId('creature-data-type-label')).toHaveTextContent('Modelled')
    expect(screen.getByTestId('creature-text-alternative')).toHaveTextContent(new RegExp(`${name}, form ${formNumber} of 5`))
    expect(view().querySelector('[data-testid^="creature-renderer-"] svg')).toHaveAttribute('aria-hidden', 'true')
  })

  it('shows the dormant renderer and text, not a creature, when no location is chosen', () => {
    render(<App />)
    expect(view().dataset.formNumber).toBe('')
    expect(screen.getByTestId('creature-renderer-dormant')).toBeInTheDocument()
    expect(view().querySelector('[data-form]')).toBeNull()
    expect(screen.getByTestId('dormant-caption')).toHaveTextContent(DORMANT_CAPTION_TEXT)
    expect(screen.getAllByText(DORMANT_CAPTION_TEXT)).toHaveLength(1)
  })

  it('draws the creature above the city layers inside the stage, with no old Frank placeholder', () => {
    render(<App />)
    const stage = screen.getByTestId('arena-stage')
    const city = screen.getByTestId('city-scene')
    expect(stage).toContainElement(view())
    expect(city.compareDocumentPosition(view()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(view().className).toMatch(/z-10/)
    expect(screen.queryByTestId('frank-placeholder')).toBeNull()
  })
})

describe('Arena progression, reset and live region', () => {
  it('changes the creature form when Deploys cross a threshold, then Reset returns to the start form', async () => {
    renderAppWithAqi(175) // Unhealthy: Banshee, form 4
    await waitForStartForm(4)

    // Toggling and moving a slider alone starts no battle animation.
    const first = INTERVENTIONS[0].name
    fireEvent.click(toggleOf(first))
    fireEvent.change(sliderOf(first), { target: { value: '100' } })
    expect(view().dataset.animationState).toBe('idle')

    // Deploy until the fictional improvement crosses the first threshold (never reads AQI).
    for (const { name } of INTERVENTIONS.filter((i) => i.id !== 'greenSpaces')) {
      if (name === first) fireEvent.click(deployOf(first))
      else stageAndDeploy(name)
      if (Number(battle().targetForm) < 4) break
    }
    const target = Number(battle().targetForm)
    expect(target).toBeLessThan(4)
    expect(battle().creatureCommittedForm).toBe('4') // nothing changes before the impact delay

    await waitFor(() => expect(view().dataset.formNumber).toBe(String(target)), WAIT)
    await waitFor(() => expect(screen.getAllByTestId(/^creature-renderer-/)).toHaveLength(1), WAIT)
    expect(screen.getByTestId(`creature-renderer-${target}`)).toBeInTheDocument()

    // One polite caption is the only live region. The creature view adds none.
    expect(document.querySelectorAll('[aria-live="assertive"]')).toHaveLength(0)
    expect(screen.getByTestId('battle-caption')).toHaveAttribute('aria-live', 'polite')
    expect(view().querySelector('[aria-live], [role="status"]')).toBeNull()

    await waitFor(() => expect(['idle', 'defeat']).toContain(battle().creatureState), WAIT)
    fireEvent.click(screen.getByRole('button', { name: /reset/i }))
    expect(view().dataset.formNumber).toBe('4')
    expect(view().dataset.transforming).toBe('false')
    await waitFor(() => expect(screen.getAllByTestId(/^creature-renderer-/)).toHaveLength(1), WAIT)
    expect(screen.getByTestId('creature-renderer-4')).toBeInTheDocument()
    expect(screen.queryByTestId('victory-message')).toBeNull()
  })

  it('Reset with the same start form re-emerges the creature (new sceneEpoch layer key), no Transformation', async () => {
    renderAppWithAqi(175)
    await waitForStartForm(4)
    const steady = () => screen.getAllByTestId('creature-layer').find((l) => l.dataset.layerRole === 'steady')
    await waitFor(() => expect(steady()).toHaveAttribute('data-layer-key', 'banshee:0'), WAIT)
    fireEvent.click(screen.getByRole('button', { name: /reset/i }))
    // The old layer fades out while the new one (new key) emerges.
    const entering = view().querySelector('[data-layer-key="banshee:1"]')
    expect(entering).toHaveAttribute('data-layer-role', 'steady')
    expect(entering).toHaveAttribute('data-emerging', 'true')
    expect(screen.getByTestId('creature-emergence-fog')).toHaveAttribute('aria-hidden', 'true')
    expect(view().dataset.transforming).toBe('false')
    expect(battle().creatureState).toBe('idle')
  })

  it('shows the victory message at defeat, and draws the pending form for the defeat pose', async () => {
    renderAppWithAqi(175)
    await waitForStartForm(4)
    for (const { name } of INTERVENTIONS.filter((i) => i.id !== 'greenSpaces')) stageAndDeploy(name)
    expect(screen.getByTestId('victory-message')).toHaveTextContent(/Victory in the fictional simulation/)
    await waitFor(() => expect(view().dataset.animationState).toBe('defeat'), WAIT)
    expect(battle().creatureCommittedForm).toBe('4')
    expect(view().dataset.formNumber).toBe(battle().creaturePendingForm)
    expect(screen.getByTestId('creature-text-alternative')).toHaveTextContent(/State: defeated/)
    expect(screen.getAllByTestId('victory-message')).toHaveLength(1)
  })
})
