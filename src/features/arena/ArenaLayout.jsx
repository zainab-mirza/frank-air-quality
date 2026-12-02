import { LAYOUT_ANCHORS, SKIP_LINKS } from './layoutConfig.js'

export const SIMULATION_NOTES_REGION_LABEL = 'Illustrative disclaimer and reset'
export const AI_REGION_LABEL = 'AI explanations'

/**
 * Page shell. It only places the nodes it is given, in this DOM order (visual order equals DOM order, no
 * CSS `order`, nothing `fixed`): skip links, header (title, search, provenance line), main (status slot,
 * stage slot with the HUD inside it, tray slot, results strip, reading slot, AI slot).
 * It holds no state and no logic and imports no simulation, provider or AI code.
 *
 * @param {{search:React.ReactNode, locationNote?:React.ReactNode, provenance:React.ReactNode,
 *   status?:React.ReactNode, stage:React.ReactNode, tray:React.ReactNode, results:React.ReactNode,
 *   reading:React.ReactNode, ai?:React.ReactNode}} props
 */
export default function ArenaLayout({ search, locationNote = null, provenance, status = null, stage, tray, results, reading, ai = null }) {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <nav aria-label="Skip links" data-testid="skip-links">
        {SKIP_LINKS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:font-semibold focus:text-slate-950"
          >
            {link.label}
          </a>
        ))}
      </nav>
      <header aria-label="FRANK… header" data-testid="arena-header" className="mx-auto max-w-6xl px-4 py-4 sm:px-8">
        <div className="grid gap-3 md:grid-cols-[auto_1fr] md:items-start">
          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">FRANK… The Air Has a Face</h1>
          <div className="min-w-0">{search}</div>
        </div>
        {locationNote}
        <div className="mt-3">{provenance}</div>
      </header>
      <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 pb-10 sm:px-8">
        {status && (
          <div data-testid="status-slot" aria-label="Data status" role="region">
            {status}
          </div>
        )}
        <div id={LAYOUT_ANCHORS.arena} tabIndex={-1} data-testid="stage-slot" className="focus:outline-none">
          {stage}
        </div>
        <div id={LAYOUT_ANCHORS.abilities} tabIndex={-1} data-testid="tray-slot" className="min-w-0 focus:outline-none">
          {tray}
        </div>
        <section aria-label={SIMULATION_NOTES_REGION_LABEL} data-testid="results-slot">
          {results}
        </section>
        <div id={LAYOUT_ANCHORS.airQuality} tabIndex={-1} data-testid="reading-slot" className="focus:outline-none">
          {reading}
        </div>
        <div data-testid="ai-slot">{ai && <section aria-label={AI_REGION_LABEL}>{ai}</section>}</div>
      </main>
    </div>
  )
}
