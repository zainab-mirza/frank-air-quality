import { motion } from 'framer-motion'
import { PARTICLE_ATTR, clampElementCount, phase } from './ResponseEffectParts.jsx'

const FIXED_SHAPES = 1
const BEAM_TIMES = [0, 0.15, 0.8, 1]

// Spectral light-rail beam: one wide glowing bar sweeps along the street, with thin headlight streaks
// racing ahead of it in staggered lanes. Horizontal, fast, hard-edged.
export default function TrafficResponseEffect({ config, color }) {
  const { anchor, geometry: g, secondary } = config
  const streaks = clampElementCount(FIXED_SHAPES, config.elementCount)
  const startX = anchor.x - g.entryOffset
  const endX = anchor.x + anchor.width
  return (
    <g>
      <motion.rect
        {...PARTICLE_ATTR}
        y={g.beamY}
        width={g.beamWidth}
        height={g.beamHeight}
        rx={g.beamHeight / 2}
        fill={color}
        stroke={secondary}
        strokeWidth="2"
        initial={{ x: startX, opacity: 0 }}
        animate={{ x: [startX, endX], opacity: [0, 0.95, 0.95, 0] }}
        transition={{ ...phase(config, 0, 0.85, { ease: 'easeInOut' }), opacity: phase(config, 0, 0.85, { times: BEAM_TIMES }) }}
      />
      {Array.from({ length: streaks }, (_, i) => {
        const y = g.beamY + g.beamHeight / 2 + (i - (streaks - 1) / 2) * (g.streakHeight + g.streakGap)
        const from = startX - i * 24
        return (
          <motion.rect
            key={i}
            {...PARTICLE_ATTR}
            y={y - g.streakHeight / 2}
            width={g.streakLength}
            height={g.streakHeight}
            fill={secondary}
            initial={{ x: from, opacity: 0 }}
            animate={{ x: [from, endX + 40], opacity: [0, 0.9, 0.9, 0] }}
            transition={{
              x: phase(config, 0.05 + i * 0.03, 1, { ease: 'easeIn' }),
              opacity: phase(config, 0.05 + i * 0.03, 1, { times: BEAM_TIMES }),
            }}
          />
        )
      })}
    </g>
  )
}
