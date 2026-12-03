// Best-effort in-memory limiters. Serverless instances are short-lived and not shared, so these only
// slow casual abuse. The real spend limit is the vendor-side budget cap.
export const AI_RATE_LIMIT_MAX = 10
export const AI_RATE_LIMIT_WINDOW_MS = 60_000
export const AI_DAILY_CAP_DEFAULT = 300
export const DAY_MS = 86_400_000
const MAX_TRACKED_KEYS = 1000

/** Sliding window per key. Returns { allow(key) } */
export function createWindowLimiter({ max = AI_RATE_LIMIT_MAX, windowMs = AI_RATE_LIMIT_WINDOW_MS, now = Date.now } = {}) {
  const hits = new Map()
  return {
    allow(key) {
      const t = now()
      if (hits.size > MAX_TRACKED_KEYS) {
        for (const [k, list] of hits) if (list.every((x) => t - x >= windowMs)) hits.delete(k)
        if (hits.size > MAX_TRACKED_KEYS) hits.clear()
      }
      const recent = (hits.get(key) ?? []).filter((x) => t - x < windowMs)
      if (recent.length >= max) {
        hits.set(key, recent)
        return false
      }
      recent.push(t)
      hits.set(key, recent)
      return true
    },
  }
}

/** Per-instance counter that resets every 24 h. Returns { take(cap) } */
export function createDailyCounter({ now = Date.now } = {}) {
  let windowStart = now()
  let count = 0
  return {
    take(cap) {
      const t = now()
      if (t - windowStart >= DAY_MS) {
        windowStart = t
        count = 0
      }
      if (count >= cap) return false
      count += 1
      return true
    },
  }
}

export const defaultWindowLimiter = createWindowLimiter()
export const defaultDailyCounter = createDailyCounter()
