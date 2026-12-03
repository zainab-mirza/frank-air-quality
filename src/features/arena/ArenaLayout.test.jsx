import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import fs from 'node:fs'
import path from 'node:path'
import App from '../../App.jsx'
import ArenaLayout from './ArenaLayout.jsx'
import ProvenanceLine from './ProvenanceLine.jsx'
import {
  LAYOUT_ANCHORS,
  LAYOUT_BREAKPOINT_LG,
  LAYOUT_BREAKPOINT_MD,
  SKIP_LINKS,
} from './layoutConfig.js'
import { buildAirQualityView } from '../air-quality/airQualityView.js'
import { getDemoReading } from '../../hooks/initialThreat.js'
import { demoProvider } from '../../providers/demo/demoProvider.js'
import { ILLUSTRATIVE_DISCLAIMER } from '../../data/disclaimers.js'

const PUNE = { name: 'Pune', region: 'Maharashtra', country: 'India', countryCode: 'IN', lat: 18.51957, lon: 73.85535 }
const CHAIN = { primary: null, secondary: 'openMeteo', last: 'demo' }
const LOCATION = { label: 'Pune, Maharashtra, India', lat: 18.52, lon: 73.86, countryCode: 'IN' }

const stationReading = () => ({
  ...getDemoReading(),
  providerId: 'waqi',
  dataType: 'station_measured',
  stationName: 'Karve Road, Pune',
  measuredAt: '2026-11-24T09:00:00+05:30',
  attribution: [{ name: 'World Air Quality Index Project', url: 'https://waqi.info' }],
})
const modelledReading = () => ({
  ...getDemoReading(),
  providerId: 'openMeteo',
  dataType: 'modelled',
  stationName: null,
  measuredAt: '2026-11-24T05:00Z',
})

const STATES = {
  real: { status: 'success', reading: stationReading() },
  modelled: { status: 'modelledFallback', reading: modelledReading(), primaryOutcome: { code: 'unavailable' } },
  demo: { status: 'demoFallback', reading: getDemoReading(), reasons: [{ providerId: 'openMeteo', code: 'timeout' }] },
  stale: { status: 'stale', reading: { ...stationReading(), measuredAt: null } },
}

describe('layoutConfig', () => {
  it('uses the accepted breakpoints', () => {
    expect(LAYOUT_BREAKPOINT_MD).toBe(768)
    expect(LAYOUT_BREAKPOINT_LG).toBe(1024)
  })
})

describe('ProvenanceLine matches the Air Quality Panel view-model', () => {
  it.each(Object.keys(STATES))('shows the view-model fields for a %s reading', (name) => {
    const view = buildAirQualityView({ state: STATES[name], location: LOCATION, stationSourceConfigured: true })
    render(<ProvenanceLine view={view} />)
    const { provenance, dataType, aqi } = view
    expect(screen.getByTestId('provenance-data-type')).toHaveTextContent(dataType.label)
    expect(screen.getByTestId('provenance-source')).toHaveTextContent(provenance.sourceName)
    expect(screen.getByTestId('provenance-station')).toHaveTextContent(provenance.stationText)
    expect(screen.getByTestId('provenance-timestamp')).toHaveTextContent(provenance.timestampText)
    expect(screen.getByTestId('provenance-standard')).toHaveTextContent(aqi.kind === 'value' ? aqi.standardName : 'Unavailable')
    expect(screen.getByTestId('provenance-details-link')).toHaveAttribute('href', `#${LAYOUT_ANCHORS.airQuality}`)
    // Never a simulated value or an AQI number.
    expect(screen.getByTestId('provenance-line')).not.toHaveTextContent(/score points|simulated burden/i)
  })

  it('shows Timestamp unavailable when the reading has no timestamp', () => {
    const view = buildAirQualityView({ state: STATES.stale, location: LOCATION })
    render(<ProvenanceLine view={view} />)
    expect(screen.getByTestId('provenance-timestamp')).toHaveTextContent('Timestamp unavailable')
  })

  it.each([
    ['idle', { status: 'idle' }],
    ['loading', { status: 'loading' }],
    ['error', { status: 'error', code: 'timeout' }],
  ])('shows the existing status copy and no invented data for %s', (_name, state) => {
    const view = buildAirQualityView({ state, location: null })
    render(<ProvenanceLine view={view} />)
    expect(screen.getByTestId('provenance-status')).toHaveTextContent(view.statusLabel)
    expect(screen.queryByTestId('provenance-data-type')).toBeNull()
    expect(screen.queryByTestId('provenance-source')).toBeNull()
    if (view.copy) expect(screen.getByTestId('provenance-copy')).toHaveTextContent(view.copy)
    expect(screen.getByTestId('provenance-details-link')).toBeInTheDocument()
  })
})

describe('ArenaLayout shell', () => {
  const renderShell = (props = {}) =>
    render(
      <ArenaLayout
        search={<input aria-label="search stub" />}
        provenance={<p>prov</p>}
        status={<p>status stub</p>}
        stage={<section aria-label="stage stub">stage</section>}
        tray={<section aria-label="tray stub">tray</section>}
        results={<p>disclaimer stub</p>}
        reading={<section aria-label="reading stub">reading</section>}
        {...props}
      />,
    )

  it('renders slots in DOM order with named landmarks', () => {
    const { container } = renderShell()
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Data status' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Illustrative disclaimer and reset' })).toBeInTheDocument()
    const order = ['skip-links', 'arena-header', 'status-slot', 'stage-slot', 'tray-slot', 'results-slot', 'reading-slot', 'ai-slot']
    const nodes = order.map((id) => screen.getByTestId(id))
    for (let i = 1; i < nodes.length; i += 1) {
      expect(nodes[i - 1].compareDocumentPosition(nodes[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    }
    expect(container.querySelector('.fixed')).toBeNull()
    expect(container.innerHTML).not.toMatch(/\border-(\d|first|last)/)
  })

  it('renders the AI slot empty without a landmark, and names it when content is given', () => {
    const { unmount } = renderShell()
    expect(screen.getByTestId('ai-slot')).toBeEmptyDOMElement()
    expect(screen.queryByRole('region', { name: 'AI explanations' })).toBeNull()
    unmount()
    renderShell({ ai: <p>ai stub</p> })
    expect(within(screen.getByRole('region', { name: 'AI explanations' })).getByText('ai stub')).toBeInTheDocument()
  })

  it('omits the status slot when there is no status banner', () => {
    renderShell({ status: null })
    expect(screen.queryByTestId('status-slot')).toBeNull()
  })

  it('skip links point at ids that exist', () => {
    const { container } = renderShell()
    const links = within(screen.getByTestId('skip-links')).getAllByRole('link')
    expect(links.map((l) => l.textContent)).toEqual(SKIP_LINKS.map((l) => l.label))
    for (const link of links) {
      expect(container.querySelector(link.getAttribute('href'))).not.toBeNull()
    }
  })
})

describe('App composition through ArenaLayout', () => {
  function renderApp() {
    const searchLocations = vi.fn().mockResolvedValue({ ok: true, candidates: [PUNE] })
    const user = userEvent.setup()
    const storage = { getItem: () => null, setItem: () => {} }
    const ui = render(
      <App
        airQualityOptions={{ deps: { providers: { demo: demoProvider, openMeteo: { id: 'openMeteo', dataType: 'modelled', attribution: [], fetchCurrent: async () => ({ ok: false, code: 'timeout' }), normalize: () => ({ ok: false }) } }, chain: CHAIN } }}
        searchLocations={searchLocations}
        storage={storage}
      />,
    )
    return { user, ...ui }
  }

  it('orders header, stage, HUD, tray, disclaimer and Air Quality Panel, with the AI slot last, and keeps one visible power display', () => {
    renderApp()
    const order = [
      screen.getByTestId('arena-header'),
      screen.getByTestId('battle-state'),
      screen.getByTestId('battle-hud'),
      screen.getByTestId('ability-tray'),
      screen.getByTestId('illustrative-disclaimer'),
      screen.getByRole('region', { name: 'Actual air quality' }),
      screen.getByTestId('ai-slot'),
    ]
    for (let i = 1; i < order.length; i += 1) {
      expect(order[i - 1].compareDocumentPosition(order[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    }
    expect(screen.getByTestId('illustrative-disclaimer')).toHaveTextContent(ILLUSTRATIVE_DISCLAIMER)
    expect(within(screen.getByTestId('arena-header')).getByTestId('provenance-line')).toBeInTheDocument()
    // The HUD is the only visible simulated power display. The creature text alternative remains for screen readers.
    expect(screen.queryByTestId('frank-power-label')).toBeNull()
    expect(screen.getByTestId('power-meter')).toBeInTheDocument()
    expect(screen.getByTestId('creature-text-alternative')).toHaveTextContent(/Simulated power/)
    // The AI panel (task 4.3) now fills the AI slot, inside the named landmark.
    expect(within(screen.getByTestId('ai-slot')).getByRole('region', { name: 'AI explanations' })).toBeInTheDocument()
    expect(within(screen.getByTestId('ai-slot')).getByTestId('ai-panel')).toBeInTheDocument()
  })

  it('puts the Demo Banner before the stage and the header chip shows Demo Data', async () => {
    const { user } = renderApp()
    await user.type(screen.getByRole('combobox', { name: /search for a city/i }), 'Pune{Enter}')
    await user.click(await screen.findByRole('option', { name: /Pune/ }))
    const banner = await screen.findByTestId('demo-banner')
    expect(banner.compareDocumentPosition(screen.getByTestId('battle-state')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(within(screen.getByTestId('arena-header')).getByTestId('provenance-data-type')).toHaveTextContent('Demo Data')
    expect(within(banner).getByRole('button', { name: 'Retry real data' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Actual air quality' })).toBeInTheDocument()
  })

  it('layout files import no simulation, provider or AI code', () => {
    const dir = path.resolve(__dirname)
    for (const file of ['ArenaLayout.jsx', 'ProvenanceLine.jsx', 'layoutConfig.js']) {
      const text = fs.readFileSync(path.join(dir, file), 'utf8')
      expect(text).not.toMatch(/from\s+['"][^'"]*\/(simulation|providers|ai)\//)
    }
  })
})
