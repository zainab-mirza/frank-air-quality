import { useEffect, useMemo, useRef, useState } from 'react'
import { animate, motion, useMotionValue, useTransform } from 'framer-motion'
import { getMotionProfile } from '../../visuals/creatureMotionProfiles.js'
import { getRoamMode, getRoamOffsetPx, getRoamPose, resolveRoamAmplitudes } from '../../visuals/livingScene.js'
import { ROAM_RECENTRE_MS } from '../../visuals/livingSceneConstants.js'

const STAGE_SELECTOR = '[data-testid="creature-view"]'

/**
 * Roam_Layer (design: "Creature roaming"). Wraps every creature layer inside the Art_Box and moves them
 * together along a slow deterministic loop. Decorative: aria-hidden through its parent, pointer-events none,
 * no text. Driven by Framer `animate()` on two motion values (phase, blend); no timers, no randomness.
 * Modes: run (loop), hold (attack: phase frozen, pose kept), centre (recentre in ROAM_RECENTRE_MS), off (plain).
 *
 * stageSize ({ width, height } in px) overrides the measured Stage size (jsdom has no layout).
 */
export default function CreatureRoamLayer({
  formId = null,
  animationState = 'idle',
  responseEffectActive = false,
  emerging = false,
  victory = false,
  reduceMotion = false,
  stageSize,
  children,
}) {
  const wrapperRef = useRef(null)
  const [measured, setMeasured] = useState(null)
  useEffect(() => {
    if (stageSize || typeof ResizeObserver === 'undefined' || !wrapperRef.current) return undefined
    const stage = wrapperRef.current.closest(STAGE_SELECTOR) ?? wrapperRef.current.parentElement
    if (!stage) return undefined
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setMeasured((prev) => (prev && prev.width === width && prev.height === height ? prev : { width, height }))
    })
    observer.observe(stage)
    return () => observer.disconnect()
  }, [stageSize])

  const size = stageSize ?? measured
  const roam = getMotionProfile(formId)?.roam ?? null
  const mode = getRoamMode({
    animationState,
    responseEffectActive,
    emerging,
    victory,
    reduceMotion,
    hasForm: roam !== null,
    stageWidthPx: size?.width,
  })

  const amplitudes = useMemo(
    () => resolveRoamAmplitudes({ stageWidthPx: size?.width, stageHeightPx: size?.height, artSizePx: size?.height }, roam),
    [size?.width, size?.height, roam],
  )
  const live = useRef({ amplitudes, roam })
  live.current = { amplitudes, roam }

  const phase = useMotionValue(0)
  const blend = useMotionValue(0)
  const offsetAt = ([p, b]) => {
    const { amplitudes: amps, roam: cfg } = live.current
    const { dx, dy, scaleX } = getRoamOffsetPx(amps, getRoamPose(cfg, p))
    return { dx: dx * b, dy: dy * b, scaleX: 1 + (scaleX - 1) * b }
  }
  const x = useTransform([phase, blend], (v) => offsetAt(v).dx)
  const y = useTransform([phase, blend], (v) => offsetAt(v).dy)
  const scaleX = useTransform([phase, blend], (v) => offsetAt(v).scaleX)

  const periodMs = roam?.periodMs
  useEffect(() => {
    const running = []
    const recentreSec = ROAM_RECENTRE_MS / 1000
    if (mode === 'off') {
      blend.set(0)
    } else if (mode === 'centre') {
      running.push(animate(blend, 0, { duration: recentreSec, ease: 'easeOut' }))
    } else {
      running.push(animate(blend, 1, { duration: recentreSec, ease: 'easeOut' }))
      if (mode === 'run') {
        // Continue from the frozen phase to the end of the loop, then repeat the full loop.
        const loopSec = periodMs / 1000
        const start = phase.get()
        running.push(
          animate(phase, 1, {
            duration: loopSec * (1 - start),
            ease: 'linear',
            onComplete: () => {
              phase.set(0)
              running.push(animate(phase, [0, 1], { duration: loopSec, ease: 'linear', repeat: Infinity }))
            },
          }),
        )
      }
    }
    return () => running.forEach((controls) => controls.stop())
  }, [mode, periodMs, phase, blend])

  return (
    <motion.div
      ref={wrapperRef}
      data-testid="creature-roam-layer"
      data-roam-mode={mode}
      className="pointer-events-none absolute inset-0"
      style={mode === 'off' ? undefined : { x, y, scaleX }}
    >
      {children}
    </motion.div>
  )
}
