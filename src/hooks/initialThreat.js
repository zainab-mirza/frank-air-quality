// Composes real-reading interpretation and the threat mapping into an Initial_Threat_Level.
// This is the only link from a reading to the simulation visuals. It lives in hooks/ because
// it composes data/ and providers/ and passes plain numbers on to visuals/.
import { interpretAqi } from '../data/aqiCategory.js'
import { getStartFormIndex } from '../data/creatureForms.js'
import { DEFAULT_DEMO_READING_ID, DEMO_READINGS } from '../data/demoReadings.js'
import { getThreatForCategory, NEUTRAL_THREAT_LEVEL } from '../data/threatMapping.js'
import { demoProvider } from '../providers/demo/demoProvider.js'

/**
 * @param {object|null} reading a normalized reading (reportedAqi, dataType)
 * @returns {{initialThreatLevel:number, dataType:string|null, isBestCategory:boolean, categoryName:string|null, startFormIndex:number|null}}
 */
export function getInitialThreat(reading) {
  const aqi = reading?.reportedAqi
  const dataType = reading?.dataType ?? null
  if (!aqi) {
    return { initialThreatLevel: NEUTRAL_THREAT_LEVEL, dataType, isBestCategory: false, categoryName: null, startFormIndex: null }
  }
  const category = interpretAqi(aqi.value, aqi.standardId)
  const mapped = category.valid ? getThreatForCategory(category.standardId, category.categoryId) : null
  if (!mapped) {
    return { initialThreatLevel: NEUTRAL_THREAT_LEVEL, dataType, isBestCategory: false, categoryName: null, startFormIndex: null }
  }
  return {
    initialThreatLevel: mapped.threatLevel,
    dataType,
    isBestCategory: category.isBestCategory,
    categoryName: category.categoryName,
    // Same category lookup as the threat level. Never derived from AQI or pollutant values.
    startFormIndex: getStartFormIndex(category.standardId, category.categoryId),
  }
}

/** Synchronously builds the demo reading through the demo provider's own normalizer. */
export function getDemoReading(demoReadingId = DEFAULT_DEMO_READING_ID) {
  const sample = DEMO_READINGS[demoReadingId]
  if (!sample) return null
  const outcome = demoProvider.normalize({ ok: true, payload: { demoReadingId, ...sample } })
  return outcome.ok ? outcome.reading : null
}
