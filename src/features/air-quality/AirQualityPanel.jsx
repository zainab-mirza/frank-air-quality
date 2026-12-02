import { HEALTH_DISCLAIMER } from '../../data/disclaimers.js'
import PollutantList from './PollutantList.jsx'

const BORDER_CLASSES = {
  solid: 'border-2 border-solid border-sky-300',
  dashed: 'border-2 border-dashed border-violet-300',
  dotted: 'border-2 border-dotted border-amber-300',
}

/**
 * Actual air quality with provenance. This is the only place an AQI value is displayed.
 * Presents exactly one reading status, with text and an icon in addition to colour.
 * A single polite live region announces status changes.
 * @param {{view:object, onRetry?:()=>void}} props view from buildAirQualityView
 */
export default function AirQualityPanel({ view, onRetry }) {
  const { provenance, dataType, aqi, reading } = view
  const border = BORDER_CLASSES[dataType?.borderStyle] ?? 'border-2 border-solid border-slate-600'
  const showRetry = view.retryLabel && view.userState !== 'demo' && onRetry
  const isLoading = view.userState === 'loading'

  return (
    <section aria-labelledby="air-quality-heading" aria-busy={isLoading} className={`rounded-lg bg-slate-900 p-4 ${border}`}>
      <h2 id="air-quality-heading" className="text-xl font-bold text-white">
        Actual air quality
      </h2>
      <div role="status" aria-live="polite" data-testid="status-announcement" className="sr-only">
        {view.announcement}
      </div>

      <p
        data-testid="reading-status"
        data-status={view.userState}
        className="mt-2 inline-block rounded border border-current px-2 py-0.5 text-sm font-semibold text-slate-100"
      >
        <span aria-hidden="true" className={isLoading ? 'inline-block motion-safe:animate-spin' : undefined}>
          {view.statusIcon}{' '}
        </span>
        {view.statusLabel}
      </p>
      {view.copy && (
        <p data-testid="status-copy" className="mt-2 text-sm text-slate-100">
          {view.copy}
        </p>
      )}
      {isLoading && (
        <div data-testid="loading-skeleton" aria-hidden="true" className="mt-3 space-y-2">
          <div className="h-4 w-2/3 rounded bg-slate-700 motion-safe:animate-pulse" />
          <div className="h-4 w-1/2 rounded bg-slate-700 motion-safe:animate-pulse" />
          <div className="h-4 w-3/4 rounded bg-slate-700 motion-safe:animate-pulse" />
        </div>
      )}
      {showRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-2 min-h-[44px] rounded border-2 border-slate-300 px-3 py-1 text-sm font-semibold text-white hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          {view.retryLabel}
        </button>
      )}
      {view.notes.map((note) => (
        <p key={note} data-testid="panel-note" className="mt-2 text-sm text-slate-200">
          {note}
        </p>
      ))}

      {reading && provenance && (
        <>
          <p
            data-testid="data-type-label"
            className="mt-3 inline-block rounded border border-current px-2 py-0.5 text-sm font-semibold text-slate-100"
          >
            <span aria-hidden="true">{dataType.icon} </span>
            {dataType.label}
          </p>

          {aqi.kind === 'value' ? (
            <p className="mt-2 text-lg font-bold text-white">
              <span data-testid="actual-aqi">{aqi.value}</span> AQI, {aqi.categoryName}
              <span className="block text-sm font-normal text-slate-200">
                Standard: {aqi.standardName} ({aqi.dataTypeLabel})
              </span>
            </p>
          ) : (
            <p data-testid="aqi-message" className="mt-2 text-sm text-slate-200">
              {aqi.message}
            </p>
          )}
          {view.indiaNote && (
            <p data-testid="india-note" className="mt-1 text-sm text-slate-200">
              {view.indiaNote}
            </p>
          )}

          <dl className="mt-3 grid grid-cols-1 gap-1 text-sm text-slate-100 sm:grid-cols-2">
            <div>
              <dt className="font-semibold">Source</dt>
              <dd data-testid="prov-source">{provenance.sourceName}</dd>
            </div>
            <div>
              <dt className="font-semibold">Station / location</dt>
              <dd data-testid="prov-station">{provenance.stationText}</dd>
            </div>
            {provenance.distanceText && (
              <div>
                <dt className="font-semibold">Distance</dt>
                <dd data-testid="prov-distance">{provenance.distanceText}</dd>
              </div>
            )}
            <div>
              <dt className="font-semibold">Timestamp</dt>
              <dd data-testid="prov-timestamp">{provenance.timestampText}</dd>
            </div>
            <div>
              <dt className="font-semibold">Data type</dt>
              <dd data-testid="prov-data-type">{provenance.dataTypeLabel}</dd>
            </div>
            <div>
              <dt className="font-semibold">AQI standard</dt>
              <dd data-testid="prov-standard">{aqi.kind === 'value' ? aqi.standardName : 'Unavailable'}</dd>
            </div>
            <div>
              <dt className="font-semibold">Attribution</dt>
              <dd data-testid="prov-attribution">
                {provenance.attribution.length === 0
                  ? 'Unavailable'
                  : provenance.attribution.map((a, i) => (
                      <span key={a.name}>
                        {i > 0 && ', '}
                        {a.url ? (
                          <a href={a.url} target="_blank" rel="noopener noreferrer" className="underline">
                            {a.name}
                          </a>
                        ) : (
                          a.name
                        )}
                      </span>
                    ))}
              </dd>
            </div>
            {provenance.licenceNote && (
              <div>
                <dt className="font-semibold">Licence</dt>
                <dd data-testid="prov-licence">{provenance.licenceNote}</dd>
              </div>
            )}
          </dl>

          <PollutantList
            pollutants={view.pollutants}
            sourceName={provenance.sourceName}
            dataTypeLabel={provenance.dataTypeLabel}
            timestampText={provenance.timestampText}
          />

          {view.disclaimers.map((text) => (
            <p key={text} data-testid="reading-disclaimer" className="mt-3 text-sm text-slate-100">
              {text}
            </p>
          ))}
          {aqi.kind === 'value' && aqi.healthText && (
            <p data-testid="health-text" className="mt-2 text-sm text-slate-100">
              {aqi.healthText} {HEALTH_DISCLAIMER}
            </p>
          )}
        </>
      )}
    </section>
  )
}
