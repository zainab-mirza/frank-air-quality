/**
 * Pollutant values with source unit. Source metadata stays visible with the list (requirement 21.5).
 * Absent pollutants show "Unavailable" and are never estimated.
 * @param {{pollutants:Array, sourceName:string, dataTypeLabel:string, timestampText:string}} props
 */
export default function PollutantList({ pollutants, sourceName, dataTypeLabel, timestampText }) {
  return (
    <div>
      <h3 className="mt-3 text-sm font-semibold text-white">Pollutants</h3>
      <p data-testid="pollutant-meta" className="text-xs text-slate-300">
        {sourceName} · {dataTypeLabel} · {timestampText}
      </p>
      <ul data-testid="pollutant-list" className="mt-1 text-sm text-slate-100">
        {pollutants.map((p) => (
          <li key={p.key} data-testid={`pollutant-${p.key}`}>
            <span className="font-semibold">{p.label}:</span> {p.text}
            {p.kindLabel && <span className="text-slate-300"> ({p.kindLabel})</span>}
          </li>
        ))}
      </ul>
    </div>
  )
}
