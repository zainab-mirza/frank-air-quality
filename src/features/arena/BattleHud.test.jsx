import { describe, it, expect, vi } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { render, screen, fireEvent, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import BattleHud, { buildContributionSummary, HUD_EXPANDER_LABEL, HUD_UNIT } from './BattleHud.jsx'
import PowerMeter, { clampPower, POWER_METER_LABEL } from './PowerMeter.jsx'
import App from '../../App.jsx'
import { INTERVENTIONS } from '../../data/interventions.js'
import { CREATURE_FORMS } from '../../data/creatureForms.js'
import { ILLUSTRATIVE_DISCLAIMER } from '../../data/disclaimers.js'
import { runSimulation } from '../../simulation/runSimulation.js'
import { demoProvider } from '../../providers/demo/demoProvider.js'
import { openMeteoProvider } from '../../providers/openMeteo/client.js'
import omFixture from '../../providers/__fixtures__/openMeteo.pune.json'
import { LOCATION_STORAGE_KEY } from '../../utils/locationStorage.js'
import { REDUCED_MOTION_TRANSITION_MS } from '../../visuals/constants.js'

const reducedMotion = vi.hoisted(() => ({ on: false }))
vi.mock('framer-motion', async (importOriginal) => ({
  ...(await importOriginal()),
  useReducedMotion: () => reducedMotion.on,
}))

function deployedSelections(ids) {
  const out = {}
  for (const { id } of INTERVENTIONS) out[id] = ids.includes(id) ? { active: true, intensity: 50 } : { active: false, intensity: 0 }
  return out
}
function simulationFor(ids) {
  return runSimulation(INTERVENTIONS.map(({ id }) => ({ id, active: ids.includes(id), intensity: ids.includes(id) ? 50 : 0 })))
}
function renderHud({ ids = [], power = 64, form = 3, defeated = false } = {}) {
  const simulation = simulationFor(ids)
  return render(
    <BattleHud
      simulation={simulation}
      selections={deployedSelections(ids)}
      interventions={INTERVENTIONS}
      powerLevel={power}
      displayFormNumber={form}
      defeated={defeated}
    />,
  )
}
const trigger = () => screen.getByTestId('results-expander')

describe('PowerMeter', () => {
  it('clamps to 0-100 and treats non-finite values as 0', () => {
    const cases = [[50, 50], [-5, 0], [140, 100], [Number.NaN, 0], [Infinity, 0], [-Infinity, 0], [undefined, 0], ['70', 0], [49.6, 50]]
    for (const [input, expected] of cases) expect(clampPower(input)).toBe(expected)
  })

  it('exposes meter semantics with a text alternative and the fictional label', () => {
    render(<PowerMeter power={64} labelId="p" />)
    const meter = screen.getByRole('meter', { name: POWER_METER_LABEL })
    expect(meter).toHaveAttribute('aria-valuemin', '0')
    expect(meter).toHaveAttribute('aria-valuemax', '100')
    expect(meter).toHaveAttribute('aria-valuenow', '64')
    expect(meter).toHaveAttribute('aria-valuetext', expect.stringMatching(/64 out of 100, fictional/))
    expect(screen.getByTestId('power-meter-value')).toHaveTextContent('64 / 100')
    expect(screen.getByTestId('power-meter-fill').style.width).toBe('64%')
    expect(meter.closest('[data-testid=power-meter-block]')).not.toHaveTextContent(/AQI/)
  })

  it('stays inside bounds for out-of-range input', () => {
    render(<PowerMeter power={Number.NaN} labelId="p" />)
    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuenow', '0')
    expect(screen.getByTestId('power-meter-fill').style.width).toBe('0%')
  })

  it('uses no more than the reduced-motion transition under reduced motion', () => {
    reducedMotion.on = true
    try {
      render(<PowerMeter power={30} labelId="p" />)
      expect(screen.getByTestId('power-meter-fill').style.transition).toBe(`width ${REDUCED_MOTION_TRANSITION_MS}ms linear`)
    } finally {
      reducedMotion.on = false
    }
  })
})

describe('BattleHud collapsed', () => {
  it('shows the number, the Simulated tag, the unit, the power meter and no details', () => {
    renderHud({ ids: ['trafficReduction'] })
    const hud = screen.getByTestId('battle-hud')
    const sim = simulationFor(['trafficReduction'])
    expect(Number(screen.getByTestId('hud-burden-score').dataset.value)).toBe(sim.simulatedBurdenScore)
    expect(screen.getByTestId('hud-simulated-tag')).toHaveTextContent('Simulated')
    expect(screen.getByTestId('hud-unit')).toHaveTextContent(HUD_UNIT)
    expect(screen.getByRole('meter')).toBeInTheDocument()
    expect(trigger()).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByTestId('results-details')).toHaveAttribute('hidden')
    expect(hud).toHaveTextContent('illustrative')
  })

  it('shows five form pips with text and marks only the current one', () => {
    renderHud({ form: 3 })
    const pips = within(screen.getByTestId('form-pips')).getAllByRole('listitem')
    expect(pips).toHaveLength(5)
    CREATURE_FORMS.forEach((form, i) => {
      expect(pips[i]).toHaveTextContent(`${form.formNumber} ${form.name}`)
      expect(pips[i].dataset.current).toBe(form.formNumber === 3 ? 'true' : 'false')
    })
    expect(pips.filter((p) => p.hasAttribute('aria-current'))).toHaveLength(1)
    expect(pips[2]).toHaveTextContent('(current form)')
    // Not colour alone: current is solid-bordered, the others dashed.
    expect(pips[2].className).toMatch(/border-solid/)
    expect(pips[0].className).toMatch(/border-dashed/)
  })

  it('marks no pip as current while dormant and says why', () => {
    renderHud({ form: null, power: 0 })
    expect(document.querySelectorAll('[data-current="true"]')).toHaveLength(0)
    expect(screen.getByTestId('hud-dormant-text')).toBeInTheDocument()
  })

  it('shows a fictional defeat note and keeps the number and meter', () => {
    renderHud({ ids: INTERVENTIONS.map((i) => i.id), power: 7, form: 1, defeated: true })
    expect(screen.getByTestId('hud-defeated-text')).toHaveTextContent(/fictional simulation/)
    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuenow', '7')
    expect(screen.getByTestId('hud-burden-score')).toBeInTheDocument()
  })

  it('has no live region and no AQI text, with or without deployed interventions', () => {
    for (const ids of [[], INTERVENTIONS.map((i) => i.id)]) {
      const { unmount } = renderHud({ ids })
      const hud = screen.getByTestId('battle-hud')
      expect(hud.querySelector('[aria-live], [role="status"], [role="alert"]')).toBeNull()
      expect(hud.textContent).not.toMatch(/AQI/i)
      unmount()
    }
  })
})

describe('BattleHud expander', () => {
  it('toggles aria-expanded and the hidden state, with aria-controls pointing at the details', async () => {
    const user = userEvent.setup()
    renderHud({ ids: ['trafficReduction', 'greenSpaces'] })
    const details = screen.getByTestId('results-details')
    expect(trigger()).toHaveAccessibleName(HUD_EXPANDER_LABEL)
    expect(trigger().getAttribute('aria-controls')).toBe(details.id)
    await user.click(trigger())
    expect(trigger()).toHaveAttribute('aria-expanded', 'true')
    expect(details).not.toHaveAttribute('hidden')
    await user.click(trigger())
    expect(trigger()).toHaveAttribute('aria-expanded', 'false')
    expect(details).toHaveAttribute('hidden')
  })

  it('is a native button operated with Enter and Space and is at least 44 px', async () => {
    const user = userEvent.setup()
    renderHud()
    expect(trigger().tagName).toBe('BUTTON')
    expect(trigger().className).toMatch(/min-h-\[44px\]/)
    expect(trigger().className).toMatch(/min-w-\[44px\]/)
    expect(trigger().className).toMatch(/focus-visible:ring/)
    trigger().focus()
    await user.keyboard('{Enter}')
    expect(trigger()).toHaveAttribute('aria-expanded', 'true')
    await user.keyboard(' ')
    expect(trigger()).toHaveAttribute('aria-expanded', 'false')
  })

  it('exposes every contribution and the severity once expanded', async () => {
    const user = userEvent.setup()
    renderHud({ ids: ['trafficReduction', 'wasteBurning'] })
    expect(screen.queryByRole('table', { name: /Simulated contribution/ })).toBeNull() // hidden while collapsed
    await user.click(trigger())
    const table = screen.getByRole('table', { name: /Simulated contribution/ })
    for (const { name } of INTERVENTIONS) expect(within(table).getByRole('rowheader', { name })).toBeInTheDocument()
    expect(screen.getByTestId('severity-level')).toBeVisible()
    expect(screen.getByTestId('severity-level')).toHaveTextContent(simulationFor(['trafficReduction', 'wasteBurning']).severityLevel)
  })

  it('summarises the chart text alternative through aria-describedby while collapsed and expanded', async () => {
    const user = userEvent.setup()
    renderHud({ ids: ['trafficReduction'] })
    const summaryText = () => document.getElementById(trigger().getAttribute('aria-describedby')).textContent
    const expected = buildContributionSummary(INTERVENTIONS, simulationFor(['trafficReduction']).contributions)
    expect(summaryText()).toBe(expected)
    for (const { name } of INTERVENTIONS) expect(summaryText()).toContain(name)
    expect(summaryText()).toMatch(/Simulated score points/)
    expect(trigger()).toHaveAccessibleDescription(expected)
    await user.click(trigger())
    expect(trigger()).toHaveAccessibleDescription(expected)
    expect(document.getElementById(trigger().getAttribute('aria-describedby')).closest('[hidden]')).toBeNull()
  })

  it('keeps the dashboard free of the illustrative disclaimer and of live regions (the strip owns it)', () => {
    renderHud({ ids: ['trafficReduction'] })
    const details = screen.getByTestId('results-details')
    expect(details.textContent).not.toContain(ILLUSTRATIVE_DISCLAIMER)
    expect(details.querySelector('[aria-live], [role="status"]')).toBeNull()
    expect(details.textContent).not.toMatch(/AQI/i)
  })
})

// ---- App integration: real reading, real Deploy ----
const NOW = new Date('2026-11-24T05:00:00Z')
function renderAppWithReading(value = 175) {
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
    <App airQualityOptions={{ deps: { providers: { openMeteo, demo: demoProvider }, chain } }} storage={storage} searchLocations={vi.fn()} />,
  )
}
const hudScore = () => screen.getByTestId('hud-burden-score').dataset.value
const hudPower = () => screen.getByRole('meter').getAttribute('aria-valuenow')
const WAIT = { timeout: 4000 }

describe('BattleHud in the App', () => {
  it('shows the disclaimer under the tray exactly once, outside the details region', async () => {
    renderAppWithReading()
    await screen.findByTestId('actual-aqi')
    const matches = screen.getAllByText(ILLUSTRATIVE_DISCLAIMER)
    expect(matches).toHaveLength(1)
    expect(matches[0].closest('[hidden]')).toBeNull()
    expect(screen.getByTestId('ability-tray').compareDocumentPosition(matches[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('marks the start form from the reading and shows no AQI value in the HUD', async () => {
    renderAppWithReading(175)
    await waitFor(() => expect(screen.getByTestId('creature-view').dataset.formNumber).toBe('4'), WAIT)
    await waitFor(() => expect(screen.getByTestId('form-pip-4').dataset.current).toBe('true'), WAIT)
    const hud = screen.getByTestId('battle-hud')
    expect(hud.textContent).not.toMatch(/AQI/i)
    expect(hud.textContent).not.toContain('175')
  })

  it('updates the HUD number and meter in the Deploy render, and not on toggle or slider changes', async () => {
    renderAppWithReading(175)
    await waitFor(() => expect(screen.getByTestId('creature-view').dataset.formNumber).toBe('4'), WAIT)
    const { name } = INTERVENTIONS[0]
    const startScore = hudScore()
    const startPower = hudPower()
    expect(startScore).toBe('100')

    fireEvent.click(screen.getByRole('switch', { name: new RegExp(name) }))
    fireEvent.change(screen.getByRole('slider', { name: new RegExp(name) }), { target: { value: '90' } })
    expect(hudScore()).toBe(startScore)
    expect(hudPower()).toBe(startPower)

    // One synchronous click: the dashboard, the HUD number and the meter all change with no timers awaited.
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Deploy ${name}`) }))
    const afterFirst = hudScore()
    expect(Number(afterFirst)).toBeLessThan(100)
    expect(screen.getByTestId('simulated-score').dataset.value).toBe(afterFirst)
    expect(Number(hudPower())).toBeLessThan(Number(startPower))

    fireEvent.change(screen.getByRole('slider', { name: new RegExp(name) }), { target: { value: '30' } })
    expect(hudScore()).toBe(afterFirst)
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Deploy ${name}`) }))
    expect(Number(hudScore())).toBeGreaterThan(Number(afterFirst))
  })

  it('shows the defeat state in the HUD after the battle is won, with the fictional wording', async () => {
    renderAppWithReading(175)
    await waitFor(() => expect(screen.getByTestId('creature-view').dataset.formNumber).toBe('4'), WAIT)
    for (const { name } of INTERVENTIONS) {
      fireEvent.click(screen.getByRole('switch', { name: new RegExp(name) }))
      fireEvent.change(screen.getByRole('slider', { name: new RegExp(name) }), { target: { value: '100' } })
      fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Deploy ${name}`) }))
    }
    expect(screen.getByTestId('hud-defeated-text')).toBeInTheDocument()
    expect(screen.getByTestId('battle-hud').textContent).not.toMatch(/AQI/i)
    expect(screen.getByRole('meter')).toBeInTheDocument()
  })

  it('has exactly one polite live region for the battle, and none inside the HUD', async () => {
    renderAppWithReading()
    await screen.findByTestId('actual-aqi')
    expect(screen.getByTestId('battle-hud').querySelector('[aria-live], [role="status"]')).toBeNull()
    expect(screen.getByTestId('battle-caption')).toHaveAttribute('aria-live', 'polite')
  })
})

describe('BattleHud import boundary', () => {
  it('imports no providers, simulation or ai code', () => {
    const dir = path.resolve(__dirname)
    const src = path.resolve(__dirname, '..', '..')
    const forbidden = ['providers', 'simulation', 'ai'].map((n) => path.join(src, n))
    for (const file of ['BattleHud.jsx', 'PowerMeter.jsx']) {
      const text = fs.readFileSync(path.join(dir, file), 'utf8')
      for (const m of text.matchAll(/from\s+['"](\.[^'"]+)['"]/g)) {
        const target = path.resolve(dir, m[1])
        expect(forbidden.some((f) => target === f || target.startsWith(f + path.sep)), `${file} -> ${m[1]}`).toBe(false)
      }
    }
  })
})
