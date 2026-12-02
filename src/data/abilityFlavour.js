// Static flavour tags for the themed abilities. Visual copy only: never AI-generated, never passed to
// the AI layer, never an effect size or an AQI claim. Editable, but must keep the copy-lint rules
// (see abilityFlavour.test.js). Keyed by intervention id from src/data/interventions.js.
export const ABILITY_FLAVOUR_PREFIX = 'Ability: '
export const ABILITY_FLAVOUR_MAX_LENGTH = 28

export const ABILITY_FLAVOUR = {
  trafficReduction: 'Ability: Spectral Express',
  constructionDust: 'Ability: Dust Ward',
  wasteBurning: 'Ability: Ember Snuffer',
  cleanerEnergy: 'Ability: Sunfire Seal',
  industrialControls: 'Ability: Chimney Seal',
  greenSpaces: 'Ability: Hallowed Grove',
}

export function getAbilityFlavour(interventionId) {
  return Object.hasOwn(ABILITY_FLAVOUR, interventionId) ? ABILITY_FLAVOUR[interventionId] : null
}
