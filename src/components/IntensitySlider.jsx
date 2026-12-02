import { MIN_INTENSITY, MAX_INTENSITY } from '../data/interventions.js'

/**
 * `disabled` is the native disabled state. `ariaDisabled` keeps the slider focusable while it
 * ignores value changes (battle-over state).
 */
export default function IntensitySlider({ value, onChange, disabled, label, ariaDisabled = false, describedBy }) {
  return (
    <input
      type="range"
      min={MIN_INTENSITY}
      max={MAX_INTENSITY}
      step={1}
      value={value}
      disabled={disabled}
      aria-label={label}
      aria-disabled={ariaDisabled ? 'true' : undefined}
      aria-describedby={ariaDisabled ? describedBy : undefined}
      onChange={(e) => {
        if (!ariaDisabled) onChange(Number(e.target.value))
      }}
      className="h-11 w-full cursor-pointer accent-emerald-400 disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
    />
  )
}
