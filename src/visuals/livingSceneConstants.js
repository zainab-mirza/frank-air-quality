// Living_Scene tuning constants (design: "Living Scene (cinematic creature and city)", Constants table).
// FICTIONAL presentation values only. Imports only ./constants.js. No AQI, provider or simulation input.
import { PHASE_DURATIONS_MS, STATE_TRANSITION_MS } from './constants.js'

// ---- Emergence ----
export const EMERGENCE_MS = 1200
export const EMERGENCE_EYES_FRACTION = 0.75
export const EMERGENCE_RISE_FRACTION = 0.12 // of the Art_Box height, below the ground line at the start
export const EMERGENCE_FOG_ELEMENT_COUNT = 3

// ---- Roaming ----
export const ROAM_X_FRACTION_MAX = 0.18 // of the Stage width
export const ROAM_Y_FRACTION_MAX = 0.03 // of the Stage height
export const ROAM_GROUND_LINE_FRACTION = 0.95 // ground line y = 190 of 200
export const ROAM_GROUND_MARGIN_FRACTION = 0.05 // 1 - ROAM_GROUND_LINE_FRACTION
export const ROAM_PERIOD_MIN_MS = 18000
export const ROAM_PERIOD_MAX_MS = 30000
export const ROAM_TURN_MS = 400
export const ROAM_TURN_PHASES = [0.25, 0.75] // loop phases where the horizontal extreme is reached
export const ROAM_RECENTRE_MS = 400
export const ROAM_CORE_FRACTION = 0.6 // central share of the Art_Box width that holds the body
export const ROAM_STAGE_MARGIN_PX = 16
// Label stack (bottom-left of CreatureView): left-2 (8) + widest row, measured from the markup at
// text-xs: "Leviathan · Form 5 of 5" label (about 152 text + 16 padding) + gap 4 + data-type badge
// (about 70 text + 16 padding + 4 border) = about 270 px. 30 px clearance gives 300 (the real label row measures about 230 px at 1440).
export const ROAM_LABEL_RESERVE_PX = 300
export const ROAM_IDLE_MARGIN_FRACTION = 0.06 // of the Stage width; equals MOTION_GLIDE_FRACTION_CAP
export const ROAM_MIN_STAGE_WIDTH_PX = 900 // roaming is off below this

// ---- Fog banks ----
export const FOG_BANK_COUNT_MAX = 4
export const FOG_BANKS_BY_TIER = [2, 2, 3, 4, 4] // visible banks per City_Atmosphere_Tier
export const FOG_COVERAGE_MIN = 0.55
export const FOG_PEAK_ALPHA = 0.7
export const FOG_DRIFT_PX_MAX = 100 // viewBox units
export const FOG_PERIOD_MIN_S = 15
// Appearance order: ground, street, mid-high, far. y and height are fractions of the city viewBox height.
// direction: +1 drifts right first, -1 left first. Near banks are faster (parallax).
export const FOG_BANKS = [
  { id: 'ground', y: 0.78, height: 0.22, weight: 1, driftPx: 100, periodS: 15, direction: -1 },
  { id: 'street', y: 0.62, height: 0.24, weight: 0.85, driftPx: 80, periodS: 22, direction: 1 },
  { id: 'midHigh', y: 0.42, height: 0.26, weight: 0.6, driftPx: 60, periodS: 32, direction: -1 },
  { id: 'far', y: 0.24, height: 0.28, weight: 0.45, driftPx: 40, periodS: 45, direction: 1 },
]
export const FOG_CLEAR_MS = 1500
export const FOG_CLEAR_SLIDE_PX = 120

// ---- Deploy reaction ----
export const DEPLOY_PUFF_MS = 600 // opacity ramp 300 ms in and 300 ms out
export const DEPLOY_PUFF_ELEMENT_COUNT = 3
export const DEPLOY_PUFF_MAX_OPACITY = 0.7
export const DEPLOY_PUFF_TIER_SCALE = { light: 0.7, medium: 1, heavy: 1.3 } // scale only, never a count
export const DEPLOY_FOG_PULSE_MS = STATE_TRANSITION_MS
export const DEPLOY_FOG_PULSE_DELTA = 0.12

// ---- Transformation burst ----
export const BURST_RING_COUNT = 1
export const BURST_PUFF_COUNT = 5
export const BURST_MAX_OPACITY = 0.85
export const BURST_COVER_OPACITY_MIN = 0.6

// ---- Victory retreat and glow ----
export const RETREAT_MS = 1200
export const RETREAT_DELAY_MS = PHASE_DURATIONS_MS.defeat.none // starts after the defeat animation
export const RETREAT_SINK_FRACTION = 0.06
export const RETREAT_SCALE_END = 0.55
export const RETREAT_PUFF_COUNT = 4
export const RETREAT_REDUCED_OPACITY = 0.35
export const VICTORY_GLOW_RAMP_MS = 2000
export const VICTORY_GLOW_PEAK_OPACITY = 0.18
export const VICTORY_GLOW_REDUCED_OPACITY = 0.12
export const VICTORY_GLOW_HEIGHT_FRACTION = 0.6

// ---- Budgets and anchors ----
export const LIVING_SCENE_LAYER_MAX = 8
export const PUFF_ANCHOR = { x: 0.5, y: 0.62 } // inside the Art_Box (shared 200 by 200 viewBox)
