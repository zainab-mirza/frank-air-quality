import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { getMotionProfile } from '../../visuals/creatureMotionProfiles.js'
import { EMERGENCE_EYES_FRACTION, EMERGENCE_MS } from '../../visuals/livingSceneConstants.js'
import { buildCreatureVariants, LOOP_CLASS, pickVariant } from './creatureMotionVariants.js'

// Late-eyes cue during emergence: the face stays hidden until the eyes fraction, then fades in (src/index.css).
const EMERGENCE_FACE_VARS = {
  '--emergence-face-delay': `${EMERGENCE_EYES_FRACTION * EMERGENCE_MS}ms`,
  '--emergence-face-ms': `${EMERGENCE_MS - EMERGENCE_EYES_FRACTION * EMERGENCE_MS}ms`,
}

// The shared creature motion layer (Requirement 35.3). It wraps ONE renderer and applies the idle, attack,
// hurt, transformation and defeat motion to the wrapper (transforms and opacity). Looping part-level
// micro-motion (flame flicker, hair streaming, eye drift) is left to the stylesheet in src/index.css,
// which addresses the renderer's data-part groups through the data attributes set here. The renderer
// itself holds no animation. Motion is chosen from the form's profile by style key, never by form name.
//
// role: 'steady' follows the animation state. 'out' (the current form during a Transformation) plays
// transformOut. 'in' (the target form) plays transformIn.
export default function CreatureMotionLayer({
  formId = null,
  role = 'steady',
  animationState,
  hurtTier = 'none',
  reduceMotion = false,
  amplitudeFactor = 1,
  emerging = false,
  children,
}) {
  const profile = formId ? getMotionProfile(formId) : null
  const variants = useMemo(
    () => buildCreatureVariants({ profile, reduceMotion, hurtTier, amplitudeFactor }),
    [profile, reduceMotion, hurtTier, amplitudeFactor],
  )
  const variant = pickVariant(role, animationState)
  // The loop class exists only while a loop really plays. Reduced motion never renders it.
  const looping = variant === 'idle' && !reduceMotion && profile !== null
  // A layer that mounts straight into hurt or defeat starts from rest so the motion is played, not skipped.
  const initial = role === 'in' ? 'transformInStart' : variant === 'defeat' ? 'rest' : false

  return (
    <motion.div
      data-testid="creature-motion-layer"
      data-motion-role={role}
      data-phase={role}
      data-motion-variant={variant}
      data-idle-style={profile?.idleLoop?.style}
      data-transform-in-style={profile?.transformIn?.style}
      data-in-eyes-last={profile?.transformIn?.eyesLast ? 'true' : undefined}
      data-in-fringe-first={profile?.transformIn?.fringeFirst ? 'true' : undefined}
      data-rest-pose={profile?.restPose?.style}
      data-looping={looping ? 'true' : 'false'}
      className={`creature-motion pointer-events-none absolute inset-0${looping ? ` ${LOOP_CLASS}` : ''}`}
      data-emerging={emerging ? 'true' : undefined}
      style={{ originX: 0.5, originY: 0.95, ...(emerging ? EMERGENCE_FACE_VARS : null) }}
      variants={variants}
      initial={initial}
      animate={variant}
    >
      {children}
    </motion.div>
  )
}
