// Per-form motion profiles. Pure constants, imports nothing. Keyed by form id (same ids as
// src/data/creatureForms.js; a test cross-checks them). Durations of phases are the global named
// constants in constants.js. A profile only chooses the style and amplitude inside those durations.
// All values are FICTIONAL presentation tuning. No brightness flashes anywhere.

// Caps for amplitudes.
export const MOTION_SHAKE_PX_CAP = 6
export const MOTION_GLIDE_FRACTION_CAP = 0.06 // of stage width
export const MOTION_SCALE_DELTA_CAP = 0.1 // idle scale pulse, either side of 1
export const MOTION_BOB_PX_CAP = 12
export const MOTION_JITTER_HZ_CAP = 3

// Banshee and Leviathan shake amplitudes mirror BANSHEE_SHAKE_PX and LEVIATHAN_SHAKE_PX in constants.js
// (this file imports nothing, so the values are repeated and a test keeps them equal).
const BANSHEE_JITTER_PX = 3
const LEVIATHAN_QUAKE_PX = 4

const REST_POSE_SCALE = 1

export const CREATURE_MOTION_PROFILES = {
  wisp: {
    idleLoop: { style: 'flicker-bob', scaleMin: 0.92, scaleMax: 1.08, bobPx: 8, periodMs: 3000, irregular: true },
    hurtRecoil: { style: 'gutter', heightFactor: 0.6 },
    transformOut: { style: 'gutter-out', endScale: 0.15 },
    transformIn: { style: 'kindle-in', startScale: 0.15 },
    defeat: { style: 'snuff', riseSmoke: true },
    restPose: { style: 'dark-lantern-outline', scale: REST_POSE_SCALE },
    roam: { periodMs: 22000, xFraction: 0.18, yFraction: 0.03 },
  },
  haze: {
    idleLoop: { style: 'creep-drift', scaleMin: 0.96, scaleMax: 1.04, periodMs: 5000, eyeWanderRadiusPx: 4 },
    hurtRecoil: { style: 'scatter', puffCount: 5 },
    transformOut: { style: 'disperse', liftFraction: 0.3 },
    transformIn: { style: 'condense', fringeFirst: true },
    defeat: { style: 'evaporate', leaveGroundFog: true },
    restPose: { style: 'thin-ground-fog', scale: REST_POSE_SCALE },
    roam: { periodMs: 28000, xFraction: 0.18, yFraction: 0.015 },
  },
  wraith: {
    idleLoop: { style: 'glide-sway', glideFraction: 0.06, swayDeg: 4, periodMs: 6000 },
    hurtRecoil: { style: 'shrink-back', stepBackFraction: 0.03, hoodTiltDeg: 12 },
    transformOut: { style: 'unravel-cloak', strandCount: 6 },
    transformIn: { style: 'gather-cloak', eyesLast: true },
    defeat: { style: 'unravel', fromHem: true },
    restPose: { style: 'torn-cloak-scrap', scale: REST_POSE_SCALE },
    roam: { periodMs: 20000, xFraction: 0.14, yFraction: 0.02 },
  },
  banshee: {
    idleLoop: { style: 'tremble-rush', shakePx: BANSHEE_JITTER_PX, jitterHz: 2.5, rushEveryMs: 4000, rushFraction: 0.04 },
    hurtRecoil: { style: 'convulse', hairWhips: 1, mouthSnapsShut: true },
    transformOut: { style: 'shriek-out', ringCount: 1 },
    transformIn: { style: 'wail-in', hairFromSide: true },
    defeat: { style: 'shatter-wail', ringCount: 1, shardCount: 8 },
    restPose: { style: 'ring-outline', scale: REST_POSE_SCALE },
    roam: { periodMs: 18000, xFraction: 0.16, yFraction: 0.03 },
  },
  // No transformIn: no stronger form exists. Entered only at start or on Reset.
  leviathan: {
    idleLoop: { style: 'breathe-quake', scaleMin: 0.98, scaleMax: 1.02, periodMs: 4000, quakePx: LEVIATHAN_QUAKE_PX },
    hurtRecoil: { style: 'stagger-roar', leanBackDeg: 5, mawFlares: 1 },
    transformOut: { style: 'crack-open', hornsCrack: true, compressFactor: 0.85 },
    defeat: { style: 'collapse', stacksTopple: true },
    restPose: { style: 'rubble-heap', scale: REST_POSE_SCALE },
    roam: { periodMs: 30000, xFraction: 0.09, yFraction: 0.01 },
  },
}

export const CREATURE_MOTION_FORM_IDS = Object.keys(CREATURE_MOTION_PROFILES)

export function getMotionProfile(formId) {
  return CREATURE_MOTION_PROFILES[formId] ?? null
}
