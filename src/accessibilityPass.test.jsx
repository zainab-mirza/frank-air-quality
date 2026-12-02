import { describe, it, expect, afterEach, vi } from 'vitest'
import { act, cleanup, render, screen, renderHook } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App.jsx'
import BattleArena from './features/arena/BattleArena.jsx'
import CityScene from './features/arena/CityScene.jsx'
import CreatureView from './features/arena/CreatureView.jsx'
import AbilityTray from './features/arsenal/AbilityTray.jsx'
import { buildCreatureVariants, pickVariant, VARIANT_NAMES, getHurtTimings } from './features/arena/creatureMotionVariants.js'
import { RESPONSE_EFFECT_IDS } from './features/arena/interventionResponseEffects/responseEffectConfig.js'
import { CREATURE_ANIMATION_STATES } from './visuals/creatureStateMachine.js'
import { composeVisualState } from './visuals/composeVisualState.js'
import { getLightningStartTimes } from './visuals/lightningSchedule.js'
import {
  DEPLOY_DISPATCH_MIN_GAP_MS,
  DEPLOY_IMPACT_DELAY_MS,
  HURT_NONE_MAX_DELTA,
  LIGHTNING_GLOW_MS,
  LIGHTNING_MAX_OPACITY,
  LIGHTNING_MIN_INTERVAL_MS,
  LIGHTNING_MIN_TIER,
  PHASE_DURATIONS_MS,
  REDUCED_MOTION_TRANSITION_MS,
  RESPONSE_EFFECT_DURATION_MS,
  RESPONSE_EFFECT_MIN_GAP_MS,
} from './visuals/constants.js'
import { CREATURE_FORMS } from './data/creatureForms.js'
import { INTERVENTIONS, DEFAULT_INTENSITY } from './data/interventions.js'
import { useReducedMotionPreference } from './hooks/useReducedMotionPreference.js'
import { demoProvider } from './providers/demo/demoProvider.js'
import { openMeteoProvider } from './providers/openMeteo/client.js'
import omFixture from './providers/__fixtures__/openMeteo.pune.json'
import { LOCATION_STORAGE_KEY } from './utils/locationStorage.js'

// Task 8.19: accessibility, reduced motion and flash safety. Deterministic, no network, no real waiting.

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const FORM_COUNT = CREATURE_FORMS.length
const creatureOf = (animationState, formNumber = 3) => {
  const dormant = animationState === 'dormant'
  const pending = animationState === 'transformation' ? (formNumber === 1 ? 2 : formNumber - 1) : null
  return {
    animationState,
    formNumber,
    pendingFormNumber: pending,
    hurtTier: animationState === 'hurt' ? 'medium' : 'none',
    phaseToken: 1,
    displayFormNumber: dormant ? null : formNumber,
  }
}
const visualStateFor = (threat, ids = []) => composeVisualState(threat, 0, { activeElementIds: ids })
const arenaFor = (creature, { threat = 70 } = {}) => (
  <BattleArena
    visualState={visualStateFor(threat)}
    severityLevel="High"
    creature={creature}
    initialThreat={{ dataType: 'modelled', isBestCategory: false }}
  />
)

// ---- 8. Simulated and fictional labelling in every animation state ------------------------------------

describe('simulated and fictional labelling in every Creature_Animation_State', () => {
  it.each(CREATURE_ANIMATION_STATES)('%s: the text alternative and the arena note say fictional and simulated', (state) => {
    render(arenaFor(creatureOf(state)))
    const alt = screen.getByTestId('creature-text-alternative')
    expect(alt).toHaveTextContent(/fictional/i)
    expect(alt).toHaveTextContent(/Simulated power/)
    expect(alt).toHaveTextContent(/State: (dormant|idle|defeated)/)
    expect(alt.textContent).not.toMatch(/AQI/i)
    expect(screen.getByText(/Frank… is fictional\. His simulated power is not an air-quality value\./)).toBeInTheDocument()
  })

  it('the polite caption wording is fictional for the battle events that follow those states', async () => {
    const { buildBattleAnnouncement } = await import('./features/arena/buildBattleAnnouncement.js')
    for (const event of [
      { kind: 'hurt', formName: 'Haze' },
      { kind: 'transformation', fromFormName: 'Haze', toFormName: 'Wisp' },
      { kind: 'defeat', formName: 'Wisp' },
    ]) {
      expect(buildBattleAnnouncement(event)).toMatch(/fictional/)
      expect(buildBattleAnnouncement(event)).toMatch(/simulated/)
    }
    // An attack is never announced.
    expect(buildBattleAnnouncement({ kind: 'attack' })).toBe('')
  })
})

// ---- 4. Reduced motion sweep over all forms and states -----------------------------------------------

const durationsOf = (variant) =>
  Object.values(variant.transition ?? {}).flatMap((t) =>
    typeof t === 'object' && Number.isFinite(t.duration) ? [t.duration + (t.delay ?? 0)] : [],
  )
const hasInfinity = (value) =>
  value === Infinity || (value !== null && typeof value === 'object' && Object.values(value).some(hasInfinity))

describe('reduced-motion render sweep (all five forms, every state)', () => {
  const cases = CREATURE_FORMS.flatMap((form) => CREATURE_ANIMATION_STATES.map((state) => [form.id, form.formNumber, state]))
  it.each(cases)('%s (form %i) %s: no loop class, no looping variant, durations at most 100 ms', (formId, formNumber, state) => {
    expect(REDUCED_MOTION_TRANSITION_MS).toBeLessThanOrEqual(100)
    const variants = buildCreatureVariants({ formId, reduceMotion: true, hurtTier: 'heavy' })
    for (const name of VARIANT_NAMES) {
      expect(hasInfinity(variants[name])).toBe(false)
      for (const d of durationsOf(variants[name])) expect(d * 1000).toBeLessThanOrEqual(REDUCED_MOTION_TRANSITION_MS)
    }
    // The variant played for this state is a still (no attack lunge, no recoil).
    expect(durationsOf(variants[pickVariant('steady', state)]).every((d) => d * 1000 <= REDUCED_MOTION_TRANSITION_MS)).toBe(true)

    const { container } = render(
      <CreatureView creature={creatureOf(state, formNumber)} aura={visualStateFor(70).frank} power={50} effectiveThreat={60} reduceMotion transitionSec={0.05} />,
    )
    expect(container.querySelector('.creature-loop')).toBeNull()
    expect(screen.getByTestId('creature-view')).toHaveAttribute('data-reduce-motion', 'true')
    expect(screen.getByTestId('creature-text-alternative')).toHaveTextContent(/fictional/i)
  })

  it('under reduced motion the city has no lightning and no looping or animated particles', () => {
    const city = visualStateFor(95, ['trafficReduction']).city
    render(<CityScene city={city} transitionSec={0.05} animateLoops={false} />)
    expect(screen.queryByTestId('lightning-glow')).toBeNull()
    for (const group of screen.queryAllByTestId('atmosphere-particles')) expect(group).toHaveAttribute('data-animated', 'false')
  })
})

// ---- 4. A preference change during a session applies without reload ----------------------------------

describe('prefers-reduced-motion change during a session', () => {
  function stubMatchMedia(initial) {
    let matches = initial
    const listeners = new Set()
    const mql = {
      get matches() {
        return matches
      },
      media: '(prefers-reduced-motion: reduce)',
      addEventListener: (_type, fn) => listeners.add(fn),
      removeEventListener: (_type, fn) => listeners.delete(fn),
      addListener: (fn) => listeners.add(fn),
      removeListener: (fn) => listeners.delete(fn),
    }
    vi.stubGlobal('matchMedia', vi.fn(() => mql))
    return {
      set(value) {
        matches = value
        act(() => listeners.forEach((fn) => fn({ matches: value })))
      },
      listenerCount: () => listeners.size,
    }
  }

  it('the hook follows the media query both ways and removes its listener on unmount', () => {
    const media = stubMatchMedia(false)
    const { result, unmount } = renderHook(() => useReducedMotionPreference())
    expect(result.current).toBe(false)
    media.set(true)
    expect(result.current).toBe(true)
    media.set(false)
    expect(result.current).toBe(false)
    const withHook = media.listenerCount()
    unmount()
    expect(media.listenerCount()).toBeLessThan(withHook)
  })

  it('the arena switches between looping and still creature motion without a reload', () => {
    const media = stubMatchMedia(false)
    render(arenaFor(creatureOf('idle', 3)))
    const view = () => screen.getByTestId('creature-view')
    expect(view()).toHaveAttribute('data-reduce-motion', 'false')
    expect(view().querySelector('.creature-loop')).not.toBeNull()

    media.set(true)
    expect(view()).toHaveAttribute('data-reduce-motion', 'true')
    expect(view().querySelector('.creature-loop')).toBeNull()
    expect(screen.queryByTestId('lightning-glow')).toBeNull()

    media.set(false)
    expect(view()).toHaveAttribute('data-reduce-motion', 'false')
    expect(view().querySelector('.creature-loop')).not.toBeNull()
  })
})

// ---- 5. Flash safety ---------------------------------------------------------------------------------

const maxInAnyWindow = (times, windowMs = 1000) =>
  times.reduce((max, start) => Math.max(max, times.filter((t) => t >= start && t < start + windowMs).length), 0)

describe('flash safety (WCAG 2.3.1: at most three flashes in any second)', () => {
  it.each([LIGHTNING_MIN_TIER, LIGHTNING_MIN_TIER + 1])('lightning at tier %i: at most one glow per second, spacing at least 4500 ms', (tier) => {
    const starts = getLightningStartTimes(tier, 200)
    expect(maxInAnyWindow(starts)).toBeLessThanOrEqual(1)
    for (let i = 1; i < starts.length; i += 1) expect(starts[i] - starts[i - 1]).toBeGreaterThanOrEqual(LIGHTNING_MIN_INTERVAL_MS)
    // Slow pulse (ramp up and down over 350 ms), faint (0.25) and pale blue, never red.
    expect(LIGHTNING_GLOW_MS).toBeGreaterThanOrEqual(300)
    expect(LIGHTNING_MAX_OPACITY).toBeLessThanOrEqual(0.25)
  })

  it('hurt pulses: ramp at least 300 ms and consecutive hurts at least 800 ms apart', () => {
    for (const tier of ['light', 'medium', 'heavy']) {
      expect(getHurtTimings(tier).rampMs).toBeGreaterThanOrEqual(300)
      // Next dispatch is at least the dispatch gap away, or a phase plus the impact delay when the creature is idle.
      expect(Math.min(DEPLOY_DISPATCH_MIN_GAP_MS, PHASE_DURATIONS_MS.hurt[tier] + DEPLOY_IMPACT_DELAY_MS)).toBeGreaterThanOrEqual(DEPLOY_DISPATCH_MIN_GAP_MS)
    }
    expect(HURT_NONE_MAX_DELTA).toBeGreaterThan(0)
  })

  it('response effects are one-shot and shorter than the gap between starts', () => {
    expect(RESPONSE_EFFECT_DURATION_MS).toBeLessThan(RESPONSE_EFFECT_MIN_GAP_MS)
    expect(RESPONSE_EFFECT_DURATION_MS).toBeLessThanOrEqual(1200)
  })

  // Pure worst-case model with the real constants. Every lightning glow, hurt pulse and response effect start counts
  // as one flash (conservative: all treated as qualifying and overlapping). Deploys come in bursts at many offsets.
  function simulate(clicks, lightningStarts) {
    const effects = []
    for (const c of clicks) if (effects.length === 0 || c - effects[effects.length - 1] >= RESPONSE_EFFECT_MIN_GAP_MS) effects.push(c)
    const hurts = []
    for (const c of clicks) {
      const last = hurts[hurts.length - 1]
      if (last !== undefined && c + DEPLOY_IMPACT_DELAY_MS <= last) continue // merged into the pending dispatch
      const at = last === undefined ? c + DEPLOY_IMPACT_DELAY_MS : Math.max(c + DEPLOY_IMPACT_DELAY_MS, last + DEPLOY_DISPATCH_MIN_GAP_MS)
      hurts.push(at)
    }
    const heavyHurtAndTransform = PHASE_DURATIONS_MS.hurt.heavy + PHASE_DURATIONS_MS.transformation.heavy
    const busy = (t) =>
      effects.some((e) => t >= e && t < e + RESPONSE_EFFECT_DURATION_MS) || hurts.some((h) => t >= h && t < h + heavyHurtAndTransform)
    const lightning = lightningStarts.filter((t) => !busy(t))
    return maxInAnyWindow([...effects, ...hurts, ...lightning])
  }

  it('combined worst case: lightning, hurt pulses and response effects never exceed three flashes in any second', () => {
    let worst = 0
    for (const tier of [LIGHTNING_MIN_TIER, LIGHTNING_MIN_TIER + 1]) {
      const lightning = getLightningStartTimes(tier, 40)
      for (const gap of [0, 50, 200, 450, 800, 1000, 1300, 2000]) {
        for (let offset = -3000; offset <= 3000; offset += 100) {
          for (const anchor of lightning.slice(0, 4)) {
            const clicks = Array.from({ length: gap === 0 ? 1 : 12 }, (_, i) => anchor + offset + i * gap)
            worst = Math.max(worst, simulate(clicks.filter((c) => c >= 0), lightning))
          }
        }
      }
    }
    expect(worst).toBeLessThanOrEqual(3)
  })

  it('without the suppression rule the same worst case would exceed three (the rule is needed)', () => {
    const lightning = getLightningStartTimes(LIGHTNING_MIN_TIER, 40)
    const clicks = [lightning[1] - 100, lightning[1] + 700]
    const unsuppressed = maxInAnyWindow([
      ...[clicks[0], clicks[1]],
      ...[clicks[0] + DEPLOY_IMPACT_DELAY_MS, clicks[1] + DEPLOY_IMPACT_DELAY_MS],
      lightning[1],
    ])
    expect(unsuppressed).toBeGreaterThan(3)
  })

  it('lightning is skipped while the battle is busy and resumes afterwards', () => {
    vi.useFakeTimers()
    const city = visualStateFor(95).city
    const [first, second] = getLightningStartTimes(city.cityAtmosphereTier, 2)
    const ui = (suppressed) => <CityScene city={city} transitionSec={0} animateLoops lightningSuppressed={suppressed} />
    const { rerender } = render(ui(true))
    const glow = () => screen.getByTestId('lightning-glow')
    act(() => vi.advanceTimersByTime(first))
    expect(glow().dataset.flashing).toBe('false')
    rerender(ui(false))
    act(() => vi.advanceTimersByTime(second - first))
    expect(glow().dataset.flashing).toBe('true')
  })

  it('lightning is pale blue, in the upper part of the stage only, and below the peak-opacity cap', () => {
    vi.useFakeTimers()
    const city = visualStateFor(95).city
    render(<CityScene city={city} transitionSec={0} animateLoops />)
    const glow = screen.getByTestId('lightning-glow')
    expect(glow.className).toMatch(/h-3\/5/)
    expect(glow.style.backgroundImage).toMatch(/rgb\(200, 215, 255\)/)
    const [first] = getLightningStartTimes(city.cityAtmosphereTier, 1)
    act(() => vi.advanceTimersByTime(first))
    expect(glow.dataset.flashing).toBe('true')
    expect(Number(glow.style.opacity)).toBeLessThanOrEqual(LIGHTNING_MAX_OPACITY)
  })
})

// ---- 3. Decorative layers: aria-hidden, no text, no interaction, no pointer capture ----------------

describe('decorative layers', () => {
  it.each(RESPONSE_EFFECT_IDS)('response effect %s: aria-hidden, pointer-events none, no text or interactive content', (id) => {
    render(
      <CityScene city={visualStateFor(95).city} transitionSec={0} animateLoops responseEffect={{ id, token: 1 }} />,
    )
    const scene = screen.getByTestId('city-scene')
    expect(scene).toHaveAttribute('aria-hidden', 'true')
    const effect = screen.getByTestId('response-effect')
    expect(effect).toHaveAttribute('aria-hidden', 'true')
    expect(effect).toHaveAttribute('pointer-events', 'none')
    expect(effect.textContent).toBe('')
    expect(scene.textContent).toBe('')
    expect(scene.querySelector('button, a, input, select, textarea, [tabindex], [role]')).toBeNull()
  })

  it('lightning, creature layers and the creature art are hidden from assistive technology and ignore the pointer', () => {
    vi.useFakeTimers()
    render(arenaFor(creatureOf('idle', 4), { threat: 95 }))
    expect(screen.getByTestId('lightning-glow').className).toMatch(/pointer-events-none/)
    expect(screen.getByTestId('lightning-glow').closest('[aria-hidden="true"]')).not.toBeNull()
    expect(screen.getByTestId('creature-view').className).toMatch(/pointer-events-none/)
    const motion = screen.getByTestId('creature-motion-layer')
    expect(motion.className).toMatch(/pointer-events-none/)
    expect(motion.closest('[aria-hidden="true"]')).not.toBeNull()
    expect(motion.textContent).toBe('')
    expect(motion.querySelector('button, a, input, select, textarea, [tabindex], [role], text, title, desc')).toBeNull()
  })

  it('ability rune frames, cast pulses and sigils are aria-hidden and never capture the pointer', () => {
    const selections = Object.fromEntries(INTERVENTIONS.map(({ id }) => [id, { active: true, intensity: DEFAULT_INTENSITY }]))
    const deployed = Object.fromEntries(INTERVENTIONS.map(({ id }) => [id, { intensity: DEFAULT_INTENSITY }]))
    const { container } = render(
      <AbilityTray
        interventions={INTERVENTIONS}
        selections={selections}
        deployed={deployed}
        battleOver={false}
        stagedDiffersFromDeployed={false}
        onToggle={() => {}}
        onIntensityChange={() => {}}
        onDeploy={() => {}}
        onWithdraw={() => {}}
      />,
    )
    const frames = container.querySelectorAll('[data-rune-frame]')
    expect(frames).toHaveLength(INTERVENTIONS.length)
    for (const el of [...frames, ...container.querySelectorAll('[data-cast-pulse]')]) {
      expect(el).toHaveAttribute('aria-hidden', 'true')
      expect(el.className).toMatch(/pointer-events-none/)
      expect(el.textContent).toBe('')
    }
    for (const sigil of container.querySelectorAll('[data-sigil-state]')) expect(sigil).toHaveAttribute('aria-hidden', 'true')
  })
})

// ---- 1 and 2. Keyboard order and semantics in the whole App ------------------------------------------

const NOW = new Date('2026-11-24T05:00:00Z')
const CHAIN = { primary: null, secondary: 'openMeteo', last: 'demo' }
const SAVED = { [LOCATION_STORAGE_KEY]: JSON.stringify({ label: 'Pune, Maharashtra, India', countryCode: 'IN', lat: 18.52, lon: 73.86 }) }

async function renderLoadedApp() {
  const out = openMeteoProvider.normalize({ ok: true, payload: omFixture }, { lat: 18.52, lon: 73.86, now: NOW })
  const openMeteo = {
    id: 'openMeteo',
    dataType: 'modelled',
    attribution: openMeteoProvider.attribution,
    fetchCurrent: vi.fn(async () => ({ ok: true, payload: {} })),
    normalize: () => ({ ok: true, reading: out.reading }),
  }
  const data = { ...SAVED }
  const storage = { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => void (data[k] = String(v)) }
  const geolocation = { getCurrentPosition: vi.fn() }
  render(
    <App
      airQualityOptions={{ deps: { providers: { openMeteo, demo: demoProvider }, chain: CHAIN } }}
      storage={storage}
      geolocation={geolocation}
      searchLocations={vi.fn()}
    />,
  )
  await screen.findByTestId('actual-aqi')
}

describe('keyboard order and semantics in the App', () => {
  it('Tab follows DOM order, nothing has a positive tabindex, and every control has an accessible name', async () => {
    await renderLoadedApp()
    expect(document.querySelectorAll('[tabindex]:not([tabindex="0"]):not([tabindex="-1"])')).toHaveLength(0)

    const user = userEvent.setup({ delay: null })
    const seen = []
    for (let i = 0; i < 18; i += 1) {
      await user.tab()
      seen.push(document.activeElement)
    }
    // Skip links first, then the search combobox, Use my location, the results expander, then the abilities.
    const accessibleName = (el) =>
      el.getAttribute('aria-label') ||
      (el.getAttribute('aria-labelledby') ? document.getElementById(el.getAttribute('aria-labelledby'))?.textContent.trim() : '') ||
      el.labels?.[0]?.textContent.trim() ||
      el.textContent.trim()
    const names = seen.map(accessibleName)
    for (const n of names) expect(n.length).toBeGreaterThan(0)
    expect(seen[0].tagName).toBe('A')
    const indexOf = (re) => names.findIndex((n) => re.test(n))
    const combobox = seen.findIndex((el) => el.getAttribute('role') === 'combobox')
    expect(combobox).toBeGreaterThan(-1)
    expect(combobox).toBeGreaterThanOrEqual(3)
    expect(indexOf(/Use my location/)).toBeGreaterThan(combobox)
    expect(indexOf(/Results details/)).toBeGreaterThan(indexOf(/Use my location/))
    expect(indexOf(/toggle$/)).toBeGreaterThan(indexOf(/Results details/))
    // Document order matches Tab order for every step.
    for (let i = 1; i < seen.length; i += 1) {
      expect(seen[i - 1].compareDocumentPosition(seen[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    }
    // Focused element is never inside an aria-hidden decorative layer.
    for (const el of seen) expect(el.closest('[aria-hidden="true"]')).toBeNull()
  })

  it('exactly one polite battle live region, no assertive region, and the expander is wired with aria-expanded and aria-controls', async () => {
    await renderLoadedApp()
    expect(document.querySelectorAll('[aria-live="assertive"], [role="alert"]')).toHaveLength(0)
    const caption = screen.getByTestId('battle-caption')
    expect(caption).toHaveAttribute('aria-live', 'polite')
    const arena = screen.getByTestId('battle-state')
    expect(arena.querySelectorAll('[aria-live], [role="status"]')).toHaveLength(1)

    const expander = screen.getByTestId('results-expander')
    expect(expander).toHaveAttribute('aria-expanded', 'false')
    const controlled = document.getElementById(expander.getAttribute('aria-controls'))
    expect(controlled).not.toBeNull()
    const user = userEvent.setup({ delay: null })
    await user.click(expander)
    expect(expander).toHaveAttribute('aria-expanded', 'true')

    const meter = screen.getByRole('meter')
    expect(meter).toHaveAttribute('aria-valuemin')
    expect(meter).toHaveAttribute('aria-valuemax')
    expect(meter).toHaveAttribute('aria-valuenow')
    expect(meter).toHaveAccessibleName(/fictional/i)
  })

  it('heading levels never skip a level', async () => {
    await renderLoadedApp()
    const levels = screen.getAllByRole('heading').map((h) => Number(h.tagName[1]))
    expect(levels[0]).toBe(1)
    expect(levels.filter((l) => l === 1)).toHaveLength(1)
    for (let i = 1; i < levels.length; i += 1) expect(levels[i] - levels[i - 1]).toBeLessThanOrEqual(1)
  })
})
