/**
 * `ariaDisabled` keeps the switch focusable while it ignores activation (battle-over state).
 */
export default function Toggle({ checked, onChange, label, ariaDisabled = false, describedBy }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      aria-disabled={ariaDisabled ? 'true' : undefined}
      aria-describedby={ariaDisabled ? describedBy : undefined}
      onClick={() => {
        if (!ariaDisabled) onChange()
      }}
      className={`relative inline-flex h-7 w-12 shrink-0 before:absolute before:-inset-2 before:content-[''] items-center rounded-full border-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 ${
        checked ? 'border-emerald-300 bg-emerald-700' : 'border-slate-400 bg-slate-700'
      } ${ariaDisabled ? 'cursor-not-allowed opacity-60' : ''}`}
    >
      <span
        aria-hidden="true"
        className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  )
}
