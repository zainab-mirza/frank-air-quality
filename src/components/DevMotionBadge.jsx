import { REDUCED_MOTION_QUERY } from '../hooks/useReducedMotionPreference.js'
import { getDevMotionForce } from '../utils/devMotionOverride.js'

// DEVELOPMENT-ONLY. Plain decorative text so it is obvious the accessibility setting is overridden.
// Not a live region, not focusable. Rendered by main.jsx only when import.meta.env.DEV is true.
export default function DevMotionBadge() {
  if (!import.meta.env.DEV || !getDevMotionForce()) return null
  const systemReduces = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(REDUCED_MOTION_QUERY).matches
  return (
    <div
      aria-hidden="true"
      data-testid="dev-motion-badge"
      className="pointer-events-none fixed right-2 top-2 z-[9999] rounded border-2 border-dashed border-amber-300 bg-slate-950 px-2 py-1 text-xs font-bold text-amber-200"
    >
      DEV: motion forced{systemReduces ? ' (system prefers reduced motion)' : ''}
    </div>
  )
}
