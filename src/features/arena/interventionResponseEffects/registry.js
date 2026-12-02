// Response-effect registry: stable intervention id -> effect component. The only module that knows which
// component belongs to which id. Components ask `getResponseEffectComponent`.
import TrafficResponseEffect from './TrafficResponseEffect.jsx'
import ConstructionResponseEffect from './ConstructionResponseEffect.jsx'
import WasteBurningResponseEffect from './WasteBurningResponseEffect.jsx'
import CleanerEnergyResponseEffect from './CleanerEnergyResponseEffect.jsx'
import IndustrialResponseEffect from './IndustrialResponseEffect.jsx'
import GreenSpacesResponseEffect from './GreenSpacesResponseEffect.jsx'

export const RESPONSE_EFFECT_COMPONENTS = {
  trafficReduction: TrafficResponseEffect,
  constructionDust: ConstructionResponseEffect,
  wasteBurning: WasteBurningResponseEffect,
  cleanerEnergy: CleanerEnergyResponseEffect,
  industrialControls: IndustrialResponseEffect,
  greenSpaces: GreenSpacesResponseEffect,
}

export function getResponseEffectComponent(id) {
  return typeof id === 'string' && Object.hasOwn(RESPONSE_EFFECT_COMPONENTS, id) ? RESPONSE_EFFECT_COMPONENTS[id] : null
}
