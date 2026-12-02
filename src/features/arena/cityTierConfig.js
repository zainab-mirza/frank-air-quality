// City atmosphere tier table. FICTIONAL presentation only. Tier comes from the initial threat (composer).
// Each tier lists the static layers it shows. `back` layers sit behind the skyline, `front` layers over it.
export const CITY_TIER_TABLE = [
  { tier: 0, label: 'Clear sky', back: ['clearGlow'], front: [], particle: null },
  { tier: 1, label: 'Light haze', back: [], front: ['hazeBands'], particle: 'dust' },
  { tier: 2, label: 'Dim lights', back: [], front: ['hazeBands', 'dimLights'], particle: 'dust' },
  { tier: 3, label: 'Embers and ash', back: ['emberSky'], front: ['hazeBands', 'dimLights', 'emberGlow'], particle: 'ember' },
  { tier: 4, label: 'Red storm sky', back: ['stormSky'], front: ['hazeBands', 'dimLights', 'emberGlow', 'stormClouds'], particle: 'ember' },
]

export const PARTICLE_STYLES = {
  dust: { fill: '#d6d3d1', opacity: 0.5, radius: 2 },
  ember: { fill: '#fb923c', opacity: 0.7, radius: 2.5 },
}

export function getTierConfig(tier) {
  const t = Number.isInteger(tier) ? Math.min(Math.max(tier, 0), CITY_TIER_TABLE.length - 1) : 0
  return CITY_TIER_TABLE[t]
}
