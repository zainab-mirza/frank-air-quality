// Demo sample readings. These are sample values, not real measurements. Always labelled "Demo Data".
import { US_EPA_STANDARD_ID } from './aqiStandards.js'

export const DEFAULT_DEMO_READING_ID = 'unhealthy'
export const DEMO_STATION_NAME = 'Demo sample city'
export const DEMO_POLLUTANT_UNIT = 'Demo sample value'

// demoAqi values cover several categories. Pollutant values are sample numbers.
export const DEMO_READINGS = {
  good: { demoAqi: 32, dominantPollutant: 'o3', pollutants: { pm25: 20, pm10: 14, no2: 8, so2: 3, co: 4, o3: 32 } },
  moderate: { demoAqi: 78, dominantPollutant: 'pm25', pollutants: { pm25: 78, pm10: 40, no2: 22, so2: 6, co: 9, o3: 35 } },
  unhealthy: {
    demoAqi: 158,
    dominantPollutant: 'pm25',
    pollutants: { pm25: 158, pm10: 96, no2: 41, so2: 12, co: 14, o3: 44 },
  },
  hazardous: {
    demoAqi: 342,
    dominantPollutant: 'pm25',
    pollutants: { pm25: 342, pm10: 210, no2: 70, so2: 25, co: 30, o3: 52 },
  },
}

export const DEMO_STANDARD_ID = US_EPA_STANDARD_ID
