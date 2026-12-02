import { useEffect, useRef, useState } from 'react'
import {
  LIGHTNING_GLOW_MS,
  LIGHTNING_MAX_OPACITY,
  LIGHTNING_MIN_TIER,
} from '../../visuals/constants.js'
import { getLightningWaitMs } from '../../visuals/lightningSchedule.js'

/**
 * Occasional low-opacity pale-blue glow over the upper sky. Deterministic schedule, one setTimeout at a time.
 * Renders nothing below LIGHTNING_MIN_TIER or when motion is not allowed.
 * Peak opacity is LIGHTNING_MAX_OPACITY; the ramp up and down is LIGHTNING_GLOW_MS in total, so it is a slow
 * pulse (never a rapid flash), and it is never red.
 */
export default function LightningGlow({ tier, animateLoops, suppressed = false }) {
  const enabled = animateLoops && tier >= LIGHTNING_MIN_TIER
  const [flash, setFlash] = useState(null) // flash index while glowing, else null
  // While a creature phase or response effect is running the glow is skipped (flash safety, WCAG 2.3.1):
  // the schedule still advances, so a skipped glow only lengthens the gap.
  const suppressedRef = useRef(suppressed)
  useEffect(() => {
    suppressedRef.current = suppressed
  })

  useEffect(() => {
    if (!enabled) return undefined
    let index = 0
    let timer = null
    const scheduleNext = () => {
      timer = setTimeout(() => {
        if (!suppressedRef.current) setFlash(index)
        timer = setTimeout(() => {
          setFlash(null)
          index += 1
          scheduleNext()
        }, LIGHTNING_GLOW_MS)
      }, getLightningWaitMs(tier, index))
    }
    scheduleNext()
    return () => {
      clearTimeout(timer)
      setFlash(null)
    }
  }, [enabled, tier])

  if (!enabled) return null
  return (
    <div
      data-testid="lightning-glow"
      data-flashing={flash === null ? 'false' : 'true'}
      data-max-opacity={LIGHTNING_MAX_OPACITY}
      className="pointer-events-none absolute inset-x-0 top-0 h-3/5"
      style={{
        // Fades to transparent so the glow has no hard lower edge.
        backgroundImage: 'linear-gradient(to bottom, rgb(200, 215, 255), rgba(200, 215, 255, 0))',
        opacity: flash === null ? 0 : LIGHTNING_MAX_OPACITY,
        transition: `opacity ${LIGHTNING_GLOW_MS / 2}ms ease-in-out`,
      }}
    />
  )
}
