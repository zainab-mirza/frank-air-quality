import { AnimatePresence, motion } from 'framer-motion'
import { INTERVENTION_ELEMENTS } from './interventionElements/index.js'
import CityTierLayers from './CityTierLayers.jsx'
import LightningGlow from './LightningGlow.jsx'
import ResponseEffectLayer from './interventionResponseEffects/ResponseEffectLayer.jsx'
import { PARTICLE_STYLES, getTierConfig } from './cityTierConfig.js'
import {
  ATMOSPHERE_PARTICLE_CAP_BY_TIER,
  CREATURE_SMOKE_MAX,
  RESPONSE_EFFECT_PARTICLE_MAX,
  TOTAL_PARTICLE_MAX,
} from '../../visuals/constants.js'

const VIEW_WIDTH = 800
const VIEW_HEIGHT = 300
const HAZE_DRIFT_PX = 40
const HAZE_DRIFT_SECONDS = 14

// Deterministic skyline: fixed building rectangles (no randomness).
const BUILDINGS = Array.from({ length: 14 }, (_, i) => ({
  x: i * 58,
  width: 50,
  height: 70 + ((i * 37) % 90),
}))
const WINDOWS_PER_BUILDING = 6
const WINDOWS = BUILDINGS.flatMap((b, bi) =>
  Array.from({ length: WINDOWS_PER_BUILDING }, (_, wi) => ({
    key: `${bi}-${wi}`,
    x: b.x + 8 + (wi % 2) * 22,
    y: 270 - b.height + 10 + Math.floor(wi / 2) * 18,
  })),
)

// Ambient particles are limited by their tier cap and by what is left of the total budget.
const ATMOSPHERE_PARTICLE_BUDGET = TOTAL_PARTICLE_MAX - CREATURE_SMOKE_MAX - RESPONSE_EFFECT_PARTICLE_MAX
const PARTICLE_DRIFT_PX = 14
const PARTICLE_DRIFT_BASE_SECONDS = 6

/** Deterministic, index-based particle positions (no randomness). */
function particleAt(i) {
  return { x: (i * 137 + 53) % VIEW_WIDTH, y: 40 + ((i * 89) % 220), seconds: PARTICLE_DRIFT_BASE_SECONDS + (i % 4) }
}

export function getRenderedParticleCount(tier, atmosphereParticleCount) {
  const cap = ATMOSPHERE_PARTICLE_CAP_BY_TIER[tier] ?? 0
  const requested = Number.isFinite(atmosphereParticleCount) ? Math.max(0, Math.round(atmosphereParticleCount)) : 0
  return Math.min(requested, cap, ATMOSPHERE_PARTICLE_BUDGET)
}

function AtmosphereParticles({ tier, count, animateLoops }) {
  const style = PARTICLE_STYLES[getTierConfig(tier).particle]
  if (!style || count === 0) return null
  return (
    <g data-testid="atmosphere-particles" data-count={count} data-animated={animateLoops ? 'true' : 'false'}>
      {Array.from({ length: count }, (_, i) => {
        const p = particleAt(i)
        const common = { 'data-testid': 'atmosphere-particle', cx: p.x, r: style.radius, fill: style.fill, fillOpacity: style.opacity }
        return animateLoops ? (
          <motion.circle
            key={i}
            {...common}
            initial={{ cy: p.y }}
            animate={{ cy: [p.y, p.y + PARTICLE_DRIFT_PX, p.y] }}
            transition={{ duration: p.seconds, repeat: Infinity, ease: 'easeInOut' }}
          />
        ) : (
          <circle key={i} {...common} cy={p.y} />
        )
      })}
    </g>
  )
}

/**
 * Layered CSS/SVG city. Decorative, so hidden from assistive technology.
 * @param {{city:object, transitionSec:number, animateLoops:boolean, responseEffect?:{id:string, token:number}|null}} props
 * responseEffect is the one running Intervention_Response_Effect, owned by useResponseEffect.
 */
export default function CityScene({ city, transitionSec, animateLoops, responseEffect = null, lightningSuppressed = false }) {
  const { r, g, b } = city.skyTint
  const transition = { duration: transitionSec, ease: 'easeInOut' }
  const tier = getTierConfig(city.cityAtmosphereTier).tier
  const particleCount = getRenderedParticleCount(tier, city.atmosphereParticleCount)
  const litWindows = Math.round(WINDOWS.length * city.lightLevel)
  const hazeAnimate = animateLoops
    ? { opacity: city.smogOpacity, x: [0, HAZE_DRIFT_PX, 0] }
    : { opacity: city.smogOpacity, x: 0 }
  const hazeTransition = animateLoops
    ? { opacity: transition, x: { duration: HAZE_DRIFT_SECONDS, repeat: Infinity, ease: 'easeInOut' } }
    : transition

  return (
    <div
      aria-hidden="true"
      data-testid="city-scene"
      data-smog-opacity={city.smogOpacity.toFixed(2)}
      data-light-level={city.lightLevel.toFixed(2)}
      data-atmosphere-tier={tier}
      className="absolute inset-0 overflow-hidden"
    >
      <motion.div
        data-testid="city-sky"
        className="absolute inset-0"
        initial={false}
        animate={{ backgroundColor: `rgb(${r}, ${g}, ${b})` }}
        transition={transition}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-transparent to-slate-950/80" />
      <svg
        viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 h-full w-full"
      >
        <CityTierLayers tier={tier} placement="back" />
        <motion.g initial={false} animate={{ opacity: city.skylineContrast }} transition={transition}>
          {BUILDINGS.map((bd) => (
            <rect key={bd.x} x={bd.x} y={270 - bd.height} width={bd.width} height={bd.height} fill="#0f172a" />
          ))}
        </motion.g>
        <g data-testid="city-windows" data-lit={litWindows}>
          {WINDOWS.slice(0, litWindows).map((w) => (
            <rect key={w.key} x={w.x} y={w.y} width="8" height="10" fill="#fde68a" />
          ))}
        </g>
        <rect x="0" y="270" width={VIEW_WIDTH} height="30" fill="#020617" />
        <CityTierLayers tier={tier} placement="front" />
        <AnimatePresence>
          {city.activeElementIds.map((id) => {
            const Element = INTERVENTION_ELEMENTS[id]
            return (
              <motion.g
                key={id}
                data-testid={`intervention-element-${id}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={transition}
              >
                <Element animateLoops={animateLoops} />
              </motion.g>
            )
          })}
        </AnimatePresence>
        <motion.g data-testid="city-haze" initial={false} animate={hazeAnimate} transition={hazeTransition}>
          <rect x={-HAZE_DRIFT_PX} y="60" width={VIEW_WIDTH + 2 * HAZE_DRIFT_PX} height="120" fill="#a8a29e" fillOpacity="0.6" />
          <rect x={-HAZE_DRIFT_PX} y="170" width={VIEW_WIDTH + 2 * HAZE_DRIFT_PX} height="130" fill="#78716c" fillOpacity="0.6" />
        </motion.g>
        <AtmosphereParticles tier={tier} count={particleCount} animateLoops={animateLoops} />
        <ResponseEffectLayer effect={responseEffect} animateLoops={animateLoops} />
      </svg>
      <LightningGlow tier={tier} animateLoops={animateLoops} suppressed={lightningSuppressed} />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(2,6,23,0.85)_100%)]" />
    </div>
  )
}
