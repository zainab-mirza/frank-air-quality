import { motion } from 'framer-motion'
import { EMERGENCE_FOG_ELEMENT_COUNT, EMERGENCE_MS } from '../../visuals/livingSceneConstants.js'

// Decorative fog at the ground line while the creature emerges: soft gradient ellipses that start opaque,
// drift apart and fade to 0 over EMERGENCE_MS. Mounted by CreatureView only while emerging (never in
// reduced motion). No text, not focusable, no timer (Framer transitions only).
const GROUND_Y = 190
const FOG_GRADIENT_ID = 'creature-emergence-fog-gradient'
const FOG_ELLIPSES = [
  { cx: 100, rx: 70, ry: 14, driftX: 0 },
  { cx: 80, rx: 55, ry: 11, driftX: -30 },
  { cx: 120, rx: 55, ry: 11, driftX: 30 },
]

export default function CreatureEmergenceFog() {
  return (
    <svg
      data-testid="creature-emergence-fog"
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 200 200"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <defs>
        <radialGradient id={FOG_GRADIENT_ID}>
          <stop offset="0%" stopColor="#cbd5e1" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#cbd5e1" stopOpacity="0" />
        </radialGradient>
      </defs>
      {FOG_ELLIPSES.slice(0, EMERGENCE_FOG_ELEMENT_COUNT).map((e, i) => (
        <motion.ellipse
          key={i}
          data-testid="creature-emergence-fog-ellipse"
          cx={e.cx}
          cy={GROUND_Y}
          rx={e.rx}
          ry={e.ry}
          fill={`url(#${FOG_GRADIENT_ID})`}
          initial={{ opacity: 1, x: 0 }}
          animate={{ opacity: 0, x: e.driftX }}
          transition={{ duration: EMERGENCE_MS / 1000, ease: 'easeOut' }}
        />
      ))}
    </svg>
  )
}
