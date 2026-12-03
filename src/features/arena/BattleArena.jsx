import { useReducedMotionPreference } from '../../hooks/useReducedMotionPreference.js'
import { useDeployReaction } from '../../hooks/useDeployReaction.js'
import CityScene from './CityScene.jsx'
import CreatureView from './CreatureView.jsx'
import { DATA_TYPES } from '../air-quality/airQualityView.js'
import { REDUCED_MOTION_TRANSITION_MS, STATE_TRANSITION_MS } from '../../visuals/constants.js'

export const VICTORY_MESSAGE =
  'Victory in the fictional simulation. Frank… is weakened only in this illustrative game, and real air quality is unchanged.'
export const CALM_MESSAGE =
  'The reading is in the best air-quality category, so Frank… and the city start calm. The simulation stays fictional.'

// Only these data types get a label next to the creature form (Requirement 29.6).
const LABELLED_DATA_TYPES = ['modelled', 'demo']

/**
 * @param {{visualState:object, severityLevel:string, creature?:object,
 *          initialThreat:{dataType:string|null, isBestCategory:boolean}}} props
 * visualState, creature and initialThreat are composed by the caller and passed in as plain data.
 * creature is the useCreatureAnimation result (animationState, formNumber, pendingFormNumber, hurtTier,
 * phaseToken, displayFormNumber). Without it the creature is dormant.
 * responseEffect is the running `{ id, token }` from useResponseEffect, or null.
 * hud is an optional node (the BattleHud) shown in a strip directly under the stage, so it never covers the creature.
 */
export default function BattleArena({ visualState, severityLevel, creature, initialThreat, responseEffect = null, hud = null, sceneEpoch = 0 }) {
  const reduceMotion = useReducedMotionPreference()
  const transitionSec = (reduceMotion ? REDUCED_MOTION_TRANSITION_MS : STATE_TRANSITION_MS) / 1000
  // Lightning is held back while a hurt, transformation or defeat phase or a response effect is running.
  const battleBusy = responseEffect !== null || !['idle', 'dormant', undefined].includes(creature?.animationState)
  const { reactionId } = useDeployReaction(creature)
  const dataTypeBadge = LABELLED_DATA_TYPES.includes(initialThreat.dataType) ? DATA_TYPES[initialThreat.dataType] : null

  return (
    <section aria-labelledby="arena-heading" className="rounded-lg bg-slate-900 p-4">
      <h2 id="arena-heading" className="mb-2 text-xl font-bold text-white">
        Battle Arena
      </h2>
      <div
        data-testid="arena-stage"
        className="relative flex min-h-[max(40vh,22rem)] items-end justify-center overflow-hidden rounded-lg border-2 border-slate-400 sm:min-h-[28rem]"
      >
        <CityScene
          city={visualState.city}
          transitionSec={transitionSec}
          animateLoops={!reduceMotion}
          responseEffect={responseEffect}
          lightningSuppressed={battleBusy}
          reactionId={reactionId}
          sceneVictory={creature?.animationState === 'defeat'}
        />
        <CreatureView
          creature={creature}
          aura={visualState.frank}
          power={visualState.frankPowerLevel}
          effectiveThreat={visualState.effectiveThreat}
          reduceMotion={reduceMotion}
          transitionSec={transitionSec}
          dataTypeBadge={dataTypeBadge}
          defeated={severityLevel === 'Minimal'}
          victoryMessage={VICTORY_MESSAGE}
          sceneEpoch={sceneEpoch}
          responseEffectActive={responseEffect !== null}
          reactionId={reactionId}
        />
      </div>
      {hud}
      {initialThreat.isBestCategory && (
        <p data-testid="calm-message" className="mt-2 text-center text-sm text-emerald-200">
          {CALM_MESSAGE}
        </p>
      )}
      <p className="mt-2 text-center text-sm text-slate-200">
        Frank… is fictional. His simulated power is not an air-quality value.
      </p>
    </section>
  )
}
