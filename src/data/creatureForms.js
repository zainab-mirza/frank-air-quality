// Creature_Form_Config: config and lookup only. No React, providers or simulation imports.
// PLACEHOLDER CONTENT: the form names, silhouette descriptions, descriptors and palette token names
// below are placeholders. Edit them here only. Ids stay stable. Every form is fictional (Req 29.10).
// The target-form calculation is not here. It lives in src/visuals/creatureProgression.js.
import { US_EPA_STANDARD_ID } from './aqiStandards.js'

export const CREATURE_FORMS = [
  {
    formNumber: 1,
    id: 'wisp',
    name: 'Wisp',
    silhouetteKey: 'wisp',
    description: 'A thin, drifting wisp of haze.',
    identity: {
      silhouetteId: 'wisp',
      faceType: 'hollow-pair',
      auraType: 'ember-trail',
      motionSignature: 'flicker-bob',
      relativeSize: 0.28,
      auraEmitters: 1,
      footprint: { widthFactor: 0.22, anchorX: 0.5, groundY: 0.78 },
      palette: { body: 'wispBody', accent: 'wispFlame', eye: 'wispEye', aura: 'wispEmber', outline: 'wispOutline' },
      descriptor: 'A small lantern-ghost flame that bobs above the rooftops.',
      differsFrom: 'Only form with no limbs and no ground contact; the smallest and the only flame-shaped body.',
    },
  },
  {
    formNumber: 2,
    id: 'haze',
    name: 'Haze',
    silhouetteKey: 'haze',
    description: 'A low, hunched cloud of haze.',
    identity: {
      silhouetteId: 'haze',
      faceType: 'drifting-many',
      auraType: 'ground-fog',
      motionSignature: 'creep-drift',
      relativeSize: 0.3,
      auraEmitters: 1,
      footprint: { widthFactor: 0.7, anchorX: 0.5, groundY: 0.9 },
      palette: { body: 'hazeBody', accent: 'hazeFringe', eye: 'hazeEye', aura: 'hazeFog', outline: 'hazeOutline' },
      descriptor: 'A low, wide shroud of mist that creeps along the street.',
      differsFrom: 'Only low horizontal form, with faces inside the body and a ground-line emitter.',
    },
  },
  {
    formNumber: 3,
    id: 'wraith',
    name: 'Wraith',
    silhouetteKey: 'wraith',
    description: 'A tall, ragged smog wraith.',
    identity: {
      silhouetteId: 'wraith',
      faceType: 'hood-slits',
      auraType: 'cloak-tail',
      motionSignature: 'glide-sway',
      relativeSize: 0.62,
      auraEmitters: 1,
      footprint: { widthFactor: 0.26, anchorX: 0.5, groundY: 0.9 },
      palette: { body: 'wraithBody', accent: 'wraithCloak', eye: 'wraithEye', aura: 'wraithSmoke', outline: 'wraithOutline' },
      descriptor: 'A tall hooded spectre with a tattered cloak and long clawed arms.',
      differsFrom: 'Only tall narrow hooded form with claws and a hood-only face.',
    },
  },
  {
    formNumber: 4,
    id: 'banshee',
    name: 'Banshee',
    silhouetteKey: 'banshee',
    description: 'A shrieking soot banshee with trailing fumes.',
    identity: {
      silhouetteId: 'banshee',
      faceType: 'scream-mouth',
      auraType: 'hair-shock',
      motionSignature: 'tremble-rush',
      relativeSize: 0.58,
      auraEmitters: 4,
      footprint: { widthFactor: 0.4, anchorX: 0.5, groundY: 0.88 },
      palette: { body: 'bansheeBody', accent: 'bansheeHair', eye: 'bansheeEye', aura: 'bansheeRing', outline: 'bansheeOutline' },
      descriptor: 'A wailing spectral figure with streaming hair and a wide screaming mouth.',
      differsFrom: 'Only form whose face is a mouth and whose aura includes expanding rings and hair tendrils.',
    },
  },
  {
    formNumber: 5,
    id: 'leviathan',
    name: 'Leviathan',
    silhouetteKey: 'leviathan',
    description: 'A hulking smog leviathan.',
    identity: {
      silhouetteId: 'leviathan',
      faceType: 'furnace-maw',
      auraType: 'stack-smoke-ember-rain',
      motionSignature: 'breathe-quake',
      relativeSize: 0.95,
      auraEmitters: 3,
      footprint: { widthFactor: 0.45, anchorX: 0.5, groundY: 0.95 },
      palette: { body: 'leviathanBody', accent: 'leviathanHorn', eye: 'leviathanEye', aura: 'leviathanEmber', outline: 'leviathanOutline' },
      descriptor: 'A colossal horned smog mass with chimney stacks on its shoulders.',
      differsFrom: 'Only horned, multi-eyed, four-limbed mass with stack smoke, and the only one larger than the stage.',
    },
  },
]

export const MIN_FORM_NUMBER = 1
export const MAX_FORM_NUMBER = CREATURE_FORMS.length // 5

// Same (standardId, categoryId) keys as src/data/threatMapping.js THREAT_MAPPING.
export const START_FORM_MAPPING = {
  [US_EPA_STANDARD_ID]: {
    good: 1,
    moderate: 2,
    unhealthySensitive: 3,
    unhealthy: 4,
    veryUnhealthy: 5,
    hazardous: 5,
  },
}

// Improvement_Percentage crossed to lower the form by one step. Strictly increasing, one fewer
// entry than CREATURE_FORMS, each below the Minimal-severity threshold (Req 30.12).
export const FORM_TRANSFORMATION_THRESHOLDS = [20, 40, 60, 80]

/** Start form number for a category, or null when unknown. */
export function getStartFormIndex(standardId, categoryId) {
  return START_FORM_MAPPING[standardId]?.[categoryId] ?? null
}
