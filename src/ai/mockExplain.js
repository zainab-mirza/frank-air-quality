// Deterministic mock explanations. Pure template text built only from facts: no randomness, no time.
// Every number is copied from the facts. No medical advice, no forecast, no claim that the simulation
// changes real air quality. Disclaimer text comes from data/disclaimers.js, never written inline.
import { DEMO_DISCLAIMER, ILLUSTRATIVE_DISCLAIMER, MODELLED_DISCLAIMER, STALE_DISCLAIMER } from '../data/disclaimers.js'
import { FACTS_UNAVAILABLE_TEXT, formatFactNumber, getConditionsAqiValue } from './buildFacts.js'

export const NO_INTERVENTION_MESSAGE =
  'Nothing is deployed yet. Choose some interventions in the Arsenal and deploy them to start the fictional battle.'
export const NO_FACTS_MESSAGE = 'No details are available yet.'

function describePollutant(p) {
  if (p.value === null) return `${p.label} ${FACTS_UNAVAILABLE_TEXT}`
  const unit = p.unit ? ` ${p.unit}` : ''
  const kind = p.kind === 'subindex' ? ' AQI sub-index' : ''
  return `${p.label}${kind} ${formatFactNumber(p.value)}${unit}`
}

function describeSource(facts) {
  switch (facts.dataType) {
    case 'modelled':
      return `This is a Modelled estimate from ${facts.sourceName} for a grid cell (${facts.stationName}), not a station measurement.`
    case 'demo':
      return `These are Demo Data values (${facts.sourceName}), not real conditions at the selected location.`
    default:
      return `This is a Station-measured reading from ${facts.stationName}, provided by ${facts.sourceName}.`
  }
}

export function mockExplainConditions(facts) {
  if (!facts || facts.kind !== 'conditions') return NO_FACTS_MESSAGE
  const parts = [describeSource(facts)]

  const aqi = getConditionsAqiValue(facts)
  if (aqi === null) {
    parts.push('No AQI value is available from this source.')
  } else {
    const standard = facts.standardName ? `${facts.standardName} ` : ''
    const category = facts.categoryName ? ` (${facts.categoryName})` : ''
    parts.push(`The ${facts.dataTypeLabel} ${standard}value is ${formatFactNumber(aqi)}${category}.`)
  }

  parts.push(
    facts.pollutants.length === 0
      ? `Pollutants: ${FACTS_UNAVAILABLE_TEXT}.`
      : `Pollutants: ${facts.pollutants.map(describePollutant).join(', ')}.`,
  )
  parts.push(`Timestamp: ${facts.measuredAt}.`)

  if (facts.dataType === 'modelled') parts.push(MODELLED_DISCLAIMER)
  if (facts.dataType === 'demo') parts.push(DEMO_DISCLAIMER)
  if (facts.stale) parts.push(STALE_DISCLAIMER)
  return parts.join(' ')
}

function joinNames(names) {
  if (names.length <= 1) return names.join('')
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

export function mockExplainStrategy(facts) {
  if (!facts || facts.kind !== 'strategy') return NO_FACTS_MESSAGE
  if (facts.interventions.length === 0) return NO_INTERVENTION_MESSAGE

  const largest = facts.interventions.find((i) => i.id === facts.largestContributorId)
  const parts = [
    `In this fictional simulation you deployed ${joinNames(facts.interventions.map((i) => i.name))}.`,
    `The simulated burden is ${formatFactNumber(facts.simulatedBurdenScore)} ${facts.unit} (${facts.severityLevel} severity), ` +
      `an improvement of ${formatFactNumber(facts.improvementPercentage)} percent from the simulated baseline of ` +
      `${formatFactNumber(facts.baselineBurdenScore)} ${facts.unit}.`,
  ]
  if (largest) {
    parts.push(
      `The largest simulated contribution comes from ${largest.name} at ${formatFactNumber(largest.contribution)} ${facts.unit}.`,
    )
  }
  parts.push(ILLUSTRATIVE_DISCLAIMER)
  return parts.join(' ')
}
