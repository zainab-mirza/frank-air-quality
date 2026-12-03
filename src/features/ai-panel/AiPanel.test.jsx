import { describe, expect, it, vi } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../../App.jsx'
import AiPanel, { AI_BUDGET_TEXT, AI_UNAVAILABLE_TEXT, EARLIER_SELECTIONS_LABEL, MISSION_DISABLED_TEXT } from './AiPanel.jsx'
import { INTERVENTIONS } from '../../data/interventions.js'
import { HEALTH_DISCLAIMER } from '../../data/disclaimers.js'
import { getHealthText } from '../../data/healthText.js'
import { demoProvider } from '../../providers/demo/demoProvider.js'
import { openMeteoProvider } from '../../providers/openMeteo/client.js'
import omFixture from '../../providers/__fixtures__/openMeteo.pune.json'
import { LOCATION_STORAGE_KEY } from '../../utils/locationStorage.js'

const NOW = new Date('2026-11-24T05:00:00Z')
const WAIT = { timeout: 4000 }
const [A, B] = [INTERVENTIONS[0].name, INTERVENTIONS[1].name]

const ok = (kind, output) => ({ json: async () => ({ ok: true, kind, provider: 'ai', output }) })
const failure = (code) => ({ json: async () => ({ ok: false, code }) })

/** Fake fetch for /api/ai. `answer(kind)` returns a response (or a promise of one). Records parsed bodies. */
function fakeFetch(answer = () => failure('ai_disabled')) {
  const bodies = []
  const fetchImpl = vi.fn(async (_url, init) => {
    const body = JSON.parse(init.body)
    bodies.push(body)
    return answer(body.kind, init)
  })
  return { fetchImpl, bodies }
}

function renderApp({ fetchImpl, value = 175, aiOptions } = {}) {
  const out = openMeteoProvider.normalize({ ok: true, payload: omFixture }, { lat: 18.52, lon: 73.86, now: NOW })
  const reading = { ...out.reading, reportedAqi: { ...out.reading.reportedAqi, value } }
  const openMeteo = {
    id: 'openMeteo',
    dataType: 'modelled',
    attribution: openMeteoProvider.attribution,
    fetchCurrent: vi.fn(async () => ({ ok: true, payload: {} })),
    normalize: () => ({ ok: true, reading }),
  }
  const data = { [LOCATION_STORAGE_KEY]: JSON.stringify({ label: 'Pune, Maharashtra, India', countryCode: 'IN', lat: 18.52, lon: 73.86 }) }
  const storage = { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => void (data[k] = String(v)) }
  const chain = { primary: null, secondary: 'openMeteo', last: 'demo' }
  return render(
    <App
      airQualityOptions={{ deps: { providers: { openMeteo, demo: demoProvider }, chain } }}
      storage={storage}
      searchLocations={vi.fn()}
      aiOptions={{ fetchImpl, ...aiOptions }}
    />,
  )
}

const panel = () => screen.getByTestId('ai-panel')
const kindsOf = (bodies) => bodies.map((b) => b.kind)
const toggleOf = (name) => screen.getByRole('switch', { name: new RegExp(name) })
const deploy = (name) => fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Deploy ${name}`) }))
const withdraw = (name) => fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Withdraw ${name}`) }))
const stage = (name, value) => {
  if (toggleOf(name).getAttribute('aria-checked') !== 'true') fireEvent.click(toggleOf(name))
  fireEvent.change(screen.getByRole('slider', { name: new RegExp(name) }), { target: { value: String(value) } })
}
async function loaded() {
  await screen.findByTestId('actual-aqi')
  await waitFor(() => expect(screen.getByTestId('ai-conditions-text')).toBeInTheDocument(), WAIT)
}

describe('AI panel in the App: layout, labels, separation', () => {
  it('sits in the AI slot inside the named landmark, with three separate labelled areas', async () => {
    const { fetchImpl } = fakeFetch()
    renderApp({ fetchImpl })
    await loaded()
    const region = within(screen.getByTestId('ai-slot')).getByRole('region', { name: 'AI explanations' })
    expect(within(region).getByTestId('ai-panel')).toBeInTheDocument()
    expect(within(screen.getByTestId('ai-conditions')).getByTestId('ai-conditions-label')).toHaveTextContent('Actual air quality')
    expect(within(screen.getByTestId('ai-strategy')).getByTestId('ai-strategy-label')).toHaveTextContent('Simulated strategy')
    expect(screen.getByTestId('ai-strategy')).toHaveTextContent('Illustrative, fictional simulation')
    expect(screen.getByTestId('ai-conditions-data-type')).toHaveTextContent('Modelled')
    // The Air Quality Panel keeps the only region named "Actual air quality".
    expect(screen.getAllByRole('region', { name: 'Actual air quality' })).toHaveLength(1)
    expect(screen.getByRole('region', { name: 'Conditions explanation' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Strategy explanation' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Mission' })).toBeInTheDocument()
  })

  it('takes health-category text from the static module, not from AI, and never sends it', async () => {
    const { fetchImpl, bodies } = fakeFetch((kind) => ok(kind, { text: 'A modelled estimate with no invented numbers.' }))
    renderApp({ fetchImpl, value: 175 })
    await waitFor(() => expect(screen.getByTestId('ai-provenance')).toHaveAttribute('data-source', 'ai'), WAIT)
    expect(screen.getByTestId('ai-health-text')).toHaveTextContent(getHealthText('us_epa', 'unhealthy'))
    expect(screen.getByTestId('ai-health-text')).toHaveTextContent(HEALTH_DISCLAIMER)
    expect(screen.getByTestId('ai-conditions-text')).not.toHaveTextContent(getHealthText('us_epa', 'unhealthy'))
    expect(bodies[0].facts.healthText).toBeNull()
  })

  it('shows the mock first (labelled Mock explanation) while pending, then AI-generated when valid', async () => {
    let release
    const gate = new Promise((resolve) => (release = resolve))
    const { fetchImpl, bodies } = fakeFetch(async (kind) => {
      await gate
      return ok(kind, { text: 'A modelled estimate with no invented numbers.' })
    })
    renderApp({ fetchImpl })
    await loaded()
    expect(screen.getByTestId('ai-provenance')).toHaveTextContent('Mock explanation')
    expect(screen.getByTestId('ai-conditions-loading')).toBeInTheDocument()
    expect(screen.getByTestId('ai-conditions-text')).toHaveTextContent(/Modelled estimate/)
    expect(screen.getByTestId('ai-conditions')).toHaveAttribute('aria-busy', 'true')
    // The arsenal stays operable while the request is pending.
    fireEvent.click(toggleOf(A))
    expect(toggleOf(A)).toHaveAttribute('aria-checked', 'true')
    release()
    await waitFor(() => expect(screen.getByTestId('ai-provenance')).toHaveTextContent('AI-generated'), WAIT)
    expect(screen.getByTestId('ai-conditions-text')).toHaveTextContent('A modelled estimate with no invented numbers.')
    expect(screen.queryByTestId('ai-conditions-loading')).toBeNull()
    expect(kindsOf(bodies)).toEqual(['conditions'])
  })

  it.each([
    ['ai_disabled', () => failure('ai_disabled')],
    ['rate_limited', () => failure('rate_limited')],
    ['upstream_error', () => failure('upstream_error')],
    ['network error', () => { throw new TypeError('offline') }],
    ['invalid AI output', (kind) => ok(kind, { text: 'The AQI is 999.' })],
  ])('keeps the labelled mock and a short status after: %s', async (_name, answer) => {
    const { fetchImpl } = fakeFetch(answer)
    renderApp({ fetchImpl })
    await waitFor(() => expect(screen.getByTestId('ai-conditions-status')).toHaveTextContent(AI_UNAVAILABLE_TEXT), WAIT)
    expect(screen.getByTestId('ai-provenance')).toHaveTextContent('Mock explanation')
    expect(screen.getByTestId('ai-conditions-text')).toHaveTextContent(/Modelled estimate/)
  })
})

describe('AI request policy in the App', () => {
  it('asks once per loaded reading, and issues no request for toggle, slider, staged change, Deploy, Withdraw or Reset', async () => {
    const { fetchImpl, bodies } = fakeFetch()
    renderApp({ fetchImpl })
    await loaded()
    expect(kindsOf(bodies)).toEqual(['conditions'])

    fireEvent.click(toggleOf(A))
    fireEvent.change(screen.getByRole('slider', { name: new RegExp(A) }), { target: { value: '80' } })
    deploy(A)
    stage(B, 40)
    deploy(B)
    fireEvent.change(screen.getByRole('slider', { name: new RegExp(A) }), { target: { value: '20' } })
    withdraw(B)
    fireEvent.click(screen.getByRole('button', { name: 'Reset arena' }))
    expect(kindsOf(bodies)).toEqual(['conditions'])
  })

  it('asks for a strategy only on "Explain my strategy", and for a mission only on "Generate mission"', async () => {
    const { fetchImpl, bodies } = fakeFetch((kind) =>
      kind === 'strategy'
        ? ok(kind, { text: 'You deployed a fictional intervention.' })
        : kind === 'mission'
          ? ok(kind, { title: 'Take the bus', description: 'Try public transport this week.', action: 'Plan one trip by bus.' })
          : failure('ai_disabled'),
    )
    renderApp({ fetchImpl })
    await loaded()
    stage(A, 70)
    deploy(A)
    expect(kindsOf(bodies)).toEqual(['conditions'])
    expect(screen.getByTestId('ai-strategy-hint')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Explain my strategy' }))
    expect(screen.getByTestId('ai-strategy-text')).toHaveTextContent(/fictional simulation/) // mock at once
    await waitFor(() => expect(within(screen.getByTestId('ai-strategy')).getByTestId('ai-provenance')).toHaveAttribute('data-source', 'ai'), WAIT)
    expect(screen.getByTestId('ai-strategy-text')).toHaveTextContent('You deployed a fictional intervention.')

    fireEvent.click(screen.getByRole('button', { name: 'Generate mission' }))
    await waitFor(() => expect(within(screen.getByTestId('ai-mission')).getByTestId('ai-provenance')).toHaveTextContent('AI-generated'), WAIT)
    expect(screen.getByTestId('ai-mission-text')).toHaveTextContent('Take the bus')
    expect(kindsOf(bodies)).toEqual(['conditions', 'strategy', 'mission'])

    // Request separation, asserted on the bodies that left the browser.
    const [conditions, strategy, mission] = bodies.map((b) => JSON.stringify(b.facts))
    expect(conditions).not.toMatch(/BurdenScore|improvement|contribution|interventions/i)
    for (const text of [strategy, mission]) {
      expect(text).not.toMatch(/measuredAqi|modelledAqi|demoAqi|pollutants|sourceName|stationName|dataType|healthText/i)
    }
    for (const text of [conditions, strategy, mission]) {
      expect(text).not.toMatch(/creature|formNumber|animationState|powerLevel|hurtTier|transformation|startForm/i)
    }
  })

  it('shows "Based on earlier selections" when the deployed set changes, not for staged-only changes, with no request', async () => {
    const { fetchImpl, bodies } = fakeFetch()
    renderApp({ fetchImpl })
    await loaded()
    stage(A, 70)
    deploy(A)
    fireEvent.click(screen.getByRole('button', { name: 'Explain my strategy' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate mission' }))
    await waitFor(() => expect(screen.getByTestId('ai-strategy-status')).toBeInTheDocument(), WAIT)
    expect(kindsOf(bodies)).toEqual(['conditions', 'strategy', 'mission'])
    expect(screen.queryByText(EARLIER_SELECTIONS_LABEL)).toBeNull()

    // Staged-only changes: no marker, no request.
    stage(B, 60)
    fireEvent.change(screen.getByRole('slider', { name: new RegExp(A) }), { target: { value: '10' } })
    fireEvent.click(toggleOf(A))
    expect(screen.queryByText(EARLIER_SELECTIONS_LABEL)).toBeNull()

    // Deploy changes the deployed set: both texts are marked, nothing is requested.
    deploy(B)
    expect(screen.getAllByText(EARLIER_SELECTIONS_LABEL)).toHaveLength(2)
    expect(within(screen.getByTestId('ai-strategy')).getByTestId('ai-strategy-earlier')).toBeInTheDocument()
    expect(within(screen.getByTestId('ai-mission')).getByTestId('ai-mission-earlier')).toBeInTheDocument()
    expect(kindsOf(bodies)).toEqual(['conditions', 'strategy', 'mission'])

    // Withdraw back to the original deployed set: no longer earlier.
    withdraw(B)
    expect(screen.queryByText(EARLIER_SELECTIONS_LABEL)).toBeNull()
    deploy(B)
    expect(screen.getAllByText(EARLIER_SELECTIONS_LABEL)).toHaveLength(2)

    // Regenerate is an explicit request, and clears the marker.
    fireEvent.click(screen.getByRole('button', { name: 'Regenerate strategy explanation' }))
    expect(kindsOf(bodies)).toEqual(['conditions', 'strategy', 'mission', 'strategy'])
    expect(screen.queryByTestId('ai-strategy-earlier')).toBeNull()
  })

  it('Reset clears the explanation and the mission, and issues no request', async () => {
    const { fetchImpl, bodies } = fakeFetch()
    renderApp({ fetchImpl })
    await loaded()
    stage(A, 70)
    deploy(A)
    fireEvent.click(screen.getByRole('button', { name: 'Explain my strategy' }))
    fireEvent.click(screen.getByRole('button', { name: 'Generate mission' }))
    expect(screen.getByTestId('ai-strategy-text')).toBeInTheDocument()
    expect(screen.getByTestId('ai-mission-text')).toBeInTheDocument()
    const before = bodies.length
    fireEvent.click(screen.getByRole('button', { name: 'Reset arena' }))
    expect(screen.queryByTestId('ai-strategy-text')).toBeNull()
    expect(screen.queryByTestId('ai-mission-text')).toBeNull()
    expect(bodies).toHaveLength(before)
  })

  it('stops requesting when the session budget is spent and says so', async () => {
    const { fetchImpl, bodies } = fakeFetch()
    renderApp({ fetchImpl, aiOptions: { budgetLimit: 1 } })
    await loaded()
    stage(A, 70)
    deploy(A)
    fireEvent.click(screen.getByRole('button', { name: 'Explain my strategy' }))
    expect(kindsOf(bodies)).toEqual(['conditions'])
    expect(screen.getByTestId('ai-strategy-status')).toHaveTextContent(AI_BUDGET_TEXT)
    expect(screen.getByTestId('ai-strategy-text')).toBeInTheDocument()
  })
})

describe('AI panel accessibility', () => {
  it('disables "Generate mission" with a message while nothing is deployed, keeps it focusable, and ignores clicks', async () => {
    const { fetchImpl, bodies } = fakeFetch()
    renderApp({ fetchImpl })
    await loaded()
    const button = screen.getByRole('button', { name: 'Generate mission' })
    expect(button).toHaveAttribute('aria-disabled', 'true')
    expect(button).toHaveAttribute('aria-describedby', 'ai-mission-disabled')
    expect(screen.getByTestId('ai-mission-disabled')).toHaveTextContent(MISSION_DISABLED_TEXT)
    button.focus()
    expect(button).toHaveFocus()
    fireEvent.click(button)
    expect(screen.queryByTestId('ai-mission-text')).toBeNull()
    expect(kindsOf(bodies)).toEqual(['conditions'])
  })

  it('shows the encouragement mock for "Explain my strategy" with nothing deployed, without a request', async () => {
    const { fetchImpl, bodies } = fakeFetch()
    renderApp({ fetchImpl })
    await loaded()
    fireEvent.click(screen.getByRole('button', { name: 'Explain my strategy' }))
    expect(screen.getByTestId('ai-strategy-text')).toHaveTextContent(/Nothing is deployed yet/)
    expect(kindsOf(bodies)).toEqual(['conditions'])
  })

  it('has keyboard-operable named buttons, an expander wired with aria-expanded, and no live region of its own', async () => {
    const user = userEvent.setup()
    const { fetchImpl, bodies } = fakeFetch()
    renderApp({ fetchImpl })
    await loaded()
    expect(panel().querySelector('[aria-live], [role="status"], [role="alert"]')).toBeNull()
    // Exactly one battle caption stays the only battle live region, and no assertive region exists.
    expect(screen.getByTestId('battle-state').querySelectorAll('[aria-live], [role="status"]')).toHaveLength(1)
    expect(document.querySelectorAll('[aria-live="assertive"], [role="alert"]')).toHaveLength(0)
    for (const button of within(panel()).getAllByRole('button')) {
      expect(button.className).toMatch(/min-h-\[44px\]/)
      expect(button.className).toMatch(/focus-visible:ring/)
    }
    stage(A, 70)
    deploy(A)
    const explain = screen.getByRole('button', { name: 'Explain my strategy' })
    explain.focus()
    await user.keyboard('{Enter}')
    expect(screen.getByTestId('ai-strategy-text')).toBeInTheDocument()
    await waitFor(() => expect(kindsOf(bodies)).toContain('strategy'), WAIT)

    const expander = screen.getByRole('button', { name: 'Hide AI explanations' })
    expect(expander).toHaveAttribute('aria-expanded', 'true')
    expect(expander).toHaveAttribute('aria-controls', 'ai-panel-content')
    await user.click(expander)
    expect(screen.getByRole('button', { name: 'Show AI explanations' })).toHaveAttribute('aria-expanded', 'false')
    expect(document.getElementById('ai-panel-content')).toHaveAttribute('hidden')
  })
})

describe('AiPanel without a loaded reading', () => {
  it('shows a hint instead of an explanation', () => {
    const ai = { conditions: { available: false }, strategy: null, mission: null, canGenerateMission: false, explainStrategy: vi.fn(), generateMission: vi.fn() }
    render(<AiPanel ai={ai} view={{ aqi: null, dataType: null }} />)
    expect(screen.getByTestId('ai-conditions-empty')).toBeInTheDocument()
    expect(screen.queryByTestId('ai-conditions-text')).toBeNull()
  })
})

describe('client source hygiene', () => {
  it('the new client files hold no key, secret-like name or process.env', () => {
    const root = path.resolve(__dirname, '..', '..')
    for (const file of ['ai/aiClient.js', 'hooks/useExplanations.js', 'hooks/aiInputs.js', 'features/ai-panel/AiPanel.jsx']) {
      const text = fs.readFileSync(path.join(root, file), 'utf8')
      expect(text, file).not.toMatch(/process\.env|VITE_|GEMINI|LLM_MODEL|WAQI_TOKEN|api[_-]?key|Bearer/i)
    }
  })
})
