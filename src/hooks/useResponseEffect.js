import { useCallback, useEffect, useRef, useState } from 'react'
import { REDUCED_MOTION_TRANSITION_MS, RESPONSE_EFFECT_DURATION_MS, RESPONSE_EFFECT_MIN_GAP_MS } from '../visuals/constants.js'

// Owns the short-lived "last deployed id" trigger for the Intervention_Response_Effects (FICTIONAL
// presentation only). It takes plain values and imports no simulation, provider or AI code.

/** How long the effect (or, under reduced motion, its static highlight) stays mounted. */
export function getResponseEffectDurationMs(reduceMotion) {
  return reduceMotion ? REDUCED_MOTION_TRANSITION_MS : RESPONSE_EFFECT_DURATION_MS
}

/**
 * @param {boolean} reduceMotion supplied by the caller. The hook reads no media query.
 * @returns {{effect:{id:string, token:number}|null, trigger:(id:string, contributionBefore:number, contributionAfter:number)=>boolean, clear:()=>void}}
 * `trigger` is called once per ACCEPTED Deploy with that intervention's contribution before and after.
 * It plays the effect only when the contribution rose, and returns whether it did.
 */
export function useResponseEffect(reduceMotion) {
  const [effect, setEffect] = useState(null)
  const timerRef = useRef(null)
  const tokenRef = useRef(0)
  const reduceMotionRef = useRef(Boolean(reduceMotion))
  useEffect(() => {
    reduceMotionRef.current = Boolean(reduceMotion)
  })

  const lastStartAtRef = useRef(null)

  const clear = useCallback(() => {
    if (timerRef.current !== null) clearTimeout(timerRef.current)
    timerRef.current = null
    lastStartAtRef.current = null
    setEffect(null)
  }, [])

  // Unmount: clear the timer.
  useEffect(
    () => () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current)
      timerRef.current = null
    },
    [],
  )

  const trigger = useCallback((id, contributionBefore, contributionAfter) => {
    if (typeof id !== 'string' || id === '') return false
    if (!Number.isFinite(contributionBefore) || !Number.isFinite(contributionAfter)) return false
    if (!(contributionAfter > contributionBefore)) return false
    // Flash safety (WCAG 2.3.1): effects start at least RESPONSE_EFFECT_MIN_GAP_MS apart, so rapid
    // Deploys cannot restart an effect (or its reduced-motion highlight) more than once a second.
    const now = Date.now()
    if (lastStartAtRef.current !== null && now - lastStartAtRef.current < RESPONSE_EFFECT_MIN_GAP_MS) return false
    lastStartAtRef.current = now
    // A newer accepted Deploy replaces the running effect and its timer: at most one effect at a time.
    if (timerRef.current !== null) clearTimeout(timerRef.current)
    tokenRef.current += 1
    setEffect({ id, token: tokenRef.current })
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      setEffect(null)
    }, getResponseEffectDurationMs(reduceMotionRef.current))
    return true
  }, [])

  return { effect, trigger, clear }
}
