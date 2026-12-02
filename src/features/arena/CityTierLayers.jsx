import { getTierConfig } from './cityTierConfig.js'

const VIEW_WIDTH = 800

// Static, decorative SVG layers. No motion, no text, no Canvas/WebGL.
const LAYERS = {
  clearGlow: () => <ellipse cx="620" cy="70" rx="180" ry="60" fill="#fef9c3" fillOpacity="0.18" />,
  hazeBands: () => (
    <>
      <rect x="0" y="150" width={VIEW_WIDTH} height="22" fill="#a8a29e" fillOpacity="0.14" />
      <rect x="0" y="205" width={VIEW_WIDTH} height="26" fill="#a8a29e" fillOpacity="0.14" />
    </>
  ),
  dimLights: () => <rect x="0" y="0" width={VIEW_WIDTH} height="300" fill="#020617" fillOpacity="0.2" />,
  emberSky: () => <rect x="0" y="0" width={VIEW_WIDTH} height="200" fill="#7c2d12" fillOpacity="0.3" />,
  emberGlow: () => <ellipse cx="400" cy="272" rx="420" ry="40" fill="#ea580c" fillOpacity="0.22" />,
  stormSky: () => <rect x="0" y="0" width={VIEW_WIDTH} height="180" fill="#450a0a" fillOpacity="0.45" />,
  stormClouds: () => (
    <>
      <ellipse cx="150" cy="40" rx="170" ry="26" fill="#1c1917" fillOpacity="0.55" />
      <ellipse cx="460" cy="28" rx="210" ry="30" fill="#1c1917" fillOpacity="0.55" />
      <ellipse cx="720" cy="52" rx="150" ry="24" fill="#1c1917" fillOpacity="0.55" />
    </>
  ),
}

/**
 * Tier-specific static layers, rendered inside the city SVG.
 * @param {{tier:number, placement:'back'|'front'}} props
 */
export default function CityTierLayers({ tier, placement }) {
  const config = getTierConfig(tier)
  const ids = config[placement]
  return (
    <g data-testid={`city-tier-${placement}`} data-tier={config.tier} data-layers={ids.join(' ')}>
      {ids.map((id) => {
        const Layer = LAYERS[id]
        return (
          <g key={id} data-testid={`city-tier-layer-${id}`}>
            <Layer />
          </g>
        )
      })}
    </g>
  )
}
