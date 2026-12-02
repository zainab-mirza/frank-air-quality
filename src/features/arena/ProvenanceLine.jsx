import { LAYOUT_ANCHORS } from './layoutConfig.js'

const BORDER_CLASSES = {
  solid: 'border-2 border-solid border-sky-300',
  dashed: 'border-2 border-dashed border-violet-300',
  dotted: 'border-2 border-dotted border-amber-300',
}

export const PROVENANCE_LINE_LABEL = 'Air quality provenance'
export const PROVENANCE_DETAILS_LABEL = 'Details'

/**
 * Compact, read-only provenance line for the header. It presents the same view-model the Air Quality
 * Panel uses (buildAirQualityView) and is never a second source of truth. It shows no AQI value and
 * no simulated value. Without a reading it shows the existing status label and copy.
 * @param {{view:object}} props view from buildAirQualityView
 */
export default function ProvenanceLine({ view }) {
  const { provenance, dataType, aqi, reading } = view
  const border = BORDER_CLASSES[dataType?.borderStyle] ?? 'border-2 border-solid border-slate-600'
  const hasReading = Boolean(reading && provenance)

  return (
    <div
      data-testid="provenance-line"
      aria-label={PROVENANCE_LINE_LABEL}
      role="group"
      className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-100"
    >
      {hasReading && (
        <span data-testid="provenance-data-type" className={`rounded px-2 py-0.5 font-semibold ${border}`}>
          <span aria-hidden="true">{dataType.icon} </span>
          {dataType.label}
        </span>
      )}
      {/* A demo reading's status label equals its data type label, so the chip alone carries it. */}
      {!(hasReading && view.userState === 'demo') && (
        <span data-testid="provenance-status">
          <span aria-hidden="true">{view.statusIcon} </span>
          {view.statusLabel}
        </span>
      )}
      {hasReading ? (
        <>
          <span data-testid="provenance-source">
            <span className="font-semibold">Source:</span> {provenance.sourceName}
          </span>
          <span data-testid="provenance-station">
            <span className="font-semibold">Station / location:</span> {provenance.stationText}
          </span>
          <span data-testid="provenance-timestamp">
            <span className="font-semibold">Time:</span> {provenance.timestampText}
          </span>
          <span data-testid="provenance-standard">
            <span className="font-semibold">AQI standard:</span> {aqi?.kind === 'value' ? aqi.standardName : 'Unavailable'}
          </span>
        </>
      ) : (
        view.copy && <span data-testid="provenance-copy">{view.copy}</span>
      )}
      <a
        data-testid="provenance-details-link"
        href={`#${LAYOUT_ANCHORS.airQuality}`}
        className="font-semibold underline focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        {PROVENANCE_DETAILS_LABEL}
      </a>
    </div>
  )
}
