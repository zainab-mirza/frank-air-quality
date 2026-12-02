import { describe, it, expect } from 'vitest'
import {
  CREATURE_FORMS,
  MIN_FORM_NUMBER,
  MAX_FORM_NUMBER,
  START_FORM_MAPPING,
  FORM_TRANSFORMATION_THRESHOLDS,
  getStartFormIndex,
} from './creatureForms.js'
import { THREAT_MAPPING } from './threatMapping.js'
import { US_EPA_STANDARD_ID } from './aqiStandards.js'

// Improvement at which severity becomes Minimal (score < 15 of 100 means improvement > 85).
// Literal on purpose: the simulation module must not be imported here.
const MINIMAL_SEVERITY_IMPROVEMENT = 85

const IDS = ['wisp', 'haze', 'wraith', 'banshee', 'leviathan']
const unique = (values) => new Set(values).size === values.length

describe('CREATURE_FORMS', () => {
  it('has exactly five forms numbered 1 to 5 with the expected ids', () => {
    expect(CREATURE_FORMS).toHaveLength(5)
    expect(CREATURE_FORMS.map((f) => f.formNumber)).toEqual([1, 2, 3, 4, 5])
    expect(CREATURE_FORMS.map((f) => f.id)).toEqual(IDS)
    expect(MIN_FORM_NUMBER).toBe(1)
    expect(MAX_FORM_NUMBER).toBe(5)
  })

  it('has unique ids and silhouette keys', () => {
    expect(unique(CREATURE_FORMS.map((f) => f.id))).toBe(true)
    expect(unique(CREATURE_FORMS.map((f) => f.silhouetteKey))).toBe(true)
  })

  it.each(['silhouetteId', 'faceType', 'auraType', 'motionSignature', 'differsFrom'])(
    'has pairwise distinct non-empty identity.%s',
    (field) => {
      const values = CREATURE_FORMS.map((f) => f.identity[field])
      values.forEach((v) => expect(typeof v === 'string' && v.trim().length > 0).toBe(true))
      expect(unique(values)).toBe(true)
    },
  )

  it.each([
    ['wisp', 0.28, 'hollow-pair', 'ember-trail', 'flicker-bob'],
    ['haze', 0.3, 'drifting-many', 'ground-fog', 'creep-drift'],
    ['wraith', 0.62, 'hood-slits', 'cloak-tail', 'glide-sway'],
    ['banshee', 0.58, 'scream-mouth', 'hair-shock', 'tremble-rush'],
    ['leviathan', 0.95, 'furnace-maw', 'stack-smoke-ember-rain', 'breathe-quake'],
  ])('%s uses the design identity values', (id, size, face, aura, motion) => {
    const { identity } = CREATURE_FORMS.find((f) => f.id === id)
    expect(identity.silhouetteId).toBe(id)
    expect(identity.relativeSize).toBe(size)
    expect(identity.faceType).toBe(face)
    expect(identity.auraType).toBe(aura)
    expect(identity.motionSignature).toBe(motion)
    expect(Number.isInteger(identity.auraEmitters) && identity.auraEmitters > 0).toBe(true)
    expect(Object.keys(identity.palette).sort()).toEqual(['accent', 'aura', 'body', 'eye', 'outline'])
  })

  it('has relativeSize in (0, 1] with the Leviathan largest', () => {
    CREATURE_FORMS.forEach((f) => {
      expect(f.identity.relativeSize).toBeGreaterThan(0)
      expect(f.identity.relativeSize).toBeLessThanOrEqual(1)
    })
    const largest = Math.max(...CREATURE_FORMS.map((f) => f.identity.relativeSize))
    expect(CREATURE_FORMS.find((f) => f.id === 'leviathan').identity.relativeSize).toBe(largest)
    expect(CREATURE_FORMS.filter((f) => f.identity.relativeSize === largest)).toHaveLength(1)
  })
})

describe('START_FORM_MAPPING', () => {
  const categories = THREAT_MAPPING[US_EPA_STANDARD_ID]

  it('has the same category keys as the threat mapping', () => {
    expect(Object.keys(START_FORM_MAPPING)).toEqual(Object.keys(THREAT_MAPPING))
    expect(Object.keys(START_FORM_MAPPING[US_EPA_STANDARD_ID]).sort()).toEqual(Object.keys(categories).sort())
  })

  it('maps the documented US EPA categories to forms', () => {
    expect(START_FORM_MAPPING[US_EPA_STANDARD_ID]).toEqual({
      good: 1,
      moderate: 2,
      unhealthySensitive: 3,
      unhealthy: 4,
      veryUnhealthy: 5,
      hazardous: 5,
    })
  })

  it('is non-decreasing in category severity and within the form range', () => {
    const ordered = Object.entries(categories)
      .sort((a, b) => a[1].threatLevel - b[1].threatLevel)
      .map(([categoryId]) => START_FORM_MAPPING[US_EPA_STANDARD_ID][categoryId])
    ordered.forEach((n, i) => {
      expect(n).toBeGreaterThanOrEqual(MIN_FORM_NUMBER)
      expect(n).toBeLessThanOrEqual(MAX_FORM_NUMBER)
      if (i > 0) expect(n).toBeGreaterThanOrEqual(ordered[i - 1])
    })
  })

  it('getStartFormIndex returns the mapped form or null', () => {
    expect(getStartFormIndex(US_EPA_STANDARD_ID, 'good')).toBe(1)
    expect(getStartFormIndex(US_EPA_STANDARD_ID, 'hazardous')).toBe(5)
    expect(getStartFormIndex(US_EPA_STANDARD_ID, 'nope')).toBeNull()
    expect(getStartFormIndex('other', 'good')).toBeNull()
    expect(getStartFormIndex(undefined, undefined)).toBeNull()
  })
})

describe('FORM_TRANSFORMATION_THRESHOLDS', () => {
  it('equals 20, 40, 60, 80', () => {
    expect(FORM_TRANSFORMATION_THRESHOLDS).toEqual([20, 40, 60, 80])
  })

  it('is strictly increasing with one fewer entry than forms', () => {
    expect(FORM_TRANSFORMATION_THRESHOLDS).toHaveLength(CREATURE_FORMS.length - 1)
    FORM_TRANSFORMATION_THRESHOLDS.forEach((t, i) => {
      if (i > 0) expect(t).toBeGreaterThan(FORM_TRANSFORMATION_THRESHOLDS[i - 1])
    })
  })

  it('keeps every threshold below the Minimal-severity improvement', () => {
    FORM_TRANSFORMATION_THRESHOLDS.forEach((t) => expect(t).toBeLessThan(MINIMAL_SEVERITY_IMPROVEMENT))
  })
})

describe('display names', () => {
  it('an edited name appears via the config only and ids stay unchanged', () => {
    const idsBefore = CREATURE_FORMS.map((f) => f.id)
    const edited = CREATURE_FORMS.map((f) => (f.id === 'haze' ? { ...f, name: 'Smoulder' } : f))
    const labelFor = (forms, id) => forms.find((f) => f.id === id).name
    expect(labelFor(edited, 'haze')).toBe('Smoulder')
    expect(edited.map((f) => f.id)).toEqual(idsBefore)
    expect(labelFor(CREATURE_FORMS, 'haze')).toBe('Haze')
  })
})
