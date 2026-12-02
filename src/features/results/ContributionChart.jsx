import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import { useReducedMotionPreference } from '../../hooks/useReducedMotionPreference.js'

export const CHART_UNIT_LABEL = 'Simulated score points'
export const CHART_EMPTY_MESSAGE =
  'No interventions are deployed yet. Select an ability and press Deploy to see its simulated contribution.'
const CHART_HEIGHT_PX = 240
const CHART_BAR_COLOR = '#c4b5fd'

/**
 * @param {{interventions:{id:string,name:string}[], contributions:{id:string,contribution:number}[],
 *          hasActive:boolean}} props
 */
export default function ContributionChart({ interventions, contributions, hasActive }) {
  const reduceMotion = useReducedMotionPreference()
  const byId = new Map(contributions.map((c) => [c.id, c.contribution]))
  const rows = interventions.map(({ id, name }) => ({
    id,
    name,
    contribution: Number((byId.get(id) ?? 0).toFixed(1)),
  }))

  return (
    <section aria-labelledby="chart-heading" className="rounded-lg border border-violet-400 bg-slate-900 p-4">
      <h3 id="chart-heading" className="text-lg font-bold text-white">
        Contribution by intervention (Simulated)
      </h3>
      {!hasActive ? (
        <p data-testid="chart-empty" className="mt-2 text-sm text-slate-200">
          {CHART_EMPTY_MESSAGE}
        </p>
      ) : (
        <>
          <div
            data-testid="contribution-chart"
            role="img"
            aria-label={`Bar chart of simulated contribution in ${CHART_UNIT_LABEL}. See the table below for values.`}
            className="mt-2 w-full max-w-full"
            style={{ height: CHART_HEIGHT_PX }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} layout="vertical" margin={{ left: 0, right: 8, top: 4, bottom: 16 }}>
                <CartesianGrid strokeDasharray="4 4" stroke="#475569" />
                <XAxis
                  type="number"
                  stroke="#e2e8f0"
                  label={{ value: CHART_UNIT_LABEL, position: 'insideBottom', offset: -8, fill: '#e2e8f0' }}
                />
                <YAxis type="category" dataKey="id" hide />
                <Legend verticalAlign="top" formatter={() => CHART_UNIT_LABEL} />
                <Bar
                  dataKey="contribution"
                  name={CHART_UNIT_LABEL}
                  fill={CHART_BAR_COLOR}
                  stroke="#ffffff"
                  strokeDasharray="3 2"
                  isAnimationActive={!reduceMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <table data-testid="contribution-table" className="mt-3 w-full text-left text-sm text-slate-100">
            <caption className="sr-only">Simulated contribution of each intervention in {CHART_UNIT_LABEL}</caption>
            <thead>
              <tr>
                <th scope="col" className="pr-2">Intervention</th>
                <th scope="col">{CHART_UNIT_LABEL}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <th scope="row" className="pr-2 font-normal">{row.name}</th>
                  <td>{row.contribution.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  )
}
