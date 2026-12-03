import { useEffect, useMemo, useRef, useState } from 'react'
import { useReducedMotionPreference } from './hooks/useReducedMotionPreference.js'
import BattleArena from './features/arena/BattleArena.jsx'
import ResetControl from './features/arena/ResetControl.jsx'
import BattleHud from './features/arena/BattleHud.jsx'
import ArenaLayout from './features/arena/ArenaLayout.jsx'
import ProvenanceLine from './features/arena/ProvenanceLine.jsx'
import AirQualityPanel from './features/air-quality/AirQualityPanel.jsx'
import DemoBanner from './features/air-quality/DemoBanner.jsx'
import { buildAirQualityView } from './features/air-quality/airQualityView.js'
import LocationSearch from './features/location/LocationSearch.jsx'
import UseMyLocationButton from './features/location/UseMyLocationButton.jsx'
import { candidateLabel } from './features/location/searchValidation.js'
import AbilityTray from './features/arsenal/AbilityTray.jsx'
import { INTERVENTIONS } from './data/interventions.js'
import { ILLUSTRATIVE_DISCLAIMER } from './data/disclaimers.js'
import { useAirQuality } from './hooks/useAirQuality.js'
import AiPanel from './features/ai-panel/AiPanel.jsx'
import { useExplanations } from './hooks/useExplanations.js'
import { useArena } from './hooks/useArena.js'
import { buildSimulationInput, useDeployment } from './hooks/useDeployment.js'
import { useCreatureAnimation } from './hooks/useCreatureAnimation.js'
import { useResponseEffect } from './hooks/useResponseEffect.js'
import { useSelectedLocation } from './hooks/useSelectedLocation.js'
import { buildBattleAnnouncement } from './features/arena/buildBattleAnnouncement.js'
import { CREATURE_FORMS, FORM_TRANSFORMATION_THRESHOLDS, MIN_FORM_NUMBER } from './data/creatureForms.js'
import { hurtTierFor } from './visuals/creatureStateMachine.js'
import { getTargetFormNumber } from './visuals/creatureProgression.js'
import { PROVIDER_CHAIN } from './providers/registry.js'
import { runSimulation } from './simulation/runSimulation.js'
import { composeVisualState } from './visuals/composeVisualState.js'

const formNameOf = (formNumber) => CREATURE_FORMS.find((f) => f.formNumber === formNumber)?.name

// Mirrors the useDeployment reducer's accept rules so a Deploy is reported to the creature once and
// only when the reducer accepts it. Ignored Deploys (not selected, intensity 0, same intensity,
// battle over) report nothing.
function isDeployAccepted(deployed, id, staged, battleOver) {
  if (battleOver || staged.active !== true) return false
  if (!Number.isFinite(staged.intensity) || staged.intensity <= 0) return false
  return deployed[id]?.intensity !== staged.intensity
}

/**
 * @param {{airQualityOptions?:{resolve?:Function, deps?:object}, searchLocations?:Function,
 *          geolocation?:object, storage?:object}} props all optional, injectable for tests
 */
export default function App({ airQualityOptions, searchLocations, geolocation, storage, aiOptions } = {}) {
  const { selections, toggle, setIntensity, reset } = useArena()
  const { location, selectLocation, selectDeviceLocation } = useSelectedLocation({ storage })
  // The real reading drives the arena. No location yet means a neutral Frankâ€¦ and city.
  const { state: airQualityState, retry, threat: initialThreat } = useAirQuality(location, airQualityOptions)
  const chain = airQualityOptions?.deps?.chain ?? PROVIDER_CHAIN
  const airQualityView = useMemo(
    () => buildAirQualityView({ state: airQualityState, location, stationSourceConfigured: Boolean(chain.primary) }),
    [airQualityState, location, chain.primary],
  )

  // Staged_Selection is in `selections`. Deployed_Interventions are what the simulation reads.
  const { deployed, battleOver, deploy, withdraw, resetDeployment } = useDeployment()

  // Creature animation. The start form comes only from the reading's category. Everything after
  // that is driven by the fictional result passed to deployResolved.
  const reduceMotion = useReducedMotionPreference()
  const startFormIndex = initialThreat.startFormIndex ?? null
  const creature = useCreatureAnimation(startFormIndex, MIN_FORM_NUMBER, reduceMotion)
  const { rebase, deployResolved } = creature
  // One-shot Intervention_Response_Effect. Played only by an accepted Deploy that raises the contribution.
  const responseEffect = useResponseEffect(reduceMotion)
  // Increases on Reset and every location change (the handlers that rebase), so the creature re-emerges.
  const [sceneEpoch, setSceneEpoch] = useState(0)
  const [announcement, setAnnouncement] = useState('')
  const announce = (event) => setAnnouncement(buildBattleAnnouncement(event))

  // Reset and a new location clear both the staged selection and the deployment (20.12, 31.10).
  // Neither issues a data or AI request. The creature rebases at once to the start form.
  const resetArena = () => {
    reset()
    resetDeployment()
    explanations.resetExplanations() // aborts pending strategy/mission requests, clears both texts (12.3)
    responseEffect.clear()
    rebase(startFormIndex)
    setSceneEpoch((n) => n + 1)
    announce({ kind: 'reset', formName: formNameOf(startFormIndex) })
  }
  const handleCandidateSelected = (candidate) => {
    selectLocation({ label: candidateLabel(candidate), lat: candidate.lat, lon: candidate.lon, countryCode: candidate.countryCode })
    resetArena()
  }
  const handleDeviceLocated = (coords) => {
    selectDeviceLocation(coords)
    resetArena()
  }

  // Simulation input comes from the deployed set only, so staged changes never reach it.
  const simulation = useMemo(() => runSimulation(buildSimulationInput(deployed)), [deployed])
  // Plain presentation shape for the results components: deployed entries as active selections.
  const deployedSelections = useMemo(() => {
    const out = {}
    for (const { id } of INTERVENTIONS) {
      out[id] = deployed[id] ? { active: true, intensity: deployed[id].intensity } : { active: false, intensity: 0 }
    }
    return out
  }, [deployed])
  // Explanations and mission. Inputs are the air-quality view (conditions) and the deployed result and set
  // (strategy, mission). The staged selection is deliberately not passed.
  const explanations = useExplanations({
    view: airQualityView,
    location,
    simulation,
    deployed,
    fetchImpl: aiOptions?.fetchImpl,
    enabled: aiOptions?.enabled,
    budgetLimit: aiOptions?.budgetLimit,
    timeoutMs: aiOptions?.timeoutMs,
  })
  const stagedDiffersFromDeployed = INTERVENTIONS.some(({ id }) => {
    const staged = selections[id]
    const stagedIntensity = staged.active && staged.intensity > 0 ? staged.intensity : null
    return stagedIntensity !== (deployed[id]?.intensity ?? null)
  })

  // Creature progression values. Derived from the start form and the deployed result only,
  // never from AQI or pollutant values.
  const targetFormFor = (improvementPercentage) =>
    startFormIndex === null
      ? null
      : getTargetFormNumber(startFormIndex, improvementPercentage, FORM_TRANSFORMATION_THRESHOLDS, MIN_FORM_NUMBER)
  const targetFormNumber = targetFormFor(simulation.improvementPercentage)
  const defeated = battleOver

  // A new reading for the same location (for example a retry) changes the start form without a Deploy.
  // Rebase to the target form for the current improvement, with no Transformation (30.11), and
  // announce the new starting form. Reset and location handlers have already rebased directly.
  const lastStartFormRef = useRef(startFormIndex)
  useEffect(() => {
    if (lastStartFormRef.current === startFormIndex) return
    lastStartFormRef.current = startFormIndex
    const nextForm = targetFormFor(simulation.improvementPercentage)
    rebase(nextForm)
    if (nextForm !== null) announce({ kind: 'rebase', formName: formNameOf(nextForm) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startFormIndex])

  const handleToggle = (id) => {
    if (!battleOver) toggle(id)
  }
  const handleIntensityChange = (id, value) => {
    if (!battleOver) setIntensity(id, value)
  }
  const handleDeploy = (id) => {
    const staged = selections[id]
    // Pure lookahead on the deployed set that WOULD result. Changes no state.
    const lookahead = runSimulation(buildSimulationInput({ ...deployed, [id]: { intensity: staged.intensity } }))
    const lookaheadDefeated = lookahead.severityLevel === 'Minimal'
    deploy(id, staged.intensity, { selected: staged.active, defeated: lookaheadDefeated })
    if (!isDeployAccepted(deployed, id, staged, battleOver)) return

    // One call per accepted Deploy. Decrease runs from the previous deployed result to the new one.
    const scoreDecrease = simulation.simulatedBurdenScore - lookahead.simulatedBurdenScore
    const targetForm = targetFormFor(lookahead.improvementPercentage)
    deployResolved(targetForm, scoreDecrease, lookaheadDefeated)

    // Response effect: plain contribution numbers for this intervention, before and after this Deploy,
    // read from the two already computed results. The hook plays the effect only if it rose.
    const contributionOf = (result) => result.contributions.find((c) => c.id === id)?.contribution ?? 0
    responseEffect.trigger(id, contributionOf(simulation), contributionOf(lookahead))

    // One combined announcement. A dormant creature has no form, so only the Deploy is described.
    const creatureActive = creature.animationState !== 'dormant'
    const currentForm = creature.pendingFormNumber ?? creature.formNumber
    const hurt = creatureActive && hurtTierFor(scoreDecrease) !== 'none'
    const transformed = creatureActive && !lookaheadDefeated && targetForm !== null && targetForm < currentForm
    announce({
      kind: 'deploy',
      interventionName: INTERVENTIONS.find((i) => i.id === id)?.name,
      intensity: staged.intensity,
      formName: creatureActive ? formNameOf(currentForm) : undefined,
      toFormName: transformed ? formNameOf(targetForm) : undefined,
      hurt,
      defeated: creatureActive && lookaheadDefeated,
    })
  }
  const handleWithdraw = (id) => {
    if (battleOver || !Object.prototype.hasOwnProperty.call(deployed, id)) return
    withdraw(id)
    announce({ kind: 'withdraw', interventionName: INTERVENTIONS.find((i) => i.id === id)?.name })
  }
  const activeElementIds = simulation.contributions.filter((c) => c.contribution > 0).map((c) => c.id)
  const visualState = useMemo(
    () =>
      composeVisualState(initialThreat.initialThreatLevel, simulation.improvementPercentage, {
        activeElementIds,
      }),
    // activeElementIds is derived from simulation, so key on the joined ids.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [initialThreat, simulation.improvementPercentage, activeElementIds.join(',')],
  )

  return (
    <ArenaLayout
      search={
        <div className="grid gap-3 rounded-lg bg-slate-900 p-3 sm:grid-cols-[1fr_auto]">
          <LocationSearch onSelect={handleCandidateSelected} search={searchLocations} />
          <UseMyLocationButton onLocated={handleDeviceLocated} geolocation={geolocation} />
        </div>
      }
      locationNote={
        location && (
          <p data-testid="selected-location" className="mt-2 text-sm text-slate-200">
            Selected location: {location.label}
          </p>
        )
      }
      provenance={<ProvenanceLine view={airQualityView} />}
      status={airQualityView.userState === 'demo' ? <DemoBanner reason={airQualityView.reasonText} onRetry={retry} /> : null}
      stage={
        <div
          data-testid="battle-state"
          data-target-form={targetFormNumber ?? ''}
          data-defeated={defeated ? 'true' : 'false'}
          data-creature-state={creature.animationState}
          data-creature-form={creature.displayFormNumber ?? ''}
          data-creature-committed-form={creature.formNumber}
          data-creature-pending-form={creature.pendingFormNumber ?? ''}
        >
          <BattleArena
            visualState={visualState}
            severityLevel={simulation.severityLevel}
            creature={creature}
            initialThreat={initialThreat}
            responseEffect={responseEffect.effect}
            sceneEpoch={sceneEpoch}
            hud={
              <BattleHud
                simulation={simulation}
                selections={deployedSelections}
                interventions={INTERVENTIONS}
                powerLevel={visualState.frankPowerLevel}
                displayFormNumber={creature.displayFormNumber ?? null}
                defeated={defeated}
              />
            }
          />
          <p
            data-testid="battle-caption"
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="mt-2 min-h-[1.5rem] text-center text-sm text-slate-100"
          >
            {announcement}
          </p>
        </div>
      }
      tray={
        <AbilityTray
          interventions={INTERVENTIONS}
          selections={selections}
          deployed={deployed}
          battleOver={battleOver}
          stagedDiffersFromDeployed={stagedDiffersFromDeployed}
          onToggle={handleToggle}
          onIntensityChange={handleIntensityChange}
          onDeploy={handleDeploy}
          onWithdraw={handleWithdraw}
        />
      }
      results={
        <div className="flex flex-wrap items-center gap-3">
          <p data-testid="illustrative-disclaimer" className="min-w-0 flex-1 text-sm text-slate-200">
            {ILLUSTRATIVE_DISCLAIMER}
          </p>
          <ResetControl onReset={resetArena} />
        </div>
      }
      reading={<AirQualityPanel view={airQualityView} onRetry={retry} />}
      ai={<AiPanel ai={explanations} view={airQualityView} />}
    />
  )
}
