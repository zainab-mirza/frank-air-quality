// Config table for the six Intervention_Response_Effects, keyed by the stable intervention id.
// FICTIONAL presentation only. Nothing here reads a reading, a provider, the simulation or the AI.
// Components read their entry; they never branch on an intervention name.
import { ABILITY_ACCENT_TOKEN_BY_ID, ABILITY_PALETTE } from '../../arsenal/abilityTheme.js'
import { RESPONSE_EFFECT_DURATION_MS, RESPONSE_EFFECT_PARTICLE_MAX } from '../../../visuals/constants.js'

// Scene space is the CityScene viewBox (800 x 300, ground line at y 270).
// `shape` is the effect's silhouette identity. `elementCount` is the variable part of the drawn shapes;
// each component adds its fixed shapes and clamps the total to RESPONSE_EFFECT_PARTICLE_MAX.
// `anchor` is where the effect lives and where the reduced-motion highlight is drawn.
export const RESPONSE_EFFECT_CONFIG = {
  trafficReduction: {
    shape: 'lightRailBeam',
    durationMs: RESPONSE_EFFECT_DURATION_MS,
    elementCount: 5,
    secondary: '#e0f2fe',
    anchor: { x: 100, y: 196, width: 360, height: 80 },
    geometry: { beamY: 222, beamHeight: 26, beamWidth: 190, entryOffset: 50, streakLength: 90, streakHeight: 5, streakGap: 9 },
  },
  constructionDust: {
    shape: 'mistArcs',
    durationMs: RESPONSE_EFFECT_DURATION_MS,
    elementCount: 6,
    secondary: '#7dd3fc',
    anchor: { x: 190, y: 140, width: 250, height: 136 },
    geometry: { arcCount: 3, arcStartX: 200, arcSpacing: 80, arcSpan: 64, arcHeight: 110, groundY: 270, dropRadius: 3.5, arcStrokeWidth: 6 },
  },
  wasteBurning: {
    shape: 'dousingWave',
    durationMs: RESPONSE_EFFECT_DURATION_MS,
    elementCount: 6,
    secondary: '#cffafe',
    anchor: { x: 330, y: 160, width: 300, height: 88 },
    geometry: { waveWidth: 170, waveHeight: 44, waveBaseY: 236, sparkSpacing: 42, sparkY: 208, sparkRadius: 5, waveStrokeWidth: 3 },
  },
  cleanerEnergy: {
    shape: 'sunBurst',
    durationMs: RESPONSE_EFFECT_DURATION_MS,
    elementCount: 8,
    secondary: '#fef9c3',
    anchor: { x: 560, y: 25, width: 160, height: 150 },
    geometry: { centerX: 640, centerY: 100, discRadius: 20, rayInner: 30, rayOuter: 72 },
  },
  industrialControls: {
    shape: 'hexWardDome',
    durationMs: RESPONSE_EFFECT_DURATION_MS,
    elementCount: 6,
    secondary: '#c7d2fe',
    anchor: { x: 505, y: 120, width: 160, height: 156 },
    geometry: { centerX: 585, baseY: 272, radiusX: 78, radiusY: 140, hexRadius: 11, cellRingRatio: 0.62 },
  },
  greenSpaces: {
    shape: 'sproutingVines',
    durationMs: RESPONSE_EFFECT_DURATION_MS,
    elementCount: 4,
    secondary: '#bbf7d0',
    anchor: { x: 90, y: 200, width: 220, height: 76 },
    geometry: { baseY: 272, startX: 130, spacing: 40, minHeight: 92, heightStep: 16, sway: 12, leafRx: 11, leafRy: 6, vineStrokeWidth: 5 },
  },
}

export const RESPONSE_EFFECT_IDS = Object.keys(RESPONSE_EFFECT_CONFIG)

export function getResponseEffectConfig(id) {
  return typeof id === 'string' && Object.hasOwn(RESPONSE_EFFECT_CONFIG, id) ? RESPONSE_EFFECT_CONFIG[id] : null
}

/** Accent colour of the ability for this intervention id (same token as its card). */
export function getResponseEffectAccent(id) {
  return ABILITY_PALETTE[ABILITY_ACCENT_TOKEN_BY_ID[id]] ?? ABILITY_PALETTE.frame
}

/** Stable timing constant checked by tests: no effect may outlast the global response-effect duration. */
export const RESPONSE_EFFECT_MAX_ELEMENTS = RESPONSE_EFFECT_PARTICLE_MAX
