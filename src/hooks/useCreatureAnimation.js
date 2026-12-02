import { useCallback, useEffect, useReducer, useRef } from 'react'
import { createCreatureState, creatureReducer } from '../visuals/creatureStateMachine.js'
import {
  ATTACK_INTERVAL_MS,
  DEPLOY_DISPATCH_MIN_GAP_MS,
  DEPLOY_IMPACT_DELAY_MS,
  PHASE_DURATIONS_MS,
  REDUCED_MOTION_TRANSITION_MS,
} from '../visuals/constants.js'

// Owns every creature timer (FICTIONAL presentation only). It receives plain numbers and flags
// (target form number, score decrease in score points, defeated) and imports no simulation,
// provider or AI code. The pure creatureReducer decides every state change.

/** Duration of a phase in ms. Reduced motion uses REDUCED_MOTION_TRANSITION_MS for every phase. */
export function getPhaseDurationMs(animationState, hurtTier, reduceMotion) {
  if (reduceMotion) return REDUCED_MOTION_TRANSITION_MS
  return PHASE_DURATIONS_MS[animationState]?.[hurtTier] ?? 0
}

/**
 * Which form the creature view draws. During defeat `formNumber` is still the pre-Deploy form and
 * `pendingFormNumber` holds the target, so the defeat form is `pendingFormNumber ?? formNumber`.
 * Dormant has no numeric form.
 */
export function getCreatureDisplay(state) {
  const isDefeat = state.animationState === 'defeat'
  const isDormant = state.animationState === 'dormant'
  return {
    isDefeat,
    displayFormNumber: isDormant ? null : isDefeat ? (state.pendingFormNumber ?? state.formNumber) : state.formNumber,
  }
}

const finiteOr = (value, fallback) => (Number.isFinite(value) ? value : fallback)

/** Merge two pending deploys: lower target form, summed decrease, OR-ed defeated. */
export function mergePendingDeploys(a, b) {
  const targets = [a.targetFormNumber, b.targetFormNumber].filter(Number.isFinite)
  return {
    targetFormNumber: targets.length > 0 ? Math.min(...targets) : undefined,
    scoreDecrease: a.scoreDecrease + b.scoreDecrease,
    defeated: a.defeated || b.defeated,
  }
}

/**
 * @param {number|null} startFormIndex start form number, or null for a dormant creature
 * @param {number} minFormNumber lowest form number
 * @param {boolean} reduceMotion supplied by the caller. The hook reads no media query.
 */
export function useCreatureAnimation(startFormIndex, minFormNumber, reduceMotion) {
  const [state, dispatch] = useReducer(creatureReducer, undefined, () => createCreatureState(startFormIndex, minFormNumber))

  const stateRef = useRef(state)
  const reduceMotionRef = useRef(Boolean(reduceMotion))
  const pendingRef = useRef(null)
  const dispatchTimerRef = useRef(null)
  const lastDispatchAtRef = useRef(null)
  useEffect(() => {
    stateRef.current = state
    reduceMotionRef.current = Boolean(reduceMotion)
  })

  const cancelPending = useCallback(() => {
    if (dispatchTimerRef.current !== null) clearTimeout(dispatchTimerRef.current)
    dispatchTimerRef.current = null
    pendingRef.current = null
    lastDispatchAtRef.current = null
  }, [])

  // Phase timer. Re-arms on every animationState change, because phaseToken does not change when the
  // queue advances (hurt to transformation). The token is carried so a stale timer is ignored by the reducer.
  useEffect(() => {
    const { animationState, hurtTier, phaseToken } = state
    if (animationState === 'dormant' || animationState === 'idle') return undefined
    const id = setTimeout(
      () => dispatch({ type: 'phaseEnded', phaseToken }),
      getPhaseDurationMs(animationState, hurtTier, reduceMotion),
    )
    return () => clearTimeout(id)
  }, [state.animationState, state.phaseToken, state.hurtTier, reduceMotion]) // eslint-disable-line react-hooks/exhaustive-deps

  // Periodic theatrical attack: only while idle and never under reduced motion. Deploy never triggers it.
  useEffect(() => {
    if (state.animationState !== 'idle' || reduceMotion) return undefined
    const id = setInterval(() => dispatch({ type: 'attackTick' }), ATTACK_INTERVAL_MS)
    return () => clearInterval(id)
  }, [state.animationState, reduceMotion])

  // Unmount: clear the deploy dispatch timer. (Phase and attack timers clear in their own cleanups.)
  useEffect(() => () => cancelPending(), [cancelPending])

  const deployResolved = useCallback((targetFormNumber, scoreDecrease, defeated) => {
    const incoming = {
      targetFormNumber: Number.isFinite(targetFormNumber) ? targetFormNumber : undefined,
      scoreDecrease: Math.max(0, finiteOr(scoreDecrease, 0)),
      defeated: defeated === true,
    }
    // Pending dispatch exists: merge, keep the one timer at its original time.
    if (pendingRef.current) {
      pendingRef.current = mergePendingDeploys(pendingRef.current, incoming)
      return
    }
    pendingRef.current = incoming

    const reduced = reduceMotionRef.current
    const impactDelay = reduced ? 0 : DEPLOY_IMPACT_DELAY_MS
    const phaseActive = !['idle', 'dormant'].includes(stateRef.current.animationState)
    const sinceLast = lastDispatchAtRef.current === null ? Infinity : Date.now() - lastDispatchAtRef.current
    const gapWait = !reduced && phaseActive ? Math.max(0, DEPLOY_DISPATCH_MIN_GAP_MS - sinceLast) : 0

    dispatchTimerRef.current = setTimeout(() => {
      const merged = pendingRef.current
      pendingRef.current = null
      dispatchTimerRef.current = null
      lastDispatchAtRef.current = Date.now()
      if (merged) dispatch({ type: 'deployResolved', ...merged })
    }, Math.max(impactDelay, gapWait))
  }, [])

  // Reset, new location or reading replacement: cancel every pending dispatch, then rebase at once.
  const rebase = useCallback(
    (nextStartFormIndex) => {
      cancelPending()
      dispatch({ type: 'rebase', startFormIndex: nextStartFormIndex ?? null, minFormNumber })
    },
    [cancelPending, minFormNumber],
  )

  return { ...state, ...getCreatureDisplay(state), deployResolved, rebase }
}
