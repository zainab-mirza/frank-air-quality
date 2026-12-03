import { AnimatePresence, motion } from 'framer-motion'
import { REDUCED_MOTION_TRANSITION_MS, STATE_TRANSITION_MS } from '../../visuals/constants.js'
import {
  VICTORY_GLOW_HEIGHT_FRACTION,
  VICTORY_GLOW_PEAK_OPACITY,
  VICTORY_GLOW_RAMP_MS,
  VICTORY_GLOW_REDUCED_OPACITY,
} from '../../visuals/livingSceneConstants.js'

// Decorative warm victory tint (design: "Victory clearing"). Warm amber at the bottom to gold, fading to
// transparent at the top. One slow ramp to a steady opacity: no loop, no flash, no blend mode, no text.
export const VICTORY_GLOW_AMBER = '#f59e0b'
export const VICTORY_GLOW_GOLD = '#fcd34d'
export const VICTORY_GLOW_GRADIENT = `linear-gradient(to top, ${VICTORY_GLOW_AMBER} 0%, ${VICTORY_GLOW_GOLD} 55%, transparent 100%)`

export default function VictoryGlow({ active = false, reduceMotion = false }) {
  const rampSec = (reduceMotion ? REDUCED_MOTION_TRANSITION_MS : VICTORY_GLOW_RAMP_MS) / 1000
  const outSec = (reduceMotion ? REDUCED_MOTION_TRANSITION_MS : STATE_TRANSITION_MS) / 1000
  const target = reduceMotion ? VICTORY_GLOW_REDUCED_OPACITY : VICTORY_GLOW_PEAK_OPACITY
  return (
    <AnimatePresence>
      {active && (
        <motion.div
          key="victory-glow"
          data-testid="victory-glow"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0"
          style={{ height: `${VICTORY_GLOW_HEIGHT_FRACTION * 100}%`, backgroundImage: VICTORY_GLOW_GRADIENT }}
          initial={{ opacity: 0 }}
          animate={{ opacity: target }}
          exit={{ opacity: 0, transition: { duration: outSec, ease: 'linear' } }}
          transition={{ duration: rampSec, ease: 'easeInOut' }}
        />
      )}
    </AnimatePresence>
  )
}
