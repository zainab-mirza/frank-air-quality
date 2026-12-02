// Vetted static general health-category text (never AI generated). General information only.
import { US_EPA_STANDARD_ID } from './aqiStandards.js'

export const HEALTH_TEXT = {
  [US_EPA_STANDARD_ID]: {
    good: 'Air quality is considered satisfactory, and air pollution poses little or no risk.',
    moderate:
      'Air quality is acceptable. Some people who are unusually sensitive to air pollution may be affected.',
    unhealthySensitive:
      'Members of sensitive groups may experience health effects. The general public is less likely to be affected.',
    unhealthy:
      'Some members of the general public may experience health effects. Sensitive groups may experience more serious effects.',
    veryUnhealthy: 'Health alert: the risk of health effects is increased for everyone.',
    hazardous: 'Health warning of emergency conditions: everyone is more likely to be affected.',
  },
}

export function getHealthText(standardId, categoryId) {
  return HEALTH_TEXT[standardId]?.[categoryId] ?? null
}
