import { SEVERITY_THRESHOLDS, LOWEST_SEVERITY_LEVEL } from './constants.js'

// Maps a simulated burden score (score points) to a fictional severity level.
export function deriveSeverityLevel(simulatedBurdenScore) {
  const score = Number(simulatedBurdenScore)
  if (!Number.isFinite(score)) return SEVERITY_THRESHOLDS[0][0]
  for (const [level, minimum] of SEVERITY_THRESHOLDS) {
    if (score >= minimum) return level
  }
  return LOWEST_SEVERITY_LEVEL
}
