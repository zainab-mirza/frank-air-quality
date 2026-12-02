# Product

**FRANK… – The Air Has a Face.** A real-world, data-driven air-quality awareness web app built for Kiroween 2026. It combines real environmental data, cinematic monster visualization, deterministic illustrative interventions, AI-powered contextual explanations and practical sustainability missions.

## Concept
Air pollution is turned into fictional pollution entities. Frank… is the flagship entity. His initial look and menace come from the real AQI severity (Aqi_Category under a named AQI standard) of the user's chosen location: a Good reading gives a calm Frank… and a calm city, a Hazardous reading gives a menacing Frank… and a heavily polluted city.

## User Flow
1. **Pick a location.** City search is always available. Browser geolocation is optional (explicit "Use my location" action only) and never required.
2. **Real reading with provenance.** The app fetches a current air-quality reading and shows source, station/location, timestamp, data type and AQI standard.
3. **Initial state.** Frank… and the city start in a state derived from that reading's category (the only link from real data to the simulation visuals).
4. **Battle with Frank….** The user selects and tunes six interventions: traffic reduction, construction dust control, waste-burning prevention, cleaner energy, industrial controls, green spaces. A deterministic simulation computes an illustrative Simulated Burden Score, and Frank… visually weakens as it falls.
5. **AI explanations.** Two separate texts: one for actual air-quality conditions, one for the fictional simulation.
6. **Missions.** The AI (or mock) suggests a practical real-world sustainability mission based on the chosen interventions.

## Goals
- Visually impressive, responsive, story-driven and interactive.
- Raise awareness about air pollution, not provide forecasts.

## Data Policy
- **Real data first.** Demo Data is an explicit, labelled fallback only. It is never a silent substitute. Every fallback shows a Demo banner with the reason and a retry action.
- Every configured real provider is tried (in failover order) before falling back to Demo Data.
- Demo data lives in a dedicated module behind the same provider interface as real sources.

## Content Rules (must follow)
- Always distinguish four categories in UI, labels, copy and code naming: **station-measured observations**, **modelled/estimated data**, **demo data**, **fictional simulation results**.
- The simulation never alters, predicts or claims to reduce measured AQI. Label simulation output as illustrative and call it "simulated burden", never AQI.
- Show source, station/location, timestamp, data type and AQI standard for every real reading.
- Never assume AQI values from different sources or standards are comparable. Never relabel a value from one standard as another.
- Unavailable pollutants show as "Unavailable". They are never invented, interpolated or estimated.
- AI text explains and motivates. It never produces or alters numbers, pollutant values, sources, stations or timestamps. It gives no medical advice and no forecasts. Health-category text comes from a vetted static module, not AI.
- The app works without an AI key by using a mock fallback.

## Data Sources (candidates, to be verified at design time)
Sources are not equivalent. Provider choice and order are decided in design. Terms below are unverified.

| Source | Data type | Key requirement | Key constraint |
|---|---|---|---|
| CPCB via data.gov.in | Station-measured (India) | Free API key (server-side) | Update cadence, rate limits, CORS and licence terms to verify |
| OpenAQ v3 | Station-measured | API key (server-side) | Free tier 60 req/min, 2,000/hour. Raw pollutants, no unified AQI, so any AQI is "Computed". Attribution and per-location licence |
| WAQI / aqicn.org | Station-measured | Token (server-side) | Mandatory attribution. No caching/archiving, no redistribution, no paid-app use. Cache in memory, short TTL only |
| Open-Meteo Air Quality | Modelled (CAMS) | None for non-commercial use | Coarse grid (about 11 km Europe, about 45 km global), no India CPCB AQI. Attribution to CAMS/Copernicus and Open-Meteo required |

## Working Principles
- Build incrementally and test each feature.
- Avoid unnecessary complexity (YAGNI).
- Security: no secrets in frontend code or the repo. Provider and AI calls that need secrets go through a minimal server-side proxy.
- Graceful degradation: the Battle Arena stays usable in every data state (loading, error, stale, no station, offline, demo fallback).
