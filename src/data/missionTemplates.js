// Mock mission templates. At least two per intervention. No digits and no pollution-reduction claims.
export const MISSION_TEMPLATES = {
  trafficReduction: [
    {
      id: 'traffic-1',
      title: 'Leave the car at home',
      description: 'Pick one regular trip and make it without a private car. Walk, cycle or take public transport instead.',
      action: 'This week, replace one regular car trip with a walk, a bike ride or a bus.',
    },
    {
      id: 'traffic-2',
      title: 'Share the ride',
      description: 'Sharing a ride means fewer vehicles on the road for the same journey.',
      action: 'Within the week, arrange a shared ride with a colleague, friend or neighbour.',
    },
  ],
  constructionDust: [
    {
      id: 'dust-1',
      title: 'Spot the dust',
      description: 'Look at a nearby building site and see whether it covers materials and controls dust.',
      action: 'This week, note one site that handles dust well or badly and share it with your local authority.',
    },
    {
      id: 'dust-2',
      title: 'Keep home projects tidy',
      description: 'Small renovation jobs also raise dust. Wet surfaces and covered debris keep it down.',
      action: 'If you do any work at home this week, damp the surface and cover the rubble.',
    },
  ],
  wasteBurning: [
    {
      id: 'waste-1',
      title: 'Sort before you toss',
      description: 'Separating dry and wet waste makes proper collection easier, so less ends up burned.',
      action: 'Start separating your household waste into two bins this week.',
    },
    {
      id: 'waste-2',
      title: 'Report a burning pile',
      description: 'Open burning of rubbish is often avoidable when the right service is called.',
      action: 'If you see a waste fire, tell your municipal helpline and ask about collection in that area.',
    },
  ],
  cleanerEnergy: [
    {
      id: 'energy-1',
      title: 'Switch off standby power',
      description: 'Devices on standby keep drawing power. Turning them off is a simple habit.',
      action: 'This week, unplug or switch off every device you do not use at night.',
    },
    {
      id: 'energy-2',
      title: 'Ask about clean power',
      description: 'Many households can choose cleaner electricity or cleaner cooking fuel.',
      action: 'Within the week, find out whether your supplier offers a renewable option.',
    },
  ],
  industrialControls: [
    {
      id: 'industry-1',
      title: 'Read the local rules',
      description: 'Factories usually have emission limits that are public. Knowing them helps you ask good questions.',
      action: 'This week, look up the emission rules for the nearest industrial area.',
    },
    {
      id: 'industry-2',
      title: 'Back cleaner products',
      description: 'Companies that publish emission commitments are easier to hold to account.',
      action: 'Pick one brand you buy and check whether it reports its emissions.',
    },
  ],
  greenSpaces: [
    {
      id: 'green-1',
      title: 'Plant something',
      description: 'A tree, a shrub or even a balcony pot adds green cover to the neighbourhood.',
      action: 'Plant or adopt one plant this week, ideally a native species.',
    },
    {
      id: 'green-2',
      title: 'Visit and protect a park',
      description: 'Parks need people who care. A short visit and a clean-up keeps a green space useful.',
      action: 'Spend an hour in a local park this week and pick up any litter you find.',
    },
  ],
}

export function getMissionTemplates(interventionId) {
  return MISSION_TEMPLATES[interventionId] ?? []
}
