// Creature theme: resolves the palette token names of src/data/creatureForms.js (identity.palette)
// to colours. Presentation only (fictional creatures), no air-quality data. Components never hold hex
// literals for creature colours, they ask this module.
import { CLEAN_SKY_RGB, TOXIC_SKY_RGB } from '../../visuals/constants.js'

// Minimum contrast ratios (WCAG 2.x). Graphical objects need 3:1.
export const CREATURE_MIN_GRAPHIC_CONTRAST = 3

// Used when a token name is unknown, so a drawing never becomes invisible.
export const CREATURE_FALLBACK_COLOR = '#94a3b8'

// Soot colour for stack smoke. Shared by every aura that draws smoke puffs.
export const CREATURE_SMOKE_COLOR = '#111827'

// Near-black used for hollow voids (sockets, mouths, hoods, hair) so pale rims and glowing eyes pop.
export const CREATURE_VOID_COLOR = '#07040f'

// Reference sky colours the outlines must stay visible against: the clean and toxic extremes of the city sky.
export const CREATURE_SKY_REFERENCE_RGB = [CLEAN_SKY_RGB, TOXIC_SKY_RGB]

// Token name -> colour. Rule of thumb: the outline is a pale tint (visible against the whole sky range),
// the eye contrasts with the body, accent and aura are free.
export const CREATURE_PALETTE_TOKENS = {
  // Wisp: flame body, pale lantern glass, dark hollow eyes
  wispBody: '#f97316',
  wispFlame: '#fde68a',
  wispEye: '#1c1033',
  wispEmber: '#fb923c',
  wispOutline: '#e0f2fe',
  // Haze: slate mist, pale fringe, pale drifting eyes
  hazeBody: '#2a3344',
  hazeFringe: '#8fa3bd',
  hazeEye: '#fde047',
  hazeFog: '#94a3b8',
  hazeOutline: '#e2e8f0',
  // Wraith: near-black hood, violet cloak, lime eye slits
  wraithBody: '#1e1b2e',
  wraithCloak: '#4c1d95',
  wraithEye: '#a3e635',
  wraithSmoke: '#6b7280',
  wraithOutline: '#ddd6fe',
  // Banshee: pale gown, lilac hair, dark empty sockets
  bansheeBody: '#3a4770',
  bansheeHair: '#c4b5fd',
  bansheeEye: '#a5f3fc',
  bansheeRing: '#a78bfa',
  bansheeOutline: '#f1f5f9',
  // Leviathan: charred body, bone horns, amber eyes, ember glow
  leviathanBody: '#292524',
  leviathanHorn: '#d6d3d1',
  leviathanEye: '#f59e0b',
  leviathanEmber: '#f97316',
  leviathanOutline: '#fee2e2',
}

export function hasCreatureToken(token) {
  return Object.hasOwn(CREATURE_PALETTE_TOKENS, token)
}

/** Colour for a token name, or CREATURE_FALLBACK_COLOR when the token is unknown. */
export function resolveCreatureColor(token) {
  return hasCreatureToken(token) ? CREATURE_PALETTE_TOKENS[token] : CREATURE_FALLBACK_COLOR
}

/** Resolves an identity.palette object ({body, accent, eye, aura, outline} token names) to colours. */
export function resolveCreaturePalette(palette = {}) {
  return {
    body: resolveCreatureColor(palette.body),
    accent: resolveCreatureColor(palette.accent),
    eye: resolveCreatureColor(palette.eye),
    aura: resolveCreatureColor(palette.aura),
    outline: resolveCreatureColor(palette.outline),
  }
}

function parseHex(hex) {
  const h = hex.replace('#', '')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
}

/** WCAG relative luminance of an [r, g, b] colour (0 to 255 channels). */
export function relativeLuminance([r, g, b]) {
  const lin = (c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

/** WCAG contrast ratio between two colours, each a '#rrggbb' string or an [r, g, b] array. */
export function contrastRatio(a, b) {
  const la = relativeLuminance(typeof a === 'string' ? parseHex(a) : a)
  const lb = relativeLuminance(typeof b === 'string' ? parseHex(b) : b)
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la]
  return (hi + 0.05) / (lo + 0.05)
}
