import TrafficElement from './TrafficElement.jsx'
import ConstructionElement from './ConstructionElement.jsx'
import WasteBurningElement from './WasteBurningElement.jsx'
import CleanerEnergyElement from './CleanerEnergyElement.jsx'
import IndustrialElement from './IndustrialElement.jsx'
import GreenSpacesElement from './GreenSpacesElement.jsx'

// One independent element per intervention id. Never merged into a shared element.
export const INTERVENTION_ELEMENTS = {
  trafficReduction: TrafficElement,
  constructionDust: ConstructionElement,
  wasteBurning: WasteBurningElement,
  cleanerEnergy: CleanerEnergyElement,
  industrialControls: IndustrialElement,
  greenSpaces: GreenSpacesElement,
}
