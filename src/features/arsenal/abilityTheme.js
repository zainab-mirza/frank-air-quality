// Ability theme tokens for the themed Arsenal (visual only). Plain objects, exposed as CSS custom
// properties on the arsenal root. Components never hold hex literals, they read these tokens.
import { BEAT_CAST_MS } from '../../visuals/constants.js'

// Minimum WCAG contrast ratios.
export const ABILITY_MIN_TEXT_CONTRAST = 4.5
export const ABILITY_MIN_GRAPHIC_CONTRAST = 3

export const WITHDRAW_FADE_MS = 200

export const ABILITY_PALETTE = {
  night: '#1a1030', // stage-side deep violet background
  surface: '#241640', // card surface
  ink: '#f5f3ff', // body and heading text
  inkMuted: '#cbd5e1', // status line and secondary text
  frame: '#c4b5fd',
  frameMuted: '#9585c4',
  glow: '#fbbf24',
  focus: '#fde68a',
  trafficAccent: '#60a5fa',
  dustAccent: '#fbbf24',
  burnAccent: '#fb923c',
  energyAccent: '#facc15',
  industryAccent: '#a5b4fc',
  greenAccent: '#4ade80',
}

// Intervention id -> accent token name. No name conditionals in components.
export const ABILITY_ACCENT_TOKEN_BY_ID = {
  trafficReduction: 'trafficAccent',
  constructionDust: 'dustAccent',
  wasteBurning: 'burnAccent',
  cleanerEnergy: 'energyAccent',
  industrialControls: 'industryAccent',
  greenSpaces: 'greenAccent',
}

export const ABILITY_FRAME = {
  cornerBracketPx: 10,
  glowBlurPx: 8, // static, never animated
  focusRingPx: 3,
}

export const ABILITY_TYPOGRAPHY = {
  heading: { fontFamily: 'Georgia, "Times New Roman", serif', fontVariant: 'small-caps', letterSpacing: '0.04em' },
  body: { fontFamily: 'inherit' },
  flavour: { fontStyle: 'italic', fontVariant: 'small-caps', minFontSizePx: 14 },
}

export const ABILITY_SIGIL_STYLE = {
  strokeWidth: 2,
  grid: 24,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
}

export const ABILITY_MOTION = {
  castPulseMs: BEAT_CAST_MS,
  withdrawFadeMs: WITHDRAW_FADE_MS,
  reducedMotionStateChangeMs: 0, // instant under reduced motion (design allows at most 100 ms)
}

export const ABILITY_CARD_STATES = [
  'notStaged',
  'staged',
  'deployed',
  'deployedStagedChange',
  'withdrawn',
  'battleOver',
]

// State frame tokens. Each state differs by border style, width, inner frame, corner brackets or
// dash pattern, plus an icon cue and a sigil treatment, so state is never colour alone.
export const ABILITY_STATE_FRAMES = {
  notStaged: {
    borderStyle: 'dashed', borderWidthPx: 1, innerBorderStyle: 'none', cornerBrackets: false,
    dashPattern: '4 4', iconCue: 'empty-seal', sigil: 'outline', glow: false, colorToken: 'frameMuted',
  },
  staged: {
    borderStyle: 'solid', borderWidthPx: 1, innerBorderStyle: 'none', cornerBrackets: false,
    dashPattern: 'none', iconCue: 'pencil-rune', sigil: 'ring', glow: false, colorToken: 'frame',
  },
  deployed: {
    borderStyle: 'double', borderWidthPx: 4, innerBorderStyle: 'solid', cornerBrackets: true,
    dashPattern: 'none', iconCue: 'sealed', sigil: 'filled', glow: true, colorToken: 'frame',
  },
  deployedStagedChange: {
    borderStyle: 'double', borderWidthPx: 4, innerBorderStyle: 'dashed', cornerBrackets: true,
    dashPattern: '4 3', iconCue: 'warning-rune', sigil: 'brokenRing', glow: true, colorToken: 'frame',
  },
  // Transient: the card fades back to the staged or not-staged frame.
  withdrawn: {
    borderStyle: 'dashed', borderWidthPx: 2, innerBorderStyle: 'none', cornerBrackets: false,
    dashPattern: '8 3', iconCue: 'fading-seal', sigil: 'fading', glow: false, colorToken: 'frameMuted',
  },
  battleOver: {
    borderStyle: 'dotted', borderWidthPx: 2, innerBorderStyle: 'none', cornerBrackets: false,
    dashPattern: '1 3', iconCue: 'padlock', sigil: 'dim', glow: false, colorToken: 'frameMuted',
  },
}

// Frame for an ability that cannot be used at all (the task's "Unavailable" card state). It is kept
// outside ABILITY_STATE_FRAMES because the design's six frame states list "Withdrawn" instead.
export const ABILITY_UNAVAILABLE_FRAME = {
  borderStyle: 'groove', borderWidthPx: 3, innerBorderStyle: 'none', cornerBrackets: false,
  dashPattern: 'none', iconCue: 'crossed-seal', sigil: 'dim', glow: false, colorToken: 'frameMuted',
}

export function getAbilityStateFrame(state) {
  if (state === 'unavailable') return ABILITY_UNAVAILABLE_FRAME
  return ABILITY_STATE_FRAMES[state] ?? ABILITY_STATE_FRAMES.notStaged
}

/** CSS custom properties for the arsenal root, for example { '--ability-surface': '#241640' }. */
export function getAbilityCssVars() {
  const vars = {}
  for (const [name, value] of Object.entries(ABILITY_PALETTE)) {
    vars[`--ability-${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`] = value
  }
  vars['--ability-focus-ring'] = `${ABILITY_FRAME.focusRingPx}px`
  vars['--ability-bracket'] = `${ABILITY_FRAME.cornerBracketPx}px`
  vars['--ability-glow-blur'] = `${ABILITY_FRAME.glowBlurPx}px`
  return vars
}

function hexToRgb(hex) {
  const h = hex.replace('#', '')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
}

/** Token values for tests: { name: { hex, rgb } } so contrast can be computed. */
export function getAbilityTokenValues() {
  const out = {}
  for (const [name, hex] of Object.entries(ABILITY_PALETTE)) out[name] = { hex, rgb: hexToRgb(hex) }
  return out
}
