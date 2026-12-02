// Pure creature state machine. FICTIONAL presentation state only: no timers, no React, no Date/random,
// no providers, no simulation, no AQI. Timers live in the useCreatureAnimation hook, which dispatches
// `phaseEnded` (carrying the phase token) and the periodic `attackTick`.
//
// The caller passes the start form (derived from the reading's category, or null for dormant), the
// minimum form number, and, per Deploy, the already-bounded target form number, the score decrease
// and the defeated flag. The reducer never clamps to the minimum itself (getTargetFormNumber does).
import {
  HURT_NONE_MAX_DELTA,
  HURT_TIER_MEDIUM_MIN,
  HURT_TIER_HEAVY_MIN,
} from './constants.js'

export const CREATURE_ANIMATION_STATES = ['dormant', 'idle', 'attack', 'hurt', 'transformation', 'defeat']
export const HURT_TIERS = ['none', 'light', 'medium', 'heavy']

/** Hurt tier for a score decrease (score points). At or below HURT_NONE_MAX_DELTA is 'none'. */
export function hurtTierFor(scoreDecrease) {
  if (!Number.isFinite(scoreDecrease) || scoreDecrease <= HURT_NONE_MAX_DELTA) return 'none'
  if (scoreDecrease >= HURT_TIER_HEAVY_MIN) return 'heavy'
  if (scoreDecrease >= HURT_TIER_MEDIUM_MIN) return 'medium'
  return 'light'
}

/** startFormIndex null/undefined gives a dormant creature (no numeric form to animate). */
export function createCreatureState(startFormIndex, minFormNumber) {
  const dormant = startFormIndex == null
  return {
    animationState: dormant ? 'dormant' : 'idle',
    formNumber: dormant ? minFormNumber : startFormIndex,
    pendingFormNumber: null,
    queue: [],
    hurtTier: 'none',
    phaseToken: 0,
  }
}

function onDeployResolved(state, event) {
  // Defeat is terminal until rebase. Dormant has no creature to animate (the caller still updates HUD and city).
  if (state.animationState === 'defeat' || state.animationState === 'dormant') return state

  // Interrupt (attack, hurt, transformation): commit the pending form, discard the queue, process as idle.
  const interrupted = state.animationState !== 'idle'
  const base = interrupted
    ? {
        ...state,
        animationState: 'idle',
        formNumber: state.pendingFormNumber ?? state.formNumber,
        pendingFormNumber: null,
        queue: [],
        hurtTier: 'none',
      }
    : state

  // Ratchet: the form never rises here.
  const requested = Number.isFinite(event.targetFormNumber) ? event.targetFormNumber : base.formNumber
  const target = Math.min(base.formNumber, requested)
  const hurtTier = hurtTierFor(event.scoreDecrease)

  const queue = []
  if (hurtTier !== 'none') queue.push('hurt')
  if (event.defeated === true) queue.push('defeat')
  else if (target < base.formNumber) queue.push('transformation')

  // Nothing visible to play: the dashboard still updates, the creature does not.
  if (queue.length === 0) return base

  const [first, ...rest] = queue
  return {
    ...base,
    animationState: first,
    pendingFormNumber: target,
    queue: rest,
    hurtTier,
    phaseToken: base.phaseToken + 1,
  }
}

function onPhaseEnded(state, event) {
  if (event.phaseToken !== state.phaseToken) return state
  // Only a running phase can end. Dormant, idle and defeat (terminal) ignore it.
  const { animationState } = state
  if (animationState === 'dormant' || animationState === 'idle' || animationState === 'defeat') return state

  const [next, ...rest] = state.queue
  if (next) return { ...state, animationState: next, queue: rest }

  const formNumber = animationState === 'transformation' ? (state.pendingFormNumber ?? state.formNumber) : state.formNumber
  return { ...state, animationState: 'idle', formNumber, pendingFormNumber: null, queue: [], hurtTier: 'none' }
}

/**
 * Events: { type:'rebase', startFormIndex, minFormNumber } | { type:'deployResolved', targetFormNumber,
 * scoreDecrease, defeated } | { type:'phaseEnded', phaseToken } | { type:'attackTick' }.
 * Unknown events return the state unchanged. Input state is never mutated.
 */
export function creatureReducer(state, event) {
  switch (event?.type) {
    case 'rebase':
      // The only event that can raise formNumber. Discards any pending phase and queue.
      return createCreatureState(event.startFormIndex, event.minFormNumber)
    case 'deployResolved':
      return onDeployResolved(state, event)
    case 'phaseEnded':
      return onPhaseEnded(state, event)
    case 'attackTick':
      // The only attack. Valid only while idle. Purely theatrical: no number changes.
      return state.animationState === 'idle'
        ? { ...state, animationState: 'attack', phaseToken: state.phaseToken + 1 }
        : state
    default:
      return state
  }
}
