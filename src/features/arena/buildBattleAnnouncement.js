// Pure battle announcement and creature text alternative builders (Requirements 36.1 to 36.6, 37.2 to 37.4).
// No React, no simulation, provider or AI imports, no Date or random. Display names (Interventions and
// Creature_Forms) always arrive as arguments from config. There is no attack announcement.
// Messages never contain an AQI value. The only digits are the deployed intensity, written "N percent".

export const ANNOUNCEMENT_EVENT_KINDS = [
  'deploy',
  'withdraw',
  'hurt',
  'transformation',
  'defeat',
  'reset',
  'rebase',
]

export const CREATURE_STATES = ['dormant', 'idle', 'defeated']

const DEFAULT_TOTAL_FORMS = 5
const FALLBACK_INTERVENTION_NAME = 'An intervention'
const FALLBACK_FORM_NAME = 'The creature'

export const DORMANT_CAPTION_TEXT =
  'The fictional creature is dormant. Deploy an intervention to start the simulated battle.'

const nameOr = (value, fallback) => (typeof value === 'string' && value.trim() !== '' ? value.trim() : fallback)

function percentText(intensity) {
  if (typeof intensity !== 'number' || !Number.isFinite(intensity)) return ''
  return ` at ${Math.round(intensity)} percent`
}

function deployText(event) {
  const intervention = nameOr(event.interventionName, FALLBACK_INTERVENTION_NAME)
  const form = nameOr(event.formName, FALLBACK_FORM_NAME)
  const parts = [`Deployed ${intervention}${percentText(event.intensity)} in the simulated battle.`]
  const defeated = event.defeated === true
  const transformedTo = typeof event.toFormName === 'string' && event.toFormName.trim() !== ''
  if (event.hurt === true || transformedTo || defeated) {
    parts.push(`${form} was hurt (fictional).`)
    if (defeated) {
      parts.push(`${form} was defeated (fictional).`)
    } else if (transformedTo) {
      parts.push(`${form} transformed into ${event.toFormName.trim()} (fictional).`)
    }
  }
  return parts.join(' ')
}

const BUILDERS = {
  deploy: deployText,
  withdraw: (e) => `Withdrew ${nameOr(e.interventionName, FALLBACK_INTERVENTION_NAME)} from the simulated battle.`,
  hurt: (e) => `${nameOr(e.formName, FALLBACK_FORM_NAME)} was hurt in the simulated battle (fictional).`,
  transformation: (e) =>
    `${nameOr(e.fromFormName, FALLBACK_FORM_NAME)} transformed into ${nameOr(e.toFormName, FALLBACK_FORM_NAME)} in the simulated battle (fictional).`,
  defeat: (e) => `${nameOr(e.formName, FALLBACK_FORM_NAME)} was defeated in the simulated battle (fictional).`,
  reset: (e) => `Battle reset. The fictional creature is back to ${nameOr(e.formName, 'its starting form')} in the simulated battle.`,
  rebase: (e) =>
    `New starting point for the simulated battle. The fictional creature starts as ${nameOr(e.formName, 'its starting form')}.`,
}

/**
 * One announcement string for a battle event, or '' for an unknown event (including any attack).
 * A 'deploy' event with hurt, toFormName or defeated set yields one combined message.
 * @param {{kind: string, interventionName?: string, intensity?: number, formName?: string,
 *   fromFormName?: string, toFormName?: string, hurt?: boolean, defeated?: boolean}} event
 */
export function buildBattleAnnouncement(event) {
  if (!event || typeof event !== 'object') return ''
  const build = Object.prototype.hasOwnProperty.call(BUILDERS, event.kind) ? BUILDERS[event.kind] : null
  return build ? build(event) : ''
}

/** Dormant caption text (Creature_Text_Alternative companion). */
export function buildDormantCaption() {
  return DORMANT_CAPTION_TEXT
}

const powerTextOf = (power) =>
  typeof power === 'number' && Number.isFinite(power) ? `Simulated power ${Math.round(power)}` : 'Simulated power unavailable'

/** Creature_Text_Alternative for the dormant creature: no form name or number, state dormant, "fictional". */
export function buildDormantTextAlternative({ power } = {}) {
  return `Fictional creature: dormant until a location with an air-quality category is chosen. ${powerTextOf(power)}. State: dormant.`
}

/**
 * Creature_Text_Alternative: form name, form number out of five, power labelled "Simulated",
 * state (dormant, idle or defeated) and the word "fictional".
 * @param {{formName: string, formNumber: number, totalForms?: number, power?: number|null, state: string}} input
 */
export function buildCreatureTextAlternative({ formName, formNumber, totalForms = DEFAULT_TOTAL_FORMS, power, state } = {}) {
  const name = nameOr(formName, FALLBACK_FORM_NAME)
  const stateText = CREATURE_STATES.includes(state) ? state : 'idle'
  return `Fictional creature: ${name}, form ${formNumber} of ${totalForms}. ${powerTextOf(power)}. State: ${stateText}.`
}
