import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App.jsx'
import omFixture from './providers/__fixtures__/openMeteo.pune.json'
import { demoProvider } from './providers/demo/demoProvider.js'
import { openMeteoProvider } from './providers/openMeteo/client.js'
import { MODELLED_DISCLAIMER, DEMO_DISCLAIMER, INDIA_AQI_NOTE } from './data/disclaimers.js'
import { INTERVENTIONS } from './data/interventions.js'
import { LOCATION_STORAGE_KEY } from './utils/locationStorage.js'

const NOW = new Date('2026-11-24T05:00:00Z')
const PUNE = { name: 'Pune', region: 'Maharashtra', country: 'India', countryCode: 'IN', lat: 18.51957, lon: 73.85535 }
const CHAIN = { primary: null, secondary: 'openMeteo', last: 'demo' }

function memoryStorage(initial = {}) {
  const data = { ...initial }
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = String(v)
    },
  }
}

function modelledReading() {
  const out = openMeteoProvider.normalize({ ok: true, payload: omFixture }, { lat: 18.52, lon: 73.86, now: NOW })
  if (!out.ok) throw new Error('fixture must normalize')
  return out.reading
}

/** An Open-Meteo stand-in whose fetch results are scripted. No network. */
function scriptedOpenMeteo(results) {
  const queue = [...results]
  const fetchCurrent = vi.fn(async () => queue.shift() ?? { ok: false, code: 'unavailable' })
  return {
    id: 'openMeteo',
    dataType: 'modelled',
    attribution: openMeteoProvider.attribution,
    fetchCurrent,
    normalize: () => ({ ok: true, reading: modelledReading() }),
  }
}

function setup({ openMeteo, storage = memoryStorage(), geolocation, candidates = [PUNE] } = {}) {
  const searchLocations = vi.fn().mockResolvedValue({ ok: true, candidates })
  const airQualityOptions = { deps: { providers: { openMeteo, demo: demoProvider }, chain: CHAIN } }
  const user = userEvent.setup()
  render(
    <App
      airQualityOptions={airQualityOptions}
      searchLocations={searchLocations}
      geolocation={geolocation}
      storage={storage}
    />,
  )
  return { user, storage, searchLocations, openMeteo }
}

async function searchAndSelect(user, text = 'Pune', optionName = /Pune/) {
  await user.type(screen.getByRole('combobox', { name: /search for a city/i }), `${text}{Enter}`)
  await user.click(await screen.findByRole('option', { name: optionName }))
}

describe('App wiring: real readings, Demo Banner and retry', () => {
  it('makes no data request and shows the neutral prompt until a location is chosen', () => {
    const openMeteo = scriptedOpenMeteo([])
    setup({ openMeteo })
    expect(openMeteo.fetchCurrent).not.toHaveBeenCalled()
    expect(screen.getByTestId('reading-status')).toHaveAttribute('data-status', 'idle')
    expect(screen.getByTestId('status-copy')).toHaveTextContent(/search for a city/i)
    expect(screen.queryByTestId('demo-banner')).toBeNull()
  })

  it('shows the Demo Banner with the reason, and Retry repeats the real-provider attempt', async () => {
    const openMeteo = scriptedOpenMeteo([{ ok: false, code: 'timeout' }, { ok: false, code: 'timeout' }, { ok: true, payload: {} }])
    const { user } = setup({ openMeteo })
    await searchAndSelect(user)

    const banner = await screen.findByTestId('demo-banner')
    expect(within(banner).getByText('Demo Data.')).toBeInTheDocument()
    expect(screen.getByTestId('demo-reason')).toHaveTextContent('Open-Meteo: The data source did not respond in time.')
    expect(openMeteo.fetchCurrent).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId('reading-status')).toHaveAttribute('data-status', 'demo')
    expect(screen.getByTestId('reading-disclaimer')).toHaveTextContent(DEMO_DISCLAIMER)
    expect(screen.getByTestId('status-announcement')).toHaveTextContent(/^Using demo data: Open-Meteo/)

    // First retry: the real provider is attempted again and fails again, so the banner stays.
    await user.click(within(banner).getByRole('button', { name: 'Retry real data' }))
    await waitFor(() => expect(openMeteo.fetchCurrent).toHaveBeenCalledTimes(2))
    expect(await screen.findByTestId('demo-banner')).toBeInTheDocument()

    // Second retry succeeds: the banner goes away and a Modelled reading is shown.
    await user.click(within(screen.getByTestId('demo-banner')).getByRole('button', { name: 'Retry real data' }))
    await waitFor(() => expect(openMeteo.fetchCurrent).toHaveBeenCalledTimes(3))
    await waitFor(() => expect(screen.queryByTestId('demo-banner')).toBeNull())
    expect(screen.getByTestId('reading-status')).toHaveAttribute('data-status', 'modelled')
  })

  it('shows a Modelled reading with full provenance, Unavailable pollutants, disclaimers and the India note', async () => {
    const openMeteo = scriptedOpenMeteo([{ ok: true, payload: {} }])
    const { user } = setup({ openMeteo })
    await searchAndSelect(user)

    await screen.findByTestId('actual-aqi')
    expect(screen.getByTestId('actual-aqi')).toHaveTextContent('118')
    expect(screen.getByTestId('data-type-label')).toHaveTextContent('Modelled')
    expect(screen.getByTestId('prov-source')).toHaveTextContent(/Open-Meteo/)
    expect(screen.getByTestId('prov-station')).toHaveTextContent(/grid cell/i)
    expect(screen.getByTestId('prov-distance')).toBeInTheDocument()
    expect(screen.getByTestId('prov-timestamp')).toHaveTextContent('2026-11-24 09:00 (UTC+05:30)')
    expect(screen.getByTestId('prov-data-type')).toHaveTextContent('Modelled')
    expect(screen.getByTestId('prov-standard')).toHaveTextContent('US EPA AQI')
    expect(screen.getByTestId('prov-attribution')).toHaveTextContent(/CAMS/)
    expect(screen.getByTestId('pollutant-o3')).toHaveTextContent('Unavailable')
    expect(screen.getByTestId('pollutant-pm25')).toHaveTextContent('41.2')
    expect(screen.getByTestId('reading-disclaimer')).toHaveTextContent(MODELLED_DISCLAIMER)
    expect(screen.getByTestId('india-note')).toHaveTextContent(INDIA_AQI_NOTE)
    expect(screen.getByTestId('status-announcement')).toHaveTextContent('Showing modelled estimate')
    expect(screen.queryByTestId('demo-banner')).toBeNull()
    expect(screen.getByRole('button', { name: 'Retry real data' })).toBeInTheDocument()
  })

  it('persists only label and 2-decimal coordinates, and never stores a reading', async () => {
    const openMeteo = scriptedOpenMeteo([{ ok: true, payload: {} }])
    const { user, storage } = setup({ openMeteo })
    await searchAndSelect(user)
    await screen.findByTestId('actual-aqi')
    expect(Object.keys(storage.data)).toEqual([LOCATION_STORAGE_KEY])
    expect(JSON.parse(storage.data[LOCATION_STORAGE_KEY])).toEqual({
      label: 'Pune, Maharashtra, India',
      countryCode: 'IN',
      lat: 18.52,
      lon: 73.86,
    })
  })

  it('restores a saved location and requests a fresh reading', async () => {
    const openMeteo = scriptedOpenMeteo([{ ok: true, payload: {} }])
    const storage = memoryStorage({
      [LOCATION_STORAGE_KEY]: JSON.stringify({ label: 'Pune, Maharashtra, India', lat: 18.52, lon: 73.86 }),
    })
    setup({ openMeteo, storage })
    await screen.findByTestId('actual-aqi')
    expect(openMeteo.fetchCurrent).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId('selected-location')).toHaveTextContent('Pune, Maharashtra, India')
  })

  it('requests geolocation only after "Use my location" is pressed, and stores rounded coordinates', async () => {
    const openMeteo = scriptedOpenMeteo([{ ok: true, payload: {} }])
    const getCurrentPosition = vi.fn((success) => success({ coords: { latitude: 28.613939, longitude: 77.209021 } }))
    const { user, storage } = setup({ openMeteo, geolocation: { getCurrentPosition } })
    expect(getCurrentPosition).not.toHaveBeenCalled()
    expect(openMeteo.fetchCurrent).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Use my location' }))
    expect(getCurrentPosition).toHaveBeenCalledTimes(1)
    await screen.findByTestId('actual-aqi')
    expect(JSON.parse(storage.data[LOCATION_STORAGE_KEY])).toEqual({ label: 'My location', lat: 28.61, lon: 77.21 })
    expect(openMeteo.fetchCurrent.mock.calls[0][0]).toMatchObject({ lat: 28.61, lon: 77.21 })
  })

  it.each([
    ['inside India (Delhi)', 28.613939, 77.209021],
    ['Kathmandu', 27.7172, 85.324],
    ['Dhaka', 23.8103, 90.4125],
  ])('shows no India note for device coordinates %s, because the country is unknown', async (_name, latitude, longitude) => {
    const openMeteo = scriptedOpenMeteo([{ ok: true, payload: {} }])
    const getCurrentPosition = vi.fn((success) => success({ coords: { latitude, longitude } }))
    const { user } = setup({ openMeteo, geolocation: { getCurrentPosition } })
    await user.click(screen.getByRole('button', { name: 'Use my location' }))
    await screen.findByTestId('actual-aqi')
    expect(screen.queryByTestId('india-note')).toBeNull()
  })

  it('shows no India note for a searched place outside India', async () => {
    const openMeteo = scriptedOpenMeteo([{ ok: true, payload: {} }])
    const PARIS = { name: 'Paris', region: 'Île-de-France', country: 'France', countryCode: 'FR', lat: 48.85, lon: 2.35 }
    const { user, storage } = setup({ openMeteo, candidates: [PARIS] })
    await searchAndSelect(user, 'Paris', /Paris/)
    await screen.findByTestId('actual-aqi')
    expect(screen.queryByTestId('india-note')).toBeNull()
    expect(JSON.parse(storage.data[LOCATION_STORAGE_KEY]).countryCode).toBe('FR')
  })

  it('restores a saved location with a country code and shows the India note', async () => {
    const openMeteo = scriptedOpenMeteo([{ ok: true, payload: {} }])
    const storage = memoryStorage({
      [LOCATION_STORAGE_KEY]: JSON.stringify({ label: 'Pune, Maharashtra, India', countryCode: 'IN', lat: 18.52, lon: 73.86 }),
    })
    setup({ openMeteo, storage })
    await screen.findByTestId('actual-aqi')
    expect(screen.getByTestId('india-note')).toHaveTextContent(INDIA_AQI_NOTE)
  })

  it('restores an old saved entry without a country code and keeps the label-based note', async () => {
    const openMeteo = scriptedOpenMeteo([{ ok: true, payload: {} }])
    const storage = memoryStorage({
      [LOCATION_STORAGE_KEY]: JSON.stringify({ label: 'Pune, Maharashtra, India', lat: 18.52, lon: 73.86 }),
    })
    setup({ openMeteo, storage })
    await screen.findByTestId('actual-aqi')
    expect(screen.getByTestId('india-note')).toHaveTextContent(INDIA_AQI_NOTE)
  })

  it('restores a saved device location without an India note', async () => {
    const openMeteo = scriptedOpenMeteo([{ ok: true, payload: {} }])
    const storage = memoryStorage({
      [LOCATION_STORAGE_KEY]: JSON.stringify({ label: 'My location', lat: 28.61, lon: 77.21 }),
    })
    setup({ openMeteo, storage })
    await screen.findByTestId('actual-aqi')
    expect(screen.queryByTestId('india-note')).toBeNull()
  })
  it('clears the deployment on a new location and shows the start form from the demo reading', async () => {
    const openMeteo = scriptedOpenMeteo([{ ok: false, code: 'timeout' }, { ok: false, code: 'timeout' }])
    const { user } = setup({ openMeteo })
    await searchAndSelect(user)
    await screen.findByTestId('demo-banner')
    // Start form comes from the reading category only; improvement 0 keeps the target at the start form.
    const state = screen.getByTestId('battle-state')
    const startForm = state.dataset.targetForm
    expect(startForm).not.toBe('')

    const name = INTERVENTIONS[0].name
    await user.click(screen.getByRole('switch', { name: new RegExp(name) }))
    await user.click(screen.getByRole('button', { name: new RegExp(`^Deploy ${name}`) }))
    expect(screen.getByTestId('active-list')).toBeInTheDocument()
    const deployedScore = Number(screen.getByTestId('simulated-score').dataset.value)
    expect(deployedScore).toBeLessThan(100)

    await user.clear(screen.getByRole('combobox', { name: /search for a city/i }))
    await searchAndSelect(user)
    await waitFor(() => expect(screen.getByTestId('dashboard-empty')).toBeInTheDocument())
    expect(Number(screen.getByTestId('simulated-score').dataset.value)).toBe(100)
    expect(screen.getByTestId(`status-${INTERVENTIONS[0].id}`)).toHaveTextContent('Not deployed')
    expect(screen.getByTestId('battle-state').dataset.defeated).toBe('false')
  })

  it('keeps search and the Arsenal operable during failures, and resets selections on a new location', async () => {
    const openMeteo = scriptedOpenMeteo([{ ok: false, code: 'timeout' }, { ok: false, code: 'timeout' }])
    const { user } = setup({ openMeteo })
    const name = INTERVENTIONS[0].name
    const sw = screen.getByRole('switch', { name: new RegExp(name) })
    await user.click(sw)
    expect(sw).toBeChecked()

    await searchAndSelect(user)
    await screen.findByTestId('demo-banner')
    expect(screen.getByRole('combobox', { name: /search for a city/i })).toBeEnabled()
    expect(screen.getByRole('switch', { name: new RegExp(name) })).not.toBeChecked() // selections reset
    await user.click(screen.getByRole('switch', { name: new RegExp(name) }))
    expect(screen.getByRole('switch', { name: new RegExp(name) })).toBeChecked()
  })
})

