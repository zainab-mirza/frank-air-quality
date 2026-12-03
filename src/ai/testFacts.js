// Shared fixtures for the src/ai tests only (not imported by production code).
import { buildConditionsFacts, buildMissionFacts, buildStrategyFacts } from './buildFacts.js'

export const IDS = [
  'trafficReduction',
  'constructionDust',
  'wasteBurning',
  'cleanerEnergy',
  'industrialControls',
  'greenSpaces',
]
export const NAMES = {
  trafficReduction: 'Traffic reduction and public transport adoption',
  constructionDust: 'Construction dust control',
  wasteBurning: 'Prevention of waste burning',
  cleanerEnergy: 'Cleaner energy adoption',
  industrialControls: 'Industrial emission control',
  greenSpaces: 'Urban green spaces',
}
export const SEVERITIES = ['Critical', 'High', 'Moderate', 'Low', 'Minimal']

export function conditionsFacts(overrides = {}) {
  return buildConditionsFacts({
    dataType: 'station_measured',
    sourceName: 'World Air Quality Index Project (WAQI)',
    stationName: 'Anand Vihar, Delhi',
    measuredAt: '2026-11-24 09:00 (UTC+05:30)',
    standardName: 'US EPA AQI',
    aqiValue: 152,
    categoryName: 'Unhealthy',
    pollutants: [
      { label: 'PM2.5', value: 152, unit: null, kind: 'subindex' },
      { label: 'PM10', value: null },
      { label: 'NO₂', value: 12.4, unit: 'µg/m³', kind: 'concentration' },
    ],
    stale: false,
    healthText: 'Some members of the general public may experience health effects.',
    ...overrides,
  })
}

/** Deterministic deployed set of size n (canonical order), contributions vary with the index. */
export function strategyFacts({ n = 3, largest = null, severityLevel = 'High' } = {}) {
  const ids = IDS.slice(0, n)
  if (largest && !ids.includes(largest)) ids.push(largest)
  const deployed = ids.map((id, i) => ({
    id,
    name: NAMES[id],
    intensity: 50 + i * 10,
    // With `largest`, that id is the strict maximum. Otherwise contributions grow with the index.
    contribution: largest ? (id === largest ? 30.55 : 4.1) : 5 + i * 1.234,
  }))
  return buildStrategyFacts({
    simulationResult: {
      baselineBurdenScore: 100,
      simulatedBurdenScore: 64.44,
      improvementPercentage: 35.56,
      severityLevel,
    },
    deployed,
    allowedInterventionIds: IDS,
  })
}

export const missionFactsFor = (strategy) => buildMissionFacts(strategy)
