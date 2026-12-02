import { AnimatePresence, motion } from 'framer-motion'
import { CREATURE_FORMS } from '../../data/creatureForms.js'
import { REDUCED_MOTION_TRANSITION_MS, STATE_TRANSITION_MS } from '../../visuals/constants.js'
import {
  buildCreatureTextAlternative,
  buildDormantCaption,
  buildDormantTextAlternative,
} from './buildBattleAnnouncement.js'
import CreatureMotionLayer from './CreatureMotionLayer.jsx'
import { amplitudeFactorFromAura } from './creatureMotionVariants.js'
import { DORMANT_RENDERER_ID, getCreatureRenderer } from './creatureRenderers/registry.js'

export const DORMANT_CREATURE = {
  animationState: 'dormant',
  formNumber: 1,
  pendingFormNumber: null,
  hurtTier: 'none',
  phaseToken: 0,
  displayFormNumber: null,
}

const DATA_TYPE_BORDER = { solid: 'border-solid', dashed: 'border-dashed', dotted: 'border-dotted' }

/**
 * Draws the creature for the Arena stage. It receives the composed visual state and the creature animation
 * state as props, resolves the renderer through the registry, and shows the labels and text alternative.
 * It reads no provider, simulation or AI code and holds no timers (useCreatureAnimation owns them).
 *
 * @param {{creature?:object, aura:object, power:number, effectiveThreat:number, forms?:Array,
 *   reduceMotion?:boolean, transitionSec?:number, dataTypeBadge?:{label:string,icon?:string,borderStyle?:string}|null,
 *   defeated?:boolean, victoryMessage?:string}} props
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
}) {
  const { animationState, formNumber, pendingFormNumber, hurtTier = 'none', phaseToken = 0, displayFormNumber } = creature
  const formOf = (n) => forms.find((f) => f.formNumber === n) ?? null
  const isDormant = animationState === 'dormant' || displayFormNumber == null
  const displayForm = isDormant ? null : formOf(displayFormNumber)
  const targetForm = animationState === 'transformation' && pendingFormNumber != null ? formOf(pendingFormNumber) : null
  const currentForm = formOf(formNumber)
  const transforming = !isDormant && targetForm !== null && currentForm !== null && targetForm.id !== currentForm.id

  // Layers: one steady layer, or during a Transformation only the current (leaving) and target (entering) layers.
  const layers = transforming
    ? [
        { key: currentForm.id, formId: currentForm.id, formNumber: currentForm.formNumber, role: 'out', targetFormId: targetForm.id },
        { key: targetForm.id, formId: targetForm.id, formNumber: targetForm.formNumber, role: 'in', targetFormId: null },
      ]
    : [
        displayForm
          ? { key: displayForm.id, formId: displayForm.id, formNumber: displayForm.formNumber, role: 'steady', targetFormId: null }
          : { key: DORMANT_RENDERER_ID, formId: null, formNumber: null, role: 'steady', targetFormId: null },
      ]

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
      data-menace={(effectiveThreat / 100).toFixed(2)}
      data-reduce-motion={reduceMotion ? 'true' : 'false'}
      className="pointer-events-none absolute inset-0 z-10"
    >
      {/* Art box: the full stage height, square, centred and standing on the ground line of the city.
          Each renderer already applies its own relativeSize inside its viewBox, so it is not scaled again here. */}
      {/* Below sm the label stack sits under the art (reserved strip) so it never covers the creature. */}
      <div className="absolute inset-0 flex items-end justify-center pb-[5.5rem] min-[380px]:pb-16 sm:pb-0" aria-hidden="true">
        <div className="relative aspect-square h-full max-w-full">
          <AnimatePresence initial={false}>
            {layers.map((layer) => {
              const Renderer = getCreatureRenderer(layer.formId)
              return (
                <motion.div
                  key={layer.key}
                  data-testid="creature-layer"
                  data-layer-role={layer.role}
                  className="absolute inset-0"
                  initial={{ opacity: layer.role === 'in' ? 1 : 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: layer.role === 'out' ? 0 : fadeSec } }}
                  transition={{ duration: fadeSec }}
                >
                  <CreatureMotionLayer
                    key={reduceMotion ? 'reduced' : 'full'}
                    formId={layer.formId}
                    role={layer.role}
                    animationState={animationState}
                    hurtTier={hurtTier}
                    reduceMotion={reduceMotion}
                    amplitudeFactor={amplitudeFactor}
                  >
                    <div data-testid={`creature-renderer-${layer.formNumber ?? DORMANT_RENDERER_ID}`} className="h-full w-full">
                      <Renderer
                        formId={layer.formId}
                        targetFormId={layer.targetFormId}
                        animationState={animationState}
                        hurtTier={hurtTier}
                        aura={aura}
                        transitionSec={transitionSec}
                        reduceMotion={reduceMotion}
                        phaseToken={phaseToken}
                      />
                    </div>
                  </CreatureMotionLayer>
                </motion.div>
              )
            })}
          </AnimatePresence>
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
