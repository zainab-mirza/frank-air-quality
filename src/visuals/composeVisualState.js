// Pure visual-state composer. Takes plain numbers only. No React, no providers, no simulation.
import {
  ATMOSPHERE_PARTICLE_CAP_BY_TIER,
  CITY_ATMOSPHERE_TIER_THRESHOLDS,
  CITY_SKYLINE_CONTRAST_RANGE,
  CITY_SMOG_OPACITY_RANGE,
  CLEAN_SKY_RGB,
  FRANK_EYE_INTENSITY_RANGE,
  FRANK_GLOW_RANGE,
  FRANK_IDLE_AMPLITUDE_PX_RANGE,
  FRANK_SCALE_RANGE,
  FRANK_SMOKE_DENSITY_RANGE,
  INTERVENTION_ELEMENT_IDS,
  MAX_IMPROVEMENT_PCT,
  MAX_SMOKE_ELEMENTS,
  MAX_THREAT_LEVEL,
  MAX_WEAKEN_FACTOR,
  TOXIC_SKY_RGB,
} from './constants.js'

function clamp(value, min, max) {
  const n = Number(value)
  if (!Number.isFinite(n)) return min
  return Math.min(max, Math.max(min, n))
}

const lerp = (range, e) => range.min + (range.max - range.min) * e

/**
 * @param {number} initialThreatLevel 0..100 (non-finite counts as 0)
 * @param {number} simulatedImprovementPct 0..100 (non-finite counts as 0)
 * @param {{activeElementIds?: string[]}} [scene]
 */
export function composeVisualState(initialThreatLevel, simulatedImprovementPct, scene = {}) {
  const t = clamp(initialThreatLevel, 0, MAX_THREAT_LEVEL)
  const p = clamp(simulatedImprovementPct, 0, MAX_IMPROVEMENT_PCT) / MAX_IMPROVEMENT_PCT
  const effectiveThreat = t * (1 - p * MAX_WEAKEN_FACTOR)
  const e = effectiveThreat / MAX_THREAT_LEVEL

  const requested = Array.isArray(scene?.activeElementIds) ? scene.activeElementIds : []
  // Keep canonical order, drop unknown ids and duplicates.
  const activeElementIds = INTERVENTION_ELEMENT_IDS.filter((id) => requested.includes(id))

  // Step function of the initial threat only, so it never changes during a battle.
  const cityAtmosphereTier = CITY_ATMOSPHERE_TIER_THRESHOLDS.filter((x) => t >= x).length
  const tierCap = ATMOSPHERE_PARTICLE_CAP_BY_TIER[cityAtmosphereTier]
  const atmosphereParticleCount = Math.min(tierCap, Math.round(tierCap * e))

  return {
    effectiveThreat,
    frankPowerLevel: Math.round(effectiveThreat),
    frank: {
      scale: lerp(FRANK_SCALE_RANGE, e),
      smokeCount: Math.min(MAX_SMOKE_ELEMENTS, Math.round(MAX_SMOKE_ELEMENTS * e)),
      smokeDensity: lerp(FRANK_SMOKE_DENSITY_RANGE, e),
      glow: lerp(FRANK_GLOW_RANGE, e),
      eyeIntensity: lerp(FRANK_EYE_INTENSITY_RANGE, e),
      idleAmplitude: lerp(FRANK_IDLE_AMPLITUDE_PX_RANGE, e),
    },
    city: {
      smogOpacity: lerp(CITY_SMOG_OPACITY_RANGE, e),
      skyTint: {
        r: Math.round(CLEAN_SKY_RGB[0] + (TOXIC_SKY_RGB[0] - CLEAN_SKY_RGB[0]) * e),
        g: Math.round(CLEAN_SKY_RGB[1] + (TOXIC_SKY_RGB[1] - CLEAN_SKY_RGB[1]) * e),
        b: Math.round(CLEAN_SKY_RGB[2] + (TOXIC_SKY_RGB[2] - CLEAN_SKY_RGB[2]) * e),
      },
      lightLevel: 1 - e,
      skylineContrast: 1 - (1 - CITY_SKYLINE_CONTRAST_RANGE.min) * e,
      activeElementIds,
      cityAtmosphereTier,
      atmosphereParticleCount,
    },
  }
}
