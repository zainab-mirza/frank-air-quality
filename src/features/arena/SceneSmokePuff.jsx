import { motion } from 'framer-motion'
import {
  DEPLOY_PUFF_ELEMENT_COUNT,
  DEPLOY_PUFF_MAX_OPACITY,
  DEPLOY_PUFF_MS,
  DEPLOY_PUFF_TIER_SCALE,
  PUFF_ANCHOR,
  RETREAT_DELAY_MS,
  RETREAT_MS,
  RETREAT_PUFF_COUNT,
} from '../../visuals/livingSceneConstants.js'

// Decorative dark smoke puff at PUFF_ANCHOR (shared 200 by 200 art viewBox). Kind `deploy` only; the
// `retreat` kind belongs to 9.7. Opacity ramps in over half of DEPLOY_PUFF_MS and out over the other half.
// Framer transitions only: no timer. The caller keys it by reactionId so a new reaction replaces a running puff.
const VIEWBOX = 200
const PUFF_COLOUR = '#1c1917'
const PUFF_RADIUS = 14
const PUFF_ELEMENTS = [
  { dx: -14, dy: -26, spread: -10 },
  { dx: 0, dy: -34, spread: 0 },
  { dx: 14, dy: -26, spread: 10 },
]

// Retreat puff (kind `retreat`): RETREAT_PUFF_COUNT dark elements that swell at PUFF_ANCHOR as the creature fades
// (Framer `delay` of RETREAT_DELAY_MS, then RETREAT_MS), then shrink and fade. Ends at opacity 0.
const RETREAT_ELEMENTS = [
  { dx: -18, dy: -10 },
  { dx: -6, dy: -22 },
  { dx: 6, dy: -22 },
  { dx: 18, dy: -10 },
]
const RETREAT_PUFF_PEAK_OPACITY = 0.5
const RETREAT_SWELL = 1.6

function RetreatPuff() {
  const cx = PUFF_ANCHOR.x * VIEWBOX
  const cy = PUFF_ANCHOR.y * VIEWBOX
  return (
    <svg
      data-testid="scene-retreat-puff"
      data-puff-kind="retreat"
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${VIEWBOX} ${VIEWBOX}`}
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      {RETREAT_ELEMENTS.slice(0, RETREAT_PUFF_COUNT).map((e, i) => (
        <motion.circle
          key={i}
          data-testid="scene-retreat-puff-element"
          cx={cx}
          cy={cy}
          r={PUFF_RADIUS}
          fill={PUFF_COLOUR}
          initial={{ opacity: 0, x: 0, y: 0 }}
          animate={{
            opacity: [0, RETREAT_PUFF_PEAK_OPACITY, 0],
            x: [0, e.dx],
            y: [0, e.dy],
            r: [PUFF_RADIUS, PUFF_RADIUS * RETREAT_SWELL, PUFF_RADIUS * 0.6],
          }}
          transition={{
            duration: RETREAT_MS / 1000,
            delay: RETREAT_DELAY_MS / 1000,
            ease: 'easeOut',
            opacity: { duration: RETREAT_MS / 1000, delay: RETREAT_DELAY_MS / 1000, times: [0, 0.5, 1], ease: 'linear' },
          }}
        />
      ))}
    </svg>
  )
}

export default function SceneSmokePuff({ kind = 'deploy', hurtTier = 'medium', onComplete }) {
  if (kind === 'retreat') return <RetreatPuff />
  if (kind !== 'deploy') return null
  const tierScale = DEPLOY_PUFF_TIER_SCALE[hurtTier] ?? 1
  const cx = PUFF_ANCHOR.x * VIEWBOX
  const cy = PUFF_ANCHOR.y * VIEWBOX
  return (
    <svg
      data-testid="scene-smoke-puff"
      data-puff-kind={kind}
      data-puff-scale={tierScale}
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${VIEWBOX} ${VIEWBOX}`}
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      {PUFF_ELEMENTS.slice(0, DEPLOY_PUFF_ELEMENT_COUNT).map((e, i) => (
        <motion.circle
          key={i}
          data-testid="scene-smoke-puff-element"
          cx={cx}
          cy={cy}
          r={PUFF_RADIUS * tierScale}
          fill={PUFF_COLOUR}
          initial={{ opacity: 0, x: 0, y: 0 }}
          animate={{
            opacity: [0, DEPLOY_PUFF_MAX_OPACITY, 0],
            x: [0, e.spread * tierScale],
            y: [0, e.dy * tierScale],
          }}
          transition={{
            duration: DEPLOY_PUFF_MS / 1000,
            ease: 'easeOut',
            opacity: { duration: DEPLOY_PUFF_MS / 1000, times: [0, 0.5, 1], ease: 'linear' },
          }}
          onAnimationComplete={i === PUFF_ELEMENTS.length - 1 ? onComplete : undefined}
        />
      ))}
    </svg>
  )
}
