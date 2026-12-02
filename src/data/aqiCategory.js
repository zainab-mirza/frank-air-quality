import { AQI_STANDARDS, DEFAULT_STANDARD_ID } from './aqiStandards.js'

export const INVALID_AQI = Object.freeze({ valid: false })

/**
 * Pure interpretation of an AQI value under a named standard.
 * Values outside the standard's range, non-numbers and unknown standards return INVALID_AQI.
 * Fractional values inside the range are rounded to the nearest integer before lookup.
 * No conversion between standards is done.
 */
export function interpretAqi(value, standardId = DEFAULT_STANDARD_ID) {
  const standard = AQI_STANDARDS[standardId]
  if (!standard) return INVALID_AQI
  if (typeof value !== 'number' || !Number.isFinite(value)) return INVALID_AQI
  if (value < standard.minValue || value > standard.maxValue) return INVALID_AQI

  const rounded = Math.round(value)
  const index = standard.categories.findIndex((c) => rounded >= c.min && rounded <= c.max)
  if (index === -1) return INVALID_AQI
  const category = standard.categories[index]
  return {
    valid: true,
    standardId: standard.id,
    standardName: standard.name,
    categoryId: category.id,
    categoryName: category.name,
    severityIndex: index,
    isBestCategory: index === 0,
  }
}
