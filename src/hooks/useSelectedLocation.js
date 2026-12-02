import { useCallback, useState } from 'react'
import { loadLocation, saveLocation, toSelectedLocation } from '../utils/locationStorage.js'
import { MY_LOCATION_LABEL } from '../utils/isInIndia.js'

/**
 * Holds the Selected_Location for the session and persists { label, lat, lon } with 2-decimal
 * coordinates. Nothing else is stored.
 * @param {{storage?:object}} [options] injectable for tests
 */
export function useSelectedLocation({ storage } = {}) {
  const [location, setLocationState] = useState(() => loadLocation(storage))

  const selectLocation = useCallback(
    (input) => {
      const clean = saveLocation(input, storage) ?? toSelectedLocation(input)
      if (clean) setLocationState(clean)
      return clean
    },
    [storage],
  )

  /** Device location: coordinates are rounded to 2 decimals by the caller and again here. */
  const selectDeviceLocation = useCallback(
    ({ lat, lon }) => selectLocation({ label: MY_LOCATION_LABEL, lat, lon }),
    [selectLocation],
  )

  return { location, selectLocation, selectDeviceLocation }
}
