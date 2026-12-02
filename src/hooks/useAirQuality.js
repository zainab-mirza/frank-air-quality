import { useCallback, useEffect, useMemo, useState } from 'react'
import { resolveAirQuality } from '../providers/resolveAirQuality.js'
import { getDemoReading, getInitialThreat } from './initialThreat.js'

const IDLE_STATE = { status: 'idle' }
const LOADING_STATE = { status: 'loading' }

function isOnline() {
  return typeof navigator === 'undefined' || navigator.onLine !== false
}

/**
 * Runs resolveAirQuality for the selected location. Aborts the previous request on a new
 * location, retry or unmount.
 * @param {{lat:number, lon:number, label?:string}|null} location
 * @param {{resolve?:Function, deps?:object}} [options] injectable for tests
 */
export function useAirQuality(location, options = {}) {
  const { resolve = resolveAirQuality, deps } = options
  const [state, setState] = useState(location ? LOADING_STATE : IDLE_STATE)
  const [attemptId, setAttemptId] = useState(0)
  const lat = location?.lat
  const lon = location?.lon
  const label = location?.label

  useEffect(() => {
    if (lat === undefined || lon === undefined) {
      setState(IDLE_STATE)
      return undefined
    }
    const controller = new AbortController()
    setState(LOADING_STATE)
    resolve({ lat, lon, label }, { ...deps, online: isOnline(), now: new Date(), signal: controller.signal })
      .then((next) => {
        if (!controller.signal.aborted) setState(next)
      })
      .catch((error) => {
        if (controller.signal.aborted || error?.name === 'AbortError') return
        setState({
          status: 'demoFallback',
          reading: getDemoReading(),
          reasons: [{ providerId: '*', code: 'unavailable' }],
          retryable: true,
        })
      })
    return () => controller.abort()
  }, [lat, lon, label, attemptId, resolve, deps])

  const retry = useCallback(() => setAttemptId((id) => id + 1), [])

  const reading = state.reading ?? null
  const threat = useMemo(() => getInitialThreat(reading), [reading])

  return { state, retry, reading, initialThreatLevel: threat.initialThreatLevel, threat }
}
