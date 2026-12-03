import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CREATURE_FORMS } from '../../data/creatureForms.js'
import { REDUCED_MOTION_TRANSITION_MS, STATE_TRANSITION_MS } from '../../visuals/constants.js'
import {
  buildCreatureTextAlternative,
  buildDormantCaption,
  buildDormantTextAlternative,
} from './buildBattleAnnouncement.js'
import CreatureMotionLayer from './CreatureMotionLayer.jsx'
import CreatureEmergenceFog from './CreatureEmergenceFog.jsx'
import CreatureRoamLayer from './CreatureRoamLayer.jsx'
import SceneSmokePuff from './SceneSmokePuff.jsx'
import TransformBurst from './TransformBurst.jsx'
import { clampAuraSmoke } from '../../visuals/livingScene.js'
import {
  BURST_PUFF_COUNT,
  BURST_RING_COUNT,
  DEPLOY_PUFF_ELEMENT_COUNT,
  RETREAT_DELAY_MS,
  RETREAT_MS,
  RETREAT_PUFF_COUNT,
  RETREAT_REDUCED_OPACITY,
  RETREAT_SCALE_END,
  RETREAT_SINK_FRACTION,
} from '../../visuals/livingSceneConstants.js'
import { amplitudeFactorFromAura, buildEmergenceTarget, getTransformTimings } from './creatureMotionVariants.js'
import { DORMANT_RENDERER_ID, getCreatureRenderer } from './creatureRenderers/registry.js'

export const DORMANT_CREATURE = {
  animationState: 'dormant',
  formNumber: 1,
  pendingFormNumber: null,
  hurtTier: 'none',
  phaseToken: 0,
  displayFormNumber: null,
}

const RETREAT_REST = { opacity: 1, y: '0%', scale: 1 }
const DATA_TYPE_BORDER = { solid: 'border-solid', dashed: 'border-dashed', dotted: 'border-dotted' }

/**
 * Draws the creature for the Arena stage. It receives the composed visual state and the creature animation
 * state as props, resolves the renderer through the registry, and shows the labels and text alternative.
 * It reads no provider, simulation or AI code and holds no timers (useCreatureAnimation owns them).
 *
 * @param {{creature?:object, aura:object, power:number, effectiveThreat:number, forms?:Array,
 *   reduceMotion?:boolean, transitionSec?:number, dataTypeBadge?:{label:string,icon?:string,borderStyle?:string}|null,
 *   defeated?:boolean, victoryMessage?:string, sceneEpoch?:number, responseEffectActive?:boolean,
 *   stageSize?:{width:number,height:number}}} props
 * sceneEpoch increases on Reset and on every location change. It is part of the layer key, so the
 * creature re-emerges even when the form stays the same.
 * creature: { animationState, formNumber, pendingFormNumber, hurtTier, phaseToken, displayFormNumber }
 * where displayFormNumber is the form to draw (the pending target during defeat, null when dormant).
 */
export default function CreatureView({
  creature = DORMANT_CREATURE,
  aura,
  power,
  effectiveThreat,
  forms = CREATURE_FORMS,
  reduceMotion = false,
  transitionSec = STATE_TRANSITION_MS / 1000,
  dataTypeBadge = null,
  defeated = false,
  victoryMessage = '',
  sceneEpoch = 0,
  responseEffectActive = false,
  reactionId = 0,
  stageSize,
}) {
  const { animationState, formNumber, pendingFormNumber, hurtTier = 'none', phaseToken = 0, displayFormNumber } = creature
  const formOf = (n) => forms.find((f) => f.formNumber === n) ?? null
  const isDormant = animationState === 'dormant' || displayFormNumber == null
  const displayForm = isDormant ? null : formOf(displayFormNumber)
  const targetForm = animationState === 'transformation' && pendingFormNumber != null ? formOf(pendingFormNumber) : null
  const currentForm = formOf(formNumber)
  const transforming = !isDormant && targetForm !== null && currentForm !== null && targetForm.id !== currentForm.id

  // Layers: one steady layer, or during a Transformation only the current (leaving) and target (entering) layers.
  // Form layer keys carry the sceneEpoch, so the leaving layer keeps the previous steady key and the entering
  // layer becomes the next steady layer without a remount (no Emergence replay after a Transformation).
  const keyOf = (form) => `${form.id}:${sceneEpoch}`
  const layers = transforming
    ? [
        { key: keyOf(currentForm), formId: currentForm.id, formNumber: currentForm.formNumber, role: 'out', targetFormId: targetForm.id },
        { key: keyOf(targetForm), formId: targetForm.id, formNumber: targetForm.formNumber, role: 'in', targetFormId: null },
      ]
    : [
        displayForm
          ? { key: keyOf(displayForm), formId: displayForm.id, formNumber: displayForm.formNumber, role: 'steady', targetFormId: null }
          : { key: DORMANT_RENDERER_ID, formId: null, formNumber: null, role: 'steady', targetFormId: null },
      ]

  // Emergence (design: "Creature emergence"). Mount-derived, no timer. emergedKey is the form layer key whose
  // Emergence has finished or was cut. A form already present on the first render is treated as emerged,
  // matching AnimatePresence initial={false} (no entrance animation on the first render).
  const steadyKey = !transforming && displayForm ? layers[0].key : null
  const [emergedKey, setEmergedKey] = useState(steadyKey)
  // A direct swap of one steady layer for another (for example a retry A to B and back to A) is a new mount,
  // so a key emerged earlier may emerge again. A Transformation passes through no steady key, so it is unaffected.
  const [prevSteadyKey, setPrevSteadyKey] = useState(steadyKey)
  if (steadyKey !== prevSteadyKey) {
    setPrevSteadyKey(steadyKey)
    if (prevSteadyKey !== null && steadyKey !== null && emergedKey === steadyKey) setEmergedKey(null)
  }
  const emerging = steadyKey !== null && animationState === 'idle' && !reduceMotion && emergedKey !== steadyKey
  const steadyKeyRef = useRef(steadyKey)
  const wasEmergingRef = useRef(false)
  const settledKeyRef = useRef(null) // the key whose Emergence ended; it stays on the zero-duration settle
  const cut = (wasEmergingRef.current && !emerging) || (steadyKey !== null && settledKeyRef.current === steadyKey)
  // Marked as emerged without playing: the entering Transformation layer, or the steady layer as soon as the
  // state leaves idle (a cut never replays) or motion is reduced (no Emergence at all).
  const markKey = transforming ? layers[1].key : steadyKey !== null && (animationState !== 'idle' || reduceMotion) ? steadyKey : null
  useEffect(() => {
    steadyKeyRef.current = steadyKey
    if (wasEmergingRef.current && !emerging) settledKeyRef.current = steadyKey
    wasEmergingRef.current = emerging
    if (markKey !== null && emergedKey !== markKey) setEmergedKey(markKey)
  })
  // Only the current steady layer may complete its Emergence (an exiting layer's callback is ignored).
  const completeEmergence = (key) => {
    if (key === steadyKeyRef.current) setEmergedKey(key)
  }

  // Deploy puff (design: "Deploy reaction"). One puff keyed by reactionId. It is dismissed when it completes,
  // and at once on transformation or defeat (a dismissed id never replays). No timer.
  const [dismissedPuffId, setDismissedPuffId] = useState(0)
  const puffCutState = animationState === 'transformation' || animationState === 'defeat'
  if (reactionId === 0 && dismissedPuffId !== 0) setDismissedPuffId(0)
  if (puffCutState && reactionId > 0 && dismissedPuffId !== reactionId) setDismissedPuffId(reactionId)
  const puffActive = reactionId > 0 && dismissedPuffId !== reactionId && !puffCutState && !isDormant && !reduceMotion
  // Transformation burst: one per transformation phase (keyed by phaseToken), none under reduced motion. It
  // unmounts as soon as the state leaves transformation (phase end or interruption). No timer.
  const burstActive = transforming && !reduceMotion
  const timings = getTransformTimings(hurtTier, reduceMotion)
  // Victory retreat (design: "Victory clearing"): derived from the defeat state alone, so it clears when the state
  // leaves defeat (Reset, location change). No timer: the Framer `delay` carries the defeat duration.
  const retreating = animationState === 'defeat' && !isDormant && !transforming
  const retreatPuffActive = retreating && !reduceMotion
  const retreat = reduceMotion
    ? {
        animate: { opacity: RETREAT_REDUCED_OPACITY, y: '0%', scale: 1 },
        transition: { duration: REDUCED_MOTION_TRANSITION_MS / 1000 },
      }
    : {
        animate: { opacity: 0, y: `${RETREAT_SINK_FRACTION * 100}%`, scale: RETREAT_SCALE_END },
        transition: { duration: RETREAT_MS / 1000, delay: RETREAT_DELAY_MS / 1000, ease: 'easeInOut' },
      }
  const transientSmoke = burstActive
    ? BURST_RING_COUNT + BURST_PUFF_COUNT
    : puffActive
      ? DEPLOY_PUFF_ELEMENT_COUNT
      : retreatPuffActive
        ? RETREAT_PUFF_COUNT
        : 0
  // Two layers are drawn during a Transformation, so the aura budget is shared between them and the total
  // creature smoke (both auras plus the burst) stays within CREATURE_SMOKE_MAX (Requirement 45.7).
  const rendererAura = aura
    ? { ...aura, smokeCount: Math.floor(clampAuraSmoke(aura.smokeCount, transientSmoke) / layers.length) }
    : aura

  const fadeSec = reduceMotion ? REDUCED_MOTION_TRANSITION_MS / 1000 : transitionSec
  const amplitudeFactor = amplitudeFactorFromAura(aura?.idleAmplitude)
  const showDormant = displayForm === null
  const textAlternative = showDormant
    ? buildDormantTextAlternative({ power })
    : buildCreatureTextAlternative({
        formName: displayForm.name,
        formNumber: displayForm.formNumber,
        totalForms: forms.length,
        power,
        state: animationState === 'defeat' ? 'defeated' : 'idle',
      })

  return (
    <div
      data-testid="creature-view"
      data-form-number={displayForm ? displayForm.formNumber : ''}
      data-form-id={displayForm ? displayForm.id : ''}
      data-animation-state={animationState}
      data-hurt-tier={hurtTier}
      data-transforming={transforming ? 'true' : 'false'}
      data-retreating={retreating ? 'true' : 'false'}
      data-menace={(effectiveThreat / 100).toFixed(2)}
      data-reduce-motion={reduceMotion ? 'true' : 'false'}
      className="pointer-events-none absolute inset-0 z-10"
    >
      {/* Art box: the full stage height, square, centred and standing on the ground line of the city.
          Each renderer already applies its own relativeSize inside its viewBox, so it is not scaled again here. */}
      {/* Below sm the label stack sits under the art (reserved strip) so it never covers the creature. */}
      <div className="absolute inset-0 flex items-end justify-center pb-[5.5rem] min-[380px]:pb-16 sm:pb-0" aria-hidden="true">
        <div className="relative aspect-square h-full max-w-full">
          <CreatureRoamLayer
            formId={displayForm ? displayForm.id : null}
            animationState={animationState}
            responseEffectActive={responseEffectActive}
            emerging={emerging}
            victory={defeated}
            reduceMotion={reduceMotion}
            stageSize={stageSize}
          >
          <AnimatePresence initial={false}>
            {layers.map((layer) => {
              const Renderer = getCreatureRenderer(layer.formId)
              const isSteadyForm = layer.key === steadyKey
              const layerEmerging = isSteadyForm && emerging
              // Steady form layer: Emergence keyframes through `animate` (not `initial`), a zero-duration cut
              // when it ends early, otherwise the existing fade. Other layers keep their existing fade.
              // Transformation: the leaving layer dissolves into the smoke during the first TRANSFORM_LEAVE_FRACTION,
              // the entering layer starts invisible and emerges from the smoke at that point (Framer delay).
              const enterRise = reduceMotion ? {} : { y: '6%' }
              const target = isSteadyForm
                ? buildEmergenceTarget({ emerging: layerEmerging, cut, reduceMotion, fadeSec })
                : layer.role === 'out'
                  ? { animate: { opacity: 0 }, transition: { duration: timings.outMs / 1000, ease: 'linear' } }
                  : layer.role === 'in'
                    ? {
                        animate: { opacity: 1, y: '0%' },
                        transition: { duration: timings.inMs / 1000, delay: timings.inDelayMs / 1000, ease: 'easeOut' },
                      }
                    : { animate: { opacity: 1 }, transition: { duration: fadeSec } }
              return (
                <motion.div
                  key={layer.key}
                  data-testid="creature-layer"
                  data-layer-role={layer.role}
                  data-layer-key={layer.key}
                  data-emerging={layerEmerging ? 'true' : 'false'}
                  className="absolute inset-0"
                  initial={layer.role === 'in' ? { opacity: 0, ...enterRise } : { opacity: 0 }}
                  animate={target.animate}
                  exit={{ opacity: 0, transition: { duration: layer.role === 'out' ? 0 : fadeSec } }}
                  transition={target.transition}
                  onAnimationComplete={isSteadyForm ? () => completeEmergence(layer.key) : undefined}
                >
                  <motion.div
                    data-testid="creature-retreat"
                    data-retreating={retreating && isSteadyForm ? 'true' : 'false'}
                    className="absolute inset-0"
                    style={{ transformOrigin: '50% 100%' }}
                    initial={false}
                    animate={isSteadyForm && retreating ? retreat.animate : RETREAT_REST}
                    transition={isSteadyForm && retreating ? retreat.transition : { duration: fadeSec }}
                  >
                  <CreatureMotionLayer
                    key={reduceMotion ? 'reduced' : 'full'}
                    formId={layer.formId}
                    role={layer.role}
                    animationState={animationState}
                    hurtTier={hurtTier}
                    reduceMotion={reduceMotion}
                    amplitudeFactor={amplitudeFactor}
                    emerging={layerEmerging}
                  >
                    <div data-testid={`creature-renderer-${layer.formNumber ?? DORMANT_RENDERER_ID}`} className="h-full w-full">
                      <Renderer
                        formId={layer.formId}
                        targetFormId={layer.targetFormId}
                        animationState={animationState}
                        hurtTier={hurtTier}
                        aura={rendererAura}
                        transitionSec={transitionSec}
                        reduceMotion={reduceMotion}
                        phaseToken={phaseToken}
                      />
                    </div>
                  </CreatureMotionLayer>
                  </motion.div>
                </motion.div>
              )
            })}
          </AnimatePresence>
          {emerging && <CreatureEmergenceFog />}
          {burstActive && <TransformBurst key={phaseToken} durationMs={timings.totalMs} />}
          {retreatPuffActive && <SceneSmokePuff key={phaseToken} kind="retreat" />}
          {puffActive && (
            <SceneSmokePuff key={reactionId} kind="deploy" hurtTier={hurtTier} onComplete={() => setDismissedPuffId(reactionId)} />
          )}
          </CreatureRoamLayer>
        </div>
      </div>

      {defeated && victoryMessage && (
        <p
          data-testid="victory-message"
          className="absolute inset-x-2 top-10 mx-auto max-w-xl rounded bg-slate-950/90 px-3 py-2 text-center text-sm font-bold text-emerald-200"
        >
          {victoryMessage}
        </p>
      )}

      <div data-testid="creature-labels" className="absolute bottom-2 left-2 z-20 flex max-w-[75%] flex-col items-start gap-1 text-xs">
        <div className="flex flex-wrap items-center gap-1">
          {displayForm && (
            <p data-testid="creature-form-label" className="rounded bg-slate-950/85 px-2 py-1 font-semibold text-white">
              {displayForm.name} · Form {displayForm.formNumber} of {forms.length}
            </p>
          )}
          {dataTypeBadge && (
            <span
              data-testid="creature-data-type-label"
              className={`rounded border-2 bg-slate-950/90 px-2 py-1 font-semibold text-amber-200 ${DATA_TYPE_BORDER[dataTypeBadge.borderStyle] ?? 'border-solid'} border-amber-300`}
            >
              {dataTypeBadge.icon ? <span aria-hidden="true">{dataTypeBadge.icon} </span> : null}
              {dataTypeBadge.label}
            </span>
          )}
        </div>
        {showDormant && (
          <p data-testid="dormant-caption" className="rounded bg-slate-950/85 px-2 py-1 text-slate-100">
            {buildDormantCaption()}
          </p>
        )}
      </div>

      {/* Creature_Text_Alternative as plain text. The SVG art stays aria-hidden. Not a live region: the
          polite caption in App is the only Battle_Live_Region. */}
      <p data-testid="creature-text-alternative" className="sr-only">
        {textAlternative}
      </p>
    </div>
  )
}
