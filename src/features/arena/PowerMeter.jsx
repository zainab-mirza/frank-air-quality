import { useReducedMotionPreference } from '../../hooks/useReducedMotionPreference.js'
import { MAX_THREAT_LEVEL, REDUCED_MOTION_TRANSITION_MS, STATE_TRANSITION_MS } from '../../visuals/constants.js'

export const POWER_METER_MIN = 0
export const POWER_METER_MAX = MAX_THREAT_LEVEL
export const POWER_METER_LABEL = "Frank's power (fictional)"

/** Whole number in 0 to POWER_METER_MAX. Anything that is not a finite number counts as 0. */
export function clampPower(power) {
  if (typeof power !== 'number' || !Number.isFinite(power)) return POWER_METER_MIN
  return Math.min(POWER_METER_MAX, Math.max(POWER_METER_MIN, Math.round(power)))
}

/**
 * Fictional power of Frank… as a bar plus the number as text. The value is a plain number passed in by
 * the caller (the composed visual state). It is never an air-quality value, so it carries no AQI wording.
 * The fill only transitions its width once, and the transition is shortened under reduced motion.
 */
export default function PowerMeter({ power, labelId }) {
  const reduceMotion = useReducedMotionPreference()
  const value = clampPower(power)
  const transitionMs = reduceMotion ? REDUCED_MOTION_TRANSITION_MS : STATE_TRANSITION_MS

  return (
    <div data-testid="power-meter-block" className="min-w-0">
      <p id={labelId} className="text-xs font-semibold text-slate-100">
        {POWER_METER_LABEL}
      </p>
      <div className="mt-1 flex items-center gap-2">
        <div
          data-testid="power-meter"
          role="meter"
          aria-labelledby={labelId}
          aria-valuemin={POWER_METER_MIN}
          aria-valuemax={POWER_METER_MAX}
          aria-valuenow={value}
          aria-valuetext={`${value} out of ${POWER_METER_MAX}, fictional power`}
          className="h-3 min-w-[6rem] flex-1 overflow-hidden rounded-full border-2 border-slate-300 bg-slate-950"
        >
          <div
            data-testid="power-meter-fill"
            className="h-full bg-fuchsia-300"
            style={{ width: `${(value / POWER_METER_MAX) * 100}%`, transition: `width ${transitionMs}ms linear` }}
          />
        </div>
        <span data-testid="power-meter-value" className="w-16 shrink-0 text-sm font-bold text-white">
          {value} / {POWER_METER_MAX}
        </span>
      </div>
    </div>
  )
}
