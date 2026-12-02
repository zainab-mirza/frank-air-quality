// Shared building blocks of every SVG creature renderer: the layer and anchor contract, the 200 by 200
// viewBox, and small deterministic helpers. No React state, no motion (a later motion layer moves the
// part groups), no Canvas, WebGL or Three.js.
import { CREATURE_SMOKE_MAX } from '../../../visuals/constants.js'

export const VIEWBOX_SIZE = 200
export const CREATURE_VIEWBOX = `0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`
export const GROUND_Y = 190
export const GROUND_X = VIEWBOX_SIZE / 2

export const REQUIRED_PARTS = ['body', 'face', 'aura']
export const OPTIONAL_PARTS = ['limbs', 'fringe']
export const REQUIRED_ANCHORS = ['core', 'ground', 'eyes', 'mouth']

// Optional layers per silhouette (design: "Stable renderer contract"). The identity object has no field
// for this, so it is keyed by identity.silhouetteId here. A layer is drawn only when it is listed here
// AND the silhouette recipe supplies it.
export const OPTIONAL_LAYERS_BY_SILHOUETTE = {
  wisp: [],
  haze: ['fringe'],
  wraith: ['limbs', 'fringe'],
  banshee: ['limbs', 'fringe'],
  leviathan: ['limbs'],
}

export const emitterAnchorName = (index) => `emitter-${index + 1}`

/** A named layer group. The motion layer addresses it through data-part. */
export function Part({ name, children, ...rest }) {
  return (
    <g data-part={name} {...rest}>
      {children}
    </g>
  )
}

/** A named, invisible point. The motion layer and effects address it through data-anchor. */
export function Anchor({ name, x, y }) {
  return <circle data-anchor={name} cx={x} cy={y} r="1" fill="none" stroke="none" />
}

/** Whole number of particles allowed: 0 to CREATURE_SMOKE_MAX. Non-finite input gives 0. */
export function clampParticleCount(smokeCount) {
  if (!Number.isFinite(smokeCount)) return 0
  return Math.max(0, Math.min(CREATURE_SMOKE_MAX, Math.floor(smokeCount)))
}

/** Splits `total` particles over `buckets` emitters. Sums to `total`. Earlier buckets take the remainder. */
export function distributeParticles(total, buckets) {
  if (buckets <= 0) return []
  const base = Math.floor(total / buckets)
  const extra = total % buckets
  return Array.from({ length: buckets }, (_, i) => base + (i < extra ? 1 : 0))
}
