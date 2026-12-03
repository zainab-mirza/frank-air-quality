import { useEffect, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { getDevMotionForce } from '../utils/devMotionOverride.js'

export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

// Framer Motion's useReducedMotion reads the preference once and never updates it, so a change made
// in the operating system during a session would not apply until reload (Requirement 35.4). This hook
// starts from Framer's value (so tests that mock it keep working) and then follows the media query's
// `change` event. Presentation only: it reads no provider, simulation or AI code.
export function useReducedMotionPreference() {
  const initial = Boolean(useReducedMotion())
  const [live, setLive] = useState(null) // null until the media query reports a change

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined
    const query = window.matchMedia(REDUCED_MOTION_QUERY)
    if (!query) return undefined
    const onChange = (event) => setLive(Boolean(event.matches))
    if (typeof query.addEventListener === 'function') {
      query.addEventListener('change', onChange)
      return () => query.removeEventListener('change', onChange)
    }
    query.addListener?.(onChange)
    return () => query.removeListener?.(onChange)
  }, [])

  // DEV-only verification override (?devMotion=force). Constant false in production builds.
  if (import.meta.env.DEV && getDevMotionForce()) return false
  return live ?? initial
}
