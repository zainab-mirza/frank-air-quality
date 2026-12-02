import { motion } from 'framer-motion'
import { PARTICLE_ATTR, clampElementCount, phase } from './ResponseEffectParts.jsx'

const ARC_TIMES = [0, 0.5, 1]

// Water-mist sprinklers: curved arcs draw upward and over from the ground, then fine droplets fall
// and settle. Curved strokes plus round drops, no straight lines.
export default function ConstructionResponseEffect({ config, color }) {
  const { geometry: g, secondary } = config
  const arcs = Math.min(g.arcCount, clampElementCount(0, g.arcCount))
  const drops = clampElementCount(arcs, config.elementCount)
  return (
    <g>
      {Array.from({ length: arcs }, (_, i) => {
        const x = g.arcStartX + i * g.arcSpacing
        const d = `M ${x} ${g.groundY} Q ${x + g.arcSpan / 2} ${g.groundY - g.arcHeight * 2} ${x + g.arcSpan} ${g.groundY}`
        return (
          <motion.path
            key={i}
            {...PARTICLE_ATTR}
            d={d}
            fill="none"
            stroke={secondary}
            strokeWidth={g.arcStrokeWidth}
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: [0, 1, 1], opacity: [0.9, 0.9, 0] }}
            transition={phase(config, i * 0.08, 0.7, { times: ARC_TIMES })}
          />
        )
      })}
      {Array.from({ length: drops }, (_, i) => {
        const x = g.arcStartX + 4 + ((i * 23) % (arcs * g.arcSpacing))
        const top = g.groundY - g.arcHeight - (i % 3) * 8
        return (
          <motion.circle
            key={i}
            {...PARTICLE_ATTR}
            cx={x}
            r={g.dropRadius}
            fill={color}
            initial={{ cy: top, opacity: 0 }}
            animate={{ cy: [top, g.groundY], opacity: [0, 0.9, 0] }}
            transition={{
              cy: phase(config, 0.25 + (i % 4) * 0.06, 1, { ease: 'easeIn' }),
              opacity: phase(config, 0.25 + (i % 4) * 0.06, 1, { times: [0, 0.3, 1] }),
            }}
          />
        )
      })}
    </g>
  )
}
