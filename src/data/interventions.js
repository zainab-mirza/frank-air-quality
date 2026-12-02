// Six Arsenal interventions. Adding one needs no change to simulation logic.
export const DEFAULT_INTENSITY = 50
export const MIN_INTENSITY = 0
export const MAX_INTENSITY = 100

export const INTERVENTIONS = [
  {
    id: 'trafficReduction',
    name: 'Traffic reduction and public transport adoption',
    description: 'Fewer vehicles on the road and more people riding buses, trains and bikes.',
    icon: 'bus',
  },
  {
    id: 'constructionDust',
    name: 'Construction dust control',
    description: 'Cover materials, spray water and keep building sites from throwing dust into the air.',
    icon: 'construction',
  },
  {
    id: 'wasteBurning',
    name: 'Prevention of waste burning',
    description: 'Collect and process waste properly so it is not burned in the open.',
    icon: 'flame',
  },
  {
    id: 'cleanerEnergy',
    name: 'Cleaner energy adoption',
    description: 'Shift homes and power supply toward solar, wind and cleaner fuels.',
    icon: 'sun',
  },
  {
    id: 'industrialControls',
    name: 'Industrial emission control',
    description: 'Filters and scrubbers that cut what factories release from their stacks.',
    icon: 'factory',
  },
  {
    id: 'greenSpaces',
    name: 'Urban green spaces',
    description: 'Trees, parks and green belts that trap dust and cool the city.',
    icon: 'tree',
  },
]
