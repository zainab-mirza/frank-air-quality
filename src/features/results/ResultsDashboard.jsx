import { ILLUSTRATIVE_DISCLAIMER } from '../../data/disclaimers.js'
import AnimatedNumber from './AnimatedNumber.jsx'
import ContributionChart from './ContributionChart.jsx'

export const DASHBOARD_EMPTY_MESSAGE =
  'No interventions are deployed yet. Select an ability and press Deploy to see the simulated burden change.'

/**
 * Simulated values only. Never shows an AQI value.
 * @param {{simulation:object, selections:object, interventions:{id:string,name:string}[],
 *          presentation?:'full'|'compact'}} props
 * 'full' (default) is the standalone section with its own heading and the Illustrative_Disclaimer.
 * 'compact' is the content of the HUD's Results_Details_Region: no outer section, no heading, no disclaimer
 * (the disclaimer lives in the strip under the tray) and no live region (the battle caption is the only one).
 */
export default function ResultsDashboard({ simulation, selections, interventions, presentation = 'full' }) {
  const compact = presentation === 'compact'
  const byId = new Map(simulation.contributions.map((c) => [c.id, c]))
  const activeRows = interventions
    .filter(({ id }) => selections[id]?.active)
    .map(({ id, name }) => ({
      id,
      name,
      intensity: selections[id].intensity,
      contribution: byId.get(id)?.contribution ?? 0,
    }))
  const hasActive = activeRows.length > 0
  const score = simulation.simulatedBurdenScore
  const improvement = simulation.improvementPercentage

  const Root = compact ? 'div' : 'section'
  const rootProps = compact
    ? { 'data-testid': 'results-dashboard-compact' }
    : {
        'aria-labelledby': 'results-heading',
        className: 'rounded-lg border-2 border-dashed border-violet-300 bg-slate-900 p-4',
      }

  return (
    <Root {...rootProps}>
      {!compact && (
        <>
          <h2 id="results-heading" className="text-xl font-bold text-white">
            Results (Simulated)
          </h2>
          <p data-testid="illustrative-disclaimer" className="mt-1 text-sm text-slate-200">
            {ILLUSTRATIVE_DISCLAIMER}
          </p>
        </>
      )}

      <dl className="mt-3 grid grid-cols-2 gap-3 text-sm text-slate-100 sm:grid-cols-4">
        <div>
          <dt>Baseline simulated burden</dt>
          <dd className="text-lg font-bold">
            <AnimatedNumber value={simulation.baselineBurdenScore} testId="baseline-score" /> score points
          </dd>
        </div>
        <div>
          <dt>Simulated burden</dt>
          <dd className="text-lg font-bold">
            <AnimatedNumber value={score} testId="simulated-score" /> score points
          </dd>
        </div>
        <div>
          <dt>Simulated improvement</dt>
          <dd className="text-lg font-bold">
            <AnimatedNumber value={improvement} testId="improvement-percentage" />% lower simulated burden
          </dd>
        </div>
        <div>
          <dt>Simulated severity</dt>
          <dd data-testid="severity-level" className="text-lg font-bold">
            {simulation.severityLevel}
          </dd>
        </div>
      </dl>

      {compact ? (
        <p data-testid="results-live-region" className="sr-only">
          Simulated burden {score.toFixed(1)} score points. {improvement.toFixed(1)} percent lower simulated burden.
        </p>
      ) : (
        <p role="status" aria-live="polite" data-testid="results-live-region" className="sr-only">
          Simulated burden {score.toFixed(1)} score points. {improvement.toFixed(1)} percent lower simulated burden.
        </p>
      )}

      {hasActive ? (
        <ul data-testid="active-list" className="mt-3 space-y-1 text-sm text-slate-100">
          {activeRows.map((row) => (
            <li key={row.id}>
              {row.name}: intensity {row.intensity}, simulated contribution {row.contribution.toFixed(1)} score
              points
            </li>
          ))}
        </ul>
      ) : (
        <p data-testid="dashboard-empty" className="mt-3 text-sm text-slate-100">
          {DASHBOARD_EMPTY_MESSAGE}
        </p>
      )}

      <div className="mt-4">
        <ContributionChart
          interventions={interventions}
          contributions={simulation.contributions}
          hasActive={hasActive}
        />
      </div>
    </Root>
  )
}
