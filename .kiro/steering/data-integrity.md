# Data Integrity

Applies to UI copy, labels, code naming, AI prompts and tests. `product.md` and `requirements.md` are the sources of truth.

## Four categories (always distinguished)
- **Station-measured observation**: label "Station-measured".
- **Modelled/estimated data**: label "Modelled".
- **Demo data**: label "Demo Data".
- **Fictional simulation result**: label "Simulated". The unit is "score points". Call it "simulated burden", never AQI.
- Distinction never relies on colour alone. Use label, icon, border style and pattern.

## Provenance
Every real reading shows:
- source
- station/location
- timestamp with timezone (or "Timestamp unavailable")
- data type
- AQI standard
- attribution

## Data rules
- Never silently substitute Demo Data. Every fallback shows a Demo banner with the reason and a retry action.
- Try every configured real provider before falling back to Demo Data.
- A reading comes from exactly one provider. Never merge values from different providers.
- WAQI pollutant values are treated as AQI sub-indices unless the Day-1 spike proves otherwise. Label them as sub-indices, never as µg/m³.
- Unavailable pollutants show "Unavailable". Never invent, interpolate or estimate them.
- Never relabel or convert a value from one AQI standard to another. Never compare values across sources or standards.
- US EPA AQI is the only displayed standard in the initial implementation. No computed AQI.
- Indian users see US EPA categories labelled as such, with a note that this is not the Indian CPCB National AQI.

## Simulation
- The simulation never reads or alters measured AQI.
- It never claims to predict or reduce measured AQI.
- The only link from real data to visuals is the Initial_Threat_Level derived from the reading's category.

## Naming
- `measuredAqi`, `modelledAqi`, `demoAqi`, `simulatedBurdenScore`, `dataType`.
- Keep these in separate modules and types.

## AI
- AI explains only the verified facts it is given.
- AI never produces or alters numbers, pollutant values, sources, stations, timestamps or scores.
- No medical advice and no forecasts. Health-category text comes from the static Health_Text_Module, not AI.
- Validate output before display. Reject unsupplied numbers, forbidden phrases and invented station or source names. Fall back to the mock.
- Label text as "Mock" or "AI-generated", and as "Actual air quality" or "Simulated strategy".

## WAQI terms (re-verify before relying on them)
- Mandatory attribution to the World Air Quality Index Project and the originating agency.
- No cached, archived or redistributed data, so no persistent caching.
- No use in paid apps or services.
- Public for-profit use needs agreement. Non-profit use needs prior notification.
- These terms may change. Re-check them in the Day-1 spike and before submission.

## Disclaimers
- Required disclaimer strings (Illustrative, Modelled, Demo, Stale, Computed, Health) live in one data module, `src/data/disclaimers.js`. Use the exact text from `requirements.md`.
- The UI and the AI validator import from that module. Do not write disclaimer text inline.
