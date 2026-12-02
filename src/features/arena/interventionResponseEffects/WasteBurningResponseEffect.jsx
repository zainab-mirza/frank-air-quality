import { motion } from 'framer-motion'
import { PARTICLE_ATTR, clampElementCount, phase } from './ResponseEffectParts.jsx'

const FIXED_SHAPES = 1
const SPARK_START_FRACTION = 0.1
const SPARK_END_FRACTION = 0.8

// Dousing wave: a low scalloped wave rolls across the ground while ember sparks it passes over
// shrink and go from hot to cold. Ground-hugging and rolling, with small cooling embers.
export default function WasteBurningResponseEffect({ config, color }) {
  const { anchor, geometry: g, secondary } = config
  const sparks = clampElementCount(FIXED_SHAPES, config.elementCount)
  const w = g.waveWidth
  const wavePath = `M 0 0 Q ${w / 8} ${-g.waveHeight} ${w / 4} 0 T ${w / 2} 0 T ${(3 * w) / 4} 0 T ${w} 0 L ${w} ${g.waveHeight / 2} L 0 ${g.waveHeight / 2} Z`
  const endX = anchor.x + anchor.width - w
  const span = endX - anchor.x
  return (
    <g>
      <motion.path
        {...PARTICLE_ATTR}
        d={wavePath}
        fill={secondary}
        fillOpacity="0.95"
        stroke="#f8fafc"
        strokeWidth={g.waveStrokeWidth}
        initial={{ x: anchor.x, y: g.waveBaseY, opacity: 0 }}
        animate={{ x: [anchor.x, endX], y: g.waveBaseY, opacity: [0, 1, 1, 0] }}
        transition={{ ...phase(config, 0, 0.9, { ease: 'easeInOut' }), opacity: phase(config, 0, 0.9, { times: [0, 0.15, 0.8, 1] }) }}
      />
      {Array.from({ length: sparks }, (_, i) => {
        const x = anchor.x + w / 2 + i * g.sparkSpacing
        // The spark cools when the wave front reaches its x position.
        const reach = Math.min(1, Math.max(0, (x - anchor.x - w / 2) / Math.max(1, span)))
        const cool = SPARK_START_FRACTION + reach * (SPARK_END_FRACTION - SPARK_START_FRACTION)
        return (
          <motion.circle
            key={i}
            {...PARTICLE_ATTR}
            cx={x}
            cy={g.sparkY - (i % 2) * 6}
            r={g.sparkRadius}
            initial={{ fill: color, opacity: 0.9, scale: 1 }}
            animate={{ fill: [color, color, secondary], opacity: [0.9, 0.9, 0], scale: [1, 1, 0.3] }}
            transition={phase(config, 0, 1, { times: [0, Math.max(0.01, cool), 1] })}
          />
        )
      })}
    </g>
  )
}
