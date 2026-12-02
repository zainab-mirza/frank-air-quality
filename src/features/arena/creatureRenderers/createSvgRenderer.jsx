// Builds an SVG creature renderer for one form. All drawing choices come from the form's `identity`
// (src/data/creatureForms.js): silhouetteId picks the body recipe, faceType the face recipe, auraType the
// aura recipe, auraEmitters the emitter anchors, relativeSize the frame scale and palette the colours.
// The component takes exactly CreatureRendererProps (design: "Renderer abstraction"). It draws the
// already-composed visual state it is given. It calculates nothing, imports no simulation, provider, hook
// or AI code, and contains no animation: the motion layer (task 8.11) moves the data-part groups.
import { CREATURE_FORMS } from '../../../data/creatureForms.js'
import { FRANK_EYE_INTENSITY_RANGE, REDUCED_MOTION_TRANSITION_MS } from '../../../visuals/constants.js'
import { resolveCreaturePalette } from '../creatureTheme.js'
import { AURAS } from './auras.jsx'
import { FACES } from './faces.jsx'
import {
  Anchor,
  CREATURE_VIEWBOX,
  GROUND_X,
  GROUND_Y,
  OPTIONAL_LAYERS_BY_SILHOUETTE,
  Part,
  clampParticleCount,
  emitterAnchorName,
} from './rendererParts.jsx'
import { SILHOUETTES } from './silhouettes.jsx'

/**
 * @param {string} formId id from CREATURE_FORMS
 * @param {object} [identityOverride] shallow override of the form identity. For tests and later config edits.
 * @returns a React component accepting CreatureRendererProps
 */
export function createSvgRenderer(formId, identityOverride = undefined) {
  const form = CREATURE_FORMS.find((f) => f.id === formId)
  if (!form) throw new Error(`createSvgRenderer: unknown form id "${formId}"`)
  const identity = { ...form.identity, ...identityOverride }
  const recipe = SILHOUETTES[identity.silhouetteId]
  const faceRecipe = FACES[identity.faceType]
  const Aura = AURAS[identity.auraType]
  if (!recipe) throw new Error(`createSvgRenderer: no silhouette recipe for "${identity.silhouetteId}"`)
  if (!faceRecipe) throw new Error(`createSvgRenderer: no face recipe for "${identity.faceType}"`)
  if (!Aura) throw new Error(`createSvgRenderer: no aura recipe for "${identity.auraType}"`)

  const colors = resolveCreaturePalette(identity.palette)
  const optionalLayers = OPTIONAL_LAYERS_BY_SILHOUETTE[identity.silhouetteId] ?? []
  const Limbs = optionalLayers.includes('limbs') ? recipe.Limbs : null
  const Fringe = optionalLayers.includes('fringe') ? recipe.Fringe : null
  const emitters = recipe.geometry.emitters.slice(0, Math.max(0, identity.auraEmitters))
  const geometry = { ...recipe.geometry, emitters }
  const [coreX, coreY] = geometry.core
  const [eyesX, eyesY] = geometry.eyes
  const [mouthX, mouthY] = geometry.mouth
  const { Face } = faceRecipe
  // Scale the unit frame about the ground contact point so the form keeps standing on the ground line.
  const frameTransform = `translate(${GROUND_X} ${GROUND_Y}) scale(${identity.relativeSize}) translate(${-GROUND_X} ${-GROUND_Y})`

  function CreatureSvgRenderer({ aura, transitionSec = 0, reduceMotion = false, animationState, hurtTier, targetFormId = null, phaseToken }) {
    const particleCount = clampParticleCount(aura?.smokeCount)
    const eyeIntensity = Number.isFinite(aura?.eyeIntensity) ? aura.eyeIntensity : 1
    const glow = Number.isFinite(aura?.glow) ? aura.glow : 0
    const smokeDensity = Number.isFinite(aura?.smokeDensity) ? aura.smokeDensity : 0
    // The face fades with eye intensity. Under reduced motion the fade is capped. No animation loops live here.
    const fadeSec = reduceMotion ? Math.min(transitionSec, REDUCED_MOTION_TRANSITION_MS / 1000) : transitionSec
    const fadeStyle = { transition: `opacity ${fadeSec}s ease-in-out` }
    const showEyes = !(faceRecipe.hidesAtMinEyeIntensity && eyeIntensity <= FRANK_EYE_INTENSITY_RANGE.min)

    return (
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox={CREATURE_VIEWBOX}
        className="h-full w-full"
        data-renderer="svg"
        data-form={form.id}
        data-silhouette={identity.silhouetteId}
        data-face-type={identity.faceType}
        data-aura-type={identity.auraType}
        data-relative-size={identity.relativeSize}
        data-animation-state={animationState}
        data-hurt-tier={hurtTier}
        data-target-form={targetFormId ?? undefined}
        data-phase-token={phaseToken}
        data-reduce-motion={reduceMotion ? 'true' : 'false'}
        data-particle-count={particleCount}
      >
        <g data-frame="creature" transform={frameTransform}>
          <Part name="aura">
            <Aura geometry={geometry} colors={colors} glow={glow} smokeDensity={smokeDensity} particleCount={particleCount} />
          </Part>
          {Limbs && (
            <Part name="limbs">
              <Limbs colors={colors} />
            </Part>
          )}
          <Part name="body">
            <recipe.Body colors={colors} />
          </Part>
          {Fringe && (
            <Part name="fringe">
              <Fringe colors={colors} />
            </Part>
          )}
          <Part name="face" style={{ ...fadeStyle, opacity: eyeIntensity }}>
            {showEyes && <Face geometry={geometry} colors={colors} />}
          </Part>
          <Anchor name="core" x={coreX} y={coreY} />
          <Anchor name="eyes" x={eyesX} y={eyesY} />
          <Anchor name="mouth" x={mouthX} y={mouthY} />
          {emitters.map(([x, y], i) => (
            <Anchor key={emitterAnchorName(i)} name={emitterAnchorName(i)} x={x} y={y} />
          ))}
        </g>
        <Anchor name="ground" x={GROUND_X} y={GROUND_Y} />
      </svg>
    )
  }
  CreatureSvgRenderer.displayName = `CreatureSvgRenderer(${form.id})`
  return CreatureSvgRenderer
}
