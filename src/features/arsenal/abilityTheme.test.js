import { describe, it, expect } from 'vitest'
import {
  ABILITY_PALETTE,
  ABILITY_ACCENT_TOKEN_BY_ID,
  ABILITY_CARD_STATES,
  ABILITY_STATE_FRAMES,
  ABILITY_MIN_TEXT_CONTRAST,
  ABILITY_MIN_GRAPHIC_CONTRAST,
  getAbilityCssVars,
  getAbilityTokenValues,
} from './abilityTheme.js'
import { ABILITY_SIGIL_PATHS } from './abilitySigils.js'
import { INTERVENTIONS } from '../../data/interventions.js'
import { CREATURE_FORMS } from '../../data/creatureForms.js'
import { CREATURE_PALETTE_TOKENS, hasCreatureToken } from '../arena/creatureTheme.js'

// Test-local WCAG helpers (no coupling of production code to test code).
function lum([r, g, b]) {
  const lin = (c) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}
function ratio(a, b) {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const v = getAbilityTokenValues()
const accents = Object.values(ABILITY_ACCENT_TOKEN_BY_ID)

describe('ability theme contrast table', () => {
  const textPairs = [['ink', 'surface'], ['inkMuted', 'surface'], ['ink', 'night'], ['inkMuted', 'night']]
  it.each(textPairs)('text %s on %s >= 4.5:1', (fg, bg) => {
    expect(ratio(v[fg].rgb, v[bg].rgb)).toBeGreaterThanOrEqual(ABILITY_MIN_TEXT_CONTRAST)
  })

  const graphicTokens = ['frame', 'frameMuted', 'glow', 'focus', ...accents]
  it.each(graphicTokens)('%s >= 3:1 against the card surface', (token) => {
    expect(ratio(v[token].rgb, v.surface.rgb)).toBeGreaterThanOrEqual(ABILITY_MIN_GRAPHIC_CONTRAST)
  })

  it('focus ring is >= 3:1 against both the card and the stage', () => {
    expect(ratio(v.focus.rgb, v.surface.rgb)).toBeGreaterThanOrEqual(3)
    expect(ratio(v.focus.rgb, v.night.rgb)).toBeGreaterThanOrEqual(3)
  })

  it('has one accent token per intervention and each token exists', () => {
    expect(Object.keys(ABILITY_ACCENT_TOKEN_BY_ID).sort()).toEqual(INTERVENTIONS.map((i) => i.id).sort())
    for (const t of accents) expect(ABILITY_PALETTE).toHaveProperty(t)
  })

  it('exposes every palette colour as a CSS custom property', () => {
    const vars = getAbilityCssVars()
    expect(vars['--ability-surface']).toBe(ABILITY_PALETTE.surface)
    expect(vars['--ability-frame-muted']).toBe(ABILITY_PALETTE.frameMuted)
    expect(Object.keys(vars).every((k) => k.startsWith('--ability-'))).toBe(true)
  })
})

describe('ability state frames', () => {
  it('covers the six card states', () => {
    expect(ABILITY_CARD_STATES).toHaveLength(6)
    expect(Object.keys(ABILITY_STATE_FRAMES).sort()).toEqual([...ABILITY_CARD_STATES].sort())
  })

  it('every state has a distinct frame signature that does not rely on colour', () => {
    const sig = (f) => [f.borderStyle, f.borderWidthPx, f.innerBorderStyle, f.cornerBrackets, f.dashPattern].join('|')
    const sigs = ABILITY_CARD_STATES.map((s) => sig(ABILITY_STATE_FRAMES[s]))
    expect(new Set(sigs).size).toBe(6)
    const cues = ABILITY_CARD_STATES.map((s) => ABILITY_STATE_FRAMES[s].iconCue)
    expect(new Set(cues).size).toBe(6)
  })

  it('state frame colours exist in the palette and meet 3:1', () => {
    for (const s of ABILITY_CARD_STATES) {
      const token = ABILITY_STATE_FRAMES[s].colorToken
      expect(ABILITY_PALETTE).toHaveProperty(token)
      expect(ratio(v[token].rgb, v.surface.rgb)).toBeGreaterThanOrEqual(3)
    }
  })
})

describe('ability sigils', () => {
  it('has exactly one non-empty, pairwise distinct path per intervention id', () => {
    expect(Object.keys(ABILITY_SIGIL_PATHS).sort()).toEqual(INTERVENTIONS.map((i) => i.id).sort())
    const paths = Object.values(ABILITY_SIGIL_PATHS)
    for (const p of paths) expect(p.trim().length).toBeGreaterThan(0)
    expect(new Set(paths).size).toBe(paths.length)
  })
})

// Task wording: "creature palette token names from 8.1 exist in the theme tokens". The resolver for those
// names is creatureTheme.js (task 8.9), so the check runs against it.
describe('creature palette token names (8.1) resolve in creatureTheme', () => {
  it('every identity.palette token name exists', () => {
    for (const form of CREATURE_FORMS) {
      for (const token of Object.values(form.identity.palette)) {
        expect(hasCreatureToken(token), token).toBe(true)
        expect(CREATURE_PALETTE_TOKENS[token]).toMatch(/^#[0-9a-f]{6}$/i)
      }
    }
  })
})
