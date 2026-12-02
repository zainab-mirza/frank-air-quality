import { describe, it, expect } from 'vitest'
import { getLightningStartTimes, getLightningWaitMs } from './lightningSchedule.js'
import { LIGHTNING_GLOW_MS, LIGHTNING_MIN_INTERVAL_MS, LIGHTNING_MIN_TIER } from './constants.js'

describe('lightning schedule (Property 36 flash safety)', () => {
  it.each([LIGHTNING_MIN_TIER, 4])('tier %i: starts are at least the minimum interval apart', (tier) => {
    const starts = getLightningStartTimes(tier, 50)
    for (let i = 1; i < starts.length; i += 1) {
      expect(starts[i] - starts[i - 1]).toBeGreaterThanOrEqual(LIGHTNING_MIN_INTERVAL_MS)
    }
  })

  it('never has more than three glow starts in any one-second window', () => {
    for (const tier of [3, 4]) {
      const starts = getLightningStartTimes(tier, 80)
      for (const s of starts) {
        expect(starts.filter((x) => x >= s && x < s + 1000).length).toBeLessThanOrEqual(3)
      }
    }
  })

  it('glows never overlap and the glow lasts at least 300 ms', () => {
    const starts = getLightningStartTimes(4, 20)
    expect(LIGHTNING_GLOW_MS).toBeGreaterThanOrEqual(300)
    for (let i = 1; i < starts.length; i += 1) expect(starts[i]).toBeGreaterThanOrEqual(starts[i - 1] + LIGHTNING_GLOW_MS)
  })

  it('is deterministic and seeded by tier', () => {
    expect(getLightningStartTimes(3, 10)).toEqual(getLightningStartTimes(3, 10))
    expect(getLightningStartTimes(3, 10)).not.toEqual(getLightningStartTimes(4, 10))
    expect(getLightningWaitMs(3, 0)).toBe(getLightningWaitMs(3, 0))
  })
})
