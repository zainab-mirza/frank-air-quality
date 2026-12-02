import { motion } from 'framer-motion'
import { PARTICLE_ATTR, FILL_BOX_STYLE, clampElementCount, phase } from './ResponseEffectParts.jsx'

const FIXED_SHAPES = 1
const RAY_TIMES = [0, 0.4, 1]

// Solar flare: a sun disc swells in the sky and rays radiate outward in a ring, then fade.
// Radial, symmetric, in the upper scene.
export default function CleanerEnergyResponseEffect({ config, color }) {
  const { geometry: g, secondary } = config
  const rays = clampElementCount(FIXED_SHAPES, config.elementCount)
  return (
    <g>
      <motion.circle
        {...PARTICLE_ATTR}
        cx={g.centerX}
        cy={g.centerY}
        r={g.discRadius}
        fill={secondary}
        stroke={color}
        strokeWidth="3"
        style={FILL_BOX_STYLE}
        initial={{ scale: 0.3, opacity: 0 }}
        animate={{ scale: [0.3, 1.15, 1], opacity: [0, 0.95, 0] }}
        transition={phase(config, 0, 1, { times: [0, 0.35, 1] })}
      />
      {Array.from({ length: rays }, (_, i) => {
        const angle = (i / rays) * Math.PI * 2
        const [dx, dy] = [Math.cos(angle), Math.sin(angle)]
        const x1 = g.centerX + dx * g.rayInner
        const y1 = g.centerY + dy * g.rayInner
        return (
          <motion.line
            key={i}
            {...PARTICLE_ATTR}
            x1={x1}
            y1={y1}
            stroke={color}
            strokeWidth="4"
            strokeLinecap="round"
            initial={{ x2: x1, y2: y1, opacity: 0 }}
            animate={{
              x2: [x1, g.centerX + dx * g.rayOuter, g.centerX + dx * g.rayOuter],
              y2: [y1, g.centerY + dy * g.rayOuter, g.centerY + dy * g.rayOuter],
              opacity: [0.95, 0.95, 0],
            }}
            transition={phase(config, 0.1, 1, { times: RAY_TIMES })}
          />
        )
      })}
    </g>
  )
}
