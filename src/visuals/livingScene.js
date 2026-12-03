// Pure Living_Scene functions (design: "Creature roaming", "Living city fog", "Budgets").
// No React, no randomness, no clock. Imports only src/visuals modules.
import { CITY_SMOG_OPACITY_RANGE, CREATURE_SMOKE_MAX } from './constants.js'
import {
  FOG_BANKS,
  FOG_BANKS_BY_TIER,
  FOG_BANK_COUNT_MAX,
  FOG_COVERAGE_MIN,
  ROAM_CORE_FRACTION,
  ROAM_GROUND_MARGIN_FRACTION,
  ROAM_IDLE_MARGIN_FRACTION,
  ROAM_LABEL_RESERVE_PX,
  ROAM_MIN_STAGE_WIDTH_PX,
  ROAM_STAGE_MARGIN_PX,
  ROAM_TURN_MS,
  ROAM_TURN_PHASES,
} from './livingSceneConstants.js'

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const finiteOr = (value, fallback) => (Number.isFinite(value) ? value : fallback)

// Modes: 'off' (centred, no transform), 'hold' (attack: freeze phase, keep pose), 'centre' (recentre), 'run'.
// Precedence: off, then centre (hurt, transformation, defeat, victory, emerging, response effect), then hold
// (attack), then run (idle). A running response effect or an emergence therefore wins over attack.
export function getRoamMode({
  animationState,
  responseEffectActive = false,
  emerging = false,
  victory = false,
  reduceMotion = false,
  hasForm = true,
  stageWidthPx,
} = {}) {
  if (reduceMotion || !hasForm || animationState === 'dormant') return 'off'
  if (!Number.isFinite(stageWidthPx) || stageWidthPx < ROAM_MIN_STAGE_WIDTH_PX) return 'off'
  if (
    animationState === 'hurt' ||
    animationState === 'transformation' ||
    animationState === 'defeat' ||
    victory ||
    emerging ||
    responseEffectActive
  ) {
    return 'centre'
  }
  if (animationState === 'attack') return 'hold'
  if (animationState === 'idle') return 'run'
  return 'off'
}

// phase in [0, 1]. Returns unit offsets and facing. Centre at phase 0 and 1.
export function getRoamPose(roam, phase) {
  const p = clamp(finiteOr(phase, 0), 0, 1)
  const xUnit = Math.sin(2 * Math.PI * p)
  const yUnit = Math.sin(4 * Math.PI * p)
  const turnSpan = roam && roam.periodMs > 0 ? ROAM_TURN_MS / roam.periodMs : 0
  const [firstTurn, secondTurn] = ROAM_TURN_PHASES
  let scaleX = 1
  if (p >= secondTurn) {
    // Flips from -1 back to +1 over the window that starts at the second turn phase.
    scaleX = turnSpan > 0 ? Math.min(1, -1 + (2 * (p - secondTurn)) / turnSpan) : 1
  } else if (p >= firstTurn) {
    // Flips from +1 to -1 over the window that starts at the first turn phase.
    scaleX = turnSpan > 0 ? Math.max(-1, 1 - (2 * (p - firstTurn)) / turnSpan) : -1
  }
  return { xUnit, yUnit, scaleX }
}

// The Roam_Clamp. Sizes in px. artSizePx is the Art_Box side (equals the Stage height).
export function resolveRoamAmplitudes({ stageWidthPx, stageHeightPx, artSizePx }, roam) {
  if (!Number.isFinite(stageWidthPx) || !Number.isFinite(stageHeightPx) || !Number.isFinite(artSizePx) || !roam) {
    return { leftPx: 0, rightPx: 0, upPx: 0, downPx: 0 }
  }
  const coreHalf = (ROAM_CORE_FRACTION * artSizePx) / 2
  const centreX = stageWidthPx / 2
  const idle = ROAM_IDLE_MARGIN_FRACTION * stageWidthPx
  const rightRoom = stageWidthPx - ROAM_STAGE_MARGIN_PX - (centreX + coreHalf) - idle
  const leftRoom = centreX - coreHalf - Math.max(ROAM_STAGE_MARGIN_PX, ROAM_LABEL_RESERVE_PX) - idle
  const wanted = roam.xFraction * stageWidthPx
  const groundMarginPx = ROAM_GROUND_MARGIN_FRACTION * artSizePx
  const vertical = Math.max(0, Math.min(roam.yFraction * stageHeightPx, groundMarginPx))
  return {
    leftPx: Math.max(0, Math.min(wanted, leftRoom)),
    rightPx: Math.max(0, Math.min(wanted, rightRoom)),
    upPx: vertical,
    downPx: vertical,
  }
}

export function getRoamOffsetPx(amplitudes, pose) {
  const { leftPx, rightPx, upPx, downPx } = amplitudes
  const { xUnit, yUnit, scaleX } = pose
  return {
    dx: xUnit >= 0 ? xUnit * rightPx : xUnit * leftPx,
    dy: yUnit >= 0 ? yUnit * downPx : yUnit * upPx,
    scaleX,
  }
}

// Visible fog banks for a composed smog opacity and a City_Atmosphere_Tier. Only these two numbers.
export function computeFogBankStates(smogOpacity, tier) {
  const tierIndex = clamp(Math.trunc(finiteOr(tier, 0)), 0, FOG_BANKS_BY_TIER.length - 1)
  const visibleCount = Math.min(FOG_BANKS_BY_TIER[tierIndex], FOG_BANK_COUNT_MAX, FOG_BANKS.length)
  const { min, max } = CITY_SMOG_OPACITY_RANGE
  const smog = finiteOr(smogOpacity, min)
  const smogNorm = clamp((smog - min) / (max - min), 0, 1)
  const coverage = FOG_COVERAGE_MIN + (1 - FOG_COVERAGE_MIN) * smogNorm
  return FOG_BANKS.slice(0, visibleCount).map((bank) => ({
    id: bank.id,
    opacity: clamp(smog * bank.weight, 0, 1),
    coverage,
  }))
}

// Aura smoke left after a transient (puff, burst, retreat) takes its share of CREATURE_SMOKE_MAX.
export function clampAuraSmoke(auraSmokeCount, transientCount = 0) {
  const aura = Math.max(0, finiteOr(auraSmokeCount, 0))
  const transient = Math.max(0, finiteOr(transientCount, 0))
  return Math.max(0, Math.min(aura, CREATURE_SMOKE_MAX - transient))
}
