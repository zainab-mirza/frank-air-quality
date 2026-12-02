import { describe, it, expect, afterEach, vi } from 'vitest'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import CityScene, { getRenderedParticleCount } from './CityScene.jsx'
import { CITY_TIER_TABLE } from './cityTierConfig.js'
import { composeVisualState } from '../../visuals/composeVisualState.js'
import {
  ATMOSPHERE_PARTICLE_CAP_BY_TIER,
  CREATURE_SMOKE_MAX,
  LIGHTNING_GLOW_MS,
  LIGHTNING_MAX_OPACITY,
  LIGHTNING_MIN_INTERVAL_MS,
  LIGHTNING_MIN_TIER,
  RESPONSE_EFFECT_PARTICLE_MAX,
  TOTAL_PARTICLE_MAX,
} from '../../visuals/constants.js'
import { getLightningStartTimes } from '../../visuals/lightningSchedule.js'

// Initial threat chosen inside each tier band (thresholds 20, 45, 65, 85).
const THREAT_BY_TIER = [10, 30, 55, 75, 95]

const cityFor = (threat, improvement = 0, activeElementIds = []) =>
  composeVisualState(threat, improvement, { activeElementIds }).city

const renderCity = (city, animateLoops = true) =>
  render(<CityScene city={city} transitionSec={0} animateLoops={animateLoops} />)

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('CityScene atmosphere tiers', () => {
  it.each(THREAT_BY_TIER.map((threat, tier) => [tier, threat]))('tier %i shows its own static layers', (tier, threat) => {
    renderCity(cityFor(threat))
    expect(screen.getByTestId('city-scene')).toHaveAttribute('data-atmosphere-tier', String(tier))
    const expected = [...CITY_TIER_TABLE[tier].back, ...CITY_TIER_TABLE[tier].front]
    expect(expected.length).toBeGreaterThan(0)
    for (const id of expected) expect(screen.getByTestId(`city-tier-layer-${id}`)).toBeInTheDocument()
    const shown = screen.queryAllByTestId(/^city-tier-layer-/).map((el) => el.dataset.testid.replace('city-tier-layer-', ''))
    expect(shown.sort()).toEqual([...expected].sort())
  })

  it('each tier differs from the previous one', () => {
    const sigs = CITY_TIER_TABLE.map((c) => [...c.back, ...c.front].join('|'))
    expect(new Set(sigs).size).toBe(CITY_TIER_TABLE.length)
  })

  it('keeps the tier after a Deploy while smog and light keep following the improvement', () => {
    const { rerender } = renderCity(cityFor(75, 0))
    const smogBefore = screen.getByTestId('city-scene').dataset.smogOpacity
    rerender(<CityScene city={cityFor(75, 60)} transitionSec={0} animateLoops />)
    const scene = screen.getByTestId('city-scene')
    expect(scene).toHaveAttribute('data-atmosphere-tier', '3')
    expect(scene.dataset.smogOpacity).not.toBe(smogBefore)
  })
})

describe('CityScene particle budgets (Property 35, 36)', () => {
  it('never renders more particles than the tier cap or the total budget', () => {
    for (const threat of [0, 10, 30, 55, 75, 95, 100]) {
      for (const improvement of [0, 25, 50, 100]) {
        const city = cityFor(threat, improvement)
        cleanup()
        renderCity(city)
        const n = screen.queryAllByTestId('atmosphere-particle').length
        expect(n).toBe(city.atmosphereParticleCount)
        expect(n).toBeLessThanOrEqual(ATMOSPHERE_PARTICLE_CAP_BY_TIER[city.cityAtmosphereTier])
        expect(n + CREATURE_SMOKE_MAX + RESPONSE_EFFECT_PARTICLE_MAX).toBeLessThanOrEqual(TOTAL_PARTICLE_MAX)
      }
    }
  })

  it('clamps oversized or invalid requests', () => {
    expect(getRenderedParticleCount(2, 999)).toBe(ATMOSPHERE_PARTICLE_CAP_BY_TIER[2])
    expect(getRenderedParticleCount(4, 999)).toBeLessThanOrEqual(TOTAL_PARTICLE_MAX - CREATURE_SMOKE_MAX - RESPONSE_EFFECT_PARTICLE_MAX)
    expect(getRenderedParticleCount(0, 5)).toBe(0)
    expect(getRenderedParticleCount(3, NaN)).toBe(0)
  })

  it('renders static particles with no motion under reduced motion', () => {
    renderCity(cityFor(95), false)
    expect(screen.getByTestId('atmosphere-particles')).toHaveAttribute('data-animated', 'false')
    expect(screen.queryAllByTestId('atmosphere-particle').length).toBeGreaterThan(0)
  })

  it('animates particles when motion is allowed', () => {
    renderCity(cityFor(95), true)
    expect(screen.getByTestId('atmosphere-particles')).toHaveAttribute('data-animated', 'true')
  })
})

describe('CityScene lightning', () => {
  it('is absent below the lightning tier', () => {
    expect(LIGHTNING_MIN_TIER).toBeGreaterThan(0)
    renderCity(cityFor(THREAT_BY_TIER[LIGHTNING_MIN_TIER - 1]))
    expect(screen.queryByTestId('lightning-glow')).toBeNull()
  })

  it('is absent under reduced motion even at the top tier', () => {
    renderCity(cityFor(95), false)
    expect(screen.queryByTestId('lightning-glow')).toBeNull()
  })

  it('flashes on the deterministic schedule, for the glow duration, within the opacity cap', () => {
    vi.useFakeTimers()
    renderCity(cityFor(THREAT_BY_TIER[LIGHTNING_MIN_TIER]))
    const glow = screen.getByTestId('lightning-glow')
    const [first, second] = getLightningStartTimes(LIGHTNING_MIN_TIER, 2)
    expect(glow.dataset.flashing).toBe('false')
    act(() => vi.advanceTimersByTime(first - 1))
    expect(glow.dataset.flashing).toBe('false')
    act(() => vi.advanceTimersByTime(1))
    expect(glow.dataset.flashing).toBe('true')
    expect(Number(glow.style.opacity)).toBeLessThanOrEqual(LIGHTNING_MAX_OPACITY)
    act(() => vi.advanceTimersByTime(LIGHTNING_GLOW_MS))
    expect(glow.dataset.flashing).toBe('false')
    expect(second - first).toBeGreaterThanOrEqual(LIGHTNING_MIN_INTERVAL_MS)
    act(() => vi.advanceTimersByTime(second - first - LIGHTNING_GLOW_MS))
    expect(glow.dataset.flashing).toBe('true')
  })
})

describe('CityScene persistent intervention elements', () => {
  it('removes only the withdrawn element, then all on Reset', async () => {
    const { rerender } = renderCity(cityFor(75, 30, ['trafficReduction', 'greenSpaces']))
    expect(screen.getByTestId('intervention-element-trafficReduction')).toBeInTheDocument()
    expect(screen.getByTestId('intervention-element-greenSpaces')).toBeInTheDocument()

    rerender(<CityScene city={cityFor(75, 15, ['greenSpaces'])} transitionSec={0} animateLoops />)
    await waitFor(() => expect(screen.queryByTestId('intervention-element-trafficReduction')).toBeNull())
    expect(screen.getByTestId('intervention-element-greenSpaces')).toBeInTheDocument()

    rerender(<CityScene city={cityFor(75, 0, [])} transitionSec={0} animateLoops />)
    await waitFor(() => expect(screen.queryByTestId('intervention-element-greenSpaces')).toBeNull())
    expect(screen.getByTestId('city-scene')).toHaveAttribute('data-atmosphere-tier', '3')
  })
})
