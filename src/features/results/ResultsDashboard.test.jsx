import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ResultsDashboard from './ResultsDashboard.jsx'
import App from '../../App.jsx'
import { INTERVENTIONS } from '../../data/interventions.js'
import { ILLUSTRATIVE_DISCLAIMER, DEMO_DISCLAIMER } from '../../data/disclaimers.js'
import { runSimulation } from '../../simulation/runSimulation.js'
import { demoProvider } from '../../providers/demo/demoProvider.js'

function setup(activeIds = []) {
  const selections = {}
  for (const { id } of INTERVENTIONS) {
    const active = activeIds.includes(id)
    selections[id] = { active, intensity: active ? 50 : 0, lastIntensity: 0 }
  }
  const simulation = runSimulation(
    Object.entries(selections).map(([id, s]) => ({ id, active: s.active, intensity: s.intensity })),
  )
  return render(<ResultsDashboard simulation={simulation} selections={selections} interventions={INTERVENTIONS} />)
}

describe('ResultsDashboard presentation', () => {
  it('uses the Requirement 8.3 empty-state copy (select an ability and press Deploy)', () => {
    setup()
    expect(screen.getByTestId('dashboard-empty')).toHaveTextContent(/select an ability and press Deploy/i)
    expect(screen.getByTestId('chart-empty')).toHaveTextContent(/select an ability and press Deploy/i)
  })

  it('compact mode drops the heading, the disclaimer and the live region but keeps every value', () => {
    const selections = {}
    for (const { id } of INTERVENTIONS) selections[id] = { active: id === 'greenSpaces', intensity: id === 'greenSpaces' ? 50 : 0 }
    const simulation = runSimulation(INTERVENTIONS.map(({ id }) => ({ id, ...selections[id] })))
    render(<ResultsDashboard simulation={simulation} selections={selections} interventions={INTERVENTIONS} presentation="compact" />)
    expect(screen.queryByRole('heading', { name: /Results/ })).toBeNull()
    expect(screen.queryByTestId('illustrative-disclaimer')).toBeNull()
    expect(screen.getByTestId('results-live-region')).not.toHaveAttribute('aria-live')
    expect(screen.getByTestId('severity-level')).toBeInTheDocument()
    expect(screen.getByTestId('contribution-table')).toBeInTheDocument()
  })
})

describe('ResultsDashboard', () => {
  it('shows empty states, the disclaimer and baseline when nothing is active', () => {
    setup()
    expect(screen.getByTestId('dashboard-empty')).toBeInTheDocument()
    expect(screen.getByTestId('chart-empty')).toBeInTheDocument()
    expect(screen.getByTestId('illustrative-disclaimer')).toHaveTextContent(ILLUSTRATIVE_DISCLAIMER)
    expect(screen.getByTestId('simulated-score').dataset.value).toBe('100')
    expect(screen.getByTestId('improvement-percentage').parentElement).toHaveTextContent(/lower simulated burden/)
  })

  it('lists active interventions and a text table with the chart unit', () => {
    setup(['trafficReduction', 'greenSpaces'])
    expect(screen.queryByTestId('dashboard-empty')).toBeNull()
    expect(screen.getByTestId('active-list').children.length).toBe(2)
    expect(screen.getByTestId('contribution-table')).toHaveTextContent('Simulated score points')
    expect(Number(screen.getByTestId('simulated-score').dataset.value)).toBeLessThan(100)
    expect(screen.getByTestId('results-live-region')).toHaveAttribute('aria-live', 'polite')
  })
})

// A saved location plus a real provider that fails puts the app in Demo Data fallback, with no network.
function renderInDemoFallback() {
  const failingOpenMeteo = {
    id: 'openMeteo',
    dataType: 'modelled',
    fetchCurrent: async () => ({ ok: false, code: 'timeout' }),
    normalize: () => ({ ok: false, code: 'invalid_response' }),
  }
  const stored = JSON.stringify({ label: 'Pune, Maharashtra, India', lat: 18.52, lon: 73.86 })
  const storage = { getItem: () => stored, setItem: () => {} }
  const airQualityOptions = {
    deps: {
      providers: { openMeteo: failingOpenMeteo, demo: demoProvider },
      chain: { primary: null, secondary: 'openMeteo', last: 'demo' },
    },
  }
  return render(<App airQualityOptions={airQualityOptions} storage={storage} />)
}

describe('App demo labelling and reset', () => {
  it('labels demo data in the panel, shows the banner, and keeps AQI out of the dashboard', async () => {
    renderInDemoFallback()
    expect(await screen.findByTestId('demo-banner')).toHaveTextContent(/did not respond in time/)
    expect(screen.getByTestId('data-type-label')).toHaveTextContent('Demo Data')
    expect(screen.getByTestId('reading-disclaimer')).toHaveTextContent(DEMO_DISCLAIMER)
    expect(screen.getByTestId('actual-aqi')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: /Results/ })).not.toHaveTextContent(/AQI/)
  })

  it('reset clears selections and keeps the reading', async () => {
    const user = userEvent.setup()
    renderInDemoFallback()
    await screen.findByTestId('actual-aqi')
    const sw = screen.getByRole('switch', { name: new RegExp(INTERVENTIONS[0].name) })
    await user.click(sw)
    expect(screen.getByTestId('simulated-score').dataset.value).toBe('100') // staged only
    await user.click(screen.getByRole('button', { name: new RegExp(`^Deploy ${INTERVENTIONS[0].name}`) }))
    expect(Number(screen.getByTestId('simulated-score').dataset.value)).toBeLessThan(100)
    await user.click(screen.getByRole('button', { name: 'Reset arena' }))
    expect(sw).not.toBeChecked()
    expect(screen.getByTestId('simulated-score').dataset.value).toBe('100')
    expect(screen.getByTestId('actual-aqi')).toHaveTextContent('158')
  })
})
