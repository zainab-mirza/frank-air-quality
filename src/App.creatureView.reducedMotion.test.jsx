import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import App from './App.jsx'
import omFixture from './providers/__fixtures__/openMeteo.pune.json'
import { demoProvider } from './providers/demo/demoProvider.js'
import { openMeteoProvider } from './providers/openMeteo/client.js'
import { INTERVENTIONS } from './data/interventions.js'
import { LOCATION_STORAGE_KEY } from './utils/locationStorage.js'

// The user prefers reduced motion. Everything else is real.
vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => true }))

const NOW = new Date('2026-11-24T05:00:00Z')
const SAVED = { [LOCATION_STORAGE_KEY]: JSON.stringify({ label: 'Pune, Maharashtra, India', countryCode: 'IN', lat: 18.52, lon: 73.86 }) }
const WAIT = { timeout: 4000 }

function renderReduced() {
  const out = openMeteoProvider.normalize({ ok: true, payload: omFixture }, { lat: 18.52, lon: 73.86, now: NOW })
  const reading = { ...out.reading, reportedAqi: { ...out.reading.reportedAqi, value: 175 } }
  const openMeteo = {
    id: 'openMeteo',
    dataType: 'modelled',
    attribution: openMeteoProvider.attribution,
    fetchCurrent: vi.fn(async () => ({ ok: true, payload: {} })),
    normalize: () => ({ ok: true, reading }),
  }
  const data = { ...SAVED }
  const storage = { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => void (data[k] = String(v)) }
  const chain = { primary: null, secondary: 'openMeteo', last: 'demo' }
  render(<App airQualityOptions={{ deps: { providers: { openMeteo, demo: demoProvider }, chain } }} storage={storage} searchLocations={vi.fn()} />)
}

describe('Arena creature under the reduced-motion preference', () => {
  it('renders no looping class and no attack, yet the form and state still change on Deploy', async () => {
    renderReduced()
    const view = () => screen.getByTestId('creature-view')
    await waitFor(() => expect(view().dataset.formNumber).toBe('4'), WAIT)
    await waitFor(() => expect(screen.getAllByTestId('creature-motion-layer')).toHaveLength(1), WAIT)
    expect(view().dataset.reduceMotion).toBe('true')
    expect(document.querySelector('.creature-loop')).toBeNull()
    expect(screen.getByTestId('creature-motion-layer')).toHaveAttribute('data-looping', 'false')

    const seenStates = new Set()
    const observer = new MutationObserver(() => seenStates.add(view().dataset.animationState))
    observer.observe(view(), { attributes: true, attributeFilter: ['data-animation-state'] })

    for (const { name } of INTERVENTIONS.filter((i) => i.id !== 'greenSpaces')) {
      fireEvent.click(screen.getByRole('switch', { name: new RegExp(name) }))
      fireEvent.change(screen.getByRole('slider', { name: new RegExp(name) }), { target: { value: '100' } })
      fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Deploy ${name}`) }))
    }
    // The state changes (defeat here) and the form follows the pending target.
    await waitFor(() => expect(view().dataset.animationState).toBe('defeat'), WAIT)
    expect(Number(view().dataset.formNumber)).toBeLessThan(4)
    expect(document.querySelector('.creature-loop')).toBeNull()
    expect(seenStates.has('attack')).toBe(false)
    observer.disconnect()
  })

  it('replaces the response effect with a static highlight of at most 100 ms and no motion element', async () => {
    renderReduced()
    await waitFor(() => expect(screen.getAllByTestId('creature-motion-layer')).toHaveLength(1), WAIT)
    const { name } = INTERVENTIONS[0]
    fireEvent.click(screen.getByRole('switch', { name: new RegExp(name) }))
    fireEvent.change(screen.getByRole('slider', { name: new RegExp(name) }), { target: { value: '40' } })
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Deploy ${name}`) }))
    const frame = screen.getByTestId('response-effect')
    expect(frame).toHaveAttribute('data-mode', 'highlight')
    expect(screen.getAllByTestId('response-effect-highlight')).toHaveLength(1)
    expect(document.querySelector('[data-response-particle]')).toBeNull()
    await waitFor(() => expect(screen.queryByTestId('response-effect')).toBeNull(), { timeout: 100 + 400 })
  })})
