// One sigil path per intervention id, on a 24 by 24 grid, drawn as strokes. Decorative geometry only.
export const ABILITY_SIGIL_PATHS = {
  trafficReduction: 'M3 17h18M5 17l2-7h10l2 7M8 17v2M16 17v2M9 13h6',
  constructionDust: 'M12 3l7 4v5c0 4-3 7-7 9-4-2-7-5-7-9V7z M9 12h6',
  wasteBurning: 'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 3-6 1 2 2 2 2-4z',
  cleanerEnergy: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  industrialControls: 'M4 20V10l5 3V9l5 3V5h4v15z M7 20v-3M11 20v-3M15 20v-3',
  greenSpaces: 'M12 21v-7M12 14c-4 0-7-3-7-7 4 0 7 3 7 7zM12 14c4 0 7-3 7-7-4 0-7 3-7 7z',
}

export function getAbilitySigilPath(interventionId) {
  return Object.hasOwn(ABILITY_SIGIL_PATHS, interventionId) ? ABILITY_SIGIL_PATHS[interventionId] : null
}
