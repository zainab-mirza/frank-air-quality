import { useEffect } from 'react'
import { motion, useAnimationControls } from 'framer-motion'
import { computeFogBankStates } from '../../visuals/livingScene.js'
import { REDUCED_MOTION_TRANSITION_MS } from '../../visuals/constants.js'
import {
  DEPLOY_FOG_PULSE_DELTA,
  DEPLOY_FOG_PULSE_MS,
  FOG_BANKS,
  FOG_CLEAR_MS,
  FOG_CLEAR_SLIDE_PX,
  FOG_PEAK_ALPHA,
} from '../../visuals/livingSceneConstants.js'

const VIEW_WIDTH = 800
const VIEW_HEIGHT = 300
const BANK_OVERSCAN_PX = 100 // banks are wider than the view so drift never exposes an edge
const FOG_COLOUR = '#a8a29e'
const GRADIENT_ID = 'city-fog-gradient'
const bankShapeId = (id) => `city-fog-shape-${id}`

/** Soft horizontal bank with an undulating top edge. Deterministic path. */
function bankPath(bank) {
  const top = bank.y * VIEW_HEIGHT
  const bottom = Math.min(VIEW_HEIGHT, top + bank.height * VIEW_HEIGHT)
  const rise = (bottom - top) * 0.25
  const left = -BANK_OVERSCAN_PX
  const right = VIEW_WIDTH + BANK_OVERSCAN_PX
  const span = (right - left) / 4
  const edge = (i) => left + span * i
  return (
    `M ${left} ${bottom} L ${left} ${top + rise} ` +
    `Q ${edge(0.5)} ${top - rise} ${edge(1)} ${top + rise * 0.5} ` +
    `T ${edge(2)} ${top + rise} T ${edge(3)} ${top} T ${right} ${top + rise} ` +
    `L ${right} ${bottom} Z`
  )
}

/**
 * Layered, drifting fog banks driven only by the composed smog opacity and the tier.
 * Decorative. reactionId drives the Deploy pulse veil (passed from 9.5, inert at 0).
 */
export default function CityFogBanks({ smogOpacity, tier, transitionSec, animateLoops, reactionId = 0, sceneVictory = false }) {
  const banks = computeFogBankStates(smogOpacity, tier)
  const veil = useAnimationControls()
  const fadeSec = animateLoops ? transitionSec : Math.min(transitionSec, REDUCED_MOTION_TRANSITION_MS / 1000)
  const clearSec = animateLoops ? FOG_CLEAR_MS / 1000 : REDUCED_MOTION_TRANSITION_MS / 1000

  useEffect(() => {
    if (!animateLoops || !reactionId) return
    veil.start({
      opacity: [0, DEPLOY_FOG_PULSE_DELTA, 0],
      transition: { duration: DEPLOY_FOG_PULSE_MS / 1000, ease: 'easeInOut' },
    })
  }, [reactionId, animateLoops, veil])

  return (
    <g
      data-testid="city-haze"
      data-fog-bank-count={banks.length}
      data-fog-cleared={sceneVictory ? 'true' : 'false'}
      aria-hidden="true"
      pointerEvents="none"
    >
      <defs>
        <linearGradient id={GRADIENT_ID} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={FOG_COLOUR} stopOpacity="0" />
          <stop offset="0.5" stopColor={FOG_COLOUR} stopOpacity={FOG_PEAK_ALPHA} />
          <stop offset="1" stopColor={FOG_COLOUR} stopOpacity={FOG_PEAK_ALPHA} />
        </linearGradient>
        {banks.map((state) => {
          const bank = FOG_BANKS.find((b) => b.id === state.id)
          return <path key={state.id} id={bankShapeId(state.id)} d={bankPath(bank)} fill={`url(#${GRADIENT_ID})`} />
        })}
      </defs>
      {banks.map((state) => {
        const bank = FOG_BANKS.find((b) => b.id === state.id)
        const shape = <use href={`#${bankShapeId(state.id)}`} />
        return (
          <motion.g
            key={state.id}
            data-testid={`fog-bank-${state.id}`}
            data-opacity={state.opacity.toFixed(3)}
            data-coverage={state.coverage.toFixed(3)}
            initial={false}
            animate={
              sceneVictory
                ? { opacity: 0, x: bank.direction * FOG_CLEAR_SLIDE_PX, scaleY: state.coverage }
                : { opacity: state.opacity, x: 0, scaleY: state.coverage }
            }
            transition={{ duration: sceneVictory ? clearSec : fadeSec, ease: 'easeInOut' }}
            style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }}
          >
            {animateLoops ? (
              <motion.g
                data-testid={`fog-bank-drift-${state.id}`}
                data-period-s={bank.periodS}
                animate={{ x: [0, bank.direction * bank.driftPx, 0] }}
                transition={{ duration: bank.periodS, repeat: Infinity, ease: 'easeInOut' }}
              >
                {shape}
              </motion.g>
            ) : (
              shape
            )}
          </motion.g>
        )
      })}
      {animateLoops && (
        <motion.g data-testid="fog-pulse-veil" initial={{ opacity: 0 }} animate={veil} style={{ opacity: 0 }}>
          {banks.map((state) => (
            <use key={state.id} href={`#${bankShapeId(state.id)}`} />
          ))}
        </motion.g>
      )}
    </g>
  )
}
