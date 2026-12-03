import { describe, it, expect } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import BattleArena from './BattleArena.jsx'
import { composeVisualState } from '../../visuals/composeVisualState.js'
import { MAX_SMOKE_ELEMENTS } from '../../visuals/constants.js'
import { getDemoReading, getInitialThreat } from '../../hooks/initialThreat.js'

function renderArena({ threat = 100, improvement = 0, ids = [], severity = 'Critical', initial, creature } = {}) {
  const visualState = composeVisualState(threat, improvement, { activeElementIds: ids })
  const ui = (v, s) => (
    <BattleArena
      visualState={v}
      severityLevel={s}
      creature={creature}
      simulatedBurdenScore={100 - improvement}
      initialThreat={initial ?? { dataType: null, isBestCategory: false }}
    />
  )
  return { ...render(ui(visualState, severity)), ui }
}

describe('initial threat from the demo reading', () => {
  it('derives the threat from the demo reading category and labels it demo', () => {
    const t = getInitialThreat(getDemoReading())
    expect(t.dataType).toBe('demo')
    expect(t.initialThreatLevel).toBe(70) // default demo reading is Unhealthy
    expect(t.isBestCategory).toBe(false)
    expect(getInitialThreat(getDemoReading('good')).isBestCategory).toBe(true)
    expect(getInitialThreat(null).initialThreatLevel).toBe(50)
  })
})

describe('BattleArena visuals', () => {
  it('shows a Demo Data tag for demo readings and no duplicate power label (the HUD owns it)', () => {
    renderArena({ threat: 70, initial: getInitialThreat(getDemoReading()) })
    expect(screen.queryByTestId('frank-power-label')).toBeNull()
    expect(screen.getByText('Demo Data')).toBeInTheDocument()
  })

  it('caps smoke elements at MAX_SMOKE_ELEMENTS', () => {
    renderArena({
      threat: 100,
      creature: { animationState: 'idle', formNumber: 5, pendingFormNumber: null, hurtTier: 'none', phaseToken: 0, displayFormNumber: 5 },
    })
    const count = Number(screen.getByTestId('creature-renderer-5').querySelector('svg').dataset.particleCount)
    expect(count).toBeGreaterThan(0)
    expect(count).toBeLessThanOrEqual(MAX_SMOKE_ELEMENTS)
  })

  it('shows a victory message about the fictional simulation only at Minimal', () => {
    const { unmount } = renderArena({ severity: 'Low' })
    expect(screen.queryByTestId('victory-message')).toBeNull()
    unmount()
    renderArena({ improvement: 100, severity: 'Minimal' })
    expect(screen.getByTestId('victory-message')).toHaveTextContent(/fictional simulation/)
  })

  it('shows the calm message for the best category and not otherwise', () => {
    const { unmount } = renderArena({ threat: 10, initial: getInitialThreat(getDemoReading('good')) })
    expect(screen.getByTestId('calm-message')).toBeInTheDocument()
    unmount()
    renderArena({ threat: 70 })
    expect(screen.queryByTestId('calm-message')).toBeNull()
  })

  it('mounts and removes each intervention element independently', async () => {
    const { rerender, ui } = renderArena({ ids: ['greenSpaces', 'cleanerEnergy'] })
    expect(screen.getByTestId('intervention-element-greenSpaces')).toBeInTheDocument()
    expect(screen.getByTestId('intervention-element-cleanerEnergy')).toBeInTheDocument()
    expect(screen.queryByTestId('intervention-element-trafficReduction')).toBeNull()

    rerender(ui(composeVisualState(100, 0, { activeElementIds: ['cleanerEnergy'] }), 'Critical'))
    await waitFor(() => expect(screen.queryByTestId('intervention-element-greenSpaces')).toBeNull())
    expect(screen.getByTestId('intervention-element-cleanerEnergy')).toBeInTheDocument()
  })

  it('has fewer lit windows and denser haze at higher threat', () => {
    const { unmount } = renderArena({ threat: 100 })
    const hot = Number(screen.getByTestId('city-windows').dataset.lit)
    const hotSmog = Number(screen.getByTestId('city-scene').dataset.smogOpacity)
    unmount()
    renderArena({ threat: 10 })
    expect(Number(screen.getByTestId('city-windows').dataset.lit)).toBeGreaterThan(hot)
    expect(Number(screen.getByTestId('city-scene').dataset.smogOpacity)).toBeLessThan(hotSmog)
  })
})

describe('BattleArena victory clearing (9.7)', () => {
  const creatureIn = (animationState) => ({
    animationState,
    formNumber: 2,
    pendingFormNumber: null,
    hurtTier: 'medium',
    phaseToken: 1,
    displayFormNumber: 2,
  })

  it('passes sceneVictory to the city only while the creature is in defeat', () => {
    const idle = renderArena({ creature: creatureIn('idle') })
    expect(screen.getByTestId('city-haze').dataset.fogCleared).toBe('false')
    expect(screen.queryByTestId('victory-glow')).toBeNull()
    idle.unmount()
    renderArena({ creature: creatureIn('defeat') })
    expect(screen.getByTestId('city-haze').dataset.fogCleared).toBe('true')
    expect(screen.getByTestId('victory-glow')).toBeInTheDocument()
  })
})
