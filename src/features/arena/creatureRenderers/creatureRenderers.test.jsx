import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { CREATURE_FORMS } from '../../../data/creatureForms.js'
import { CREATURE_SMOKE_MAX } from '../../../visuals/constants.js'
import { createSvgRenderer } from './createSvgRenderer.jsx'
import DormantRenderer from './DormantRenderer.jsx'
import BansheeRenderer from './BansheeRenderer.jsx'
import HazeRenderer from './HazeRenderer.jsx'
import LeviathanRenderer from './LeviathanRenderer.jsx'
import WispRenderer from './WispRenderer.jsx'
import WraithRenderer from './WraithRenderer.jsx'
import { OPTIONAL_LAYERS_BY_SILHOUETTE, OPTIONAL_PARTS, REQUIRED_ANCHORS, REQUIRED_PARTS } from './rendererParts.jsx'
import { SVG_RENDERERS, createCreatureRegistry, getCreatureRenderer, registerRasterRenderer, unregisterRasterRenderer } from './registry.js'

const BUILT = ['wisp', 'haze', 'wraith', 'banshee', 'leviathan']
const pairs = (items) => items.flatMap((a, i) => items.slice(i + 1).map((b) => [a, b]))
const formById = (id) => CREATURE_FORMS.find((f) => f.id === id)

const baseProps = (formId, smokeCount = 6) => ({
  formId,
  targetFormId: null,
  animationState: 'idle',
  hurtTier: 'none',
  aura: { scale: 1, glow: 0.8, smokeCount, smokeDensity: 0.6, eyeIntensity: 0.9, idleAmplitude: 6 },
  transitionSec: 0.7,
  reduceMotion: false,
  phaseToken: 1,
})

const renderSvg = (Component, props) => render(<Component {...props} />).container.querySelector('svg')
const parts = (svg) => [...svg.querySelectorAll('[data-part]')].map((e) => e.getAttribute('data-part'))
const anchors = (svg) => [...svg.querySelectorAll('[data-anchor]')].map((e) => e.getAttribute('data-anchor'))
// Silhouette signature: the body markup with every colour attribute removed.
const silhouetteSignature = (svg) =>
  svg
    .querySelector('[data-part="body"]')
    .innerHTML.replace(/\s(fill|stroke|fill-opacity|stroke-opacity)="[^"]*"/g, '')

describe('creature renderer registry', () => {
  it('returns distinct components for wisp and leviathan', () => {
    const wisp = getCreatureRenderer('wisp')
    const leviathan = getCreatureRenderer('leviathan')
    expect(wisp).toBe(WispRenderer)
    expect(leviathan).toBe(LeviathanRenderer)
    expect(wisp).not.toBe(leviathan)
  })

  it('returns the dormant renderer for null, undefined, unknown and prototype-key ids', () => {
    for (const id of [null, undefined, 'nope', '', 'constructor', '__proto__', 42]) {
      expect(getCreatureRenderer(id)).toBe(DormantRenderer)
    }
    expect(getCreatureRenderer('dormant')).toBe(SVG_RENDERERS.dormant)
  })

  it('returns five pairwise distinct renderer components, none of them the dormant renderer', () => {
    const components = BUILT.map((id) => getCreatureRenderer(id))
    expect(components[1]).toBe(HazeRenderer)
    expect(components[2]).toBe(WraithRenderer)
    expect(components[3]).toBe(BansheeRenderer)
    expect(new Set(components).size).toBe(5)
    for (const c of components) expect(c).not.toBe(DormantRenderer)
  })

  it('returns a raster renderer only when registered and requested, and svg otherwise', () => {
    const Raster = () => null
    expect(getCreatureRenderer('wisp', 'raster')).toBe(WispRenderer)
    registerRasterRenderer('wisp', Raster)
    try {
      expect(getCreatureRenderer('wisp', 'raster')).toBe(Raster)
      expect(getCreatureRenderer('wisp')).toBe(WispRenderer)
      expect(getCreatureRenderer('wisp', 'svg')).toBe(WispRenderer)
      expect(getCreatureRenderer('leviathan', 'raster')).toBe(LeviathanRenderer)
    } finally {
      unregisterRasterRenderer('wisp')
    }
    expect(getCreatureRenderer('wisp', 'raster')).toBe(WispRenderer)
  })

  it('works over an injected registry, falling back to its own dormant entry', () => {
    const A = () => null
    const D = () => null
    const R = () => null
    const registry = createCreatureRegistry({ a: A, dormant: D }, { a: R })
    expect(registry.getCreatureRenderer('a')).toBe(A)
    expect(registry.getCreatureRenderer('a', 'raster')).toBe(R)
    expect(registry.getCreatureRenderer('b', 'raster')).toBe(D)
    expect(registry.getCreatureRenderer(null)).toBe(D)
  })
})

describe('renderer contract', () => {
  for (const id of BUILT) {
    describe(id, () => {
      const Renderer = getCreatureRenderer(id)
      const identity = formById(id).identity

      it('is aria-hidden, has required parts and anchors, no text and no interactive element', () => {
        const svg = renderSvg(Renderer, baseProps(id))
        expect(svg.getAttribute('aria-hidden')).toBe('true')
        expect(svg.getAttribute('viewBox')).toBe('0 0 200 200')
        for (const p of REQUIRED_PARTS) expect(parts(svg)).toContain(p)
        for (const a of REQUIRED_ANCHORS) expect(anchors(svg)).toContain(a)
        expect(svg.textContent).toBe('')
        expect(svg.querySelector('text, title, desc, a, button, input, foreignObject, [tabindex], [role]')).toBeNull()
        expect(svg.querySelector('canvas, animate, animateTransform, animateMotion, set, style')).toBeNull()
      })

      it('places the ground anchor on the ground line y 190', () => {
        const svg = renderSvg(Renderer, baseProps(id))
        const ground = svg.querySelector('[data-anchor="ground"]')
        expect(ground.getAttribute('cy')).toBe('190')
      })

      it('draws optional layers exactly where the silhouette lists them', () => {
        const svg = renderSvg(Renderer, baseProps(id))
        const listed = OPTIONAL_LAYERS_BY_SILHOUETTE[identity.silhouetteId]
        for (const p of OPTIONAL_PARTS) expect(parts(svg).includes(p), p).toBe(listed.includes(p))
      })

      it('exposes exactly identity.auraEmitters emitter anchors', () => {
        const svg = renderSvg(Renderer, baseProps(id))
        const emitters = anchors(svg).filter((a) => /^emitter-\d+$/.test(a))
        expect(emitters).toEqual(Array.from({ length: identity.auraEmitters }, (_, i) => `emitter-${i + 1}`))
      })

      it('draws at most smokeCount particles, never above CREATURE_SMOKE_MAX', () => {
        for (const smokeCount of [0, 1, 5, CREATURE_SMOKE_MAX, 40, -3, NaN]) {
          const svg = renderSvg(Renderer, baseProps(id, smokeCount))
          const drawn = svg.querySelectorAll('[data-particle]').length
          const allowed = Number.isFinite(smokeCount) ? Math.max(0, Math.min(CREATURE_SMOKE_MAX, smokeCount)) : 0
          expect(drawn, `smokeCount ${smokeCount}`).toBe(allowed)
          expect(Number(svg.getAttribute('data-particle-count'))).toBe(allowed)
        }
      })

      it('contains no animation loop: reduced motion caps the fade and sets no animation style', () => {
        const svg = renderSvg(Renderer, { ...baseProps(id), reduceMotion: true })
        expect(svg.getAttribute('data-reduce-motion')).toBe('true')
        expect(svg.outerHTML).not.toMatch(/animation:|@keyframes|repeatCount|class="[^"]*animate-/i)
        const faceStyle = svg.querySelector('[data-part="face"]').getAttribute('style')
        expect(faceStyle).toContain('opacity 0.05s')
      })

      it('reflects the passed state as data attributes only', () => {
        const svg = renderSvg(Renderer, { ...baseProps(id), animationState: 'hurt', hurtTier: 'heavy', targetFormId: 'haze', phaseToken: 7 })
        expect(svg.getAttribute('data-form')).toBe(id)
        expect(svg.getAttribute('data-animation-state')).toBe('hurt')
        expect(svg.getAttribute('data-hurt-tier')).toBe('heavy')
        expect(svg.getAttribute('data-target-form')).toBe('haze')
        expect(svg.getAttribute('data-phase-token')).toBe('7')
      })
    })
  }

  it('the dormant renderer is aria-hidden, textless, part-less and a single static outline group', () => {
    const svg = renderSvg(DormantRenderer, baseProps(null))
    expect(svg.getAttribute('aria-hidden')).toBe('true')
    expect(svg.textContent).toBe('')
    expect(svg.querySelectorAll('[data-part]').length).toBe(0)
    expect(svg.children.length).toBe(1)
  })
})

describe('Property 39 (renderer part): the built renderers are distinct creatures', () => {
  const wisp = renderSvg(WispRenderer, baseProps('wisp'))
  const leviathan = renderSvg(LeviathanRenderer, baseProps('leviathan'))

  it('differ in identity fields that drive drawing', () => {
    const a = formById('wisp').identity
    const b = formById('leviathan').identity
    for (const key of ['silhouetteId', 'faceType', 'auraType', 'motionSignature']) expect(a[key]).not.toBe(b[key])
  })

  it('differ in silhouette markup beyond colour', () => {
    const a = silhouetteSignature(wisp)
    const b = silhouetteSignature(leviathan)
    expect(a.length).toBeGreaterThan(0)
    expect(a).not.toBe(b)
    expect(wisp.querySelector('[data-shape="flame"]')).not.toBeNull()
    expect(leviathan.querySelector('[data-shape="flame"]')).toBeNull()
    expect(leviathan.querySelector('[data-shape="horn"]')).not.toBeNull()
    expect(leviathan.querySelectorAll('[data-shape="stack"]').length).toBe(2)
    expect(leviathan.querySelector('[data-shape="pumpkin-head"]')).not.toBeNull()
  })

  it('differ in part set, face, aura and size', () => {
    expect(parts(wisp)).not.toContain('limbs')
    expect(parts(leviathan)).toContain('limbs')
    expect(wisp.querySelectorAll('[data-eye]').length).toBe(2)
    expect(leviathan.querySelectorAll('[data-eye]').length).toBe(4)
    expect(wisp.querySelector('[data-mouth]')).toBeNull()
    expect(leviathan.querySelector('[data-mouth="furnace"]')).not.toBeNull()
    expect(new Set([...wisp.querySelectorAll('[data-particle]')].map((e) => e.dataset.particle))).toEqual(new Set(['ember']))
    expect(new Set([...leviathan.querySelectorAll('[data-particle]')].map((e) => e.dataset.particle))).toEqual(new Set(['smoke', 'ember']))
    expect(Number(leviathan.getAttribute('data-relative-size'))).toBeGreaterThan(Number(wisp.getAttribute('data-relative-size')))
  })
})

describe('Property 39 (renderer part): all five renderers are pairwise distinct creatures', () => {
  const svgs = Object.fromEntries(BUILT.map((id) => [id, renderSvg(getCreatureRenderer(id), baseProps(id))]))
  const kinds = (svg, attr) => [...new Set([...svg.querySelectorAll(`[${attr}]`)].map((e) => e.getAttribute(attr)))].sort()
  const faceSignature = (id) => ({
    eyes: svgs[id].querySelectorAll('[data-eye]').length,
    eyeKinds: kinds(svgs[id], 'data-eye'),
    mouth: kinds(svgs[id], 'data-mouth'),
  })
  const particleSignature = (id) => ({
    kinds: kinds(svgs[id], 'data-particle'),
    count: svgs[id].querySelectorAll('[data-particle]').length,
  })
  const shapeSet = (id) => kinds(svgs[id].querySelector('[data-part="body"]'), 'data-shape')

  it.each(pairs(BUILT))('%s and %s differ in every drawing identity field', (a, b) => {
    for (const key of ['silhouetteId', 'faceType', 'auraType', 'motionSignature']) {
      expect(formById(a).identity[key], key).not.toBe(formById(b).identity[key])
    }
  })

  it.each(pairs(BUILT))('%s and %s differ in silhouette markup with colours stripped', (a, b) => {
    expect(silhouetteSignature(svgs[a])).not.toBe(silhouetteSignature(svgs[b]))
    expect(shapeSet(a)).not.toEqual(shapeSet(b))
  })

  it.each(pairs(BUILT))('%s and %s differ in face signature (eye count and kind, mouth)', (a, b) => {
    expect(faceSignature(a)).not.toEqual(faceSignature(b))
    expect(kinds(svgs[a], 'data-face')).not.toEqual(kinds(svgs[b], 'data-face'))
  })

  it.each(pairs(BUILT))('%s and %s differ in particle kinds', (a, b) => {
    expect(particleSignature(a).kinds).not.toEqual(particleSignature(b).kinds)
  })

  it.each(pairs(BUILT))('%s and %s differ in part set or frame scale', (a, b) => {
    const sig = (id) => `${parts(svgs[id]).join(',')}|${svgs[id].getAttribute('data-relative-size')}`
    expect(sig(a)).not.toBe(sig(b))
  })

  it('Haze: low ragged shroud with a torn fringe and grasping mist arms, five varied eyes, a jagged mouth slit, no limbs layer, ground fog', () => {
    const svg = svgs.haze
    expect(parts(svg)).toContain('fringe')
    expect(parts(svg)).not.toContain('limbs')
    expect(svg.querySelector('[data-shape="ragged-fringe"]')).not.toBeNull()
    expect(svg.querySelectorAll('[data-eye="drift"]').length).toBe(5)
    const sizes = new Set([...svg.querySelectorAll('[data-eye]')].map((e) => `${e.getAttribute('rx')}x${e.getAttribute('ry')}`))
    expect(sizes.size).toBeGreaterThan(3)
    expect(svg.querySelector('[data-mouth="slit"]')).not.toBeNull()
    expect(svg.querySelectorAll('[data-shape="mist-arm"]').length).toBe(2)
    expect(kinds(svg, 'data-particle')).toEqual(['fog'])
    // The ground-fog emitter sits on the ground line, and the body is wider than tall.
    expect(svg.querySelector('[data-anchor="emitter-1"]').getAttribute('cy')).toBe('186')
    const sheet = svg.querySelector('[data-shape="mist-sheet"]').getAttribute('d')
    expect(sheet).toMatch(/^M26 186/)
  })

  it('Wraith: hooded cloak with limbs and tattered hem, two eye slits, no mouth, cloak-tail trail', () => {
    const svg = svgs.wraith
    expect(parts(svg)).toEqual(expect.arrayContaining(['limbs', 'fringe']))
    expect(svg.querySelector('[data-shape="hood-void"]')).not.toBeNull()
    expect(svg.querySelector('[data-shape="tattered-hem"]')).not.toBeNull()
    expect(svg.querySelectorAll('[data-part="limbs"] [data-shape="claw"]').length).toBe(2)
    expect(svg.querySelectorAll('[data-eye="slit"]').length).toBe(2)
    expect(svg.querySelector('[data-mouth]')).toBeNull()
    expect(kinds(svg, 'data-particle')).toEqual(['trail'])
  })

  it('Banshee: streaming hair and gown, screaming mouth, hollow eyes with tears, hair smog plus shriek rings', () => {
    const svg = svgs.banshee
    expect(parts(svg)).toEqual(expect.arrayContaining(['limbs', 'fringe']))
    expect(svg.querySelectorAll('[data-shape="hair-strand"]').length).toBeGreaterThanOrEqual(3)
    expect(svg.querySelector('[data-shape="flowing-gown"]')).not.toBeNull()
    expect(svg.querySelectorAll('[data-eye="socket"]').length).toBe(2)
    expect(svg.querySelectorAll('[data-shape="tear"]').length).toBe(2)
    expect(svg.querySelector('[data-mouth="scream"]')).not.toBeNull()
    expect(kinds(svg, 'data-particle')).toEqual(['ring', 'smoke'])
    expect(svg.querySelectorAll('[data-particle="ring"]').length).toBeLessThanOrEqual(2)
    // The mouth emitter is the fourth emitter and the rings expand from it.
    expect(svg.querySelector('[data-anchor="emitter-4"]').getAttribute('cx')).toBe(svg.querySelector('[data-anchor="mouth"]').getAttribute('cx'))
  })

  it('every renderer stays at or below CREATURE_SMOKE_MAX particles at the maximum smokeCount', () => {
    for (const id of BUILT) {
      const svg = renderSvg(getCreatureRenderer(id), baseProps(id, 999))
      expect(svg.querySelectorAll('[data-particle]').length, id).toBeLessThanOrEqual(CREATURE_SMOKE_MAX)
      expect(svg.querySelectorAll('[data-particle]').length, id).toBe(CREATURE_SMOKE_MAX)
    }
  })

  it('under reduced motion no renderer emits animation markup', () => {
    for (const id of BUILT) {
      const svg = renderSvg(getCreatureRenderer(id), { ...baseProps(id), reduceMotion: true })
      expect(svg.querySelector('animate, animateTransform, animateMotion, set, style'), id).toBeNull()
      expect(svg.outerHTML, id).not.toMatch(/animation:|@keyframes|repeatCount/i)
    }
  })

  it.each(['haze', 'wraith', 'banshee'])('%s: editing identity through an override changes the output', (id) => {
    const identity = formById(id).identity
    const base = renderSvg(getCreatureRenderer(id), baseProps(id)).outerHTML
    const resized = renderSvg(createSvgRenderer(id, { relativeSize: 0.5 }), baseProps(id)).outerHTML
    const recoloured = renderSvg(createSvgRenderer(id, { palette: { ...identity.palette, body: 'wispBody' } }), baseProps(id)).outerHTML
    const swappedFace = renderSvg(createSvgRenderer(id, { faceType: 'furnace-maw' }), baseProps(id)).outerHTML
    expect(resized).not.toBe(base)
    expect(recoloured).not.toBe(base)
    expect(swappedFace).not.toBe(base)
  })
})

describe('renderers read drawing choices from the form identity', () => {
  const identity = formById('leviathan').identity

  it('palette: editing a token changes the drawn colour', () => {
    const Edited = createSvgRenderer('leviathan', { palette: { ...identity.palette, body: 'wispBody' } })
    const before = renderSvg(LeviathanRenderer, baseProps('leviathan')).querySelector('[data-shape="trunk"]').getAttribute('fill')
    const after = renderSvg(Edited, baseProps('leviathan')).querySelector('[data-shape="trunk"]').getAttribute('fill')
    expect(after).not.toBe(before)
  })

  it('auraEmitters: editing the count changes the emitter anchors', () => {
    const Edited = createSvgRenderer('leviathan', { auraEmitters: 2 })
    const svg = renderSvg(Edited, baseProps('leviathan'))
    expect(anchors(svg).filter((a) => a.startsWith('emitter-'))).toEqual(['emitter-1', 'emitter-2'])
    expect(svg.querySelectorAll('[data-particle="ember"]').length).toBe(0)
  })

  it('relativeSize: editing it changes the frame scale', () => {
    const Edited = createSvgRenderer('leviathan', { relativeSize: 0.5 })
    const frame = (C) => renderSvg(C, baseProps('leviathan')).querySelector('[data-frame]').getAttribute('transform')
    expect(frame(Edited)).toContain('scale(0.5)')
    expect(frame(Edited)).not.toBe(frame(LeviathanRenderer))
  })

  it('faceType and silhouetteId: a swapped recipe changes the drawing (wisp face on the leviathan body)', () => {
    const Edited = createSvgRenderer('leviathan', { faceType: 'hollow-pair' })
    const svg = renderSvg(Edited, baseProps('leviathan'))
    expect(svg.querySelectorAll('[data-eye="hollow"]').length).toBe(2)
    expect(svg.querySelector('[data-mouth]')).toBeNull()
  })

  it('throws for an unknown form id or a missing recipe', () => {
    expect(() => createSvgRenderer('nope')).toThrow()
    expect(() => createSvgRenderer('wisp', { silhouetteId: 'missing' })).toThrow()
    expect(() => createSvgRenderer('wisp', { auraType: 'missing' })).toThrow()
  })

  it('hollow eyes are hidden at the lowest eye intensity', () => {
    const props = baseProps('wisp')
    const svg = renderSvg(WispRenderer, { ...props, aura: { ...props.aura, eyeIntensity: 0.2 } })
    expect(svg.querySelectorAll('[data-eye]').length).toBe(0)
    expect(anchors(svg)).toContain('eyes')
  })
})
