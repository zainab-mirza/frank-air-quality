// Required disclaimer strings. The UI and the AI validator import from here. Never write them inline.
export const ILLUSTRATIVE_DISCLAIMER =
  'Simulation values are fictional and illustrative. They are not an air-quality forecast or prediction and do not change measured air quality.'

export const MODELLED_DISCLAIMER =
  'Modelled estimate for a grid cell around this location, not a street-level or station measurement.'

export const DEMO_DISCLAIMER = 'Demo Data: sample values, not real measurements for this location.'

export const STALE_DISCLAIMER = 'Stale reading: older than the freshness limit.'

// Deferred: no AQI is computed in this sprint. Kept so the text lives in one place.
export const COMPUTED_DISCLAIMER =
  'Computed AQI: calculated by FRANK… from pollutant concentrations using the named standard. The data source did not report this value.'

export const HEALTH_DISCLAIMER = 'General information only, not medical advice.'

// Shown with US EPA AQI categories when the selected location is in India (requirement 22.4).
export const INDIA_AQI_NOTE =
  'These categories use the US EPA AQI. This is not the Indian CPCB National AQI.'

export const DISCLAIMERS = {
  illustrative: ILLUSTRATIVE_DISCLAIMER,
  modelled: MODELLED_DISCLAIMER,
  demo: DEMO_DISCLAIMER,
  stale: STALE_DISCLAIMER,
  computed: COMPUTED_DISCLAIMER,
  health: HEALTH_DISCLAIMER,
}
