import { describe, expect, it, vi } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import { useExplanations } from './useExplanations.js'
import { buildAirQualityView } from '../features/air-quality/airQualityView.js'
import { getDemoReading } from './initialThreat.js'
import { buildSimulationInput } from './useDeployment.js'
import { runSimulation } from '../simulation/runSimulation.js'
import { NO_INTERVENTION_MESSAGE } from '../ai/mockExplain.js'
import { getMissionTemplates } from '../data/missionTemplates.js'

const LOCATION = { label: 'Pune, Maharashtra, India', lat: 18.52, lon: 73.86 }
const OTHER_LOCATION = { label: 'Delhi, India', lat: 28.6, lon: 77.2 }

const viewFor = (overrides = {}) =>
  buildAirQualityView({
    state: {
      status: 'success',
      reading: {
        ...getDemoReading(),
        providerId: 'waqi',
        dataType: 'station_measured',
        stationName: 'Karve Road, Pune',
        measuredAt: '2026-11-24T09:00:00+05:30',
        ...overrides,
      },
    },
    location: LOCATION,
    stationSourceConfigured: true,
  })
const LOADING_VIEW = buildAirQualityView({ state: { status: 'loading' }, location: LOCATION })

const simulationOf = (deployed) => runSimulation(buildSimulationInput(deployed))
const D1 = { trafficReduction: { intensity: 60 } }
const D2 = { trafficReduction: { intensity: 60 }, greenSpaces: { intensity: 90 } }

const ok = (kind, output) => ({ json: async () => ({ ok: true, kind, provider: 'ai', output }) })
const failure = (code) => ({ json: async () => ({ ok: false, code }) })

/** A fetch whose responses are released by the test. */
function controlledFetch() {
  const calls = []
  const fetchImpl = vi.fn((url, init) => {
    return new Promise((resolve, reject) => {
      const call = { url, init, body: JSON.parse(init.body), resolve, reject }
      init.signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })))
      calls.push(call)
    })
  })
  return { fetchImpl, calls }
}

function setup({ fetchImpl, view = viewFor(), location = LOCATION, deployed = {}, ...rest } = {}) {
  let props = { view, location, deployed, simulation: simulationOf(deployed), ...rest }
  const hook = renderHook((p) => useExplanations({ fetchImpl, ...p }), { initialProps: props })
  const update = (patch) => {
    props = { ...props, ...patch }
    if (patch.deployed) props.simulation = simulationOf(patch.deployed)
    hook.rerender(props)
  }
  return { ...hook, update }
}

describe('conditions: one request per loaded reading', () => {
  it('shows the mock at once, keeps it while pending, then replaces it with a valid AI text', async () => {
    const { fetchImpl, calls } = controlledFetch()
    const { result } = setup({ fetchImpl })
    expect(result.current.conditions).toMatchObject({ available: true, source: 'mock', loading: true })
    const mock = result.current.conditions.text
    expect(mock).toMatch(/Station-measured/)
    expect(calls).toHaveLength(1)
    expect(calls[0].body.kind).toBe('conditions')
    await act(async () => calls[0].resolve(ok('conditions', { text: 'A station reading with no invented numbers.' })))
    expect(result.current.conditions).toMatchObject({ source: 'ai', loading: false, text: 'A station reading with no invented numbers.' })
  })

  it('is deduplicated across re-renders and a new view object with the same reading key', () => {
    const { fetchImpl, calls } = controlledFetch()
    const { update } = setup({ fetchImpl })
    update({})
    update({ view: viewFor() })
    expect(calls).toHaveLength(1)
  })

  it('is aborted when the reading starts loading again, and the late response is ignored', async () => {
    const { fetchImpl, calls } = controlledFetch()
    const { result, update } = setup({ fetchImpl })
    update({ view: LOADING_VIEW })
    expect(calls[0].init.signal.aborted).toBe(true)
    expect(result.current.conditions.available).toBe(false)
    await act(async () => calls[0].resolve(ok('conditions', { text: 'Late text.' })))
    expect(result.current.conditions.available).toBe(false)
  })

  it('is aborted on a location change and asks again for the new reading', async () => {
    const { fetchImpl, calls } = controlledFetch()
    const { result, update } = setup({ fetchImpl })
    update({ location: OTHER_LOCATION })
    expect(calls[0].init.signal.aborted).toBe(true)
    expect(calls).toHaveLength(2)
    await act(async () => calls[0].resolve(ok('conditions', { text: 'Old place text.' })))
    expect(result.current.conditions.text).not.toBe('Old place text.')
    expect(result.current.conditions.source).toBe('mock')
  })

  it('sends conditions facts with no simulation, creature or health-text fields', () => {
    const { fetchImpl, calls } = controlledFetch()
    setup({ fetchImpl })
    const facts = calls[0].body.facts
    expect(facts.kind).toBe('conditions')
    expect(facts.healthText).toBeNull()
    expect(JSON.stringify(facts)).not.toMatch(/BurdenScore|improvement|contribution|interventions|creature|formNumber|animationState|powerLevel|hurtTier/i)
    expect(facts.dataType).toBe('station_measured')
  })
})

describe('fallbacks keep the mock', () => {
  const CODES = ['ai_disabled', 'config_missing', 'invalid_request', 'rate_limited', 'timeout', 'upstream_error', 'invalid_output', 'unavailable']
  it.each(CODES)('server code %s keeps the mock and reports a short status', async (code) => {
    const { result } = setup({ fetchImpl: vi.fn(async () => failure(code)) })
    await waitFor(() => expect(result.current.conditions.failureCode).toBe(code))
    expect(result.current.conditions).toMatchObject({ source: 'mock', loading: false })
  })

  it('keeps the mock on a network error, a client validation failure and a client timeout', async () => {
    const net = setup({ fetchImpl: vi.fn(async () => { throw new TypeError('offline') }) })
    await waitFor(() => expect(net.result.current.conditions.failureCode).toBe('network'))
    expect(net.result.current.conditions.source).toBe('mock')

    const bad = setup({ fetchImpl: vi.fn(async () => ok('conditions', { text: 'The AQI is 999 today.' })) })
    await waitFor(() => expect(bad.result.current.conditions.failureCode).toBe('invalid_output'))
    expect(bad.result.current.conditions.source).toBe('mock')

    const { fetchImpl } = controlledFetch()
    const slow = setup({ fetchImpl, timeoutMs: 20 })
    await waitFor(() => expect(slow.result.current.conditions.failureCode).toBe('timeout'))
    expect(slow.result.current.conditions.source).toBe('mock')
  })

  it('stops requests when the session budget is spent and keeps the mocks', async () => {
    const { fetchImpl, calls } = controlledFetch()
    const { result } = setup({ fetchImpl, deployed: D1, budgetLimit: 1 })
    expect(calls).toHaveLength(1) // conditions took the only request
    act(() => result.current.explainStrategy())
    act(() => result.current.generateMission())
    expect(calls).toHaveLength(1)
    expect(result.current.strategy).toMatchObject({ source: 'mock', failureCode: 'budget_exhausted' })
    expect(result.current.mission).toMatchObject({ source: 'mock', failureCode: 'budget_exhausted' })
    expect(result.current.budgetExhausted).toBe(true)
  })

  it('makes no request at all when AI is disabled', () => {
    const fetchImpl = vi.fn()
    const { result } = setup({ fetchImpl, deployed: D1, enabled: false })
    act(() => result.current.explainStrategy())
    expect(fetchImpl).not.toHaveBeenCalled()
    expect(result.current.strategy.source).toBe('mock')
  })
})

describe('strategy: only on the explicit action, keyed by the deployed set', () => {
  it('makes no strategy request on mount or on deployed-set changes', () => {
    const { fetchImpl, calls } = controlledFetch()
    const { update } = setup({ fetchImpl })
    update({ deployed: D1 })
    update({ deployed: D2 })
    update({ deployed: {} })
    expect(calls.map((c) => c.body.kind)).toEqual(['conditions'])
  })

  it('shows the encouragement mock and sends no request when nothing is deployed', () => {
    const { fetchImpl, calls } = controlledFetch()
    const { result } = setup({ fetchImpl })
    act(() => result.current.explainStrategy())
    expect(result.current.strategy).toMatchObject({ source: 'mock', text: NO_INTERVENTION_MESSAGE, loading: false, hasInterventions: false })
    expect(calls).toHaveLength(1)
  })

  it('shows the mock first, then the AI text; facts carry only simulation fields', async () => {
    const { fetchImpl, calls } = controlledFetch()
    const { result } = setup({ fetchImpl, deployed: D2 })
    act(() => result.current.explainStrategy())
    expect(result.current.strategy).toMatchObject({ source: 'mock', loading: true, isEarlier: false })
    const mockText = result.current.strategy.text
    expect(mockText).toMatch(/fictional simulation/)
    expect(calls).toHaveLength(2)
    const { kind, facts } = calls[1].body
    expect(kind).toBe('strategy')
    expect(JSON.stringify(facts)).not.toMatch(/measuredAqi|modelledAqi|demoAqi|sourceName|stationName|pollutants|dataType|creature|formNumber|animationState|powerLevel|hurtTier|transformation/i)
    expect(facts.interventions.map((i) => i.id)).toEqual(['trafficReduction', 'greenSpaces'])
    await act(async () => calls[1].resolve(ok('strategy', { text: 'You deployed two fictional interventions.' })))
    expect(result.current.strategy).toMatchObject({ source: 'ai', loading: false, text: 'You deployed two fictional interventions.' })
  })

  it('marks "earlier selections" only when the DEPLOYED set changes, never for the same set, with no request', async () => {
    const { fetchImpl, calls } = controlledFetch()
    const { result, update } = setup({ fetchImpl, deployed: D1 })
    act(() => result.current.explainStrategy())
    await act(async () => calls[1].resolve(ok('strategy', { text: 'Fine text.' })))
    expect(result.current.strategy.isEarlier).toBe(false)
    update({ deployed: { ...D1 } }) // same content, new object: still current
    expect(result.current.strategy.isEarlier).toBe(false)
    update({ deployed: D2 })
    expect(result.current.strategy.isEarlier).toBe(true)
    expect(result.current.strategy.source).toBe('ai') // text stays visible
    update({ deployed: D1 })
    expect(result.current.strategy.isEarlier).toBe(false)
    expect(calls).toHaveLength(2)
  })

  it('ignores a response that arrives after the deployed set changed', async () => {
    const { fetchImpl, calls } = controlledFetch()
    const { result, update } = setup({ fetchImpl, deployed: D1 })
    act(() => result.current.explainStrategy())
    update({ deployed: D2 })
    await act(async () => calls[1].resolve(ok('strategy', { text: 'Text for the old set.' })))
    expect(result.current.strategy).toMatchObject({ source: 'mock', isEarlier: true })
    expect(result.current.strategy.text).not.toBe('Text for the old set.')
  })

  it('a new request of the same kind aborts the previous one, and the old answer is ignored', async () => {
    const { fetchImpl, calls } = controlledFetch()
    const { result } = setup({ fetchImpl, deployed: D1 })
    act(() => result.current.explainStrategy())
    act(() => result.current.explainStrategy())
    expect(calls[1].init.signal.aborted).toBe(true)
    await act(async () => calls[1].resolve(ok('strategy', { text: 'Old answer.' })))
    expect(result.current.strategy.loading).toBe(true)
    await act(async () => calls[2].resolve(ok('strategy', { text: 'New answer.' })))
    expect(result.current.strategy.text).toBe('New answer.')
  })

  it('reset aborts pending strategy and mission requests and clears both, keeping the conditions request', async () => {
    const { fetchImpl, calls } = controlledFetch()
    const { result } = setup({ fetchImpl, deployed: D1 })
    act(() => result.current.explainStrategy())
    act(() => result.current.generateMission())
    expect(calls.map((c) => c.body.kind)).toEqual(['conditions', 'strategy', 'mission'])
    act(() => result.current.resetExplanations())
    expect(calls[1].init.signal.aborted).toBe(true)
    expect(calls[2].init.signal.aborted).toBe(true)
    expect(calls[0].init.signal.aborted).toBe(false)
    expect(result.current.strategy).toBeNull()
    expect(result.current.mission).toBeNull()
    await act(async () => calls[1].resolve(ok('strategy', { text: 'Late.' })))
    expect(result.current.strategy).toBeNull()
    expect(calls).toHaveLength(3)
  })
})

describe('mission: only on the explicit action', () => {
  it('cannot be generated when nothing is deployed, and then sends nothing', () => {
    const { fetchImpl, calls } = controlledFetch()
    const { result } = setup({ fetchImpl })
    expect(result.current.canGenerateMission).toBe(false)
    act(() => result.current.generateMission())
    expect(result.current.mission).toBeNull()
    expect(calls).toHaveLength(1)
  })

  it('targets the largest contributor, rotates the mock template and sends only mission facts', async () => {
    const { fetchImpl, calls } = controlledFetch()
    const { result } = setup({ fetchImpl, deployed: D2 })
    expect(result.current.canGenerateMission).toBe(true)
    act(() => result.current.generateMission())
    const first = result.current.mission.mission
    const largest = [...simulationOf(D2).contributions].sort((a, b) => b.contribution - a.contribution)[0].id
    expect(first.interventionId).toBe(largest)
    const body = calls[1].body
    expect(body.kind).toBe('mission')
    expect(Object.keys(body.facts).sort()).toEqual(['allowedInterventionIds', 'deployedCount', 'kind', 'targetInterventionId', 'targetInterventionName'])
    act(() => result.current.generateMission())
    const second = result.current.mission.mission
    if (getMissionTemplates(largest).length > 1) expect(second.title).not.toBe(first.title)
    await act(async () => calls[2].resolve(ok('mission', { title: 'Plant a tree', description: 'Plant one tree near home.', action: 'Ask a local group about a planting day.' })))
    expect(result.current.mission).toMatchObject({ source: 'ai' })
    expect(result.current.mission.mission.title).toBe('Plant a tree')
  })

  it('an invalid AI mission keeps the mock', async () => {
    const fetchImpl = vi.fn(async (_u, init) => {
      const { kind } = JSON.parse(init.body)
      return kind === 'mission' ? ok('mission', { title: 'Plant 3 trees', description: 'x', action: 'y' }) : failure('ai_disabled')
    })
    const { result } = setup({ fetchImpl, deployed: D1 })
    act(() => result.current.generateMission())
    await waitFor(() => expect(result.current.mission.failureCode).toBe('invalid_output'))
    expect(result.current.mission.source).toBe('mock')
  })

  it('is marked "earlier selections" when the deployed set changes after it was made', () => {
    const { fetchImpl } = controlledFetch()
    const { result, update } = setup({ fetchImpl, deployed: D1 })
    act(() => result.current.generateMission())
    expect(result.current.mission.isEarlier).toBe(false)
    update({ deployed: D2 })
    expect(result.current.mission.isEarlier).toBe(true)
  })
})
