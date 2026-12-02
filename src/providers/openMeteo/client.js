import { OPEN_METEO_AQ_URL } from '../constants.js'
import { getJson } from '../http.js'
import { isValidLatLon } from '../validators.js'
import { OPEN_METEO_ATTRIBUTION, OPEN_METEO_PROVIDER_ID, normalizeOpenMeteo } from './normalize.js'
import { OPEN_METEO_POLLUTANT_PARAMS } from './validate.js'

const CURRENT_PARAMS = ['us_aqi', ...Object.values(OPEN_METEO_POLLUTANT_PARAMS)].join(',')

async function fetchCurrent({ lat, lon, signal, fetchImpl } = {}) {
  if (!isValidLatLon(lat, lon)) return { ok: false, code: 'invalid_response' }
  const url = `${OPEN_METEO_AQ_URL}?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&current=${CURRENT_PARAMS}&timezone=auto`
  const res = await getJson(url, { signal, fetchImpl })
  if (!res.ok) return { ok: false, code: res.code }
  return { ok: true, payload: res.json }
}

export const openMeteoProvider = {
  id: OPEN_METEO_PROVIDER_ID,
  dataType: 'modelled',
  attribution: OPEN_METEO_ATTRIBUTION,
  fetchCurrent,
  normalize: (raw, ctx) => normalizeOpenMeteo(raw, ctx),
}
