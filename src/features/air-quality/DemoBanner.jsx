/**
 * Shown whenever Demo Data is displayed. States the reason and offers a retry of the real-provider
 * attempt. The Air Quality Panel's live region announces the status, so this banner has no live role.
 * @param {{reason:string, onRetry:()=>void}} props
 */
export default function DemoBanner({ reason, onRetry }) {
  return (
    <div
      data-testid="demo-banner"
      className="rounded-lg border-2 border-dotted border-amber-300 bg-amber-950 p-3 text-sm text-amber-100"
    >
      <p>
        <span aria-hidden="true">◇ </span>
        <strong>Demo Data.</strong> <span data-testid="demo-reason">{reason}</span>
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-2 min-h-[44px] rounded border-2 border-amber-200 px-3 py-1 font-semibold hover:bg-amber-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        Retry real data
      </button>
    </div>
  )
}
