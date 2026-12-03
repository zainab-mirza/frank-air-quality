import { motion } from 'framer-motion'
import { PHASE_DURATIONS_MS, TRANSFORM_LEAVE_FRACTION } from '../../visuals/constants.js'
import { BURST_MAX_OPACITY, BURST_PUFF_COUNT, BURST_RING_COUNT, PUFF_ANCHOR } from '../../visuals/livingSceneConstants.js'

// Decorative DARK smoke burst for one Transformation phase (FICTIONAL presentation). It is mounted by
// CreatureView only while the state is `transformation` and motion is allowed, inside the Roam_Layer, above
// both creature layers. It covers the creature by the TRANSFORM_LEAVE_FRACTION point (opacity BURST_MAX_OPACITY),
// holds, and fades out by the end of the phase. Dark fills only, no bright flash. Framer transitions only: no
// timer. The caller keys it by the phase token, and unmounting it removes it at once.
const VIEWBOX = 200
const BURST_COLOUR = '#1c1917'
const BURST_RING_COLOUR = '#292524'
const BURST_PUFF_RADIUS = 34
const BURST_HOLD_END_FRACTION = 0.7 // opacity holds from the leave point to here, then fades out
const BURST_RING_PEAK_FACTOR = 0.8
const BURST_RING_RADIUS = 40
const BURST_RING_SCALE = [0.4, 1.6]
const BURST_RING_STROKE = 6
const BURST_PUFF_OFFSETS = [
  { dx: 0, dy: 0 },
  { dx: -26, dy: -8 },
  { dx: 26, dy: -8 },
  { dx: -14, dy: -34 },
  { dx: 14, dy: -34 },
]

export default function TransformBurst({ durationMs = PHASE_DURATIONS_MS.transformation.medium }) {
  const cx = PUFF_ANCHOR.x * VIEWBOX
  const cy = PUFF_ANCHOR.y * VIEWBOX
  const durationSec = durationMs / 1000
  const fadeTimes = [0, TRANSFORM_LEAVE_FRACTION, BURST_HOLD_END_FRACTION, 1]
  return (
    <svg
      data-testid="transform-burst"
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${VIEWBOX} ${VIEWBOX}`}
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      {Array.from({ length: BURST_RING_COUNT }, (_, i) => (
        <motion.circle
          key={`ring-${i}`}
          data-testid="transform-burst-ring"
          cx={cx}
          cy={cy}
          r={BURST_RING_RADIUS}
          fill="none"
          stroke={BURST_RING_COLOUR}
          strokeWidth={BURST_RING_STROKE}
          style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          initial={{ opacity: BURST_MAX_OPACITY * BURST_RING_PEAK_FACTOR, scale: BURST_RING_SCALE[0] }}
          animate={{ opacity: 0, scale: BURST_RING_SCALE[1] }}
          transition={{ duration: durationSec, ease: 'easeOut' }}
        />
      ))}
      {BURST_PUFF_OFFSETS.slice(0, BURST_PUFF_COUNT).map((o, i) => (
        <motion.circle
          key={`puff-${i}`}
          data-testid="transform-burst-puff"
          cx={cx + o.dx}
          cy={cy + o.dy}
          r={BURST_PUFF_RADIUS}
          fill={BURST_COLOUR}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, BURST_MAX_OPACITY, BURST_MAX_OPACITY, 0] }}
          transition={{ duration: durationSec, times: fadeTimes, ease: 'linear' }}
        />
      ))}
    </svg>
  )
}
