import { useEffect, useRef, useState } from 'react'
import { roundCoordinate } from '../../utils/locationStorage.js'

export const GEOLOCATION_TIMEOUT_MS = 10000
export const GEOLOCATION_MESSAGES = {
  requesting: 'Requesting your location…',
  denied: 'Location permission was denied. You can still search for a city.',
  unavailable: 'Your location is unavailable. You can still search for a city.',
  timeout: 'Finding your location timed out. You can still search for a city.',
}

function browserGeolocation() {
  return typeof navigator !== 'undefined' ? navigator.geolocation : undefined
}

/**
 * Geolocation is requested only when the user presses this button. Coordinates are rounded to
 * 2 decimals before they leave this component. Failures are non-blocking messages.
 * @param {{onLocated:(coords:{lat:number, lon:number})=>void, geolocation?:object}} props
 */
export default function UseMyLocationButton({ onLocated, geolocation = browserGeolocation() }) {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  if (!geolocation) return null

  function handleClick() {
    setBusy(true)
    setMessage(GEOLOCATION_MESSAGES.requesting)
    const onSuccess = (position) => {
      if (!mounted.current) return
      setBusy(false)
      setMessage('')
      onLocated({
        lat: roundCoordinate(position.coords.latitude),
        lon: roundCoordinate(position.coords.longitude),
      })
    }
    const onError = (error) => {
      if (!mounted.current) return
      setBusy(false)
      setMessage(
        error?.code === 1
          ? GEOLOCATION_MESSAGES.denied
          : error?.code === 3
            ? GEOLOCATION_MESSAGES.timeout
            : GEOLOCATION_MESSAGES.unavailable,
      )
    }
    try {
      geolocation.getCurrentPosition(onSuccess, onError, { timeout: GEOLOCATION_TIMEOUT_MS, maximumAge: 0 })
    } catch {
      onError({ code: 2 })
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        className="min-h-[44px] rounded border-2 border-slate-300 px-3 py-1 font-semibold text-white hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-60"
      >
        Use my location
      </button>
      <p role="status" aria-live="polite" data-testid="geolocation-message" className="mt-1 min-h-[1.25rem] text-sm text-slate-200">
        {message}
      </p>
    </div>
  )
}
