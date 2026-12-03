import { useState } from 'react'

/**
 * True when `next` is an entry into `hurt`: the state becomes `hurt` from another state, or the phase token
 * changes while already in `hurt` (an interrupting Deploy). Pure.
 */
export function isHurtEntry(previous, next) {
  if (!next || next.animationState !== 'hurt') return false
  if (!previous || previous.animationState !== 'hurt') return true
  return previous.phaseToken !== next.phaseToken
}

/**
 * Flash budget (Requirement 45.6, Property 48). A hurt that interrupts a running Transformation follows a
 * Transformation_Burst that is itself a flash-capable onset. Its DECORATIVE reaction (smoke puff and fog pulse)
 * is skipped so rapid Deploys cannot stack a fourth onset inside one second. The creature's hurt recoil itself
 * is unchanged. Pure and clock-free: it depends only on the previous and next creature state.
 */
export function isDecorativeReactionSuppressed(previous, next) {
  return isHurtEntry(previous, next) && previous?.animationState === 'transformation'
}

/**
 * Counts entries into `hurt` as a render-time derived `reactionId` (design: "Deploy reaction"). Entries whose
 * decorative reaction is suppressed (see isDecorativeReactionSuppressed) are not counted. It holds no
 * timer and starts no phase. Resets to 0 when the creature is dormant.
 * @param {{animationState?:string, phaseToken?:number, hurtTier?:string}} [creature]
 * @returns {{reactionId:number, hurtTier:string}}
 */
export function useDeployReaction(creature) {
  const animationState = creature?.animationState ?? 'dormant'
  const phaseToken = creature?.phaseToken ?? 0
  const hurtTier = creature?.hurtTier ?? 'none'
  const current = { animationState, phaseToken }

  const [tracked, setTracked] = useState(() => ({ ...current, reactionId: isHurtEntry(null, current) ? 1 : 0 }))
  let reactionId = tracked.reactionId
  if (tracked.animationState !== animationState || tracked.phaseToken !== phaseToken) {
    reactionId = animationState === 'dormant' ? 0 : tracked.reactionId + (isHurtEntry(tracked, current) && !isDecorativeReactionSuppressed(tracked, current) ? 1 : 0)
    setTracked({ ...current, reactionId })
  }
  return { reactionId, hurtTier }
}
