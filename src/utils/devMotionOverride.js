// DEVELOPMENT-ONLY verification aid. Lets a developer see the Living Scene animations locally while the
// operating system asks for reduced motion. Every entry point starts with an `import.meta.env.DEV` check,
// which Vite replaces with `false` in a production build, so this code and its strings are removed from
// the bundle and the override can never apply in production.
//
// Turn on:  http://localhost:5173/?devMotion=force   (kept for the tab in sessionStorage)
// Turn off: http://localhost:5173/?devMotion=system   (clears it), or close the tab.

export const DEV_MOTION_PARAM = 'devMotion'
export const DEV_MOTION_STORAGE_KEY = 'frank.devMotion'
export const DEV_MOTION_FORCE = 'force'
export const DEV_MOTION_SYSTEM = 'system'

function defaultSearch() {
  return typeof window !== 'undefined' ? window.location.search : ''
}

function defaultStorage() {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage : null
  } catch {
    return null
  }
}

function readParam(search) {
  const value = new URLSearchParams(search ?? '').get(DEV_MOTION_PARAM)
  return value === DEV_MOTION_FORCE || value === DEV_MOTION_SYSTEM ? value : null
}

/**
 * True only in DEV, and only when explicitly requested: `?devMotion=force`, or an earlier force kept in
 * sessionStorage for this tab. `?devMotion=system` and every other value mean "follow the system".
 */
export function getDevMotionForce({ search = defaultSearch(), storage = defaultStorage() } = {}) {
  if (!import.meta.env.DEV) return false
  const param = readParam(search)
  if (param !== null) return param === DEV_MOTION_FORCE
  try {
    return storage?.getItem(DEV_MOTION_STORAGE_KEY) === DEV_MOTION_FORCE
  } catch {
    return false
  }
}

/** Persists (force) or clears (system) the choice for this tab. Does nothing when the parameter is absent. */
export function syncDevMotionOverride({ search = defaultSearch(), storage = defaultStorage() } = {}) {
  if (!import.meta.env.DEV) return
  const param = readParam(search)
  if (param === null || !storage) return
  try {
    if (param === DEV_MOTION_FORCE) storage.setItem(DEV_MOTION_STORAGE_KEY, DEV_MOTION_FORCE)
    else storage.removeItem(DEV_MOTION_STORAGE_KEY)
  } catch {
    // storage unavailable: the URL parameter still works for this load
  }
}

function patchRules(container) {
  const rules = container.cssRules
  for (let i = rules.length - 1; i >= 0; i -= 1) {
    const rule = rules[i]
    const mediaText = rule.media?.mediaText
    if (typeof mediaText === 'string' && mediaText.includes('prefers-reduced-motion')) {
      // `reduce` blocks (the global animation/transition kill switch) are removed. `no-preference`
      // blocks (Tailwind motion-safe) are made unconditional.
      if (/:\s*reduce\b/.test(mediaText)) container.deleteRule(i)
      else rule.media.mediaText = 'all'
    } else if (rule.cssRules) {
      patchRules(rule)
    }
  }
}

/** Removes the stylesheet's reduced-motion media rules so CSS animations also run. */
export function applyDevMotionStylesheetOverride(doc = typeof document !== 'undefined' ? document : null) {
  if (!import.meta.env.DEV || !doc) return
  for (const sheet of Array.from(doc.styleSheets)) {
    try {
      patchRules(sheet)
    } catch {
      // cross-origin stylesheet: not ours
    }
  }
}

/** Called once from main.jsx, before the first render. */
export function initDevMotionOverride() {
  if (!import.meta.env.DEV) return
  syncDevMotionOverride()
  if (getDevMotionForce()) applyDevMotionStylesheetOverride()
}
