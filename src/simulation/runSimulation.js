import {
  BASELINE_BURDEN_SCORE,
  DIMINISHING_RETURNS_K,
  EFFECTIVENESS_WEIGHTS,
  KNOWN_INTERVENTION_IDS,
  MIN_INTENSITY,
  MAX_INTENSITY,
} from './constants.js'
import { deriveSeverityLevel } from './deriveSeverityLevel.js'

// Integer 0..100. Non-finite input becomes 0.
export function clampIntensity(value) {
  const n = Math.round(Number(value))
  if (!Number.isFinite(n)) return MIN_INTENSITY
  return Math.min(MAX_INTENSITY, Math.max(MIN_INTENSITY, n))
}

// Concave, increasing, 0 at 0 and 1 at 1 (diminishing returns).
function diminishingReturns(x) {
  const k = DIMINISHING_RETURNS_K
  return (1 - Math.exp(-k * x)) / (1 - Math.exp(-k))
}

/**
 * Pure, deterministic, fictional simulation. Never reads or alters measured AQI.
 * @param {{id:string, active:boolean, intensity:number}[]} selections
 */
export function runSimulation(selections) {
  const byId = new Map()
  for (const entry of Array.isArray(selections) ? selections : []) {
    if (entry && KNOWN_INTERVENTION_IDS.includes(entry.id)) byId.set(entry.id, entry) // last wins
  }

  const contributions = []
  let total = 0
  for (const [id, entry] of byId) {
    const intensity = clampIntensity(entry.intensity)
    const contribution =
      entry.active === true
        ? BASELINE_BURDEN_SCORE * EFFECTIVENESS_WEIGHTS[id] * diminishingReturns(intensity / MAX_INTENSITY)
        : 0
    total += contribution
    contributions.push({ id, intensity, contribution })
  }

  const simulatedBurdenScore = Math.min(
    BASELINE_BURDEN_SCORE,
    Math.max(0, BASELINE_BURDEN_SCORE - total),
  )
  const improvementPercentage =
    ((BASELINE_BURDEN_SCORE - simulatedBurdenScore) / BASELINE_BURDEN_SCORE) * 100

  return {
    baselineBurdenScore: BASELINE_BURDEN_SCORE,
    simulatedBurdenScore,
    improvementPercentage,
    severityLevel: deriveSeverityLevel(simulatedBurdenScore),
    contributions,
  }
}
