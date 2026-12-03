// Framer Motion variants for the shared creature motion layer (Requirement 35.3). FICTIONAL presentation
// only. Pure: no React, no randomness, no clock. Every motion is chosen from the form's profile in
// src/visuals/creatureMotionProfiles.js by its STYLE KEY (for example 'flicker-bob'), never by form name,
// so a new form needs only a profile. Phase durations come from useCreatureAnimation's getPhaseDurationMs,
// so the motion always matches the timers. Nothing here flashes: opacity and scale change smoothly.
import { getPhaseDurationMs } from '../../hooks/useCreatureAnimation.js'
import { getMotionProfile, MOTION_BOB_PX_CAP, MOTION_GLIDE_FRACTION_CAP, MOTION_SHAKE_PX_CAP } from '../../visuals/creatureMotionProfiles.js'
import { FRANK_IDLE_AMPLITUDE_PX_RANGE, REDUCED_MOTION_TRANSITION_MS, TRANSFORM_LEAVE_FRACTION } from '../../visuals/constants.js'

import { EMERGENCE_MS, EMERGENCE_RISE_FRACTION } from '../../visuals/livingSceneConstants.js'

export const MOTION_STAGE_REFERENCE_WIDTH_PX = 600 // converts a "fraction of stage width" into pixels
export const MOTION_LIFT_REFERENCE_PX = 100 // converts a "lift fraction" into pixels
export const HURT_MIN_RAMP_MS = 300 // Requirement 36.9: one pulse with a ramp of at least 300 ms
export const HURT_AMPLITUDE_BY_TIER = { none: 0, light: 0.6, medium: 0.8, heavy: 1 }
export const DEFEAT_REST_OPACITY = 0.3
export const ATTACK_LUNGE_SCALE = 1.12
export const HURT_FALLBACK_SCALE_DELTA = 0.1
export const POSE_RESET_SEC = 0.15 // time to return properties a variant does not animate to their rest value
export const LOOP_CLASS = 'creature-loop'

export const REST_POSE = { x: 0, y: 0, scale: 1, scaleX: 1, scaleY: 1, rotate: 0, opacity: 1 }

export const VARIANT_NAMES = ['rest', 'idle', 'attack', 'hurt', 'transformOut', 'transformInStart', 'transformIn', 'defeat']

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n))
const sec = (ms) => ms / 1000

/** Fraction 0..1 of the idle translation amplitude, from the composer's idleAmplitude (px). Calmer when weak. */
export function amplitudeFactorFromAura(idleAmplitude) {
  if (!Number.isFinite(idleAmplitude)) return 1
  return clamp(idleAmplitude / FRANK_IDLE_AMPLITUDE_PX_RANGE.max, 0, 1)
}

// ---- timing -----------------------------------------------------------------------------------

/** Transformation split: the current form leaves for TRANSFORM_LEAVE_FRACTION, then the target enters. */
export function getTransformTimings(hurtTier, reduceMotion) {
  const totalMs = getPhaseDurationMs('transformation', hurtTier, reduceMotion)
  if (reduceMotion) return { totalMs, outMs: totalMs, inMs: totalMs, inDelayMs: 0 }
  const outMs = totalMs * TRANSFORM_LEAVE_FRACTION
  return { totalMs, outMs, inMs: totalMs - outMs, inDelayMs: outMs }
}

/** Hurt pulse timing. The ramp (rest to peak) is at least HURT_MIN_RAMP_MS and never exceeds the phase. */
export function getHurtTimings(hurtTier) {
  const durationMs = getPhaseDurationMs('hurt', hurtTier, false)
  const rampMs = Math.min(durationMs, Math.max(HURT_MIN_RAMP_MS, durationMs / 2))
  return { durationMs, rampMs }
}

// ---- keyframe helper --------------------------------------------------------------------------

// Builds one variant. `frames` are arrays (keyframes) or scalars. Properties not given return to REST_POSE.
// Every array gets its own transition so scalars and arrays never share a `times` list.
function keyframeVariant(frames, spec) {
  const transition = { default: { duration: POSE_RESET_SEC, ease: 'easeOut' } }
  for (const [prop, value] of Object.entries(frames)) {
    if (Array.isArray(value)) transition[prop] = { ...spec }
  }
  return { ...REST_POSE, ...frames, transition }
}

function tweenVariant(target, durationSec, ease = 'easeInOut', delaySec = 0) {
  return { ...REST_POSE, ...target, transition: { default: { duration: durationSec, ease, delay: delaySec } } }
}

// ---- idle loops, keyed by profile style ---------------------------------------------------------

const loop = (durationSec, extra = {}) => ({ duration: durationSec, repeat: Infinity, repeatType: 'loop', ease: 'easeInOut', ...extra })

const IDLE_STYLES = {
  'flicker-bob': (cfg, a) => {
    const bob = Math.min(cfg.bobPx * a, MOTION_BOB_PX_CAP)
    const periodSec = sec(cfg.periodMs)
    return {
      frames: { y: [0, -bob, 0], scale: [1, cfg.scaleMax, 1, cfg.scaleMin, 1] },
      transitions: {
        y: loop(periodSec),
        // Irregular steps: the flame flickers on its own, shorter cycle.
        scale: loop(periodSec * 0.7, { times: cfg.irregular ? [0, 0.22, 0.5, 0.71, 1] : [0, 0.25, 0.5, 0.75, 1] }),
      },
    }
  },
  'creep-drift': (cfg, a) => {
    const periodSec = sec(cfg.periodMs)
    return {
      frames: { scaleX: [1, cfg.scaleMax, cfg.scaleMin, 1], x: [0, 6 * a, -6 * a, 0] },
      transitions: { scaleX: loop(periodSec), x: loop(periodSec) },
    }
  },
  'glide-sway': (cfg, a) => {
    const glide = Math.min(cfg.glideFraction, MOTION_GLIDE_FRACTION_CAP) * MOTION_STAGE_REFERENCE_WIDTH_PX * a
    const periodSec = sec(cfg.periodMs)
    return {
      frames: { x: [0, glide, 0, -glide, 0], rotate: [0, cfg.swayDeg, 0, -cfg.swayDeg, 0] },
      transitions: { x: loop(periodSec), rotate: loop(periodSec) },
    }
  },
  'tremble-rush': (cfg, a) => {
    const shake = Math.min(cfg.shakePx * a, MOTION_SHAKE_PX_CAP)
    return {
      frames: { x: [0, shake, -shake, 0], scale: [1, 1, 1 + cfg.rushFraction, 1] },
      transitions: {
        x: loop(1 / cfg.jitterHz, { ease: 'linear' }),
        // One short forward rush every rushEveryMs.
        scale: loop(sec(cfg.rushEveryMs), { times: [0, 0.85, 0.92, 1] }),
      },
    }
  },
  'breathe-quake': (cfg, a) => {
    const quake = Math.min(cfg.quakePx * a, MOTION_SHAKE_PX_CAP)
    const periodSec = sec(cfg.periodMs)
    return {
      frames: { scale: [1, cfg.scaleMax, 1, cfg.scaleMin, 1], x: [0, quake, -quake, 0, 0] },
      transitions: {
        scale: loop(periodSec),
        // A short tremor once per breath.
        x: loop(periodSec, { times: [0, 0.05, 0.1, 0.15, 1] }),
      },
    }
  },
}

function buildIdle(profile, amplitudeFactor) {
  const cfg = profile?.idleLoop
  const make = cfg ? IDLE_STYLES[cfg.style] : null
  if (!make) return { ...REST_POSE, transition: { default: { duration: POSE_RESET_SEC } } }
  const { frames, transitions } = make(cfg, amplitudeFactor)
  const variant = { ...REST_POSE, ...frames, transition: { default: { duration: POSE_RESET_SEC, ease: 'easeOut' } } }
  for (const prop of Object.keys(frames)) variant.transition[prop] = transitions[prop]
  return variant
}

// ---- attack (generic, theatrical, periodic only) ------------------------------------------------

function buildAttack() {
  const durationSec = sec(getPhaseDurationMs('attack', 'none', false))
  return keyframeVariant({ scale: [1, ATTACK_LUNGE_SCALE, 1], y: [0, -6, 0] }, { duration: durationSec, ease: 'easeInOut', times: [0, 0.4, 1] })
}

// ---- hurt recoil, keyed by profile style: ONE non-repeating pulse -------------------------------

// Each entry returns keyframes [rest, peak, rest]. k is the tier amplitude (0.6 to 1).
const HURT_STYLES = {
  gutter: (cfg, k) => ({ scaleY: [1, 1 - (1 - cfg.heightFactor) * k, 1] }),
  scatter: (_cfg, k) => ({ scaleX: [1, 1 + 0.12 * k, 1], opacity: [1, 1 - 0.35 * k, 1] }),
  'shrink-back': (cfg, k) => ({
    x: [0, -cfg.stepBackFraction * MOTION_STAGE_REFERENCE_WIDTH_PX * k, 0],
    rotate: [0, -cfg.hoodTiltDeg * k, 0],
  }),
  convulse: (_cfg, k) => ({ x: [0, -MOTION_SHAKE_PX_CAP * 0.66 * k, 0], rotate: [0, 5 * k, 0], scaleX: [1, 1 - 0.06 * k, 1] }),
  'stagger-roar': (cfg, k) => ({ rotate: [0, -cfg.leanBackDeg * k, 0], scale: [1, 1 + 0.03 * k, 1] }),
}

function buildHurt(profile, hurtTier) {
  const { durationMs, rampMs } = getHurtTimings(hurtTier)
  const k = HURT_AMPLITUDE_BY_TIER[hurtTier] ?? 0
  if (durationMs <= 0 || k <= 0) return { ...REST_POSE, transition: { default: { duration: POSE_RESET_SEC } } }
  const cfg = profile?.hurtRecoil
  const make = cfg ? HURT_STYLES[cfg.style] : null
  const frames = make ? make(cfg, k) : { scaleY: [1, 1 - HURT_FALLBACK_SCALE_DELTA * k, 1] }
  return keyframeVariant(frames, { duration: sec(durationMs), ease: 'easeInOut', times: [0, rampMs / durationMs, 1] })
}

// ---- transformation out and in, keyed by profile style ------------------------------------------

const OUT_STYLES = {
  'gutter-out': (cfg) => ({ scale: cfg.endScale, opacity: 0 }),
  disperse: (cfg) => ({ y: -cfg.liftFraction * MOTION_LIFT_REFERENCE_PX, scaleX: 1.3, opacity: 0 }),
  'unravel-cloak': (cfg) => ({ scaleX: Math.max(0.3, 1 - 0.06 * cfg.strandCount), scaleY: 1.05, opacity: 0 }),
  'shriek-out': (cfg) => ({ scale: 1 + 0.05 * (cfg.ringCount + 1), opacity: 0 }),
  'crack-open': (cfg) => ({ scale: cfg.compressFactor, y: 4, opacity: 0 }),
}

const IN_START_STYLES = {
  'kindle-in': (cfg) => ({ scale: cfg.startScale, opacity: 0 }),
  condense: () => ({ scaleX: 1.2, scaleY: 0.6, opacity: 0 }),
  'gather-cloak': () => ({ scaleX: 1.3, opacity: 0 }),
  'wail-in': (cfg) => ({ x: cfg.hairFromSide ? -24 : 0, opacity: 0 }),
}

const FADE_OUT = { opacity: 0 }

// ---- defeat final pose (the rest pose is the end of the defeat variant), keyed by profile style ----

const DEFEAT_STYLES = {
  snuff: () => ({ scale: 0.55 }),
  evaporate: () => ({ scaleX: 1.15, scaleY: 0.3 }),
  unravel: () => ({ scaleY: 0.45 }),
  'shatter-wail': () => ({ scale: 0.75 }),
  collapse: () => ({ scaleX: 1.08, scaleY: 0.35 }),
}

function defeatPose(profile) {
  const cfg = profile?.defeat
  const make = cfg ? DEFEAT_STYLES[cfg.style] : null
  const pose = make ? make(cfg) : { scale: 0.6 }
  const restScale = Number.isFinite(profile?.restPose?.scale) ? profile.restPose.scale : 1
  return { ...pose, scale: (pose.scale ?? 1) * restScale, opacity: DEFEAT_REST_OPACITY }
}

// ---- public builders -----------------------------------------------------------------------------

/**
 * Builds the variants of one creature layer.
 * @param {{profile?:object|null, formId?:string, reduceMotion?:boolean, hurtTier?:string, amplitudeFactor?:number}} input
 * @returns {Record<string, object>} variants keyed by VARIANT_NAMES
 */
export function buildCreatureVariants({ profile, formId, reduceMotion = false, hurtTier = 'none', amplitudeFactor = 1 } = {}) {
  const resolved = profile ?? (formId ? getMotionProfile(formId) : null)
  const defeat = defeatPose(resolved)

  if (reduceMotion) {
    // No looping, no attack, no recoil. State and form still change, with fades of at most
    // REDUCED_MOTION_TRANSITION_MS (the same constant useCreatureAnimation uses).
    const fade = sec(REDUCED_MOTION_TRANSITION_MS)
    const still = tweenVariant({}, fade, 'linear')
    return {
      rest: still,
      idle: still,
      attack: still,
      hurt: still,
      transformOut: tweenVariant(FADE_OUT, fade, 'linear'),
      transformInStart: { ...REST_POSE, opacity: 0 },
      transformIn: tweenVariant({}, fade, 'linear'),
      defeat: tweenVariant(defeat, fade, 'linear'),
    }
  }

  const { outMs, inMs, inDelayMs } = getTransformTimings(hurtTier, false)
  const outCfg = resolved?.transformOut
  const inCfg = resolved?.transformIn
  const outTarget = (outCfg && OUT_STYLES[outCfg.style]?.(outCfg)) || FADE_OUT
  const inStart = (inCfg && IN_START_STYLES[inCfg.style]?.(inCfg)) || FADE_OUT
  const defeatSec = sec(getPhaseDurationMs('defeat', hurtTier, false))

  return {
    rest: tweenVariant({}, POSE_RESET_SEC, 'easeOut'),
    idle: buildIdle(resolved, clamp(amplitudeFactor, 0, 1)),
    attack: buildAttack(),
    hurt: buildHurt(resolved, hurtTier),
    transformOut: tweenVariant(outTarget, sec(outMs), 'easeIn'),
    transformInStart: { ...REST_POSE, ...inStart },
    transformIn: tweenVariant({}, sec(inMs), 'easeOut', sec(inDelayMs)),
    defeat: tweenVariant(defeat, defeatSec, 'easeOut'),
  }
}

// ---- emergence (layer wrapper target) ---------------------------------------------------------------

/**
 * Target and transition for the steady layer wrapper. While emerging, keyframes (rise from below the ground
 * line, opacity 0 to 1) run through `animate`, so AnimatePresence initial={false} cannot skip them. When
 * emerging ends by a cut the settled values are applied with a zero-duration transition (no queue). Reduced
 * motion never emerges: no rise, only the fade, which is at most REDUCED_MOTION_TRANSITION_MS.
 * @param {{emerging?:boolean, cut?:boolean, reduceMotion?:boolean, fadeSec:number}} input
 */
export function buildEmergenceTarget({ emerging = false, cut = false, reduceMotion = false, fadeSec }) {
  if (emerging && !reduceMotion) {
    return {
      animate: { opacity: [0, 1], y: [`${EMERGENCE_RISE_FRACTION * 100}%`, '0%'] },
      transition: { duration: sec(EMERGENCE_MS), ease: 'easeOut' },
    }
  }
  const fade = reduceMotion ? Math.min(fadeSec, sec(REDUCED_MOTION_TRANSITION_MS)) : fadeSec
  return { animate: { opacity: 1, y: '0%' }, transition: { duration: cut && !reduceMotion ? 0 : fade } }
}

const STEADY_VARIANT_BY_STATE = {
  dormant: 'rest',
  idle: 'idle',
  attack: 'attack',
  hurt: 'hurt',
  defeat: 'defeat',
  // A steady layer in a transformation state means the target could not be resolved: keep it calm.
  transformation: 'idle',
}

/**
 * Which variant a layer plays. A leaving layer always plays transformOut and an entering layer always
 * plays transformIn. A steady layer follows the Creature_Animation_State.
 */
export function pickVariant(role, animationState) {
  if (role === 'out') return 'transformOut'
  if (role === 'in') return 'transformIn'
  return STEADY_VARIANT_BY_STATE[animationState] ?? 'rest'
}
