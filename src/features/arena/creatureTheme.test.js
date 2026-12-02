import { describe, it, expect } from 'vitest'
import { CREATURE_FORMS } from '../../data/creatureForms.js'
import {
  CREATURE_FALLBACK_COLOR,
  CREATURE_MIN_GRAPHIC_CONTRAST,
  CREATURE_PALETTE_TOKENS,
  CREATURE_SKY_REFERENCE_RGB,
  contrastRatio,
  hasCreatureToken,
  resolveCreatureColor,
  resolveCreaturePalette,
} from './creatureTheme.js'

describe('creatureTheme', () => {
  it('resolves every palette token of all five forms to a hex colour', () => {
    for (const form of CREATURE_FORMS) {
      for (const [slot, token] of Object.entries(form.identity.palette)) {
        expect(hasCreatureToken(token), `${form.id}.${slot} -> ${token}`).toBe(true)
        expect(resolveCreatureColor(token)).toMatch(/^#[0-9a-f]{6}$/i)
      }
    }
  })

  it('falls back to a neutral colour for unknown tokens, including inherited object keys', () => {
    expect(resolveCreatureColor('noSuchToken')).toBe(CREATURE_FALLBACK_COLOR)
    expect(resolveCreatureColor('constructor')).toBe(CREATURE_FALLBACK_COLOR)
    expect(resolveCreaturePalette({}).body).toBe(CREATURE_FALLBACK_COLOR)
  })

  it('keeps every token used by exactly one palette slot (no unused tokens)', () => {
    const used = CREATURE_FORMS.flatMap((f) => Object.values(f.identity.palette))
    expect(new Set(used).size).toBe(used.length)
    expect(Object.keys(CREATURE_PALETTE_TOKENS).sort()).toEqual([...used].sort())
  })

  it('computes WCAG contrast (black on white is 21)', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contrastRatio([255, 255, 255], '#ffffff')).toBeCloseTo(1, 5)
  })

  it('keeps each outline at 3:1 against both sky extremes and each eye at 3:1 against its body', () => {
    for (const form of CREATURE_FORMS) {
      const colors = resolveCreaturePalette(form.identity.palette)
      for (const sky of CREATURE_SKY_REFERENCE_RGB) {
        expect(contrastRatio(colors.outline, sky), `${form.id} outline vs sky`).toBeGreaterThanOrEqual(CREATURE_MIN_GRAPHIC_CONTRAST)
      }
      expect(contrastRatio(colors.eye, colors.body), `${form.id} eye vs body`).toBeGreaterThanOrEqual(CREATURE_MIN_GRAPHIC_CONTRAST)
    }
  })
})
