/** Clears selections (and later explanations). Never issues a data request. */
export default function ResetControl({ onReset }) {
  return (
    <button
      type="button"
      onClick={onReset}
      aria-label="Reset arena"
      className="min-h-[44px] rounded border-2 border-slate-300 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
    >
      Reset
    </button>
  )
}
