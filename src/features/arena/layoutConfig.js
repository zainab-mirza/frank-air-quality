// Named layout constants for the Arena page shell. Pure values, no React.
// Tailwind classes need static strings, so the stage heights below mirror the classes in BattleArena.jsx
// (`min-h-[max(40vh,22rem)] sm:min-h-[28rem]`); they are the documented source of the design values.

/** Tablet and up. Tailwind `md`. */
export const LAYOUT_BREAKPOINT_MD = 768
/** Desktop and up. Tailwind `lg`. */
export const LAYOUT_BREAKPOINT_LG = 1024

export const STAGE_MIN_HEIGHT_PX = 360
export const STAGE_HEIGHT_MOBILE_SVH = 60
export const STAGE_HEIGHT_DESKTOP_VH = 72
export const STAGE_MAX_HEIGHT_PX = 760
export const TRAY_OVERLAP_PX = 24

/** Element ids used as skip-link and "Details" link targets. */
export const LAYOUT_ANCHORS = {
  arena: 'battle-arena',
  abilities: 'abilities',
  airQuality: 'air-quality-details',
}

/** Skip links in DOM order. */
export const SKIP_LINKS = [
  { href: `#${LAYOUT_ANCHORS.arena}`, label: 'Skip to Battle Arena' },
  { href: `#${LAYOUT_ANCHORS.abilities}`, label: 'Skip to abilities' },
  { href: `#${LAYOUT_ANCHORS.airQuality}`, label: 'Skip to air quality details' },
]
