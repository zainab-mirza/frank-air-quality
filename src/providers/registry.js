import { demoProvider } from './demo/demoProvider.js'
import { openMeteoProvider } from './openMeteo/client.js'
import { waqiProvider } from './waqi/client.js'

// Public chain: Open-Meteo (Modelled), then Demo Data. WAQI is not cleared for the public build
// (see docs/provider-spike.md), so `primary` is null. The WAQI provider stays registered below for
// local development only: set `primary: 'waqi'` in a local, uncommitted change to try it.
// Set `secondary` to null to disable the modelled fallback.
export const PROVIDER_CHAIN = {
  primary: null,
  secondary: 'openMeteo',
  last: 'demo',
}

export const PROVIDERS = {
  waqi: waqiProvider,
  openMeteo: openMeteoProvider,
  demo: demoProvider,
}

export function getProvider(id) {
  return PROVIDERS[id] ?? null
}
