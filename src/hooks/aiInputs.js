// Pure helpers that turn app state into the plain arguments the AI layer needs. No React, no network.
// Conditions facts come from the air-quality view only (no simulation values). Strategy and mission facts
// come from the deployed set and the Simulation_Result only (no reading, no AQI, no creature values).
import { buildConditionsFacts, buildMissionFacts, buildStrategyFacts } from '../ai/buildFacts.js'
import { INTERVENTIONS } from '../data/interventions.js'

const INTERVENTION_IDS = INTERVENTIONS.map((i) => i.id)
const NAME_BY_ID = Object.fromEntries(INTERVENTIONS.map((i) => [i.id, i.name]))

/** Selections key for the "Based on earlier selections" check: the deployed set only, canonical order. */
export function deployedKeyOf(deployed) {
  const map = deployed ?? {}
  return INTERVENTION_IDS.filter((id) => Object.prototype.hasOwnProperty.call(map, id))
    .map((id) => `${id}:${map[id].intensity}`)
    .join('|')
}

/** Reading key for the one automatic conditions request: provider id, station, measuredAt (and the place). */
export function readingKeyOf(view, location) {
  const reading = view?.reading
  if (!reading) return null
  const place = location ? `${location.lat},${location.lon}` : ''
  return [reading.providerId ?? '', reading.stationName ?? '', reading.measuredAt ?? '', place].join('|')
}

/** Conditions facts from the Air Quality view-model. Health text is not included (it comes from the static module). */
export function buildConditionsFactsFromView(view) {
  const reading = view?.reading
  if (!reading || !view.provenance || !view.dataType) return null
  const aqi = view.aqi?.kind === 'value' ? view.aqi : null
  const labelByKey = new Map((view.pollutants ?? []).map((p) => [p.key, p.label]))
  return buildConditionsFacts({
    dataType: reading.dataType,
    sourceName: view.provenance.sourceName,
    stationName: view.provenance.stationText,
    measuredAt: view.provenance.timestampAvailable ? view.provenance.timestampText : null,
    standardName: aqi ? aqi.standardName : null,
    aqiValue: aqi ? aqi.value : null,
    categoryName: aqi ? aqi.categoryName : null,
    pollutants: (reading.pollutants ?? []).map((p) => ({
      label: labelByKey.get(p.key) ?? p.key,
      value: p.available && Number.isFinite(p.value) ? p.value : null,
      unit: p.unit ?? null,
      kind: p.kind,
    })),
    stale: view.userState === 'stale',
  })
}

/** Strategy facts from the deployed Simulation_Result and the deployed set. */
export function buildStrategyFactsFromDeployed(simulation, deployed) {
  const contributionOf = (id) => simulation.contributions.find((c) => c.id === id)?.contribution ?? 0
  const list = INTERVENTION_IDS.filter((id) => Object.prototype.hasOwnProperty.call(deployed ?? {}, id)).map((id) => ({
    id,
    name: NAME_BY_ID[id],
    intensity: deployed[id].intensity,
    contribution: contributionOf(id),
  }))
  return buildStrategyFacts({
    simulationResult: {
      baselineBurdenScore: simulation.baselineBurdenScore,
      simulatedBurdenScore: simulation.simulatedBurdenScore,
      improvementPercentage: simulation.improvementPercentage,
      severityLevel: simulation.severityLevel,
    },
    deployed: list,
    allowedInterventionIds: INTERVENTION_IDS,
  })
}

export { buildMissionFacts }
