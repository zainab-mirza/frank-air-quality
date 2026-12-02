// Visual-state tuning values. Everything here is FICTIONAL presentation tuning, not air-quality data.
export const MAX_THREAT_LEVEL = 100
export const MAX_IMPROVEMENT_PCT = 100

// At 100% improvement, effective threat falls to (1 - MAX_WEAKEN_FACTOR) of the initial threat.
export const MAX_WEAKEN_FACTOR = 0.9
export const MAX_SMOKE_ELEMENTS = 12

export const FRANK_SCALE_RANGE = { min: 0.55, max: 1 }
export const FRANK_SMOKE_DENSITY_RANGE = { min: 0.15, max: 0.85 }
export const FRANK_GLOW_RANGE = { min: 0.1, max: 1 }
export const FRANK_EYE_INTENSITY_RANGE = { min: 0.2, max: 1 }
export const FRANK_IDLE_AMPLITUDE_PX_RANGE = { min: 2, max: 12 }

export const CITY_SMOG_OPACITY_RANGE = { min: 0.05, max: 0.8 }
export const CITY_SKYLINE_CONTRAST_RANGE = { min: 0.4, max: 1 }
// Sky colour at e = 0 (clean blue) and e = 1 (toxic brown), as RGB.
export const CLEAN_SKY_RGB = [56, 120, 190]
export const TOXIC_SKY_RGB = [92, 66, 38]

// One independent scene element per intervention. Ids match src/data/interventions.js.
export const INTERVENTION_ELEMENT_IDS = [
  'trafficReduction',
  'constructionDust',
  'wasteBurning',
  'cleanerEnergy',
  'industrialControls',
  'greenSpaces',
]

// Transitions (milliseconds). Normal: 400 to 1200. Reduced motion: 0 to 100.
export const STATE_TRANSITION_MS = 700
export const REDUCED_MOTION_TRANSITION_MS = 50

// ---- Creature animation, city atmosphere and battle sequence (design: "Arena redesign") ----
// Hurt tiers. Boundaries are score points of simulated-burden decrease. At or below HURT_NONE_MAX_DELTA: none.
export const HURT_NONE_MAX_DELTA = 0.05
export const HURT_TIER_LIGHT_MIN = 0.05
export const HURT_TIER_MEDIUM_MIN = 5
export const HURT_TIER_HEAVY_MIN = 15

// Phase durations (ms) by animation state and hurt tier.
export const PHASE_DURATIONS_MS = {
  hurt: { none: 0, light: 400, medium: 600, heavy: 800 },
  transformation: { none: 700, light: 700, medium: 700, heavy: 700 },
  attack: { none: 500, light: 500, medium: 500, heavy: 500 },
  defeat: { none: 1000, light: 1000, medium: 1000, heavy: 1000 },
}
// Periodic theatrical attack. Deploy never triggers an attack.
export const ATTACK_INTERVAL_MS = 9000

// City atmosphere tiers: initialThreatLevel crossed -> tier 1..4. Below the first -> tier 0.
export const CITY_ATMOSPHERE_TIER_THRESHOLDS = [20, 45, 65, 85]
export const ATMOSPHERE_PARTICLE_CAP_BY_TIER = [0, 4, 8, 12, 16]

// Particle budgets.
export const CREATURE_SMOKE_MAX = MAX_SMOKE_ELEMENTS
export const RESPONSE_EFFECT_PARTICLE_MAX = 10
export const TOTAL_PARTICLE_MAX = 40

// Lightning.
export const LIGHTNING_MIN_TIER = 3
export const LIGHTNING_MIN_INTERVAL_MS = 4500
export const LIGHTNING_GLOW_MS = 350
export const LIGHTNING_MAX_OPACITY = 0.25

export const RESPONSE_EFFECT_DURATION_MS = 900
// Flash safety (WCAG 2.3.1): two response effects (or highlights) never start closer together than this.
// With lightning held back while a battle phase or response effect runs, no 1-second window holds more
// than three flash events across lightning, hurt pulses and response effects.
export const RESPONSE_EFFECT_MIN_GAP_MS = 1000

// Battle sequence beats (ms unless noted).
export const BEAT_CAST_MS = 150
export const DEPLOY_IMPACT_DELAY_MS = 450
export const CITY_EASE_DELAY_MS = 450
export const DEPLOY_DISPATCH_MIN_GAP_MS = 800
// Fraction of the transformation phase spent on the current form's transformOut.
export const TRANSFORM_LEAVE_FRACTION = 0.4
// Upper bound for a whole Deploy sequence. Worst cases: 1950 ms (heavy hurt) and 2250 ms (with defeat).
export const BATTLE_SEQUENCE_MAX_MS = 3500

// Shake amplitudes (px). At most 6.
export const BANSHEE_SHAKE_PX = 3
export const LEVIATHAN_SHAKE_PX = 4
