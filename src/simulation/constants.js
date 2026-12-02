// Simulation tuning values. Everything here is FICTIONAL and illustrative.
// It does not model real air quality and is never an AQI.
export const BASELINE_BURDEN_SCORE = 100
export const MIN_INTENSITY = 0
export const MAX_INTENSITY = 100
export const DIMINISHING_RETURNS_K = 1.5

// FICTIONAL effectiveness weights. They sum to 1.00. Ids match src/data/interventions.js.
export const EFFECTIVENESS_WEIGHTS = {
  trafficReduction: 0.2,
  constructionDust: 0.12,
  wasteBurning: 0.16,
  cleanerEnergy: 0.22,
  industrialControls: 0.18,
  greenSpaces: 0.12,
}

export const KNOWN_INTERVENTION_IDS = Object.keys(EFFECTIVENESS_WEIGHTS)

// Checked in order: the first threshold the score reaches wins. Otherwise 'Minimal'.
export const SEVERITY_THRESHOLDS = [
  ['Critical', 80],
  ['High', 60],
  ['Moderate', 35],
  ['Low', 15],
]
export const LOWEST_SEVERITY_LEVEL = 'Minimal'
