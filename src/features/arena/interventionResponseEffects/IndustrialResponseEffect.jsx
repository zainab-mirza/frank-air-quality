import { motion } from 'framer-motion'
import { PARTICLE_ATTR, FILL_BOX_BOTTOM_STYLE, FILL_BOX_STYLE, clampElementCount, phase } from './ResponseEffectParts.jsx'

const FIXED_SHAPES = 2
const DOME_TIMES = [0, 0.3, 0.75, 1]

function hexPoints(cx, cy, r) {
  return Array.from({ length: 6 }, (_, k) => {
    const a = (Math.PI / 3) * k + Math.PI / 6
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`
  }).join(' ')
}

// Filter shield: a translucent half-dome rises over the stacks and hexagonal ward cells light up on it.
// Closed dome outline plus a honeycomb of six-sided cells.
export default function IndustrialResponseEffect({ config, color }) {
  const { geometry: g, secondary } = config
  const cells = clampElementCount(FIXED_SHAPES, config.elementCount)
  const left = g.centerX - g.radiusX
  const right = g.centerX + g.radiusX
  const arc = `M ${left} ${g.baseY} A ${g.radiusX} ${g.radiusY} 0 0 1 ${right} ${g.baseY}`
  return (
    <g>
      <motion.path
        {...PARTICLE_ATTR}
        d={`${arc} Z`}
        fill={color}
        fillOpacity="0.18"
        style={FILL_BOX_BOTTOM_STYLE}
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: [0.6, 1, 1, 1], opacity: [0, 1, 1, 0] }}
        transition={phase(config, 0, 1, { times: DOME_TIMES })}
      />
      <motion.path
        {...PARTICLE_ATTR}
        d={arc}
        fill="none"
        stroke={color}
        strokeWidth="3"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: [0, 1, 1, 1], opacity: [1, 1, 1, 0] }}
        transition={phase(config, 0, 1, { times: DOME_TIMES })}
      />
      {Array.from({ length: cells }, (_, i) => {
        // Cells sit on an inner arc, evenly spread from left to right.
        const t = cells === 1 ? 0.5 : i / (cells - 1)
        const angle = Math.PI * (1 - t)
        const cx = g.centerX + Math.cos(angle) * g.radiusX * g.cellRingRatio
        const cy = g.baseY - Math.sin(angle) * g.radiusY * g.cellRingRatio
        return (
          <motion.polygon
            key={i}
            {...PARTICLE_ATTR}
            points={hexPoints(cx, cy, g.hexRadius)}
            fill={secondary}
            fillOpacity="0.5"
            stroke={color}
            strokeWidth="2"
            style={FILL_BOX_STYLE}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: [0, 1.1, 1, 1], opacity: [0, 1, 1, 0] }}
            transition={phase(config, 0.1 + i * 0.05, 1, { times: DOME_TIMES })}
          />
        )
      })}
    </g>
  )
}
