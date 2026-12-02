import { motion } from 'framer-motion'
import { PARTICLE_ATTR, FILL_BOX_STYLE, clampElementCount, phase } from './ResponseEffectParts.jsx'

const FIXED_SHAPES = 1
const FADE_TIMES = [0, 0.6, 1]

// Growing vines: soil glows at the ground line, curling vines grow upward in staggered heights
// and a leaf unfurls at each tip. Vertical and organic, rooted at the ground.
export default function GreenSpacesResponseEffect({ config, color }) {
  const { anchor, geometry: g, secondary } = config
  // One vine and one leaf per element: two shapes each, plus the soil glow.
  const vines = Math.min(Math.floor(clampElementCount(FIXED_SHAPES, config.elementCount * 2) / 2), config.elementCount)
  return (
    <g>
      <motion.ellipse
        {...PARTICLE_ATTR}
        cx={anchor.x + anchor.width / 2}
        cy={g.baseY}
        rx={anchor.width / 2}
        ry="6"
        fill={secondary}
        style={FILL_BOX_STYLE}
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: [0, 0.55, 0], scale: [0.6, 1, 1] }}
        transition={phase(config, 0, 1, { times: FADE_TIMES })}
      />
      {Array.from({ length: vines }, (_, i) => {
        const x = g.startX + i * g.spacing
        const h = g.minHeight + (i % 2) * g.heightStep + (i % 3) * 4
        const side = i % 2 === 0 ? 1 : -1
        const d = `M ${x} ${g.baseY} C ${x - side * g.sway} ${g.baseY - h / 3}, ${x + side * g.sway} ${g.baseY - (2 * h) / 3}, ${x} ${g.baseY - h}`
        const delay = 0.05 + i * 0.07
        return (
          <g key={i}>
            <motion.path
              {...PARTICLE_ATTR}
              d={d}
              fill="none"
              stroke={color}
              strokeWidth={g.vineStrokeWidth}
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: [0, 1, 1], opacity: [1, 1, 0] }}
              transition={phase(config, delay, 1, { times: FADE_TIMES })}
            />
            <motion.ellipse
              {...PARTICLE_ATTR}
              cx={x + side * (g.leafRx - 1)}
              cy={g.baseY - h}
              rx={g.leafRx}
              ry={g.leafRy}
              fill={secondary}
              stroke={color}
              style={FILL_BOX_STYLE}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: [0, 0, 1, 1], opacity: [0, 1, 1, 0] }}
              transition={phase(config, delay, 1, { times: [0, 0.4, 0.7, 1] })}
            />
          </g>
        )
      })}
    </g>
  )
}
