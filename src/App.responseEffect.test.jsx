import { describe, it, expect, vi, afterEach } from 'vitest'
import { act, cleanup, render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App.jsx'
import omFixture from './providers/__fixtures__/openMeteo.pune.json'
import { demoProvider } from './providers/demo/demoProvider.js'
import { openMeteoProvider } from './providers/openMeteo/client.js'
import { INTERVENTIONS } from './data/interventions.js'
import { LOCATION_STORAGE_KEY } from './utils/locationStorage.js'
import { RESPONSE_EFFECT_DURATION_MS, RESPONSE_EFFECT_MIN_GAP_MS } from './visuals/constants.js'

const NOW = new Date('2026-11-24T05:00:00Z')
const CHAIN = { primary: null, secondary: 'openMeteo', last: 'demo' }
const SAVED = { [LOCATION_STORAGE_KEY]: JSON.stringify({ label: 'Pune, Maharashtra, India', countryCode: 'IN', lat: 18.52, lon: 73.86 }) }
const PUNE = { name: 'Pune', region: 'Maharashtra', country: 'India', countryCode: 'IN', lat: 18.51957, lon: 73.85535 }
const WAIT = { timeout: 4000 }

function modelledReading() {
  const out = openMeteoProvider.normalize({ ok: true, payload: omFixture }, { lat: 18.52, lon: 73.86, now: NOW })
  if (!out.ok) throw new Error('fixture must normalize')
  return out.reading
}

async function renderLoadedApp(searchLocations = vi.fn()) {
  const openMeteo = {
    id: 'openMeteo',
    dataType: 'modelled',
    attribution: openMeteoProvider.attribution,
    fetchCurrent: vi.fn(async () => ({ ok: true, payload: {} })),
    normalize: () => ({ ok: true, reading: modelledReading() }),
  }
  const data = { ...SAVED }
  const storage = { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => void (data[k] = String(v)) }
  const airQualityOptions = { deps: { providers: { openMeteo, demo: demoProvider }, chain: CHAIN } }
  render(<App airQualityOptions={airQualityOptions} storage={storage} searchLocations={searchLocations} />)
  await screen.findByTestId('actual-aqi')
  await waitFor(() => expect(screen.getByTestId('battle-state').dataset.creatureState).toBe('idle'), WAIT)
}

const effects = () => screen.queryAllByTestId('response-effect')
const effect = () => screen.queryByTestId('response-effect')
const nameOf = (id) => INTERVENTIONS.find((i) => i.id === id).name
const toggleOf = (id) => screen.getByRole('switch', { name: new RegExp(nameOf(id)) })
const sliderOf = (id) => screen.getByRole('slider', { name: new RegExp(nameOf(id)) })
const deployOf = (id) => screen.getByRole('button', { name: new RegExp(`^Deploy ${nameOf(id)}`) })
const withdrawOf = (id) => screen.getByRole('button', { name: new RegExp(`^Withdraw ${nameOf(id)}`) })
const stage = (id, intensity) => {
  fireEvent.change(sliderOf(id), { target: { value: String(intensity) } })
}
const advance = (ms) => act(() => vi.advanceTimersByTime(ms))

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('response effects in the App', () => {
  it('plays the effect of an accepted Deploy once, then unmounts it by RESPONSE_EFFECT_DURATION_MS', async () => {
    await renderLoadedApp()
    vi.useFakeTimers()
    fireEvent.click(toggleOf('trafficReduction'))
    stage('trafficReduction', 60)
    expect(effect()).toBeNull()
    fireEvent.click(deployOf('trafficReduction'))
    expect(effects()).toHaveLength(1)
    expect(effect()).toHaveAttribute('data-effect-id', 'trafficReduction')
    expect(effect()).toHaveAttribute('aria-hidden', 'true')
    const token = effect().dataset.effectToken
    advance(RESPONSE_EFFECT_DURATION_MS - 1)
    expect(effect()).toHaveAttribute('data-effect-token', token)
    advance(1)
    expect(effect()).toBeNull()
    advance(3000)
    expect(effect()).toBeNull()
  })

  it('plays nothing for Toggle, slider or staged intensity changes, and the caption stays unchanged', async () => {
    await renderLoadedApp()
    vi.useFakeTimers()
    const before = screen.getByTestId('battle-caption').textContent
    fireEvent.click(toggleOf('greenSpaces'))
    stage('greenSpaces', 40)
    stage('greenSpaces', 80)
    fireEvent.click(toggleOf('greenSpaces'))
    expect(effect()).toBeNull()
    expect(screen.getByTestId('battle-caption').textContent).toBe(before)
  })

  it('plays nothing for an ignored Deploy (not selected, same intensity)', async () => {
    await renderLoadedApp()
    vi.useFakeTimers()
    fireEvent.click(deployOf('wasteBurning')) // not selected
    expect(effect()).toBeNull()
    fireEvent.click(toggleOf('wasteBurning'))
    stage('wasteBurning', 50)
    fireEvent.click(deployOf('wasteBurning'))
    expect(effects()).toHaveLength(1)
    advance(RESPONSE_EFFECT_DURATION_MS)
    expect(effect()).toBeNull()
    fireEvent.click(deployOf('wasteBurning')) // same intensity
    expect(effect()).toBeNull()
  })

  it('plays nothing for a Deploy that lowers the contribution', async () => {
    await renderLoadedApp()
    vi.useFakeTimers()
    fireEvent.click(toggleOf('cleanerEnergy'))
    stage('cleanerEnergy', 80)
    fireEvent.click(deployOf('cleanerEnergy'))
    expect(effect()).toHaveAttribute('data-effect-id', 'cleanerEnergy')
    advance(RESPONSE_EFFECT_MIN_GAP_MS)
    stage('cleanerEnergy', 30)
    fireEvent.click(deployOf('cleanerEnergy'))
    expect(effect()).toBeNull()
    // Raising it again plays it again.
    stage('cleanerEnergy', 90)
    fireEvent.click(deployOf('cleanerEnergy'))
    expect(effect()).toHaveAttribute('data-effect-id', 'cleanerEnergy')
  })

  it('plays nothing for a Withdraw, and a Reset removes a running effect at once', async () => {
    await renderLoadedApp()
    vi.useFakeTimers()
    fireEvent.click(toggleOf('industrialControls'))
    stage('industrialControls', 70)
    fireEvent.click(deployOf('industrialControls'))
    advance(RESPONSE_EFFECT_MIN_GAP_MS)
    expect(effect()).toBeNull()
    fireEvent.click(withdrawOf('industrialControls'))
    expect(effect()).toBeNull()

    fireEvent.click(deployOf('industrialControls'))
    expect(effect()).toHaveAttribute('data-effect-id', 'industrialControls')
    advance(200)
    fireEvent.click(screen.getByRole('button', { name: /reset/i }))
    expect(effect()).toBeNull()
    advance(3000)
    expect(effect()).toBeNull()
  })

  it('a second Deploy inside the minimum gap keeps the running effect, and one after the gap plays (flash safety)', async () => {
    await renderLoadedApp()
    vi.useFakeTimers()
    fireEvent.click(toggleOf('trafficReduction'))
    stage('trafficReduction', 50)
    fireEvent.click(deployOf('trafficReduction'))
    const token = effect().dataset.effectToken
    advance(500)
    fireEvent.click(toggleOf('constructionDust'))
    stage('constructionDust', 50)
    fireEvent.click(deployOf('constructionDust'))
    expect(effects()).toHaveLength(1)
    expect(effect()).toHaveAttribute('data-effect-id', 'trafficReduction')
    expect(effect()).toHaveAttribute('data-effect-token', token)
    advance(RESPONSE_EFFECT_MIN_GAP_MS)
    stage('constructionDust', 70)
    fireEvent.click(deployOf('constructionDust'))
    expect(effect()).toHaveAttribute('data-effect-id', 'constructionDust')
  })

  it('does not trigger an attack or any extra creature phase because of the effect', async () => {
    await renderLoadedApp()
    const seen = new Set()
    const state = screen.getByTestId('battle-state')
    const observer = new MutationObserver(() => seen.add(state.dataset.creatureState))
    observer.observe(state, { attributes: true, attributeFilter: ['data-creature-state'] })
    fireEvent.click(toggleOf('greenSpaces'))
    stage('greenSpaces', 30)
    fireEvent.click(deployOf('greenSpaces'))
    expect(effect()).toHaveAttribute('data-effect-id', 'greenSpaces')
    await waitFor(() => expect(effect()).toBeNull(), WAIT)
    await new Promise((resolve) => setTimeout(resolve, 600))
    observer.disconnect()
    expect(seen.has('attack')).toBe(false)
  })

  it('removes a running effect when the location changes', async () => {
    const searchLocations = vi.fn().mockResolvedValue({ ok: true, candidates: [PUNE] })
    await renderLoadedApp(searchLocations)
    const user = userEvent.setup({ delay: null })
    fireEvent.click(toggleOf('trafficReduction'))
    stage('trafficReduction', 50)
    fireEvent.click(deployOf('trafficReduction'))
    expect(effect()).not.toBeNull()
    await user.type(screen.getByRole('combobox', { name: /search for a city/i }), 'Pune{Enter}')
    const option = await screen.findByRole('option', { name: /Pune/ })
    // Still inside the effect's duration, so a removal can only come from the location change.
    expect(effect()).not.toBeNull()
    await user.click(option)
    expect(effect()).toBeNull()
  })
})
