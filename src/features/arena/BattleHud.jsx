import { useId, useState } from 'react'
import { CREATURE_FORMS } from '../../data/creatureForms.js'
import AnimatedNumber from '../results/AnimatedNumber.jsx'
import ResultsDashboard from '../results/ResultsDashboard.jsx'
import { CHART_UNIT_LABEL } from '../results/ContributionChart.jsx'
import PowerMeter from './PowerMeter.jsx'

export const HUD_BURDEN_HEADING = 'Simulated burden'
export const HUD_UNIT = 'score points'
export const HUD_ILLUSTRATIVE_LABEL = 'illustrative'
export const HUD_SIMULATED_TAG = 'Simulated'
export const HUD_NOTE = 'Simulated burden does not measure or change real air quality.'
export const HUD_EXPANDER_LABEL = 'Results details'
export const HUD_DEFEATED_TEXT = 'Frank… is defeated in the fictional simulation.'
export const HUD_DORMANT_FORM_TEXT = 'No form yet. Pick a location to wake Frank….'
// Name of the HUD region. It is the results summary of the arena (details live in the expander).
export const HUD_REGION_LABEL = 'Results (Simulated)'

/** Text for the trigger's aria-describedby: the chart's text alternative, available while collapsed. */
export function buildContributionSummary(interventions, contributions) {
  const byId = new Map(contributions.map((c) => [c.id, c.contribution]))
  const parts = interventions.map(({ id, name }) => `${name} ${(byId.get(id) ?? 0).toFixed(1)}`)
  return `Simulated contribution by intervention in ${CHART_UNIT_LABEL}: ${parts.join(', ')}.`
}

/**
 * Compact simulated HUD for the Arena. It receives already computed plain values and shows no air-quality
 * value. It holds one piece of UI state (the expander) and no live region: the polite battle caption in App
 * is the only textual announcement source.
 *
 * @param {{simulation:object, selections:object, interventions:{id:string,name:string}[], powerLevel:number,
 *   displayFormNumber:number|null, defeated?:boolean, forms?:Array}} props
 * displayFormNumber is the creature's drawn form (null when dormant). selections are the deployed entries.
 */
export default function BattleHud({
  simulation,
  selections,
  interventions,
  powerLevel,
  displayFormNumber,
  defeated = false,
  forms = CREATURE_FORMS,
}) {
  const [expanded, setExpanded] = useState(false)
  const uid = useId()
  const detailsId = `${uid}-details`
  const summaryId = `${uid}-summary`
  const powerLabelId = `${uid}-power`
  const dormant = displayFormNumber == null

  return (
    <section
      aria-label={HUD_REGION_LABEL}
      data-testid="battle-hud"
      className="mt-2 rounded-lg border-2 border-dotted border-fuchsia-300 bg-slate-950 p-3"
    >
      <div className="grid items-center gap-3 md:grid-cols-[auto_minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              data-testid="hud-simulated-tag"
              className="rounded border-2 border-dotted border-fuchsia-300 px-2 py-0.5 text-xs font-bold text-fuchsia-100"
            >
              <span aria-hidden="true">✦ </span>
              {HUD_SIMULATED_TAG}
            </span>
            <h3 className="text-sm font-bold text-white">{HUD_BURDEN_HEADING}</h3>
            <span className="text-xs italic text-slate-200">{HUD_ILLUSTRATIVE_LABEL}</span>
          </div>
          <p className="mt-1 text-white">
            <span className="text-2xl font-extrabold">
              <AnimatedNumber value={simulation.simulatedBurdenScore} testId="hud-burden-score" />
            </span>{' '}
            <span data-testid="hud-unit" className="text-sm font-semibold">
              {HUD_UNIT}
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-200">{HUD_NOTE}</p>
        </div>

        <div className="min-w-0">
          <PowerMeter power={powerLevel} labelId={powerLabelId} />
          <ul data-testid="form-pips" aria-label="Frank… forms (fictional)" className="mt-2 flex flex-wrap gap-1">
            {forms.map((form) => {
              const current = !dormant && form.formNumber === displayFormNumber
              return (
                <li
                  key={form.id}
                  data-testid={`form-pip-${form.formNumber}`}
                  data-current={current ? 'true' : 'false'}
                  aria-current={current ? 'true' : undefined}
                  className={`rounded border-2 px-2 py-0.5 text-xs ${
                    current
                      ? 'border-solid border-fuchsia-200 bg-fuchsia-200 font-bold text-slate-950'
                      : 'border-dashed border-slate-300 bg-slate-950 text-slate-100'
                  }`}
                >
                  <span aria-hidden="true">{current ? '● ' : '○ '}</span>
                  {form.formNumber} {form.name}
                  {current && <span className="sr-only"> (current form)</span>}
                </li>
              )
            })}
          </ul>
          {dormant && (
            <p data-testid="hud-dormant-text" className="mt-1 text-xs text-slate-200">
              {HUD_DORMANT_FORM_TEXT}
            </p>
          )}
          {defeated && (
            <p data-testid="hud-defeated-text" className="mt-1 text-xs font-bold text-emerald-200">
              {HUD_DEFEATED_TEXT}
            </p>
          )}
        </div>

        <div className="md:justify-self-end">
          <button
            type="button"
            data-testid="results-expander"
            aria-expanded={expanded}
            aria-controls={detailsId}
            aria-describedby={summaryId}
            onClick={() => setExpanded((open) => !open)}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded border-2 border-slate-300 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
          >
            {HUD_EXPANDER_LABEL}
            <span aria-hidden="true">{expanded ? '▴' : '▾'}</span>
          </button>
          <p id={summaryId} data-testid="results-summary" className="sr-only">
            {buildContributionSummary(interventions, simulation.contributions)}
          </p>
        </div>
      </div>

      <div id={detailsId} data-testid="results-details" hidden={!expanded} className="mt-3">
        <ResultsDashboard
          simulation={simulation}
          selections={selections}
          interventions={interventions}
          presentation="compact"
        />
      </div>
    </section>
  )
}
