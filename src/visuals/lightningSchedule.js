import { LIGHTNING_GLOW_MS, LIGHTNING_MIN_INTERVAL_MS } from './constants.js'

// Deterministic lightning schedule (no Math.random, no clock). Pure.
// Pseudo-sequence seeded by tier: the extra wait after each glow is one of a few fixed steps.
export const LIGHTNING_EXTRA_STEP_MS = 500
export const LIGHTNING_EXTRA_STEPS = 5
const TIER_SEED_MULTIPLIER = 7
const INDEX_SEED_MULTIPLIER = 13

/**
 * Wait between the END of one glow and the START of the next. The gap between consecutive glow
 * STARTS is this value plus LIGHTNING_GLOW_MS, so it is always at least LIGHTNING_MIN_INTERVAL_MS.
 * @param {number} tier
 * @param {number} index zero-based flash index
 */
export function getLightningWaitMs(tier, index) {
  const extra = ((tier * TIER_SEED_MULTIPLIER + index * INDEX_SEED_MULTIPLIER) % LIGHTNING_EXTRA_STEPS) * LIGHTNING_EXTRA_STEP_MS
  return Math.max(LIGHTNING_MIN_INTERVAL_MS - LIGHTNING_GLOW_MS, 0) + extra
}

/**
 * Start times (ms after the scheduler starts) of the first `count` glows.
 * @param {number} tier
 * @param {number} count
 * @returns {number[]}
 */
export function getLightningStartTimes(tier, count) {
  const starts = []
  let cursor = 0
  for (let i = 0; i < count; i += 1) {
    cursor += getLightningWaitMs(tier, i)
    starts.push(cursor)
    cursor += LIGHTNING_GLOW_MS
  }
  return starts
}
