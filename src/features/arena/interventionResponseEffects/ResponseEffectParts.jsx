import { RESPONSE_EFFECT_PARTICLE_MAX } from '../../../visuals/constants.js'

// Shared parts for the six response effects. Decorative only: aria-hidden, no text, no pointer events.

/** Every drawn shape of an effect carries this attribute, so tests and budgets can count them. */
export const PARTICLE_ATTR = { 'data-response-particle': 'true' }

/** Variable element count for an effect that already draws `fixedCount` shapes. Never exceeds the budget. */
export function clampElementCount(fixedCount, requested) {
  const n = Number.isFinite(requested) ? Math.round(requested) : 0
  return Math.max(0, Math.min(n, RESPONSE_EFFECT_PARTICLE_MAX - fixedCount))
}

/** Transition for the part of the effect between two fractions (0 to 1) of its duration. One pass, no repeat. */
export function phase(config, startFraction, endFraction, extra = {}) {
  const totalSec = config.durationMs / 1000
  return { duration: (endFraction - startFraction) * totalSec, delay: startFraction * totalSec, ease: 'easeOut', ...extra }
}

/** Scale and rotate about the shape's own box. */
export const FILL_BOX_STYLE = { transformBox: 'fill-box', transformOrigin: 'center' }
export const FILL_BOX_BOTTOM_STYLE = { transformBox: 'fill-box', transformOrigin: '50% 100%' }

/** Wrapper for one effect pass. `mode` is "motion" or "highlight". */
export function ResponseEffectFrame({ id, token, mode, children }) {
  return (
    <g
      aria-hidden="true"
      pointerEvents="none"
      data-testid="response-effect"
      data-effect-id={id}
      data-effect-token={token}
      data-mode={mode}
    >
      {children}
    </g>
  )
}

/** Reduced-motion replacement: one static, motionless highlight over the effect's anchor area. */
export function ResponseEffectHighlight({ anchor, color }) {
  return (
    <rect
      data-testid="response-effect-highlight"
      x={anchor.x}
      y={anchor.y}
      width={anchor.width}
      height={anchor.height}
      rx="8"
      fill={color}
      fillOpacity="0.28"
      stroke={color}
      strokeOpacity="0.7"
      strokeDasharray="6 4"
    />
  )
}
