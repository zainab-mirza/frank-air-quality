// Creature_Renderer_Registry (Requirement 35.1, 35.5, 35.6). The only module that knows which renderer
// belongs to which form id. Components ask `getCreatureRenderer`, they never import a renderer directly.
// Lookup order: raster when registered, else SVG, else the Dormant renderer.
import BansheeRenderer from './BansheeRenderer.jsx'
import DormantRenderer from './DormantRenderer.jsx'
import HazeRenderer from './HazeRenderer.jsx'
import LeviathanRenderer from './LeviathanRenderer.jsx'
import WispRenderer from './WispRenderer.jsx'
import WraithRenderer from './WraithRenderer.jsx'

export const DORMANT_RENDERER_ID = 'dormant'
export const DEFAULT_RENDERER_KIND = 'svg'

// Null and unknown ids resolve to the Dormant entry (DormantRenderer: a dim, static outline).
export const SVG_RENDERERS = {
  wisp: WispRenderer,
  haze: HazeRenderer,
  wraith: WraithRenderer,
  banshee: BansheeRenderer,
  leviathan: LeviathanRenderer,
  [DORMANT_RENDERER_ID]: DormantRenderer,
}

const has = (map, key) => typeof key === 'string' && Object.hasOwn(map, key)

/** Builds a registry over the given maps. Pass your own maps in tests. */
export function createCreatureRegistry(svgRenderers, rasterRenderers = {}) {
  return {
    getCreatureRenderer(formId, kind = DEFAULT_RENDERER_KIND) {
      if (kind === 'raster' && has(rasterRenderers, formId)) return rasterRenderers[formId]
      if (has(svgRenderers, formId)) return svgRenderers[formId]
      return svgRenderers[DORMANT_RENDERER_ID]
    },
    registerRasterRenderer(formId, component) {
      rasterRenderers[formId] = component
    },
    unregisterRasterRenderer(formId) {
      delete rasterRenderers[formId]
    },
  }
}

const defaultRegistry = createCreatureRegistry(SVG_RENDERERS)

export const getCreatureRenderer = defaultRegistry.getCreatureRenderer
export const registerRasterRenderer = defaultRegistry.registerRasterRenderer
export const unregisterRasterRenderer = defaultRegistry.unregisterRasterRenderer
