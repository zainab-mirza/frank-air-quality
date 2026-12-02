// Aura recipes, keyed by identity.auraType. Each draws a soft glow disc plus at most `particleCount`
// particles (smoke puffs, embers) around the emitters of the silhouette geometry. Layouts are deterministic
// (no randomness).
import { CREATURE_SMOKE_COLOR } from '../creatureTheme.js'
import { GROUND_Y, distributeParticles } from './rendererParts.jsx'

const GLOW_OPACITY_FACTOR = 0.35
const MIN_PARTICLE_OPACITY = 0.15

function GlowDisc({ geometry, colors, glow, radius }) {
  const [cx, cy] = geometry.core
  return <circle data-aura-glow="" cx={cx} cy={cy} r={radius} fill={colors.aura} fillOpacity={glow * GLOW_OPACITY_FACTOR} />
}

const fade = (density, i, n) => Math.max(MIN_PARTICLE_OPACITY, density * (1 - (i / Math.max(n, 1)) * 0.6))

// Wisp: one point emitter below the body. Small sparks rise and drift beside the lantern.
const EMBER_TRAIL_GLOW_RADIUS = 70
const EMBER_TRAIL_SIDE_BASE = 30
const EMBER_TRAIL_RISE_STEP = 10

function EmberTrailAura({ geometry, colors, glow, smokeDensity, particleCount }) {
  const [ex, ey] = geometry.emitters[0] ?? geometry.core
  return (
    <g>
      <GlowDisc geometry={geometry} colors={colors} glow={glow} radius={EMBER_TRAIL_GLOW_RADIUS} />
      {Array.from({ length: particleCount }, (_, i) => (
        <circle
          key={i}
          data-particle="ember"
          cx={ex + (i % 2 === 0 ? -1 : 1) * (EMBER_TRAIL_SIDE_BASE + ((i * 7) % 18))}
          cy={ey - 6 - i * EMBER_TRAIL_RISE_STEP}
          r={8 - (i % 3) * 1.5}
          fill={colors.aura}
          fillOpacity={fade(smokeDensity, i, particleCount)}
        />
      ))}
    </g>
  )
}

// Leviathan: emitters 1 and 2 are stacks pouring smoke upward. Emitter 3 is the body, ember drops fall from it.
const STACK_EMITTER_COUNT = 2
const STACK_GLOW_RADIUS = 100
const SMOKE_PUFF_BASE_R = 7
const SMOKE_PUFF_GROWTH = 2.2
const SMOKE_RISE_STEP = 12
const SMOKE_RISE_CYCLE = 5
const EMBER_DROP_R = 3
const EMBER_DROP_STEP = 14
const EMBER_DROP_SPREAD = 20

function StackSmokeEmberRainAura({ geometry, colors, glow, smokeDensity, particleCount }) {
  const emitters = geometry.emitters
  const counts = distributeParticles(particleCount, emitters.length)
  return (
    <g>
      <GlowDisc geometry={geometry} colors={colors} glow={glow} radius={STACK_GLOW_RADIUS} />
      {emitters.map(([ex, ey], emitterIndex) => {
        const n = counts[emitterIndex]
        const isStack = emitterIndex < STACK_EMITTER_COUNT
        return Array.from({ length: n }, (_, i) =>
          isStack ? (
            <circle
              key={`${emitterIndex}-${i}`}
              data-particle="smoke"
              cx={ex + (((i * 5) % 9) - 4) * (1 + (i % SMOKE_RISE_CYCLE) * 0.4)}
              cy={ey - 10 - (i % SMOKE_RISE_CYCLE) * SMOKE_RISE_STEP}
              r={SMOKE_PUFF_BASE_R + (i % SMOKE_RISE_CYCLE) * SMOKE_PUFF_GROWTH}
              fill={CREATURE_SMOKE_COLOR}
              fillOpacity={fade(smokeDensity, i, n)}
            />
          ) : (
            <circle
              key={`${emitterIndex}-${i}`}
              data-particle="ember"
              cx={ex + (((i * 11) % (EMBER_DROP_SPREAD * 2 + 1)) - EMBER_DROP_SPREAD)}
              cy={Math.min(GROUND_Y - 6, ey + 18 + i * EMBER_DROP_STEP)}
              r={EMBER_DROP_R}
              fill={colors.aura}
              fillOpacity={fade(smokeDensity, i, n)}
            />
          ),
        )
      })}
    </g>
  )
}

// Haze: a wide line emitter on the ground. Flat fog banks spread horizontally along the street.
const GROUND_FOG_GLOW_RX = 100
const GROUND_FOG_GLOW_RY = 34
const GROUND_FOG_SPREAD = 90
const GROUND_FOG_BANK_RX = 22
const GROUND_FOG_BANK_RY = 5
const GROUND_FOG_LAYER_STEP = 4
const GROUND_FOG_LAYERS = 3

function GroundFogAura({ geometry, colors, glow, smokeDensity, particleCount }) {
  const [ex, ey] = geometry.emitters[0] ?? geometry.core
  const [cx] = geometry.core
  return (
    <g>
      <ellipse data-aura-glow="" cx={cx} cy={ey - 6} rx={GROUND_FOG_GLOW_RX} ry={GROUND_FOG_GLOW_RY} fill={colors.aura} fillOpacity={glow * GLOW_OPACITY_FACTOR} />
      {Array.from({ length: particleCount }, (_, i) => {
        // Alternate sides outward from the emitter so the fog fans out along the ground line.
        const side = i % 2 === 0 ? -1 : 1
        const reach = ((Math.floor(i / 2) + 1) / (Math.ceil(particleCount / 2) + 1)) * GROUND_FOG_SPREAD
        return (
          <ellipse
            key={i}
            data-particle="fog"
            cx={ex + side * reach}
            cy={Math.min(GROUND_Y - 2, ey - (i % GROUND_FOG_LAYERS) * GROUND_FOG_LAYER_STEP)}
            rx={GROUND_FOG_BANK_RX + (i % 3) * 4}
            ry={GROUND_FOG_BANK_RY}
            fill={colors.aura}
            fillOpacity={fade(smokeDensity, i, particleCount)}
          />
        )
      })}
    </g>
  )
}

// Wraith: one emitter at the cloak hem. A thin smoke tail streams behind it, thinning with distance.
const CLOAK_TAIL_GLOW_RADIUS = 60
const CLOAK_TAIL_STEP_X = 12
const CLOAK_TAIL_WAVE = 5
const CLOAK_TAIL_BASE_R = 5
const CLOAK_TAIL_MIN_R = 1.5

function CloakTailAura({ geometry, colors, glow, smokeDensity, particleCount }) {
  const [ex, ey] = geometry.emitters[0] ?? geometry.core
  return (
    <g>
      <GlowDisc geometry={geometry} colors={colors} glow={glow} radius={CLOAK_TAIL_GLOW_RADIUS} />
      {Array.from({ length: particleCount }, (_, i) => (
        <circle
          key={i}
          data-particle="trail"
          cx={ex + 6 + i * CLOAK_TAIL_STEP_X}
          cy={ey - 4 + Math.sin(i * 1.3) * CLOAK_TAIL_WAVE}
          r={Math.max(CLOAK_TAIL_MIN_R, CLOAK_TAIL_BASE_R - i * 0.5)}
          fill={colors.aura}
          fillOpacity={fade(smokeDensity, i, particleCount)}
        />
      ))}
    </g>
  )
}

// Banshee: emitters 1 to 3 are hair tips pouring thin curling smog. Emitter 4 is the mouth, which sends
// concentric shriek-ring arcs. Rings are capped, the rest of the particle budget goes to the tendrils.
const HAIR_TENDRIL_COUNT = 3
const SHRIEK_RING_MAX = 2
const HAIR_SMOG_GLOW_RADIUS = 80
const HAIR_SMOG_RISE_STEP = 9
const HAIR_SMOG_SWAY = 6
const HAIR_SMOG_RX = 3
const HAIR_SMOG_RY = 7
const SHRIEK_RING_BASE_RADIUS = 18
const SHRIEK_RING_STEP = 14
const SHRIEK_ARC_HALF_ANGLE = (40 * Math.PI) / 180
const SHRIEK_RING_STROKE = 3

function shriekRingPath(mx, my, r) {
  const dx = r * Math.cos(SHRIEK_ARC_HALF_ANGLE)
  const dy = r * Math.sin(SHRIEK_ARC_HALF_ANGLE)
  const left = `M${(mx - dx).toFixed(1)} ${(my - dy).toFixed(1)} A${r} ${r} 0 0 0 ${(mx - dx).toFixed(1)} ${(my + dy).toFixed(1)}`
  const right = `M${(mx + dx).toFixed(1)} ${(my - dy).toFixed(1)} A${r} ${r} 0 0 1 ${(mx + dx).toFixed(1)} ${(my + dy).toFixed(1)}`
  return `${left} ${right}`
}

function HairShockAura({ geometry, colors, glow, smokeDensity, particleCount }) {
  const emitters = geometry.emitters
  const tendrils = emitters.slice(0, HAIR_TENDRIL_COUNT)
  const [mx, my] = emitters[HAIR_TENDRIL_COUNT] ?? geometry.mouth
  const ringCount = Math.min(SHRIEK_RING_MAX, particleCount)
  const smogCounts = distributeParticles(particleCount - ringCount, tendrils.length)
  return (
    <g>
      <GlowDisc geometry={geometry} colors={colors} glow={glow} radius={HAIR_SMOG_GLOW_RADIUS} />
      {tendrils.map(([ex, ey], t) =>
        Array.from({ length: smogCounts[t] }, (_, i) => (
          <ellipse
            key={`${t}-${i}`}
            data-particle="smoke"
            cx={ex + Math.sin(i * 1.7 + t) * HAIR_SMOG_SWAY}
            cy={ey - 8 - i * HAIR_SMOG_RISE_STEP}
            rx={HAIR_SMOG_RX + (i % 2)}
            ry={HAIR_SMOG_RY}
            fill={CREATURE_SMOKE_COLOR}
            fillOpacity={fade(smokeDensity, i, smogCounts[t])}
          />
        )),
      )}
      {Array.from({ length: ringCount }, (_, i) => (
        <path
          key={`ring-${i}`}
          data-particle="ring"
          d={shriekRingPath(mx, my, SHRIEK_RING_BASE_RADIUS + i * SHRIEK_RING_STEP)}
          fill="none"
          stroke={colors.aura}
          strokeWidth={SHRIEK_RING_STROKE}
          strokeLinecap="round"
          strokeOpacity={fade(smokeDensity, i, ringCount)}
        />
      ))}
    </g>
  )
}

export const AURAS = {
  'ember-trail': EmberTrailAura,
  'ground-fog': GroundFogAura,
  'cloak-tail': CloakTailAura,
  'hair-shock': HairShockAura,
  'stack-smoke-ember-rain': StackSmokeEmberRainAura,
}
