import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import {
  ABILITY_FLAVOUR,
  ABILITY_FLAVOUR_PREFIX,
  ABILITY_FLAVOUR_MAX_LENGTH,
  getAbilityFlavour,
} from './abilityFlavour.js'
import { INTERVENTIONS } from './interventions.js'

// Forbidden words of the design copy rules. Matched as case-insensitive SUBSTRINGS on purpose: it is
// stricter than whole-word matching ("clean" also blocks "cleaner", "cut" blocks "cuts") and no
// current tag needs those letter runs.
const FORBIDDEN_WORDS = ['AQI', 'air quality', 'pollution', 'reduce', 'cut', 'clean', 'improve', 'purify']
// Banned phrases of Requirement 37.4 (test-local copy).
const BANNED_PHRASES = ['improved AQI', 'AQI reduced', 'air quality improved', 'cleaner air']

describe('abilityFlavour copy lint', () => {
  const entries = Object.entries(ABILITY_FLAVOUR)

  it('has exactly one tag per intervention id and no extras', () => {
    expect(Object.keys(ABILITY_FLAVOUR).sort()).toEqual(INTERVENTIONS.map((i) => i.id).sort())
    for (const { id } of INTERVENTIONS) expect(getAbilityFlavour(id)).toBe(ABILITY_FLAVOUR[id])
    expect(getAbilityFlavour('nope')).toBeNull()
  })

  it.each(entries)('%s tag follows the copy rules', (_id, tag) => {
    expect(tag.startsWith(ABILITY_FLAVOUR_PREFIX)).toBe(true)
    expect(tag.length).toBeLessThanOrEqual(ABILITY_FLAVOUR_MAX_LENGTH)
    expect(tag.length).toBeGreaterThan(ABILITY_FLAVOUR_PREFIX.length)
    expect(tag).not.toMatch(/\d/)
    expect(tag).not.toContain('%')
    const lower = tag.toLowerCase()
    for (const word of [...FORBIDDEN_WORDS, ...BANNED_PHRASES]) {
      expect(lower.includes(word.toLowerCase()), `"${tag}" contains "${word}"`).toBe(false)
    }
  })

  it('tags are distinct and never equal an intervention name or description', () => {
    expect(new Set(entries.map(([, t]) => t)).size).toBe(entries.length)
    for (const i of INTERVENTIONS) {
      expect(Object.values(ABILITY_FLAVOUR)).not.toContain(i.name)
      expect(Object.values(ABILITY_FLAVOUR)).not.toContain(i.description)
    }
  })

  it('is not imported by any AI module (src/ai) when those exist', () => {
    const aiDir = path.resolve(__dirname, '../ai')
    if (!fs.existsSync(aiDir)) return // src/ai does not exist yet: nothing to check
    const walk = (d) =>
      fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]))
    for (const f of walk(aiDir).filter((p) => /\.jsx?$/.test(p))) {
      expect(fs.readFileSync(f, 'utf8'), f).not.toMatch(/abilityFlavour/)
    }
  })
})
