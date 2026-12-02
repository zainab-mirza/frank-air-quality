import { motion } from 'framer-motion'

const TURBINE_SPIN_SECONDS = 6

function Turbine({ x, animateLoops }) {
  return (
    <g>
      <rect x={x - 2} y="170" width="4" height="100" fill="#e2e8f0" />
      <motion.g
        style={{ originX: `${x}px`, originY: '170px' }}
        animate={animateLoops ? { rotate: 360 } : { rotate: 0 }}
        transition={animateLoops ? { duration: TURBINE_SPIN_SECONDS, repeat: Infinity, ease: 'linear' } : { duration: 0 }}
      >
        <line x1={x} y1="170" x2={x} y2="140" stroke="#f1f5f9" strokeWidth="3" />
        <line x1={x} y1="170" x2={x - 26} y2="185" stroke="#f1f5f9" strokeWidth="3" />
        <line x1={x} y1="170" x2={x + 26} y2="185" stroke="#f1f5f9" strokeWidth="3" />
      </motion.g>
    </g>
  )
}

// Wind turbines (rotating unless reduced motion) and solar panels.
export default function CleanerEnergyElement({ animateLoops }) {
  return (
    <g>
      <Turbine x={580} animateLoops={animateLoops} />
      <Turbine x={630} animateLoops={animateLoops} />
      <rect x="660" y="250" width="40" height="18" fill="#1d4ed8" stroke="#93c5fd" transform="skewX(-15)" />
      <rect x="708" y="250" width="40" height="18" fill="#1d4ed8" stroke="#93c5fd" transform="skewX(-15)" />
    </g>
  )
}
