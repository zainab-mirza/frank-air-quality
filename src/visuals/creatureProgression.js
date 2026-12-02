// Pure creature progression. Config values (thresholds, minimum form) arrive as arguments.
// Imports nothing. The result is a fictional presentation value, never an air-quality value.

/**
 * Target form number for a start form and an Improvement_Percentage.
 * Each crossed threshold lowers the form by one. Rounded to one decimal, within
 * [minFormNumber, startFormIndex]. Non-finite improvement counts as 0 and is clamped to 0..100.
 */
export function getTargetFormNumber(startFormIndex, improvementPercentage, thresholds, minFormNumber) {
  const improvement = Number.isFinite(improvementPercentage)
    ? Math.min(100, Math.max(0, improvementPercentage))
    : 0
  const crossed = thresholds.filter((t) => improvement >= t).length
  const raw = startFormIndex - crossed
  const bounded = Math.min(startFormIndex, Math.max(minFormNumber, raw))
  return Math.round(bounded * 10) / 10
}
