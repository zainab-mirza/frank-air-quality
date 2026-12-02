// AQI standard definitions. US EPA is the only standard in this sprint.
export const US_EPA_STANDARD_ID = 'us_epa'
export const US_EPA_MIN_AQI = 0
export const US_EPA_MAX_AQI = 500

// Ordered from least to most severe. `min` and `max` are inclusive integer bounds.
export const US_EPA_CATEGORIES = [
  { id: 'good', name: 'Good', min: 0, max: 50 },
  { id: 'moderate', name: 'Moderate', min: 51, max: 100 },
  { id: 'unhealthySensitive', name: 'Unhealthy for Sensitive Groups', min: 101, max: 150 },
  { id: 'unhealthy', name: 'Unhealthy', min: 151, max: 200 },
  { id: 'veryUnhealthy', name: 'Very Unhealthy', min: 201, max: 300 },
  { id: 'hazardous', name: 'Hazardous', min: 301, max: 500 },
]

export const AQI_STANDARDS = {
  [US_EPA_STANDARD_ID]: {
    id: US_EPA_STANDARD_ID,
    name: 'US EPA AQI',
    minValue: US_EPA_MIN_AQI,
    maxValue: US_EPA_MAX_AQI,
    categories: US_EPA_CATEGORIES,
  },
}

export const DEFAULT_STANDARD_ID = US_EPA_STANDARD_ID
