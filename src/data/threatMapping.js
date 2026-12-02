// Threat mapping: AQI category -> Initial_Threat_Level (0 to 100) and initial visual parameters.
// This is the only link from a real reading to the simulation visuals. All values are tuning constants.
import { US_EPA_STANDARD_ID } from './aqiStandards.js'

// Best category must map at or below this value (calm Frank).
export const CALM_THREAT_MAX = 20
// Used when a reading has no AQI category.
export const NEUTRAL_THREAT_LEVEL = 50

export const NEUTRAL_VISUALS = Object.freeze({
  frank: { size: 0.6, smoke: 0.3, glow: 0.3, expression: 'neutral' },
  city: { lighting: 0.6, smog: 0.3, skyClarity: 0.6 },
})

// frank: size, smoke, glow, animation in 0..1. expression: calm | wary | angry | furious | menacing.
// city: lighting (1 bright), smog (1 heavy), skyClarity (1 clear).
export const THREAT_MAPPING = {
  [US_EPA_STANDARD_ID]: {
    good: {
      threatLevel: 10,
      frank: { size: 0.35, smoke: 0.05, glow: 0.1, animation: 0.1, expression: 'calm' },
      city: { lighting: 1, smog: 0.05, skyClarity: 1 },
    },
    moderate: {
      threatLevel: 30,
      frank: { size: 0.5, smoke: 0.25, glow: 0.3, animation: 0.3, expression: 'wary' },
      city: { lighting: 0.8, smog: 0.25, skyClarity: 0.75 },
    },
    unhealthySensitive: {
      threatLevel: 50,
      frank: { size: 0.65, smoke: 0.45, glow: 0.5, animation: 0.5, expression: 'angry' },
      city: { lighting: 0.65, smog: 0.45, skyClarity: 0.55 },
    },
    unhealthy: {
      threatLevel: 70,
      frank: { size: 0.8, smoke: 0.65, glow: 0.7, animation: 0.7, expression: 'angry' },
      city: { lighting: 0.5, smog: 0.65, skyClarity: 0.4 },
    },
    veryUnhealthy: {
      threatLevel: 85,
      frank: { size: 0.9, smoke: 0.8, glow: 0.85, animation: 0.85, expression: 'furious' },
      city: { lighting: 0.35, smog: 0.8, skyClarity: 0.25 },
    },
    hazardous: {
      threatLevel: 100,
      frank: { size: 1, smoke: 1, glow: 1, animation: 1, expression: 'menacing' },
      city: { lighting: 0.2, smog: 1, skyClarity: 0.1 },
    },
  },
}

/** Returns the mapping entry for a category, or null when unknown. */
export function getThreatForCategory(standardId, categoryId) {
  const entry = THREAT_MAPPING[standardId]?.[categoryId]
  return entry ?? null
}
