import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import {
  getRoamMode,
  getRoamPose,
  resolveRoamAmplitudes,
  getRoamOffsetPx,
  computeFogBankStates,
  clampAuraSmoke,
} from './livingScene.js'
import { CREATURE_MOTION_PROFILES } from './creatureMotionProfiles.js'
import { CITY_SMOG_OPACITY_RANGE, CREATURE_SMOKE_MAX } from './constants.js'
import * as L from './livingSceneConstants.js'

const STAGE_H = 448
const STAGE_WIDTHS = [1392, 1232, 1056, 976, 928, 2000] // 1056 and 928 are the widths measured in the real app
const PHASES = Array.from({ length: 101 }, (_, i) => i / 100)
const PROFILES = Object.entries(CREATURE_MOTION_PROFILES)

describe('getRoamPose', () => {
  it('is deterministic and centred at phase 0 and 1', () => {
    for (const [, p] of PROFILES) {
      expect(getRoamPose(p.roam, 0.37)).toEqual(getRoamPose(p.roam, 0.37))
      for (const phase of [0, 1]) {
        const pose = getRoamPose(p.roam, phase)
        expect(pose.xUnit).toBeCloseTo(0, 9)
        expect(pose.yUnit).toBeCloseTo(0, 9)
        expect(pose.scaleX).toBe(1)
      }
    }
  })

  it('turns only inside the windows that start at the listed phases', () => {
    for (const [, p] of PROFILES) {
      const span = L.ROAM_TURN_MS / p.roam.periodMs
      const [a, b] = L.ROAM_TURN_PHASES
      for (const phase of PHASES) {
        const { scaleX } = getRoamPose(p.roam, phase)
        const inWindow = (phase >= a && phase <= a + span) || (phase >= b && phase <= b + span)
        if (!inWindow) expect(Math.abs(scaleX)).toBe(1)
        expect(scaleX).toBeGreaterThanOrEqual(-1)
        expect(scaleX).toBeLessThanOrEqual(1)
      }
      expect(getRoamPose(p.roam, a - 0.01).scaleX).toBe(1)
      expect(getRoamPose(p.roam, a + span + 0.01).scaleX).toBe(-1)
      expect(getRoamPose(p.roam, b - 0.01).scaleX).toBe(-1)
      expect(getRoamPose(p.roam, b + span + 0.01).scaleX).toBe(1)
    }
  })
})

describe('roam amplitudes and clamp', () => {
  it('keeps amplitudes within the caps for all five profiles', () => {
    for (const [id, p] of PROFILES) {
      for (const W of STAGE_WIDTHS) {
        const a = resolveRoamAmplitudes({ stageWidthPx: W, stageHeightPx: STAGE_H, artSizePx: STAGE_H }, p.roam)
        expect(a.leftPx, id).toBeLessThanOrEqual(L.ROAM_X_FRACTION_MAX * W)
        expect(a.rightPx, id).toBeLessThanOrEqual(L.ROAM_X_FRACTION_MAX * W)
        expect(a.upPx, id).toBeLessThanOrEqual(L.ROAM_Y_FRACTION_MAX * STAGE_H)
        expect(a.downPx, id).toBeLessThanOrEqual(L.ROAM_GROUND_MARGIN_FRACTION * STAGE_H)
        for (const v of Object.values(a)) expect(v).toBeGreaterThanOrEqual(0)
      }
    }
  })

  it('matches the design table for the wisp at the three desktop sizes', () => {
    const { roam } = CREATURE_MOTION_PROFILES.wisp
    const at = (W) => resolveRoamAmplitudes({ stageWidthPx: W, stageHeightPx: STAGE_H, artSizePx: STAGE_H }, roam)
    expect(Math.round(at(1392).leftPx)).toBe(178)
    expect(Math.round(at(1392).rightPx)).toBe(251)
    expect(Math.round(at(1232).leftPx)).toBe(108)
    expect(Math.round(at(1232).rightPx)).toBe(222)
    expect(at(976).leftPx).toBe(0)
    expect(Math.round(at(976).rightPx)).toBe(176)
    // Widths measured in the real app (the page column caps the Stage at 1056 px at 1440 and 1280, 928 px at 1024).
    expect([Math.round(at(1056).leftPx), Math.round(at(1056).rightPx)]).toEqual([30, 190])
    expect([Math.round(at(928).leftPx), Math.round(at(928).rightPx)]).toEqual([0, 167])
  })

  it('keeps the core off the label reserve and the right margin, and the ground line inside the Stage', () => {
    for (const [id, p] of PROFILES) {
      for (const W of STAGE_WIDTHS) {
        const amps = resolveRoamAmplitudes({ stageWidthPx: W, stageHeightPx: STAGE_H, artSizePx: STAGE_H }, p.roam)
        const coreHalf = (L.ROAM_CORE_FRACTION * STAGE_H) / 2
        const idle = L.ROAM_IDLE_MARGIN_FRACTION * W
        for (const phase of PHASES) {
          const { dx, dy } = getRoamOffsetPx(amps, getRoamPose(p.roam, phase))
          const coreLeft = W / 2 - coreHalf + dx - idle
          const coreRight = W / 2 + coreHalf + dx + idle
          // A stage with no left room (976) only roams right: the clamp never moves the core into the reserve.
          if (dx < 0) expect(coreLeft, `${id} ${W} ${phase}`).toBeGreaterThanOrEqual(L.ROAM_LABEL_RESERVE_PX - 1e-9)
          expect(coreRight, `${id} ${W} ${phase}`).toBeLessThanOrEqual(W - L.ROAM_STAGE_MARGIN_PX + 1e-9)
          const ground = L.ROAM_GROUND_LINE_FRACTION * STAGE_H + dy
          expect(ground).toBeLessThanOrEqual(STAGE_H)
          expect(ground).toBeGreaterThan(0)
        }
      }
    }
  })

  it('returns zero amplitudes for non-finite input', () => {
    const { roam } = CREATURE_MOTION_PROFILES.wisp
    expect(resolveRoamAmplitudes({ stageWidthPx: NaN, stageHeightPx: 1, artSizePx: 1 }, roam)).toEqual({
      leftPx: 0,
      rightPx: 0,
      upPx: 0,
      downPx: 0,
    })
  })
})

describe('getRoamMode table', () => {
  const base = { animationState: 'idle', hasForm: true, stageWidthPx: 1392 }
  const rows = [
    [{}, 'run'],
    [{ animationState: 'attack' }, 'hold'],
    [{ animationState: 'hurt' }, 'centre'],
    [{ animationState: 'transformation' }, 'centre'],
    [{ animationState: 'defeat' }, 'centre'],
    [{ victory: true }, 'centre'],
    [{ emerging: true }, 'centre'],
    [{ responseEffectActive: true }, 'centre'],
    [{ animationState: 'attack', responseEffectActive: true }, 'centre'],
    [{ animationState: 'dormant' }, 'off'],
    [{ hasForm: false }, 'off'],
    [{ reduceMotion: true }, 'off'],
    [{ reduceMotion: true, animationState: 'hurt' }, 'off'],
    [{ stageWidthPx: L.ROAM_MIN_STAGE_WIDTH_PX - 1 }, 'off'],
    [{ stageWidthPx: L.ROAM_MIN_STAGE_WIDTH_PX }, 'run'],
    [{ stageWidthPx: undefined }, 'off'],
  ]
  it.each(rows)('%j -> %s', (flags, expected) => {
    expect(getRoamMode({ ...base, ...flags })).toBe(expected)
  })
})

describe('computeFogBankStates', () => {
  const smogGrid = Array.from({ length: 16 }, (_, i) => CITY_SMOG_OPACITY_RANGE.min + (i / 15) * (CITY_SMOG_OPACITY_RANGE.max - CITY_SMOG_OPACITY_RANGE.min))
  const tiers = [0, 1, 2, 3, 4]

  it('takes exactly two parameters and is deterministic', () => {
    expect(computeFogBankStates.length).toBe(2)
    expect(computeFogBankStates(0.4, 2)).toEqual(computeFogBankStates(0.4, 2))
  })

  it('is bounded, has 2 to FOG_BANK_COUNT_MAX banks and follows the tier table', () => {
    for (const tier of tiers) {
      for (const smog of smogGrid) {
        const banks = computeFogBankStates(smog, tier)
        expect(banks.length).toBe(L.FOG_BANKS_BY_TIER[tier])
        expect(banks.length).toBeGreaterThanOrEqual(2)
        expect(banks.length).toBeLessThanOrEqual(L.FOG_BANK_COUNT_MAX)
        for (const b of banks) {
          expect(b.opacity).toBeGreaterThanOrEqual(0)
          expect(b.opacity).toBeLessThanOrEqual(1)
          expect(b.coverage).toBeGreaterThanOrEqual(L.FOG_COVERAGE_MIN)
          expect(b.coverage).toBeLessThanOrEqual(1)
        }
      }
    }
  })

  it('is non-decreasing in smog opacity per bank and in tier for the visible count', () => {
    for (const tier of tiers) {
      for (let i = 1; i < smogGrid.length; i += 1) {
        const lo = computeFogBankStates(smogGrid[i - 1], tier)
        const hi = computeFogBankStates(smogGrid[i], tier)
        hi.forEach((b, k) => {
          expect(b.opacity).toBeGreaterThanOrEqual(lo[k].opacity)
          expect(b.coverage).toBeGreaterThanOrEqual(lo[k].coverage)
        })
      }
    }
    for (let t = 1; t < tiers.length; t += 1) {
      expect(computeFogBankStates(0.4, t).length).toBeGreaterThanOrEqual(computeFogBankStates(0.4, t - 1).length)
    }
  })

  it('follows smog and tier only: higher tiers only add banks, and bad input stays safe', () => {
    const low = computeFogBankStates(0.4, 1)
    const high = computeFogBankStates(0.4, 4)
    expect(high.slice(0, low.length)).toEqual(low)
    expect(computeFogBankStates(NaN, 99).length).toBe(L.FOG_BANKS_BY_TIER[4])
    expect(computeFogBankStates(0.4, -3).length).toBe(L.FOG_BANKS_BY_TIER[0])
  })
})

describe('clampAuraSmoke', () => {
  it.each([
    [12, 0, 12],
    [12, 3, 9],
    [12, 6, 6],
    [12, 4, 8],
    [5, 6, 5],
    [12, 20, 0],
    [-1, 3, 0],
    [NaN, 3, 0],
  ])('aura %i with transient %i -> %i', (aura, transient, expected) => {
    expect(clampAuraSmoke(aura, transient)).toBe(expected)
  })

  it('keeps aura plus any single transient within CREATURE_SMOKE_MAX', () => {
    for (const transient of [L.DEPLOY_PUFF_ELEMENT_COUNT, L.BURST_RING_COUNT + L.BURST_PUFF_COUNT, L.RETREAT_PUFF_COUNT]) {
      for (let aura = 0; aura <= CREATURE_SMOKE_MAX; aura += 1) {
        expect(clampAuraSmoke(aura, transient) + transient).toBeLessThanOrEqual(CREATURE_SMOKE_MAX)
      }
    }
  })
})

describe('purity and import boundaries', () => {
  it('has no randomness, clock or non-visuals import in the new modules', () => {
    for (const file of ['livingScene.js', 'livingSceneConstants.js']) {
      const src = readFileSync(`src/visuals/${file}`, 'utf8')
      expect(src).not.toMatch(/Math\.random|Date\.|performance\.now|setTimeout|setInterval/)
      const imports = [...src.matchAll(/from\s+'([^']+)'/g)].map((m) => m[1])
      for (const spec of imports) expect(spec.startsWith('./'), `${file} imports ${spec}`).toBe(true)
    }
    const constantsSrc = readFileSync('src/visuals/livingSceneConstants.js', 'utf8')
    const constantsImports = [...constantsSrc.matchAll(/from\s+'([^']+)'/g)].map((m) => m[1])
    expect(constantsImports).toEqual(['./constants.js'])
  })
})
