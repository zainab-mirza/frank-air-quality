# Design Document

## Overview

FRANK… - The Air Has a Face turns a real air-quality reading into a monster (Frank…) and a city, then lets the user fight Frank… with six fictional, deterministic interventions. The Battle Arena is a Vite + React single-page app plus a small set of server-side functions that hold secrets.

The design follows one principle: **real data sets the starting mood, the simulation is a separate fiction.** The only link between them is a single lookup, `getInitialThreat`, produced by a static threat mapping from the reading's AQI category. The simulation never sees air-quality data.

### Arena redesign (creature system, this revision)

This revision replaces the single-face Frank… with a five-form creature system and an explicit Deploy interaction. It is additive to the architecture above, not a rewrite: `runSimulation`, `composeVisualState`'s numeric parameters, the provider chain, and the AI layer are unchanged. Summary of what changes:

- **Fixed starting form, downward-only progression.** The reading's AQI category still produces one number, `initialThreatLevel`, through the existing Threat_Mapping lookup. The same lookup now also produces `startFormIndex` (1 to 5) from a new `Start_Form_Mapping` in `src/data/creatureForms.js`. The form can only move from `startFormIndex` down to 1 during a battle, driven only by the Simulation_Result's `improvementPercentage`, never by AQI data again.
- **Explicit Deploy.** Toggle and slider changes only edit a `Staged_Selection`; nothing animates or recomputes until the user presses Deploy on that Intervention_Card. This is implemented as a new arena reducer state layered next to the existing `useArena` selections, not a change to `runSimulation`.
- **Pure creature state machine, timers in a hook.** A new pure reducer in `src/visuals/creatureStateMachine.js` computes animation state (dormant, idle, attack, hurt, transformation, defeat) from events. A new hook, `useCreatureAnimation`, owns every timer and dispatches events into the reducer.
- **City atmosphere tiers and per-intervention response effects.** The initial threat now also selects a discrete `cityAtmosphereTier` (0 to 4) that caps ambient particles; existing continuous city values (smog, light, sky tint) are unchanged. Each Intervention gets one short, non-looping SVG/CSS response effect played only on a successful Deploy.
- **Renderer abstraction.** Creature drawing is moved behind a `CreatureRendererRegistry` keyed by form id, so the SVG prototype art can be replaced by raster art later without touching the state machine or the reducer.
- **Five distinct creatures, battle choreography, themed abilities, hero layout.** Each form has its own anatomy, face type, aura and motion profile behind one stable renderer contract. Deploy plays a fixed sequence of named beats. The six interventions are shown as Halloween ability cards that keep their real names and explanations. The stage is the full-width hero, with the ability tray docked to it. See the subsections of "Arena Redesign: Creature System".
- **AI unaffected.** No creature field is added to the AI facts builder in this revision (Requirement 37.7).

The full design for this system is in the section "Arena Redesign: Creature System" after Components and Interfaces: Battle Arena visuals. The rest of this document (provider research, AI layer, server architecture, etc.) is unchanged by this revision except for the explicit notes added there.

### Living Scene upgrade (cinematic creature and city, this revision)

A tightly scoped, decorative visual upgrade on top of the creature system (Requirements 39 to 45). The creature rises out of fog when it first appears, roams slowly while idle, the city is covered by layered drifting fog banks that follow the composed smog value, a Deploy hit adds a dark smoke puff and a fog pulse, a Transformation hides behind a dark smoke burst, and a win ends with the creature retreating into smoke, the fog sliding away and a soft warm glow rising. Decisions (final): no prerecorded video or WebM, SVG plus Framer Motion plus CSS only, desktop and web only, no randomness, no new live region, no AI. Unchanged: the simulation engine, the provider architecture, the battle timing rules, the Deploy rules, the Creature_State_Machine semantics, the defeat lock, the data separation, the renderer registry, the HUD and the ability tray. The final submission video is a screen recording of the app. The design is in the section "Living Scene (cinematic creature and city)" after "Arena Redesign: Creature System".

Date context: the schedule was re-baselined on Fri 27 Nov 2026 (D12). The internal target is a playable, polished MVP by Sun 29 Nov evening. Mon 30 Nov is buffer. Submission is Thu 3 Dec 2026, and Fri 4 Dec is an emergency buffer only. See the Implementation Sequence.

### Status of decisions

The user has approved decisions D1 to D14 (see the Decision log in section O.2). In short: WAQI is a conditional primary provider, used only if the time-boxed spike and terms check clear it for a public demo (no email to WAQI this sprint, no WAQI caching); Gemini sits behind a thin replaceable adapter with a full mock mode; deployment is Vercel with a Vite dev proxy; Vitest and React Testing Library are approved and fast-check is deferred; the MoSCoW tiers below are approved; Frank… and the city use AI-generated original raster art plus SVG/CSS intervention visuals; and the Kiro steering files and hooks are approved. `requirements.md` has been reconciled with these decisions. Only the remaining open points are listed in section O.1 and O.1b.

### Goals

- A visually striking, responsive, story-driven arena that works on a 320 px phone and a desktop.
- A real, honestly labelled air-quality reading (station-measured when possible, modelled when not, demo only as an explicit last resort).
- A pure, tested simulation and a pure, tested visual-state composer.
- AI explanations and missions that cannot introduce numbers, with a full offline mock.
- No secret in the client bundle or repository.
- A visible Kiro workflow (specs, steering, hooks) that judges can see in the repo.
- (This revision) A five-form creature that starts at a form fixed by real air quality and transforms downward only through explicit Deploy actions on a fictional simulation, never upward except on Reset or a new location.

### Non-goals

- Forecasting, health advice, or any claim that interventions change real AQI.
- Multiple AQI standards, computed AQI, unit conversion, user accounts, analytics, persistence of readings.
- A generic multi-provider failover framework (one primary, one secondary, one demo).
- Canvas, WebGL or three.js. The scene is layered raster art (WebP with PNG fallback) plus SVG and CSS elements.
- Visual non-goals: no WebGL, Canvas or Three.js, no additional characters, and no unrelated visual features beyond Frank…, the layered city and the six SVG/CSS intervention visuals.
- Automatic AI requests on slider changes. Strategy explanations and missions are produced only on explicit user action (see the AI layer).
- Implementing OpenAQ or CPCB in the MVP. OpenAQ gets a 30 to 45 minute feasibility check and is skipped unless a suitable no-computed-AQI path exists (D13). CPCB is not built.
- Adding fast-check or any other test library beyond Vitest and React Testing Library (fast-check is an optional later upgrade).

### MoSCoW scope for 3 Dec

| Req | Topic | Tier | Scope note |
|---|---|---|---|
| 1 | Enter arena | Must | Neutral state before a location is chosen |
| 2 | Arsenal of six | Must | |
| 3 | Toggle and intensity | Must | |
| 4 | Simulation engine | Must | Built and tested first |
| 5 | Immediate updates | Must | Live region included |
| 6 | Frank visual response | Must | Layered raster art with an SVG placeholder as guard |
| 7 | City restoration | Must | Six SVG/CSS intervention elements over raster city layers |
| 8 | Results dashboard | Must | |
| 9 | Contribution chart | Must | Recharts plus text table |
| 10 | AI explanations | Must (mock, on explicit action), Should (live LLM) | Mock path is complete before any LLM work. No automatic strategy requests |
| 11 | Missions | Must (mock), Should (live LLM) | Explicit "Generate mission" action only |
| 12 | Reset | Must | |
| 13 | Integrity and labelling | Must | Includes the Score display and labelling rules |
| 14 | Responsive layout | Must | |
| 15 | Visual design and motion | Must (reduced motion basics), Should (polish, parallax drift) | |
| 16 | Architecture and tests | Must (the BLOCKING set in Implementation priority and blocking policy), Should (full sweeps beyond the essentials), Could (exhaustive list) | Vitest and React Testing Library; deterministic sweeps instead of fast-check |
| 17 | Provider architecture | Must (minimal interface and registry) | Failover is one fixed chain |
| 18 | Normalized reading | Must | |
| 19 | Provenance display | Must | |
| 20 | Location search | Must (search, geolocation button), Could (combobox polish beyond ARIA basics) | Open-Meteo geocoding |
| 21 | Pollutant info | Must | Sub-index labelling for WAQI |
| 22 | AQI standards | Must (US EPA only as displayed standard) | No computed AQI and no additional standards in the initial implementation (Deferred) |
| 23 | Separation and initial threat | Must | |
| 24 | Data states and fallback | Must | |
| 25 | Payload validation | Must | Handwritten validators |
| 26 | API security | Must | |
| 27 | Caching and terms | Should | WAQI data is not cached (`no-store`, in-flight de-duplication and component state only); no cache TTL |
| 28 | Non-functional | Must (keyboard operability, labels, contrast, reduced motion, no horizontal scroll), Should (advanced a11y refinements, extended QA matrices) | |

The schedule re-baseline of 27 Nov moved non-essential items from Must to Should or Could. This is an overhead reduction, not removal: the requirements text is unchanged and the deferred items stay documented in the conflict sections.

**Approved (D5).** Must is a delivery commitment and is completed end-to-end first. Should starts only after the core (all Must items) is stable. Could is deferred and not scheduled. No computed AQI and no additional AQI standards are built initially; US EPA is the only displayed standard.

## Provider Research and Recommendation

### Verified vs unverified

Verified means read from official documentation on 24 Nov 2026 (as supplied to this design). Everything else is marked UNVERIFIED and is checked in the time-boxed provider spike (27 Nov).

| Fact | Status | Source |
|---|---|---|
| WAQI APIs are free, require a token, and are subject to quota (default 1000 req/min, burst 60) | VERIFIED | [WAQI API terms](https://aqicn.org/api/tos/) |
| WAQI data may not be sold, used in paid apps or services, or redistributed as cached or archived data | VERIFIED | [WAQI API terms](https://aqicn.org/api/tos/) |
| WAQI requires attribution to the World Air Quality Index Project and the originating agency | VERIFIED | [WAQI API terms](https://aqicn.org/api/tos/) |
| WAQI public usage by for-profit companies needs agreement, by non-profits needs prior email notification | VERIFIED | [WAQI API terms](https://aqicn.org/api/tos/) |
| WAQI converts non-US agency values to the US EPA AQI scale | VERIFIED | WAQI widget and API pages |
| WAQI JSON shape, CORS, iaqi semantics, Indian station freshness | UNVERIFIED | Provider spike |
| OpenAQ v3 needs an API key (401 without), free tier 60 req/min and 2,000 req/h (429 beyond) | VERIFIED | [OpenAQ docs](https://docs.openaq.org) |
| OpenAQ returns raw per-sensor measurements with no unified AQI; locations carry licences and attribution | VERIFIED | [OpenAQ docs](https://docs.openaq.org) |
| OpenAQ India coverage and freshness (CPCB-sourced stations) | UNVERIFIED | Not needed for MVP |
| Open-Meteo Air Quality needs no key for non-commercial use, is CAMS model data (about 11 km Europe, 0.4 degree global), gives `us_aqi`, `european_aqi` and pollutants in µg/m³, returns grid-cell coordinates and `utc_offset_seconds`, requires CAMS and Open-Meteo attribution | VERIFIED | [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api) |
| Open-Meteo Geocoding API is keyless and returns name, country, coordinates, timezone | VERIFIED | [Open-Meteo Geocoding](https://open-meteo.com/en/docs/geocoding-api) |
| Open-Meteo free-tier rate limits and browser CORS | UNVERIFIED | Spike; terms page |
| CPCB via data.gov.in: resource exists, uses an API key | PARTLY VERIFIED (community sources) | [data.gov.in](https://data.gov.in) |
| CPCB key issuance, limits, licence, field names, freshness, CORS | UNVERIFIED | Not a launch dependency |

### Comparison

| Dimension | WAQI | OpenAQ v3 | Open-Meteo AQ | CPCB / data.gov.in |
|---|---|---|---|---|
| Access | Free token (server-side) | Free API key (server-side) | None (non-commercial) | Free API key (server-side) |
| India coverage | Assumed good (UNVERIFIED) | Exists; CPCB coverage UNVERIFIED | Global grid, coarse (about 45 km) | Official Indian stations, UNVERIFIED |
| Freshness | Assumed near-hourly (UNVERIFIED) | Varies by station | Model, 15-minute current | `last_update` per station (UNVERIFIED) |
| Data type | station_measured | station_measured | modelled | station_measured |
| AQI standard | US EPA scale (converted) | None; any AQI is computed | US EPA and European | India NAQI context |
| Units | Sub-indices for pollutants (UNVERIFIED) | Concentrations per sensor | µg/m³ | min/max/avg per pollutant |
| Licence | Attribution; no cache/archive; no paid use | Per-location licence | Attribution to CAMS and Open-Meteo | GODL-India (UNVERIFIED) |
| Rate limits | 1000/min | 60/min, 2000/h | Not verified | Not verified |
| Payload complexity | Low: one call | High: locations then latest then sensors | Low: one call | Medium: filter and paginate |
| Effort | Low | High | Low | Medium to high |
| Risk | ToS fit, sub-index semantics | Effort, no AQI | Not a station reading | Unknown access and shape |

### Recommendation (conditional, D1 and D14)

WAQI is a conditional primary. It is not assumed to be approved for a public demo. It is used publicly only if its API terms, attribution, caching rules and public-demo suitability are verified in the time-boxed spike below. No email or notification is sent to WAQI this sprint. Implementation is never blocked on WAQI. The decision tree after this list governs what happens if WAQI is not cleared.

1. **Primary (only if cleared): WAQI** as the single station-measured provider. One call by coordinates returns a unified AQI, station name and coordinates, timestamp, dominant pollutant, pollutant values and the required attributions. It needs the least code in the short schedule.
2. **Secondary: Open-Meteo Air Quality**, explicitly labelled MODELLED, used when WAQI has no station within `MAX_STATION_DISTANCE_KM`, is stale or fails, and as the first real source if WAQI is not cleared.
3. **Geocoding: Open-Meteo Geocoding**, keyless, so every provider is queried by coordinates and browser geolocation feeds the same pipeline.
4. **Last fallback: Demo provider**, always labelled, always with a reason and a retry action.
5. **Not built this sprint**: OpenAQ gets a feasibility spike of at most 30 to 45 minutes and is skipped unless a suitable path without computed AQI exists (D13). It never blocks the Arena or core work. CPCB is not built.

Open-Meteo as the modelled secondary and as the geocoder stays part of the plan unless the user objects. It is always labelled "Modelled".

Candid risks with WAQI: the terms forbid use in paid apps and require agreement for for-profit public usage and notification for non-profit public usage; they forbid caching or archiving provider data; and the pollutant values are probably sub-indices rather than concentrations. The design handles each: no WAQI caching (`no-store`, only in-flight de-duplication and component state), an attribution component, no email or notification to WAQI this sprint (if public-demo suitability cannot be established, WAQI is not used publicly), and a `kind: 'subindex'` pollutant type.

### Provider decision tree

```mermaid
flowchart TD
    A["WAQI spike, early Fri 27 Nov, hard limit 3 hours, no email to WAQI"] -->|"checks 1-5 pass, terms recorded, public-demo suitability established"| B["WAQI cleared: primary (station-measured)"]
    A -->|"checks 1-5 pass, terms recorded, public-demo suitability NOT established"| G["Not cleared for public use: WAQI may be used locally only"]
    A -->|"any of checks 1-5 fails, terms forbid this use, or time limit reached with checks open"| N["WAQI not cleared"]
    G --> N
    N --> E["Open-Meteo Modelled, then Demo; no station-measured source, stated honestly in the UI"]
    O["OpenAQ spike, max 30-45 minutes, parallel, never blocks core"] -->|"suitable path without computed AQI"| P["Optional: OpenAQ as station-measured primary behind the same interface"]
    O -->|"no such path (default)"| Q["OpenAQ skipped this sprint"]
    B --> F["Chain: WAQI, Open-Meteo Modelled, Demo"]
    E --> I["Chain: Open-Meteo Modelled, Demo"]
```

#### Final provider chain

| Case | Primary | Secondary (labelled Modelled) | Last |
|---|---|---|---|
| WAQI cleared (spike checks pass and public-demo suitability established) | WAQI, station-measured | Open-Meteo, used when WAQI has no station within `MAX_STATION_DISTANCE_KM`, is stale beyond `STALENESS_THRESHOLD_MS`, or fails | Demo, explicit, labelled, with reason and retry |
| WAQI not cleared (default if anything is unclear) | none | Open-Meteo is the first real source and is always labelled Modelled | Demo, explicit, labelled, with reason and retry |

OpenAQ is not part of the default chain. It is added only if its 30 to 45 minute spike finds a suitable path without computed AQI, by swapping or adding one provider module under `src/providers/openAq/` plus its proxy route. Nothing else changes.

Rules for the tree:

- Whatever is unverified when the 3-hour limit is reached counts as failed for that check. There is no extension without the user's approval.
- WAQI is conditional, never assumed public-demo-approved. No email or notification is sent to WAQI this sprint. If public-demo suitability cannot be established, the public build uses Open-Meteo labelled Modelled or clearly labelled Demo Data. Implementation is never blocked on WAQI: the WAQI provider module may be built and used locally, and the app ships without it if it is not cleared.
- WAQI data is never cached: `Cache-Control: no-store`, only in-flight request de-duplication and the displayed reading in component state.
- OpenAQ gets a feasibility spike of at most 30 to 45 minutes. It is skipped this sprint unless a suitable path without computed AQI exists. It runs in parallel and must not block the Arena or core work. If OpenAQ is skipped, nothing further is needed. Computed AQI is out of scope (D5).
- When no station-measured source is available, the Air Quality Panel states plainly in a persistent note that no station-measured source is available, and every reading is labelled Modelled or Demo Data.
- Demo Mode is a labelled fallback only. If no real provider is viable, the Demo Banner always shows the reason, plus a retry action.

### Not redundant

| Provider | Role | Shown to the user as |
|---|---|---|
| WAQI | Real station observation | "Station-measured" |
| Open-Meteo | Coarse model estimate when no station exists or WAQI fails | "Modelled" |
| Demo | Keeps the game playable offline and in outages | "Demo Data" |

### Provider spike (time-boxed, hard limit 3 hours, must not block the core Arena)

The spike runs early (Fri 27 Nov), alongside the core Arena work, and never blocks it. Run a throwaway script (`scripts/providerSpike.js`, not shipped) and record results in one short note, `docs/provider-spike.md`. The spike has a hard limit of 3 hours of work. Checks 1-5, 8 and 9 decide WAQI. Checks 6 and 7 do not decide WAQI but are done within the same limit because they decide whether `/api/openmeteo` is needed. Art generation starts in parallel and is not part of this time-box. A separate OpenAQ feasibility check is limited to 30 to 45 minutes and is skipped unless a suitable path without computed AQI exists (D13).

| # | Check | Pass criterion |
|---|---|---|
| 1 | WAQI token | Token obtained and one successful `feed/geo:` call |
| 2 | Coverage | At least 5 of Delhi, Mumbai, Bengaluru, Kolkata, Chennai, Hyderabad, Pune, Lucknow return a station within `MAX_STATION_DISTANCE_KM` (25) |
| 3 | Freshness | `data.time` is younger than `STALENESS_THRESHOLD_HOURS` (3) in at least 4 of 5 of those cities, sampled twice within the time-box (the earlier "spread over the day" sampling is dropped because of the shorter schedule) |
| 4 | Shape | `status`, `data.aqi`, `data.city.geo`, `data.city.name`, `data.time.iso` and `data.iaqi` exist as assumed; note whether `aqi` can be `"-"` and which `iaqi` keys are missing |
| 5 | Pollutant semantics | `iaqi.pm25.v` values are at most 500 and consistent with sub-indices, not µg/m³ |
| 6 | CORS | Record whether a browser `fetch` to `api.waqi.info` succeeds (informational; the proxy is used regardless because of the token) |
| 7 | Open-Meteo | `current=us_aqi,...` and geocoding both work from the browser (CORS) |
| 8 | WAQI terms recorded | The note records: attribution wording, no cache or archive, no use in paid apps or services, for-profit versus non-profit public-use rules, and any agreement or notification obligations (recorded only; no email is sent to WAQI this sprint). Terms are re-read from the live page on the day, not taken from this design |
| 9 | Public-demo suitability | The note records whether a public hackathon demo is acceptable under the terms and who the "operator" is. If this cannot be established, WAQI is not cleared |

**Gate before relying on WAQI publicly.** WAQI is cleared for the public build only if checks 1-5 pass, checks 8 and 9 are recorded, and public-demo suitability is established. If check 9 is unclear, WAQI is not cleared: it may be used for local development only, and the public build uses Open-Meteo labelled Modelled or clearly labelled Demo Data. This is never a silent assumption, and no email is sent to WAQI this sprint.

**If WAQI is not cleared:** follow the provider decision tree above (chain: Open-Meteo Modelled, then Demo). The spike outcome is recorded in `docs/provider-spike.md`.


## Architecture

### System view

```mermaid
flowchart LR
    subgraph Browser["Browser (Vite + React)"]
        UI["features/ + components/"]
        Hooks["hooks/ (useAirQuality, useArena)"]
        Prov["providers/ (waqi, openMeteo, demo, resolveAirQuality)"]
        Data["data/ (aqiStandards, aqiCategory, threatMapping, disclaimers, interventions, missionTemplates)"]
        Vis["visuals/ (composeVisualState)"]
        Sim["simulation/ (runSimulation)"]
        AI["ai/ (client, mocks, validateAiOutput)"]
    end
    subgraph Server["Vercel Functions (api/)"]
        Waqi["GET /api/waqi"]
        AiFn["POST /api/ai"]
        Health["GET /api/health"]
    end
    OM["Open-Meteo (geocoding + air quality, keyless)"]
    WAQI["api.waqi.info"]
    LLM["LLM vendor (adapter)"]

    UI --> Hooks
    Hooks --> Prov
    Hooks --> Sim
    Hooks --> Vis
    Hooks --> AI
    Prov -- keyless --> OM
    Prov --> Waqi --> WAQI
    AI --> AiFn --> LLM
    Data --> Vis
    Data --> Prov
```

### Data flow: location to render

```mermaid
sequenceDiagram
    participant U as User
    participant S as LocationSearch
    participant G as Open-Meteo Geocoding
    participant R as resolveAirQuality
    participant W as /api/waqi
    participant M as Open-Meteo AQ
    participant V as composeVisualState
    U->>S: types "Pune"
    S->>G: search(name)
    G-->>S: candidates (name, region, country, lat, lon)
    U->>S: selects candidate
    S->>R: resolveAirQuality({lat, lon})
    R->>W: fetchCurrent
    alt fresh station within max distance
        W-->>R: reading (station_measured)
    else no station, stale or failure
        R->>M: fetchCurrent
        M-->>R: reading (modelled)
    else all fail
        R-->>R: demo reading with reason
    end
    R-->>V: initialThreatLevel (from category)
    Note over V: simulation improvement % joins here only
```

### Air-quality state machine

```mermaid
stateDiagram-v2
    [*] --> idle
    idle --> loading: location selected
    loading --> success: primary ok, fresh, within distance
    loading --> stale: primary stale and secondary also unavailable
    loading --> partial: primary ok, fields missing
    loading --> modelledFallback: primary no_station, stale or failed, secondary ok
    loading --> demoFallback: all real providers failed or offline
    success --> loading: retry or new location
    stale --> loading: retry or new location
    partial --> loading: retry or new location
    modelledFallback --> loading: retry or new location
    demoFallback --> loading: retry or new location
```

Rules enforced by `resolveAirQuality` (pure, injectable providers and clock):

- Demo is reachable only through a transition that carries a non-empty `reasons` array.
- Each real provider is attempted before demo (unless the browser is offline).
- A reading comes from exactly one provider. Values from two providers are never merged.

### Dependency rules

```
simulation/   imports nothing from src (only its own constants.js)
visuals/      imports only its own constants.js; it receives plain numbers as arguments
data/         pure data and pure functions; imports no React, no providers
providers/    imports data/ (standards, for validation range) only; never simulation
ai/           imports data/disclaimers.js and data/missionTemplates.js only
hooks/ features/ components/   compose everything and pass results as arguments
api/          imports api/_lib and src/ai/validateAiOutput.js (pure) only
```

An automated import-boundary test enforces these (see Testing Strategy).

## Components and Interfaces

### Folder layout

```
api/
  waqi.js  ai.js  health.js
  _lib/  handleWaqi.js  handleAi.js  validateWaqiQuery.js  validateAiRequest.js
         llmAdapter.js  prompts.js  rateLimit.js  errors.js  env.js
src/
  components/   AqiBadge, ProvenanceBadge, Disclaimer, Toggle, IntensitySlider, StatusBanner, LoadingSkeleton
  features/
    arena/        BattleArena, FrankView, FrankArt, FrankPlaceholder, CityScene, SceneLayers, ArtLayer, interventionElements/*
    arsenal/      Arsenal, InterventionCard
    results/      ResultsDashboard, ContributionChart
    location/     LocationSearch, UseMyLocationButton
    air-quality/  AirQualityPanel, PollutantList, DemoBanner
    ai-panel/     AiPanel (tabs: Current conditions, Strategy, Mission)
  simulation/   constants.js, runSimulation.js, deriveSeverityLevel.js
  visuals/      constants.js, composeVisualState.js
  providers/    airQualityProvider.js (JSDoc contract), registry.js, resolveAirQuality.js, normalized.js,
                waqi/ (client.js, validate.js, normalize.js), openMeteo/ (client.js, validate.js, normalize.js, geocode.js),
                demo/ (demoProvider.js)
  data/         aqiStandards.js, aqiCategory.js, threatMapping.js, disclaimers.js, interventions.js,
                missionTemplates.js, demoReadings.js
  ai/           aiClient.js, mockExplain.js, mockMission.js, validateAiOutput.js, buildFacts.js
  hooks/        useAirQuality.js, useArena.js (reducer), useExplanations.js, useReducedMotionPreference.js
  utils/        clamp.js, haversine.js, formatNumber.js
  assets/       art/ (fixed list of WebP files with PNG fallbacks, see Art plan); provenance in docs/art-provenance.md
```

`src/visuals/`, `src/hooks/` and `api/` are not all listed in requirement 16.2; see section O.1.

### Provider interface (minimal)

```js
/**
 * @typedef {Object} AirQualityProvider
 * @property {string} id                       // 'waqi' | 'openMeteo' | 'demo'
 * @property {'station_measured'|'modelled'|'demo'} dataType
 * @property {{name:string, url?:string}[]} attribution
 * @property {(args:{lat:number, lon:number, signal?:AbortSignal}) => Promise<RawProviderResult>} fetchCurrent
 * @property {(raw:RawProviderResult, ctx:{lat:number, lon:number, now:Date}) => NormalizeOutcome} normalize
 */
// RawProviderResult = { ok:true, payload:unknown } | { ok:false, code:ErrorCode, retryAfterSec?:number }
// NormalizeOutcome  = { ok:true, reading:NormalizedAirQualityReading } | { ok:false, code:'invalid_response', detail:string }
```

Registry (`src/providers/registry.js`):

```js
export const PROVIDER_CHAIN = {
  primary: 'waqi',
  secondary: 'openMeteo',   // set to null to disable the modelled fallback
  last: 'demo',
};
```

Search is not part of the provider interface: city search is `geocode(name, signal)` in `providers/openMeteo/geocode.js`.

### `resolveAirQuality`

```js
/**
 * @param {{lat:number, lon:number, label?:string}} location
 * @param {{providers:Record<string,AirQualityProvider>, chain:typeof PROVIDER_CHAIN,
 *          now:Date, online:boolean, config:ResolveConfig, signal?:AbortSignal}} deps
 * @returns {Promise<AirQualityState>}
 */
export async function resolveAirQuality(location, deps) {}
```

```js
// AirQualityState (discriminated union on `status`)
{ status: 'idle' }
{ status: 'loading' }
{ status: 'success',          reading }
{ status: 'partial',          reading }                       // reading.warnings lists absent fields
{ status: 'stale',            reading }                       // only when the modelled secondary is unavailable
{ status: 'modelledFallback', reading, primaryOutcome: { code: 'no_station'|'stale'|ErrorCode, nearest?: { stationName, distanceKm } } }
{ status: 'noStation',        nearest, reasons }              // only when PROVIDER_CHAIN.secondary is null
{ status: 'demoFallback',     reading, reasons: ReasonEntry[], retryable: true }
// ReasonEntry = { providerId, code } ; ErrorCode = 'no_station'|'rate_limited'|'timeout'|'offline'|'invalid_response'|'upstream_error'|'unavailable'|'config_missing'
```

Algorithm:

1. If `!online`: return `demoFallback` with `reasons:[{providerId:'*', code:'offline'}]`.
2. Call primary. On `ok`, normalize and validate. If `distanceKm > MAX_STATION_DISTANCE_KM` treat as `no_station` and remember the nearest station. If `now - measuredAt > STALENESS_THRESHOLD_MS` treat as `stale` and keep the primary reading aside. Otherwise classify `success` or `partial` (some pollutants or fields absent) and return.
3. On `no_station`, `stale` or any primary error, call secondary (if configured). On success return `modelledFallback` with `primaryOutcome.code` set to `no_station`, `stale` or the error code.
4. If the secondary also fails and a stale primary reading was kept aside, return `stale` with that reading (labelled with the Stale disclaimer). Otherwise return `demoFallback` with every reason collected.

### Normalized_Air_Quality_Reading

```json
{
  "providerId": "waqi",
  "dataType": "station_measured",
  "stationName": "Alandi, Pune, India",
  "stationCoordinates": { "lat": 18.676, "lon": 73.897 },
  "distanceKm": 12.4,
  "measuredAt": "2026-11-24T09:00:00+05:30",
  "timezone": "+05:30",
  "retrievedAt": "2026-11-24T04:12:31.000Z",
  "reportedAqi": { "value": 152, "standardId": "us_epa" },
  "dominantPollutant": "pm25",
  "pollutants": [
    { "key": "pm25", "value": 152, "unit": "AQI sub-index (US EPA scale)", "kind": "subindex", "available": true },
    { "key": "pm10", "value": 88, "unit": "AQI sub-index (US EPA scale)", "kind": "subindex", "available": true },
    { "key": "no2",  "value": null, "unit": null, "kind": "subindex", "available": false }
  ],
  "attribution": [
    { "name": "World Air Quality Index Project", "url": "https://aqicn.org" },
    { "name": "Originating agency (from payload attributions)", "url": "..." }
  ],
  "licenceNote": "Subject to WAQI API terms: no caching or redistribution",
  "warnings": []
}
```

Rules: `reportedAqi` is `null` when the provider supplies none (WAQI `aqi: "-"`). `pollutants` always lists all six keys (`pm25, pm10, no2, so2, co, o3`) with `available:false` when absent. No unit conversion. `distanceKm` for modelled readings is the distance to the grid-cell centre and is labelled as such.

### Provider mapping

| Field | WAQI (assumed, spike-verified) | Open-Meteo |
|---|---|---|
| dataType | `station_measured` | `modelled` |
| AQI | `data.aqi` (number, or `"-"` meaning none) | `current.us_aqi` |
| standardId | `us_epa` | `us_epa` |
| station | `data.city.name`, `data.city.geo` | none; grid centre from `latitude`, `longitude` |
| time | `data.time.iso` (offset kept), `data.time.tz` | `current.time` plus `utc_offset_seconds` |
| dominant | `data.dominentpol` (sic) | the pollutant with the highest index is not provided; `dominantPollutant:null` |
| pollutants | `data.iaqi.{pm25,pm10,no2,so2,co,o3}.v`, kind `subindex`, unit `AQI sub-index (US EPA scale)` | `pm2_5,pm10,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide,ozone`, kind `concentration`, unit from `current_units` (µg/m³, including CO as returned) |
| attribution | `data.attributions[]` plus WAQI project | CAMS ENSEMBLE data provider plus Open-Meteo |

Weather keys in WAQI `iaqi` (`t`, `h`, `p`, `w`) are ignored.

### Payload validation (handwritten, no zod)

Choice: handwritten validators in `validate.js` per provider. The shapes are small, zod adds bundle weight and a dependency, and handwritten validators are easy to property-test.

Common helpers: `isFiniteNumber`, `isNonNegative`, `isIsoLikeTimestamp`.

WAQI rules:

- `status === 'ok'` and `data` is an object, else `invalid_response` (an `error` status with `Over quota` maps to `rate_limited`, `Unknown station` to `unavailable`).
- `data.aqi` is a finite number in 0..500, or the string `"-"` (becomes `reportedAqi:null`). Any other value is `invalid_response`.
- `data.city.geo` is a two-number array with valid lat/lon, else coordinates are absent and `distanceKm` is `null` (reading is rejected as `no_station`, because distance cannot be proven).
- `data.time.iso` parses and is not more than `CLOCK_SKEW_ALLOWANCE_MS` in the future, else timestamp invalid (UI shows "Timestamp unavailable").
- Each `iaqi.<key>.v` is optional. If present it must be finite and non-negative; otherwise the pollutant is `available:false` with a warning `invalid_reading:<key>`.
- Unknown keys are ignored.

Open-Meteo rules: `current` object exists; each pollutant is finite and non-negative or null; `us_aqi` is finite in 0..500 or null; `latitude`/`longitude` finite.

## Components and Interfaces: AQI standards and threat

### AQI standard and category interpretation

`src/data/aqiStandards.js`:

```js
export const AQI_STANDARDS = {
  us_epa: {
    id: 'us_epa', name: 'US EPA AQI',
    max: 500,
    categories: [
      { id: 'good', label: 'Good', min: 0, max: 50 },
      { id: 'moderate', label: 'Moderate', min: 51, max: 100 },
      { id: 'usg', label: 'Unhealthy for Sensitive Groups', min: 101, max: 150 },
      { id: 'unhealthy', label: 'Unhealthy', min: 151, max: 200 },
      { id: 'very_unhealthy', label: 'Very Unhealthy', min: 201, max: 300 },
      { id: 'hazardous', label: 'Hazardous', min: 301, max: 500 },
    ],
  },
  // Could: in_naqi (Good, Satisfactory, Moderate, Poor, Very Poor, Severe), usable only when a provider reports an NAQI value.
};
```

`src/data/aqiCategory.js`:

```js
/** @returns {{ok:true, index:number, category:{id,label}} | {ok:false, reason:'out_of_range'|'unknown_standard'|'not_a_number'}} */
export function interpretAqi(value, standardId) {}
```

Pure, no React, no providers. `categorySeverityIndex` (0 = best) is monotone in the value.

India honesty: WAQI and Open-Meteo both report on the US EPA scale. Indian users see US EPA categories, labelled "US EPA AQI" next to every value, with a note "This is not the Indian CPCB National AQI." Values are never converted or relabelled.

### Threat mapping

`src/data/threatMapping.js`:

```js
export const NEUTRAL_THREAT_LEVEL = 40;     // no category available
export const CALM_THREAT_MAX = 20;          // req 6.10
export const DEMO_THREAT_LEVEL_SOURCE = 'category of the demo reading';
export const THREAT_BY_CATEGORY = {
  us_epa: { good: 10, moderate: 30, usg: 50, unhealthy: 70, very_unhealthy: 85, hazardous: 100 },
};
export function getInitialThreatLevel(reading) {}   // 0..100, pure; reading without AQI -> NEUTRAL_THREAT_LEVEL
```

Threat is non-decreasing in category severity. Good maps to 10, at or below `CALM_THREAT_MAX`.

## Components and Interfaces: Visual state

### Composer

`src/visuals/composeVisualState.js` (pure, imports no React and no providers; receives plain numbers):

```js
/**
 * @param {number} initialThreatLevel 0..100
 * @param {number} simulatedImprovementPct 0..100
 * @param {{activeElementIds:string[]}} [scene]
 * @returns {{ effectiveThreat:number, frankPowerLevel:number, frank:FrankVisualState, city:CityVisualState }}
 */
export function composeVisualState(initialThreatLevel, simulatedImprovementPct, scene) {}
```

Constants (`src/visuals/constants.js`):

```js
export const MAX_WEAKEN_FACTOR = 0.9;   // at 100% improvement, threat falls to 10% of initial
export const MAX_SMOKE_ELEMENTS = 12;
export const EXPRESSION_THRESHOLDS = { menacing: 0.8, angry: 0.6, strained: 0.4, weak: 0.2 }; // below weak: 'calm'
```

Formulas with `t = clamp(initialThreatLevel, 0, 100)`, `p = clamp(simulatedImprovementPct, 0, 100) / 100`:

- `effectiveThreat = t * (1 - p * MAX_WEAKEN_FACTOR)`
- `e = effectiveThreat / 100`
- `frankPowerLevel = round(effectiveThreat)`

`effectiveThreat` is non-decreasing in `t` and non-increasing in `p`. Every visual parameter below is a non-decreasing function of `e`, so monotonicity in both inputs holds by composition. At `p = 0`, `effectiveThreat = t`, which is the initial state.

Frank parameters:

| Parameter | Formula | e = 0 | e = 1 |
|---|---|---|---|
| scale | `0.55 + 0.45 * e` | 0.55 | 1.00 |
| smokeCount | `round(MAX_SMOKE_ELEMENTS * e)` | 0 | 12 |
| smokeDensity (opacity) | `0.15 + 0.7 * e` | 0.15 | 0.85 |
| glow | `0.1 + 0.9 * e` | 0.1 | 1.0 |
| eyeIntensity | `0.2 + 0.8 * e` | 0.2 | 1.0 |
| idleAmplitude (px) | `2 + 10 * e` | 2 | 12 |
| expression | threshold on `e` | calm | menacing |

City parameters:

| Parameter | Formula | Effect |
|---|---|---|
| smogOpacity | `0.05 + 0.75 * e` | Haze layers |
| skyTint | interpolate clean blue to toxic brown by `e` | Sky gradient stops |
| lightLevel | `1 - e` | Window lights on, street lamps, brightness |
| skylineContrast | `1 - 0.6 * e` | Distant layers visible |
| activeElementIds | from the simulation contributions (`contribution > 0`) | One element per intervention |

Calm state: Good maps to threat 10, so `e <= 0.1`, expression `calm`, a calm message is shown. Demo state: the demo reading is a normal reading with `dataType:'demo'`; its derived state is shown with a "Demo Data" tag. Victory: shown when `severityLevel === 'Minimal'`, with the text "Victory in the fictional simulation". Simulation baseline stays 100 and is independent of `t`.

## Components and Interfaces: Simulation engine

`src/simulation/runSimulation.js` imports only `./constants.js`.

```js
/**
 * @param {{id:string, active:boolean, intensity:number}[]} selections
 * @returns {{ baselineBurdenScore:number, simulatedBurdenScore:number, improvementPercentage:number,
 *             severityLevel:'Critical'|'High'|'Moderate'|'Low'|'Minimal',
 *             contributions:{id:string, intensity:number, contribution:number}[] }}
 */
export function runSimulation(selections) {}
```

Constants (fictional, illustrative):

```js
export const BASELINE_BURDEN_SCORE = 100;
export const DEFAULT_INTENSITY = 50;
export const MIN_INTENSITY = 0;
export const MAX_INTENSITY = 100;
export const DIMINISHING_RETURNS_K = 1.5;
export const EFFECTIVENESS_WEIGHTS = {            // FICTIONAL; weights sum to 1.00
  trafficReduction: 0.20, constructionDust: 0.12, wasteBurning: 0.16,
  cleanerEnergy: 0.22, industrialControls: 0.18, greenSpaces: 0.12,
};
export const KNOWN_INTERVENTION_IDS = Object.keys(EFFECTIVENESS_WEIGHTS);
export const SEVERITY_THRESHOLDS = [ ['Critical', 80], ['High', 60], ['Moderate', 35], ['Low', 15] ]; // else 'Minimal'
```

Algorithm:

1. Drop entries whose `id` is not in `KNOWN_INTERVENTION_IDS`. If an id repeats, the last entry wins.
2. `i = clampIntensity(intensity)` (integer 0..100, non-finite becomes 0), `x = i / 100`.
3. `f(x) = (1 - exp(-k x)) / (1 - exp(-k))`. This is 0 at 0, 1 at 1, increasing and concave (diminishing returns).
4. `contribution = active ? BASELINE * weight * f(x) : 0`.
5. `score = max(0, BASELINE - sum(contribution))`, `improvement = (BASELINE - score) / BASELINE * 100`.
6. `severityLevel` from thresholds.

Because the weights sum to 1 and `f <= 1`, the sum of contributions cannot exceed the baseline. A synergy term is omitted: it would risk breaking monotonicity and adds nothing the demo needs. `frankPowerLevel` comes from the composer, not the engine (req 4.14).

Worked example (k = 1.5, so f(0.25) = 0.403, f(0.5) = 0.679, f(0.75) = 0.869, f(1) = 1):

| Scenario | Contributions | Score | Improvement | Severity |
|---|---|---|---|---|
| None active | 0 | 100.0 | 0.0% | Critical |
| Traffic at 50 | 100 x 0.20 x 0.679 = 13.6 | 86.4 | 13.6% | Critical |
| Traffic at 50, Energy at 100 | 13.6 + 22.0 | 64.4 | 35.6% | High |
| All six at 50 | 100 x 1.00 x 0.679 = 67.9 | 32.1 | 67.9% | Low |
| All six at 100 | 100.0 | 0.0 | 100.0% | Minimal |

Tests: see properties 1-10.

## Components and Interfaces: Battle Arena visuals

### Scene approach (no canvas, no WebGL; raster layers plus SVG/CSS, D6)

The scene is one layered composition. State changes (threat, improvement) move the same layers with transforms, opacity and a small set of filters. There is no separate artwork per state.

| Layer (back to front) | Technique |
|---|---|
| Sky plate | Raster gradient plate (`city-sky`), with a CSS colour overlay whose tint is driven by `skyTint`. CSS gradient is the fallback |
| Far haze | Raster haze texture (`haze-texture`) in 2 layers; only opacity and x-translation animate |
| Skyline far / mid / near | 3 raster skyline layers (`city-far`, `city-mid`, `city-near`) with slow horizontal drift (parallax-like). Brightness and saturation follow `lightLevel` |
| Window lights | SVG/CSS rects over the mid and near layers; the count turned on rises with `lightLevel` (deterministic pattern, no randomness) |
| Intervention elements | Six independent SVG/CSS groups (below), never raster |
| Near haze | One more haze texture layer over the street |
| Frank… | Raster body layer, optional eyes/glow and smoke layers, plus a small SVG expression overlay (see Frank… character) |
| Vignette and grain | CSS radial gradient overlay |

Six intervention elements, each a separate `<motion.g>` mounted with `AnimatePresence` when `contribution > 0`:

| Intervention | Element |
|---|---|
| Traffic reduction | Dedicated bus/EV lane with a bus and a small row of fewer cars |
| Construction dust control | Crane with netting and a water sprinkler arc |
| Waste-burning prevention | Fire extinguished (smoke stops), recycling bins appear |
| Cleaner energy | Wind turbines (rotation) and solar panels |
| Industrial controls | Factory stacks with scrubber caps and a filtered, lighter plume |
| Urban green spaces | Trees and a park patch |

### Frank… character

Frank… is composed from layers (decision D6):

- `FrankArt`: one AI-generated original raster body layer (transparent WebP with PNG fallback), plus optional separate eyes/glow and smoke layers.
- Expression overlay: a small SVG group of eyes, brow and mouth path variants (`calm, weak, strained, angry, menacing`) placed over the body. These are vector shapes, not per-state artwork.
- Smoke: up to `MAX_SMOKE_ELEMENTS` sprites that reuse the single smoke texture, rising and fading.
- `FrankPlaceholder`: a hand-authored SVG Frank (body blob, horns, eyes, mouth, arms) with the same props and the same expression overlay. It is the guard that keeps development unblocked.

`FrankView` picks `FrankArt` or `FrankPlaceholder` through the named constant `USE_RASTER_ART` and also falls back to the placeholder if a required image fails to load. Animation uses Framer Motion on `scale`, `opacity` and `y`, plus a CSS `filter` transition limited to `brightness` and `saturate` on the Frank body and sky plate. Blur is static and never animated. Idle bobbing amplitude comes from `idleAmplitude` and is disabled under reduced motion.

Reduced motion: `useReducedMotion()` from Framer Motion. When true, no looping animations (idle bob, smoke drift, turbine rotation, haze drift), state changes use a duration of `REDUCED_MOTION_TRANSITION_MS` (50), and count-up animations are replaced by direct values. Transition duration otherwise is `STATE_TRANSITION_MS` (700, within 400-1200).

### Art plan (approved, D6)

**Decision.** Frank… and the atmospheric city use AI-generated original raster artwork, complemented by SVG/CSS for the six intervention visuals. This replaces the earlier SVG-only decision. One set of layers is animated for every state.

**Fixed asset list** (in `src/assets/art/`, kebab-case names, WebP plus PNG fallback of the same name):

| File | Content | Size (px) | Format | Target size (WebP) |
|---|---|---|---|---|
| `frank-body` | Frank… body, neutral pose, transparent | 1024 x 1024 | WebP + PNG | 150 KB |
| `frank-eyes-glow` (optional) | Eyes and glow, transparent | 512 x 256 | WebP + PNG | 25 KB |
| `frank-smoke` (optional) | Smoke wisp texture, reused as many sprites | 512 x 512 | WebP + PNG | 35 KB |
| `city-sky` | Sky/background gradient plate, opaque | 1920 x 1080 | WebP + PNG | 90 KB |
| `city-far` | Distant skyline, transparent | 1920 x 480 | WebP + PNG | 50 KB |
| `city-mid` | Mid skyline, transparent | 1920 x 480 | WebP + PNG | 70 KB |
| `city-near` | Near skyline and street, transparent | 1920 x 480 | WebP + PNG | 80 KB |
| `haze-texture` | Tileable haze/smoke texture, reused | 512 x 512 | WebP + PNG | 40 KB |

Total WebP budget: 600 KB (the sum of the targets is 540 KB). The PNG files are fallbacks only and are not downloaded by browsers that support WebP (via `<picture>`), so they do not count towards the transfer budget. If the optional layers are not produced, the body and sky are enough.

**Generation guidance (originality and provenance).**

- Describe the character from scratch: a fictional smog-and-soot monster with glowing eyes, dark atmospheric horror-comic mood, centred, plain background for easy cut-out. Describe the city as a generic fictional skyline.
- Do not name copyrighted characters, franchises, studios or living artists in prompts. Do not include real logos or recognisable real landmarks.
- Choose a generation tool whose licence permits public, hackathon and demo use of the outputs. Check and record the licence text and date before generating the final assets. The art tool choice is an open item.
- Record in `docs/art-provenance.md`, for each file: prompt, tool and version, date, seed if available, manual edits (cut-out, colour grading) and a link to or copy of the licence terms.
- Review each output for resemblance to existing characters before accepting it.

**Fallback plan.** `FrankPlaceholder` and the CSS/SVG city layers are the default, so development is never blocked. Art generation starts immediately on Fri 27 Nov in parallel with the spike. Checkpoints after the re-baseline (D12): the SVG placeholder Frank… comes first and final art is used only when available; first candidates are reviewed on Sat 28 Nov; **art generation and selection freeze at the end of Mon 30 Nov**; **final asset integration freezes at the end of Tue 1 Dec**; there is no art redesign after the freeze. The integration swap is a small change because `FrankView` already selects between `FrankArt` and `FrankPlaceholder`. If art is not good enough or not ready by the freeze, the app ships with the placeholder and the raster art becomes a Could.

**Animation of layers.** Frank scales, fades and bobs by `effectiveThreat`. Smoke sprites are added or removed up to `MAX_SMOKE_ELEMENTS`. Skyline layers drift slowly and change brightness and saturation by `lightLevel`. Haze layers change opacity by `smogOpacity`. Only transforms, opacity and the two named filters animate. The expression overlay swaps path variants.

**Loading and preload.** Use `<picture>` with a WebP `source` and a PNG `img`, with explicit `width` and `height` to avoid layout shift. `city-sky` and `frank-body` are preloaded (`<link rel="preload" as="image">` in `index.html`) and marked high priority. The other layers use `decoding="async"` and load without blocking first render. Until the images load, the CSS gradient and the placeholder Frank are shown, so there is no blank scene. A named constant `ART_LOAD_TIMEOUT_MS` sets how long to wait before staying with the placeholder.

**Accessibility.** Art layers are decorative (`alt=""`, `aria-hidden`). The arena container has one dynamic text alternative, for example: "Frank…, a fictional pollution monster, looking menacing. Simulated power 52." Expression is not conveyed by art alone, because the power level and the status text are shown as text.

**Reduced motion.** With `prefers-reduced-motion: reduce`, drift, idle bob, smoke motion and haze motion are off, and state changes use `REDUCED_MOTION_TRANSITION_MS`. Static art still renders.

**Intervention visuals** remain SVG/CSS (see the table above) so each can be added and removed independently without extra raster assets.

### Layout wireframes

Superseded for the arena page by "Visual hierarchy: creature and haunted city as the hero" in the Arena Redesign section. The wireframes below are kept as the earlier baseline.

Mobile (below 768 px, single column; Frank and the score stay visible via a sticky header):

```
+--------------------------------+
| FRANK…  [Pune - Station-measured]|  <- sticky: location + ProvenanceBadge
| Simulated burden 64.4  Power 52 |  <- sticky mini stats
+--------------------------------+
|        ARENA (min 40vh)        |
|   skyline + city + Frank…      |
+--------------------------------+
| Location search  [Use my loc]  |
| Air quality panel (provenance) |
+--------------------------------+
| Arsenal: 6 intervention cards  |
+--------------------------------+
| Results dashboard + chart      |
+--------------------------------+
| AI: [Conditions|Strategy|Mission]|
|  [Explain my strategy]         |
|  [Generate mission]            |
| [Reset]                        |
+--------------------------------+
```

Desktop (768 px and above):

```
+------------------------------------------------------------+
| FRANK…   [Location search........] [Use my location]       |
+-------------------------------------+----------------------+
|                                     | Air quality panel    |
|     ARENA (Frank + city)            | (provenance, pollut.)|
|                                     +----------------------+
|                                     | Results dashboard    |
+-------------------------------------+ Contribution chart   |
| Arsenal (6 cards, 3 x 2)            +----------------------+
|                                     | AI panel (3 tabs)    |
+-------------------------------------+----------------------+
```

### Component tree

```
App
 └ BattleArena
    ├ LocationSearch (UseMyLocationButton)
    ├ AirQualityPanel (ProvenanceBadge, StatusBanner/DemoBanner, PollutantList, Disclaimer)
    ├ ArenaStage
    │   ├ CityScene (SceneLayers, ArtLayer x n, interventionElements/*)
    │   └ FrankView (FrankArt | FrankPlaceholder, expression overlay)
    ├ Arsenal (InterventionCard x6: Toggle, IntensitySlider)
    ├ ResultsDashboard (Disclaimer)
    ├ ContributionChart (visually hidden table)
    ├ AiPanel (tabs: Conditions, Strategy, Mission)
    └ ResetButton, LiveRegion
```

### Four-category visual language

| Category | Label | Icon/shape | Pattern and border | Colour family |
|---|---|---|---|---|
| Station-measured | "Station-measured" | Tower/antenna | Solid border | Teal |
| Modelled | "Modelled" | Grid cell | Dashed border | Amber |
| Demo | "Demo Data" | Flask | Diagonal stripes | Grey-violet |
| Simulated | "Simulated" | Ghost/spark | Dotted border, glow | Magenta |

Simulation values use a unit "score points" and never appear inside the AQI badge. Distinction never relies on colour alone: label, icon, border style and pattern all differ. All text meets 4.5:1 on its background; badge backgrounds are chosen from a contrast-checked palette in `tailwind.config.js`.

### Score display and labelling rules

Three different numbers appear in the arena. They are never combined, compared or shown in one badge. This implements requirements 13.1, 13.2, 13.5 and 23.1, 23.10.

| Concept | Heading and label copy | Placement | Visual language | Source of the number |
|---|---|---|---|---|
| (a) Actual AQI | Heading "Actual air quality". Value label "Actual AQI (US EPA) - Station-measured", or "- Modelled", or "- Demo Data". Tooltip: "Reported by the data source. Not changed by the simulation." | Air Quality Panel only, with the provenance badge | AQI category colours with category name, data-type icon and border (tower, grid cell or flask) | `reading.reportedAqi` |
| (b) Simulated burden score | Heading "Simulated burden". Unit "score points". Label "illustrative". Tooltip: "A fictional score from the battle. It is not an AQI." One-line disclaimer directly under the number: "Simulated burden does not measure or change real air quality" | Results Dashboard only, in its own panel | Magenta, dotted border, spark icon, no AQI colour scale and no category names. Severity uses the words Critical to Minimal in magenta tones | `simulatedBurdenScore` |
| (c) Frank's visual power | Label "Frank's power (fictional)". Tooltip: "A visual indicator drawn from the starting air-quality mood and the simulated improvement." | Arena stage and the sticky mobile header, as a separate row from (b) | Meter or bar with a ghost icon, no digits formatted like an AQI | `frankPowerLevel` from the composer |

Rules:

- Panels (a) and (b) are separate panels. (c) sits in the arena stage, never inside the Air Quality Panel or the dashboard score card.
- The simulated improvement is shown as "{n}% lower simulated burden". It is never shown as "improved air", "AQI reduced" or a percentage without the words "simulated burden".
- **Banned near the simulated score** (the Results Dashboard, the sticky mobile score, AI strategy text and missions): the word "AQI", "pollution reduced", "cleaner air" used as a claim, "improved AQI", "AQI reduced", "air quality improved". The copy-lint test (see Testing Strategy) checks UI source and mock data for these.
- The sticky mobile header may show the location with its provenance badge and the simulated score as two separate labelled items. They are never merged into one "score".
- The Illustrative disclaimer from `src/data/disclaimers.js` still appears on the Results Dashboard (req 13.3). The one-line note above is an extra short reminder and is also stored in `src/data/disclaimers.js`.

### Performance budget

| Item | Budget |
|---|---|
| Initial JS (gzip) | At most 250 KB (React, Framer Motion, Recharts, app) |
| Animated SVG nodes at once | At most about 150; smoke elements capped by `MAX_SMOKE_ELEMENTS` (12) |
| Animated properties | transform and opacity only; blur filters are static |
| Recomputation | `runSimulation` and `composeVisualState` under 1 ms; UI update within 100 ms |
| Raster art | At most 600 KB total WebP (fixed asset list in Art plan); preload only sky and Frank body |
| Lighthouse (mobile) | Performance at least 80, Accessibility at least 90 |

Recharts is lazy-loaded (`React.lazy`) if the bundle budget is exceeded.

## Arena Redesign: Creature System

This section is additive (see "Arena redesign" in the Overview). It defines the five-form creature, the Deploy interaction, the animation state machine, city atmosphere tiers, intervention response effects, and the renderer abstraction. It implements Requirements 29 to 38.

### Why this shape

**Fixed start, downward-only, driven by one derived number.** The existing architecture already reduces a reading to one number (`initialThreatLevel`) through a pure lookup. Reusing that lookup for `startFormIndex` keeps the "one number crosses the real/fictional boundary" property (Requirement 37.1) and needs no new dependency edge: `src/data/creatureForms.js` sits beside `threatMapping.js` and is read the same way, by a hook, never by `src/visuals/`.

**Staged vs. deployed as a second reducer, not a change to `runSimulation`.** `runSimulation` already takes a plain list of `{id, active, intensity}`. Keeping that contract and adding a thin "which of these are actually deployed" layer above it is less risky than changing the simulation's input shape, and it satisfies Requirement 4.17 (the engine imports nothing about Deploy).

**A pure state machine with timers pulled into a hook.** Mirrors the existing split between `composeVisualState` (pure) and `BattleArena`/`FrankView` (React). This is the only way to unit-test "hurt then transformation then idle" sequencing without `act()` and fake timers in every test.

### Data model: Creature_Form_Config (`src/data/creatureForms.js`)

```js
// Placeholder names and silhouettes; editable without touching any other module.
export const CREATURE_FORMS = [
  { formNumber: 1, id: 'wisp', name: 'Wisp', silhouetteKey: 'wisp', description: 'A thin, drifting wisp of haze.' },
  { formNumber: 2, id: 'haze', name: 'Haze', silhouetteKey: 'haze', description: 'A low, hunched cloud of haze.' },
  { formNumber: 3, id: 'wraith', name: 'Wraith', silhouetteKey: 'wraith', description: 'A tall, ragged smog wraith.' },
  { formNumber: 4, id: 'banshee', name: 'Banshee', silhouetteKey: 'banshee', description: 'A shrieking soot banshee with trailing fumes.' },
  { formNumber: 5, id: 'leviathan', name: 'Leviathan', silhouetteKey: 'leviathan', description: 'A hulking smog leviathan.' },
]
export const MIN_FORM_NUMBER = 1
export const MAX_FORM_NUMBER = CREATURE_FORMS.length // 5

// Same (standardId, categoryId) keys as src/data/threatMapping.js THREAT_MAPPING.
export const START_FORM_MAPPING = {
  us_epa: {
    good: 1, moderate: 2, unhealthySensitive: 3, unhealthy: 4, veryUnhealthy: 5, hazardous: 5,
  },
}

// Improvement_Percentage crossed to lower the form by one step. Strictly increasing,
// one fewer entry than CREATURE_FORMS, each below the Minimal-severity threshold (Req 30.12).
export const FORM_TRANSFORMATION_THRESHOLDS = [20, 40, 60, 80]

export function getStartFormIndex(standardId, categoryId) {
  return START_FORM_MAPPING[standardId]?.[categoryId] ?? null
}
```

`src/data/creatureForms.js` is config and lookup only. The target-form calculation is not in this module. It lives in `src/visuals/creatureProgression.js` (next section) so that `src/visuals/` imports nothing from `src/data/`.

#### Target form: `src/visuals/creatureProgression.js`

```js
// src/visuals/creatureProgression.js. Imports nothing. Pure and deterministic.
// Receives the config values as arguments (Requirement 38.2):
//   thresholds      = FORM_TRANSFORMATION_THRESHOLDS from src/data/creatureForms.js
//   minFormNumber   = MIN_FORM_NUMBER from src/data/creatureForms.js
// improvementPercentage is rounded to one decimal. The result is never below minFormNumber
// and never above startFormIndex.
export function getTargetFormNumber(startFormIndex, improvementPercentage, thresholds, minFormNumber) {
  const p = Math.round(Math.max(0, Math.min(100, Number(improvementPercentage) || 0)) * 10) / 10
  const crossed = thresholds.filter((t) => p >= t).length
  return Math.max(minFormNumber, startFormIndex - crossed)
}
```

Rules: `getStartFormIndex` is looked up with the same `(standardId, categoryId)` pair already computed by `src/hooks/initialThreat.js` for `getThreatForCategory`, so `initialThreat.js` is extended to return both numbers from one reading (see below), never two separate lookups that could disagree. `FORM_TRANSFORMATION_THRESHOLDS` must each be below the score at which `deriveSeverityLevel` returns `Minimal` (currently score < 15, i.e. improvement > 85), which holds for the defaults (20, 40, 60, 80).

### Extending `src/hooks/initialThreat.js`

```js
// getInitialThreat now also returns startFormIndex, from the same category lookup.
export function getInitialThreat(reading) {
  // ...unchanged aqi/category logic...
  return {
    initialThreatLevel: mapped.threatLevel,
    startFormIndex: getStartFormIndex(category.standardId, category.categoryId) ?? MIN_FORM_NUMBER,
    dataType, isBestCategory: category.isBestCategory, categoryName: category.categoryName,
  }
}
```

When no category is available (neutral/demo-without-category), `startFormIndex` is `null` and the arena renders the Dormant_State (Requirement 29.7) rather than falling back to a numeric form; `initialThreatLevel` keeps using `NEUTRAL_THREAT_LEVEL` as today.

### Arena interaction state: staged vs. deployed

`useArena` keeps its existing `selections` reducer (Toggle, Intensity) unchanged — this is the Staged_Selection. A new reducer, `useDeployment`, tracks what has actually been applied:

```js
// src/hooks/useDeployment.js
// state: { deployed: { [interventionId]: { intensity: number } }, battleOver: boolean }
export const DEPLOY_ACTIONS = { DEPLOY: 'deploy', WITHDRAW: 'withdraw', RESET: 'reset' }
// Reducer action: { type: 'deploy', id, intensity, selected, defeated }
//   selected = staged active flag, intensity = staged intensity, defeated = caller's lookahead result.
//   The reducer never computes defeated. It ignores the action (state unchanged) when battleOver,
//   the id is unknown, selected !== true, intensity is not a finite number > 0, or the intensity
//   equals the deployed intensity. Only an accepted Deploy sets battleOver = (defeated === true).
// Reset: createInitialDeploymentState() (also used on a new location). Withdraw is ignored while battleOver.
export function useDeployment() {
  // returns { deployed, battleOver, deploy, withdraw, resetDeployment }
  // deploy(id, intensity, { selected = false, defeated = false } = {})
  //   -> dispatch({ type: 'deploy', id, intensity, selected, defeated })
}
```

The approved deployment contract (`src/hooks/useDeployment.js`, do not change):

- Hook call: `deploy(id, intensity, { selected, defeated })`. Reducer action: `{ type, id, intensity, selected, defeated }`.
- `App` computes `defeated` as a pure lookahead before calling `deploy`: it builds `buildSimulationInput({ ...deployed, [id]: { intensity } })` (the current deployed map plus this id at this intensity), runs the deterministic simulation on it and checks `severityLevel === 'Minimal'`. The lookahead changes no state.
- The staged Toggle and Intensity_Slider state never triggers the simulation, the battle animation or defeat logic. The simulation input is always built from the deployed set only.
- A defeating result latches `battleOver` only when the reducer accepts that Deploy. Ignored Deploys (same intensity, not selected, intensity 0, unknown id, battle already over) never latch.
- Sequence: select or change an intervention, set the intensity (nothing happens to the battle), press Deploy, the intervention enters the deployed set, the simulation runs on the deployed set, the resulting improvement or defeat drives the creature (target form via `getTargetFormNumber`; the animation wiring is Task 8.8), and on defeat the reducer locks the whole control area (Deploy, Withdraw, Toggles, Sliders) until Reset or a new location. Reset and a new location call `resetDeployment`.

`App.jsx` builds the `runSimulation` input from `deployed` only (Requirement 32.1), not from `selections`:

```js
const simulationInput = KNOWN_INTERVENTION_IDS.map((id) => ({
  id, active: id in deployed, intensity: deployed[id]?.intensity ?? 0,
}))
const simulation = useMemo(() => runSimulation(simulationInput), [deployed]) // keyed on deployed only
```

`Deploy` on `InterventionCard` is enabled only when `selections[id].active && selections[id].intensity > 0 && !battleOver`, and calls `deploy(id, selections[id].intensity, { selected: selections[id].active, defeated })` (with `defeated` from the lookahead above) only when the staged intensity differs from the already-deployed one (Requirement 31.3, 31.4, 31.6). `Withdraw` is enabled only when `id in deployed && !battleOver`. While `battleOver` is true, the entire intervention control area is non-editable: every Deploy, every Withdraw, every Toggle and every Intensity_Slider carries `aria-disabled="true"`, stays focusable, and ignores activation and value changes (Requirements 30.9, 31.6, 31.16); the state ends only on Reset or a Selected_Location change. Deployment status text is derived: `"Not deployed"`, `"Deployed at N percent"`, or (when `selections[id].active && selections[id].intensity !== deployed[id]?.intensity`) `"Deployed at N percent, staged change not applied"` (Requirement 31.13). `battleOver` is a latch in the `useDeployment` reducer (not in `App.jsx`) that is set at once when a Deploy whose lookahead `defeated` flag is true is accepted by the reducer (before the creature reaches `defeat`, see "How the beats map to the state machine and hook"), and cleared only by Reset or a Selected_Location change. It is not derived from `creatureAnimationState`.

Reset (`ResetControl`) now calls `reset()` (selections), `resetDeployment()`, and the creature hook's `rebase` with the current `startFormIndex` and `improvementPercentage: 0` (Requirement 31.10). A location change does the same through the existing `reset()` call site in `App.jsx`'s `handleCandidateSelected`/`handleDeviceLocated`.

### Pure creature state machine (`src/visuals/creatureStateMachine.js`)

Imports nothing outside `src/visuals/`. Receives thresholds and duration constants as arguments or from `src/visuals/constants.js` only (Requirement 38.2).

```js
/**
 * @typedef {{ animationState:'dormant'|'idle'|'attack'|'hurt'|'transformation'|'defeat',
 *   formNumber:number, pendingFormNumber:number|null, queue:string[], hurtTier:'none'|'light'|'medium'|'heavy',
 *   phaseToken:number }} CreatureState
 */
// minFormNumber is passed in (MIN_FORM_NUMBER from src/data/creatureForms.js); src/visuals/ imports no src/data/.
export function createCreatureState(startFormIndex, minFormNumber) {
  return { animationState: startFormIndex == null ? 'dormant' : 'idle', formNumber: startFormIndex ?? minFormNumber,
    pendingFormNumber: null, queue: [], hurtTier: 'none', phaseToken: 0 }
}

export function creatureReducer(state, event) {
  switch (event.type) {
    case 'rebase':
      // Reset / new reading for the same or a new location. Only event that raises formNumber.
      return createCreatureState(event.startFormIndex, event.minFormNumber)
    case 'deployResolved': {
      if (state.animationState === 'defeat') return state
      if (state.animationState === 'dormant') return state // no numeric creature to animate (Req 29.7, 31.12 handled by caller)
      // Interrupt attack/hurt/transformation: commit pending form, discard queue, process as idle (Req 33.8).
      // The interrupted state is idle with hurtTier 'none', never the stale phase name with an emptied queue.
      const base = state.animationState === 'idle'
        ? state
        : { ...state, animationState: 'idle', formNumber: state.pendingFormNumber ?? state.formNumber,
            pendingFormNumber: null, queue: [], hurtTier: 'none' }
      // event.targetFormNumber already respects the minimum (getTargetFormNumber); never raise the form.
      const target = Math.min(base.formNumber, event.targetFormNumber)
      const hurtTier = hurtTierFor(event.scoreDecrease)
      const queue = []
      if (hurtTier !== 'none') queue.push('hurt')
      if (event.defeated) queue.push('defeat')
      else if (target < base.formNumber) queue.push('transformation')
      if (queue.length === 0) return base // no visible phase; the dashboard still updates. After an interruption base is idle with hurtTier 'none'
      const [first, ...rest] = queue
      return { ...base, animationState: first, pendingFormNumber: target, queue: rest, hurtTier,
        phaseToken: base.phaseToken + 1 }
    }
    case 'phaseEnded': {
      if (event.phaseToken !== state.phaseToken) return state
      // Only attack, hurt and transformation can end. Dormant, idle and defeat (terminal until rebase) ignore phaseEnded.
      const { animationState } = state
      if (animationState === 'dormant' || animationState === 'idle' || animationState === 'defeat') return state
      const [next, ...rest] = state.queue
      // Advancing the queue (for example hurt to transformation) does not change phaseToken.
      if (next) return { ...state, animationState: next, queue: rest }
      // No queued animation: return to idle with hurtTier 'none'. Only a finishing transformation commits the pending form.
      const formNumber = animationState === 'transformation' ? (state.pendingFormNumber ?? state.formNumber) : state.formNumber
      return { ...state, animationState: 'idle', formNumber, pendingFormNumber: null, queue: [], hurtTier: 'none' }
    }
    case 'attackTick':
      return state.animationState === 'idle' ? { ...state, animationState: 'attack', phaseToken: state.phaseToken + 1 } : state
    default:
      return state
  }
}
```

`hurtTierFor(scoreDecrease)` is a small pure step function using named thresholds (`HURT_TIER_LIGHT_MIN`, `HURT_TIER_MEDIUM_MIN`, `HURT_TIER_HEAVY_MIN` score points) in `src/visuals/constants.js`; a decrease at or below `HURT_NONE_MAX_DELTA` (0.05) is `none`.

Note on the `attack` phase ending: an `attackTick`-started `attack` phase has an empty `queue`, so its `phaseEnded` returns to `idle` directly, matching Requirement 33.11 (purely theatrical, no number changes).

Note on defeat: `defeat` is terminal until `rebase`, and it ignores `phaseEnded`, so nothing commits the pending form. During and after defeat `formNumber` stays the pre-Deploy form and `pendingFormNumber` holds the target. The creature view and the hook must choose the defeat animation and the rest pose from `animationState === 'defeat'`, and use `pendingFormNumber` (falling back to `formNumber`) to decide which form's defeat plays. They must not assume `formNumber` has been committed.

### Timers: `useCreatureAnimation` (`src/hooks/useCreatureAnimation.js`)

Owns every `setTimeout`. Pure reducer above is wrapped with `useReducer`; the hook schedules a `phaseEnded` event after the duration of whatever phase was just entered, and an `attackTick` interval while idle (cleared immediately if reduced motion is on, per Requirement 33.12).

The phase timer effect must re-arm whenever `animationState` changes, not only when `phaseToken` changes. `phaseToken` does not increment when the queue advances (for example hurt to transformation), so keying the timer on the token alone would leave the next phase without a `phaseEnded` timer. The effect depends on `state.animationState` and `state.phaseToken` and reads the duration for the newly entered phase.

```js
export function useCreatureAnimation(startFormIndex, minFormNumber, reduceMotion) {
  const [state, dispatch] = useReducer(creatureReducer, startFormIndex, (start) => createCreatureState(start, minFormNumber))
  // Rebase when startFormIndex changes identity (new reading for the same/new location) without a Deploy in between.
  const lastStart = useRef(startFormIndex)
  useEffect(() => {
    if (lastStart.current !== startFormIndex) {
      lastStart.current = startFormIndex
      dispatch({ type: 'rebase', startFormIndex, minFormNumber })
    }
  }, [startFormIndex, minFormNumber])
  useEffect(() => {
    if (state.animationState === 'dormant' || state.animationState === 'idle') return undefined
    const ms = reduceMotion ? REDUCED_MOTION_TRANSITION_MS : PHASE_DURATIONS_MS[state.animationState][state.hurtTier]
    const id = setTimeout(() => dispatch({ type: 'phaseEnded', phaseToken: state.phaseToken }), ms)
    return () => clearTimeout(id)
  }, [state.animationState, state.phaseToken, reduceMotion])
  useEffect(() => {
    if (state.animationState !== 'idle' || reduceMotion) return undefined
    const id = setInterval(() => dispatch({ type: 'attackTick' }), ATTACK_INTERVAL_MS)
    return () => clearInterval(id)
  }, [state.animationState, reduceMotion])
  const deployResolved = useCallback(
    (targetFormNumber, scoreDecrease, defeated) => dispatch({ type: 'deployResolved', targetFormNumber, scoreDecrease, defeated }),
    [],
  )
  const rebase = useCallback((nextStartFormIndex) => dispatch({ type: 'rebase', startFormIndex: nextStartFormIndex, minFormNumber }), [minFormNumber])
  return { ...state, deployResolved, rebase }
}
```

`App.jsx` imports `FORM_TRANSFORMATION_THRESHOLDS` and `MIN_FORM_NUMBER` from `src/data/creatureForms.js` and `getTargetFormNumber` from `src/visuals/creatureProgression.js`, and calls `deployResolved(getTargetFormNumber(startFormIndex, simulation.improvementPercentage, FORM_TRANSFORMATION_THRESHOLDS, MIN_FORM_NUMBER), previousScore - simulation.simulatedBurdenScore, defeated)` once per accepted Deploy (inside the Deploy handler, using the same lookahead simulation result that produced `defeated`, computed from the deployed map plus the requested Deploy, before the reducer runs; Task 8.8 wires this call), and calls `rebase(startFormIndex)` from the Reset and new-location handlers in place of relying on the identity-change effect (so Reset is instantaneous and does not wait for an effect tick).

### City atmosphere tiers (`src/visuals/constants.js`, `composeVisualState.js`)

```js
// Added constants.
export const CITY_ATMOSPHERE_TIER_THRESHOLDS = [20, 45, 65, 85] // initialThreatLevel crossed -> tier 1..4; below first -> tier 0
export const ATMOSPHERE_PARTICLE_CAP_BY_TIER = [0, 4, 8, 12, 16]
export const CREATURE_SMOKE_MAX = MAX_SMOKE_ELEMENTS // 12, unchanged, kept as its own named budget
export const RESPONSE_EFFECT_PARTICLE_MAX = 10
export const TOTAL_PARTICLE_MAX = 40 // >= CREATURE_SMOKE_MAX + max(ATMOSPHERE_PARTICLE_CAP_BY_TIER) + RESPONSE_EFFECT_PARTICLE_MAX
export const LIGHTNING_MIN_TIER = 3
export const LIGHTNING_MIN_INTERVAL_MS = 4500
export const LIGHTNING_GLOW_MS = 350
export const LIGHTNING_MAX_OPACITY = 0.25
export const RESPONSE_EFFECT_DURATION_MS = 900
export const HURT_NONE_MAX_DELTA = 0.05
export const HURT_TIER_LIGHT_MIN = 0.05
export const HURT_TIER_MEDIUM_MIN = 5
export const HURT_TIER_HEAVY_MIN = 15
export const PHASE_DURATIONS_MS = {
  hurt: { none: 0, light: 400, medium: 600, heavy: 800 },
  transformation: { none: 700, light: 700, medium: 700, heavy: 700 },
  attack: { none: 500, light: 500, medium: 500, heavy: 500 },
  defeat: { none: 1000, light: 1000, medium: 1000, heavy: 1000 },
}
export const ATTACK_INTERVAL_MS = 9000
```

`composeVisualState` gains `cityAtmosphereTier` (step function of `initialThreatLevel`, not of `effectiveThreat`, so it never changes mid-battle per Requirement 34.2) and `atmosphereParticleCount` (`round(ATMOSPHERE_PARTICLE_CAP_BY_TIER[tier] * e)`, same `e` as today, so it is non-decreasing in threat and non-increasing in improvement and never exceeds its tier's cap):

```js
export function composeVisualState(initialThreatLevel, simulatedImprovementPct, scene = {}) {
  // ...unchanged t, p, effectiveThreat, e...
  const cityAtmosphereTier = CITY_ATMOSPHERE_TIER_THRESHOLDS.filter((x) => t >= x).length
  const atmosphereParticleCount = Math.min(
    ATMOSPHERE_PARTICLE_CAP_BY_TIER[cityAtmosphereTier],
    Math.round(ATMOSPHERE_PARTICLE_CAP_BY_TIER[cityAtmosphereTier] * e),
  )
  return {
    /* ...unchanged fields... */
    city: { /* ...unchanged fields..., */ cityAtmosphereTier, atmosphereParticleCount },
  }
}
```

### Intervention response effects

Each of the six existing `interventionElements/*.jsx` files (the persistent environmental element) gets a sibling one-shot effect component, e.g. `TrafficResponseEffect.jsx`, rendered by `CityScene` only for one render pass right after a Deploy (an `AnimatePresence`-mounted element with a fixed `RESPONSE_EFFECT_DURATION_MS` exit, triggered by a short-lived id passed down from `App.jsx`, e.g. `lastDeployedId` cleared by a timeout owned by the same effect-trigger hook pattern as `useCreatureAnimation`, not by `CityScene` itself). The effect is `aria-hidden`, never loops, and under reduced motion is replaced by a static 100 ms highlight (a CSS class swap, no `motion.g`). This is separate from the persistent element (`contribution > 0`), which is unaffected and keeps working exactly as today.

Lightning: a `CityScene` sub-component renders an occasional full-width low-opacity flash when `cityAtmosphereTier >= LIGHTNING_MIN_TIER`, reduced motion is off, and a `setInterval`-free randomized-but-bounded scheduler (reusing the deterministic-no-`Math.random` pattern: a fixed pseudo-sequence seeded by tier, satisfying "at least `LIGHTNING_MIN_INTERVAL_MS` apart" deterministically) fires it; capped at `LIGHTNING_MAX_OPACITY` and `LIGHTNING_GLOW_MS`.

### Renderer abstraction

```js
// src/features/arena/creatureRenderers/registry.js
export function getCreatureRenderer(formId, kind = 'svg') {
  return (kind === 'raster' && RASTER_RENDERERS[formId]) || SVG_RENDERERS[formId] || SVG_RENDERERS.dormant
}
```

```js
/**
 * @typedef {{formId:string, targetFormId:string|null, animationState:string, hurtTier:string,
 *   aura:{scale:number, glow:number, smokeCount:number, smokeDensity:number, eyeIntensity:number, idleAmplitude:number},
 *   transitionSec:number, reduceMotion:boolean, phaseToken:number}} CreatureRendererProps
 */
```

`CreatureView` (replaces `FrankView`) resolves `aura` from `composeVisualState`'s existing `frank` object (unchanged field names), looks up the renderer via the registry, and itself owns the shared motion layer (`motion.g` wrapping scale/opacity/position per `animationState`), so a renderer swap never touches animation code (Requirement 35.3). The five SVG renderers are built the same way as the current `FrankPlaceholder` (deterministic shapes, `aria-hidden`), one silhouette per form; the Dormant_State renderer is a dim, static outline. `docs/art-provenance.md` gets one line marking these as "prototype SVG, Arena redesign" with today's date.

### Battle announcements and text alternative

```js
// src/features/arena/buildBattleAnnouncement.js — pure, no React.
export function buildBattleAnnouncement(event) { /* returns a string containing "simulated"/"fictional" */ }
```

One combined announcement per Deploy (Requirement 36.5): e.g. "Deployed Traffic reduction at 60 percent. Simulated burden fell to 54.2. Frank… transformed into Haze (fictional)." `CreatureView` renders the `Creature_Text_Alternative` as the SVG `aria-label` (as today) plus a `role="status"` visible caption holding the latest `buildBattleAnnouncement` result in the existing `aria-live="polite"` region pattern used by `ResultsDashboard`.

### Per-form visual identity (five distinct Halloween creatures)

The five forms differ in anatomy (silhouette, limbs, face type, aura geometry) and in behaviour (idle loop, hurt recoil, transformation in/out, defeat). They do not differ only in scale, glow, smoke density or expression. The creatures below are the **default direction**. Every name, palette token, size multiplier, duration, style key and descriptor is a config field, so a later edit needs no component change. Placeholder names stay in `src/data/creatureForms.js` and keep the placeholder marker required by Requirement 29.10. The identity fields below are keyed by `id` (and `formNumber`).

#### Identity fields (config, not hard-coded in components)

Each entry of `CREATURE_FORMS` gains an `identity` object. Static, editable data lives in `src/data/creatureForms.js`. Motion style keys and amplitudes live in `src/visuals/creatureMotionProfiles.js` (a pure constants module that imports nothing; the state machine and the data module never import each other, and the React motion layer reads both).

```js
// src/data/creatureForms.js (addition). All values are editable placeholders.
identity: {
  silhouetteId: 'wisp',               // unique across forms; selects the renderer body path set
  faceType: 'hollow-pair',            // 'hollow-pair' | 'drifting-many' | 'hood-slits' | 'scream-mouth' | 'furnace-maw'
  auraType: 'ember-trail',            // 'ember-trail' | 'ground-fog' | 'cloak-tail' | 'hair-shock' | 'stack-smoke-ember-rain'
  motionSignature: 'flicker-bob',     // key into creatureMotionProfiles.js
  relativeSize: 0.28,                 // creature height as a fraction of stage height (config number)
  footprint: { widthFactor: 0.22, anchorX: 0.5, groundY: 0.78 }, // stage footprint, fractions of stage size
  palette: { body: 'wispBody', accent: 'wispFlame', eye: 'wispEye', aura: 'wispEmber', outline: 'wispOutline' }, // token names
  descriptor: 'A small lantern-ghost flame that bobs above the rooftops.', // feeds Creature_Text_Alternative
  differsFrom: 'Only form with no limbs and no ground contact; the smallest and the only flame-shaped body.',
}
```

`palette` values are token names resolved by the arena theme (see "Theme tokens" below), never hex literals inside components. The `descriptor` text is plain static text, always followed by "fictional" in the text alternative (Requirement 29.10).

#### The five forms (default direction)

| # | Id and default name | Silhouette (anatomy) | Face type | Aura / emitter geometry | Motion signature | Relative size and footprint |
|---|---|---|---|---|---|---|
| 1 | `wisp` Wisp | Floating teardrop flame inside a faint lantern-glass outline. No limbs, no ground contact | `hollow-pair`: two tiny hollow eyes (or none at the lowest eye intensity) | `ember-trail`: one point emitter below the body, small sparks that rise and drift | `flicker-bob`: vertical bob with irregular flame flicker | 0.28 of stage height. Narrow, floats at mid-height above the skyline |
| 2 | `haze` Haze | Low, wide, sprawling shroud with a sheet-ghost fringe along the lower edge. Hugs the ground. No limbs | `drifting-many`: three to five faint eyes that drift inside the mist body | `ground-fog`: a wide line emitter along the ground; fog creeps along the street | `creep-drift`: slow horizontal spread and contract, eyes wander | 0.30 of stage height, 0.70 of stage width. Lies across the street |
| 3 | `wraith` Wraith | Tall hooded reaper-like spectre with a tattered cloak and two long arms ending in claws. No legs, the cloak tapers | `hood-slits`: two glowing eye slits under a dark hood, no mouth | `cloak-tail`: a trailing emitter at the cloak hem; smoke streams behind the movement direction | `glide-sway`: slow lateral glide with a pendulum sway of the cloak | 0.62 of stage height. Narrow and tall, stands between two buildings |
| 4 | `banshee` Banshee | Wailing spectral woman: long streaming hair and gown, arms thrown wide, no legs | `scream-mouth`: dark empty eye sockets and one wide screaming mouth ring | `hair-shock`: three hair-tendril emitters of smog plus up to two expanding shriek rings from the mouth | `tremble-rush`: fast low-amplitude shake, with an occasional short forward rush | 0.58 of stage height. Mid-width, hair spans the width at the top |
| 5 | `leviathan` Leviathan | Colossal horned smog-demon fused with a pumpkin head and chimney stacks on the shoulders. Heavy trunk, thick arms, planted legs | `furnace-maw`: three or four glowing eyes above a furnace maw | `stack-smoke-ember-rain`: two stack emitters pouring black smoke upward, plus ember drops falling from the body | `breathe-quake`: heavy slow chest breathing with a small ground-shake | 0.95 of stage height, 0.45 of stage width. Towers over the skyline and may clip the stage top on purpose |

How each differs from the other four (config field `differsFrom`): Wisp is the only flame-shaped body with no limbs and no ground contact. Haze is the only low horizontal form, with faces inside the body and a ground-line emitter. Wraith is the only tall narrow hooded form with claws and a hood-only face. Banshee is the only form whose face is a mouth and whose aura includes expanding rings and hair tendrils. Leviathan is the only horned, multi-eyed, four-limbed mass with stack smoke, and the only one larger than the stage.

#### Per-form behaviour

All behaviours are config entries (`creatureMotionProfiles.js`), keyed by form id. Durations of the phases stay the global named constants in `src/visuals/constants.js` (Requirements 33.2 and 33.4). The profile only chooses the style and amplitude of the motion inside those durations.

| Form | Idle loop | Hurt recoil | Transformation out (leaving this form) | Transformation in (entering this form from a stronger form) | Defeat |
|---|---|---|---|---|---|
| Wisp | `flicker-bob`: flame scale 0.92 to 1.08 at irregular steps, 3 s bob | `gutter`: flame dips to 60 percent height and recovers | `gutter-out`: flame shrinks to a spark and a hollow lantern outline remains for the next form's start | `kindle-in`: a spark ignites and swells to the flame | `snuff`: flame goes out, a thin smoke wisp rises, a dark lantern outline stays as the rest pose |
| Haze | `creep-drift`: body width pulses 0.96 to 1.04, fog line advances then retreats, eyes wander in a small circle | `scatter`: the mist body splits into drifting puffs and re-gathers | `disperse`: the shroud thins and lifts off the street as puffs | `condense`: fog pools along the ground, the fringe forms, then the eyes open | `evaporate`: the body disperses to nothing, a thin ground fog fades as the rest pose |
| Wraith | `glide-sway`: slow lateral glide of at most 6 percent of stage width, cloak pendulum | `shrink-back`: hood tilts back, cloak flares, a step backward | `unravel-cloak`: cloak tatters peel into smoke strands, claws retract | `gather-cloak`: smoke strands pull into a cloak, hood forms, eye slits ignite last | `unravel`: the cloak unravels from the hem upward, the hood falls empty, a torn cloak scrap is the rest pose |
| Banshee | `tremble-rush`: position jitter capped at `BANSHEE_SHAKE_PX`, one forward rush every few seconds, hair streams back | `convulse`: a single recoil with the hair whipping once and the mouth snapping shut | `shriek-out`: one final shriek ring, the gown and hair thin to wisps | `wail-in`: a pale outline appears, the mouth opens, hair streams in from one side | `shatter-wail`: one last wail ring, the figure breaks into pale shards that fade, a ring outline is the rest pose |
| Leviathan | `breathe-quake`: chest scale 0.98 to 1.02 over 4 s, ground-shake of at most `LEVIATHAN_SHAKE_PX` | `stagger-roar`: head rears, furnace maw flares once, body leans back | `crack-open`: horns and a stack crack off, the mass compresses toward the lower silhouette | none (no stronger form exists, so no `transformIn` is defined) | `collapse`: stacks topple, the body crumbles downward into a low rubble-smoke heap as the rest pose |

The Leviathan has no transformation-in because no stronger form exists. It is entered only at start or on Reset (cross-fade of `STATE_TRANSITION_MS`).

Flash and motion safety: no behaviour above includes a brightness flash. Hurt is one non-repeating pulse with a ramp of at least 300 ms (Requirement 36.9). Shake amplitudes (`BANSHEE_SHAKE_PX`, `LEVIATHAN_SHAKE_PX`) are named constants, at most 6 px, and the Banshee jitter frequency stays at or below 3 Hz. Shriek rings expand and fade; they do not flash.

#### Transformation choreography between forms

A Transformation lasts the single transformation duration (`PHASE_DURATIONS_MS.transformation`, 700 ms default, within 400 to 1200 ms). `CreatureView` mounts the current renderer and the target renderer for that duration only (the `targetFormId` renderer prop). The first `TRANSFORM_LEAVE_FRACTION` (0.4) of the duration plays the **current** form's `transformOut`. The remaining part plays the **target** form's `transformIn`. On a multi-threshold jump, the intermediate forms are never shown (Requirement 30.6); the current form leaves and the final target enters. On `phaseEnded` the old renderer unmounts. Under reduced motion both parts collapse into a fade of at most 100 ms.

#### Stable renderer contract (layered parts and anchors)

Every renderer, SVG now and raster or Lottie-like later, draws in the same 200 by 200 `viewBox`, with the ground line at y = 190, and exposes the same named layers and anchors. The props stay exactly the contract of Requirement 35.2 (`CreatureRendererProps` above). The renderer reads its static drawing choices from its own form's `identity`; it does not receive extra props.

| Layer (`data-part`) | Required | Content |
|---|---|---|
| `body` | yes | The silhouette. One group, so the motion layer can scale, tilt or fade it |
| `face` | yes | Eyes, hood slits, mouth ring or furnace maw according to `faceType`, driven by `eyeIntensity` |
| `aura` | yes | Smoke, fog, ember, ring or tendril emitters, driven by `smokeCount`, `smokeDensity` and `glow` |
| `limbs` | optional | Arms and claws (Wraith, Banshee, Leviathan). Absent for Wisp and Haze |
| `fringe` | optional | Haze sheet fringe, Wraith cloak hem, Banshee hair and gown |

| Anchor (`data-anchor`) | Meaning |
|---|---|
| `core` | Centre of mass. Scale and tilt pivot for the motion layer |
| `ground` | Contact point for ground-shake, fog line and the rest pose |
| `eyes` | Centre of the face area. Used by the glow and eye-intensity effects |
| `mouth` | Origin of shriek rings and the furnace flare. Present on every form, may be hidden |
| `emitter-1` to `emitter-N` | Named aura emitters. `N` is set by the form's `identity.auraEmitters` (one for Wisp, a ground line for Haze, one for Wraith, three plus mouth for Banshee, two plus a body ember source for Leviathan) |

The shared motion layer addresses a renderer only through these part groups and anchors. Per-form animation parameter sets (`idleLoop`, `hurtRecoil`, `transformOut`, `transformIn`, `defeat`, amplitudes, `restPose`) are config entries in `creatureMotionProfiles.js`. A raster, sprite or Lottie renderer implements the same part names and anchors (a sprite sheet maps frames to `body`/`face`, a Lottie composition exposes markers for the five motion styles) and no state machine, hook or reducer changes. Smoke, rings and ember drops of every form count against `CREATURE_SMOKE_MAX` (12); the form's `identity.auraEmitters` distribution is clamped to the `smokeCount` from the composer.

Looping part-level micro-motion (flame flicker, hair streaming, eye drift) is driven by the motion layer through the part groups and a shared stylesheet keyed by `data-part` and the profile's `idleLoop`, not by logic inside the renderer. This keeps Requirement 35.3 intact (the renderer draws, the motion layer moves).

#### Distinctness and reduced-motion test strategy

- Config distinctness test (`src/data/creatureForms.test.js`): the five entries have pairwise distinct `silhouetteId`, `faceType`, `auraType` and `motionSignature`, distinct non-empty `differsFrom`, a `relativeSize` greater than 0 and at most 1 (it need not increase with form number, because Haze is intentionally low), the Leviathan has the largest `relativeSize`, and every palette token name exists in the theme tokens.
- Registry test: `getCreatureRenderer` returns five pairwise distinct SVG renderer components for the five ids, a `dormant` renderer for `null` or an unknown id, and the raster renderer only when registered.
- Renderer contract test: each SVG renderer, rendered with the same props, contains the required `data-part` layers (`body`, `face`, `aura`) and the anchors `core`, `ground`, `eyes`, `mouth`, is `aria-hidden`, and contains no text node. Layers marked optional are present exactly where the identity lists them.
- Motion profile test (`src/visuals/creatureMotionProfiles.test.js`): each form defines all five style keys and amplitudes within named caps, and the styles `idleLoop` and `defeat` differ between every pair of forms.
- Reduced-motion test: with `reduceMotion` true, every renderer emits no looping animation class, and the motion layer uses at most `REDUCED_MOTION_TRANSITION_MS` for every phase of every form.
- Visual distinctness is checked by a short manual checklist (forms are told apart in greyscale at a 320 px width), not an automated pixel test.

### Battle sequence (Deploy choreography)

The sequence is a presentation layer over the existing state machine. It adds no new creature phase and changes no number. Every beat's text and label is "Simulated", "fictional" or "illustrative" and none describes a change of measured or modelled AQI (Requirement 37.2 to 37.4). All durations are named constants in `src/visuals/constants.js`, read by `useCreatureAnimation` and the effect-trigger hook.

| Beat | What the user sees | Default duration constant | Reduced-motion equivalent |
|---|---|---|---|
| 0. Stage | The user toggles an ability and sets its intensity. Only the card changes (staged state). No battle animation, no number change (Requirement 31.2) | none | same |
| 1. Cast | The user presses Deploy. The card sigil plays one pulse and the card enters the deployed state. The Results HUD updates at once (Requirement 32.5) | `BEAT_CAST_MS` 150 | static state change, no pulse |
| 2. Response effect | One distinct SVG/CSS effect for that intervention plays in the city, starting at beat 1, plus the persistent element appears (if its Contribution is above 0) | `RESPONSE_EFFECT_DURATION_MS` 900 (at most 1200) | static highlight of at most `REDUCED_MOTION_TRANSITION_MS` (100) |
| 3. Impact | After the effect travels, the creature plays hurt with the Hurt_Tier set by the score drop. No hurt when the drop is at or below 0.05 score points | `DEPLOY_IMPACT_DELAY_MS` 450 delay, then hurt `PHASE_DURATIONS_MS.hurt` 400 / 600 / 800 by tier | no delay, state shows for 100 ms |
| 4. City eases | Smog, light and sky tint ease to the new improvement values. The values are already final in state; only the presentation transition is delayed | `CITY_EASE_DELAY_MS` 450, then `STATE_TRANSITION_MS` 700 | no delay, fade of at most 100 ms |
| 5. Transformation (optional) | Only when a threshold is crossed: the current form leaves and the target form enters (see per-form table). Replaces beat 3's hurt tail in the queue order `hurt, transformation` | `PHASE_DURATIONS_MS.transformation` 700 | form changes with a fade of at most 100 ms |
| 5b. Defeat (instead of 5) | When the simulated severity reaches Minimal, the creature plays the per-form defeat and settles to its rest pose. The existing victory text "Victory in the fictional simulation" shows at once with the HUD update, and Deploy and Withdraw lock | `PHASE_DURATIONS_MS.defeat` 1000 | rest pose shown with a fade of at most 100 ms |
| 7. Settle | The creature returns to its idle loop and the periodic attack interval resumes. Deploy triggers no attack at any point; the only attack is the periodic `attackTick` of Requirement 33.10 | `ATTACK_INTERVAL_MS` 9000 | static idle pose |

Worst-case sequence length: the impact delay, the heaviest hurt and the transformation run in series (beats 1, 2 and 4 run in parallel with them and end earlier: 150, 900 and 450 + 700 = 1150 ms), so the worst case without Defeat is 450 + 800 + 700 = 1950 ms, and with Defeat it is 450 + 800 + 1000 = 2250 ms (previously 3050 ms with the removed counter-attack beat). Both are checked against `BATTLE_SEQUENCE_MAX_MS`, which stays 3500 as an upper bound. The caption and the polite live region carry one combined `buildBattleAnnouncement` text per Deploy (Requirement 36.5), set at beat 1, so the outcome never depends on animation.

New named constants (added to `src/visuals/constants.js`): `BEAT_CAST_MS`, `DEPLOY_IMPACT_DELAY_MS`, `CITY_EASE_DELAY_MS`, `DEPLOY_DISPATCH_MIN_GAP_MS` (800), `TRANSFORM_LEAVE_FRACTION`, `BATTLE_SEQUENCE_MAX_MS`, `BANSHEE_SHAKE_PX`, `LEVIATHAN_SHAKE_PX`.

#### How the beats map to the state machine and hook

`creatureReducer` is unchanged: it still receives `deployResolved` and queues `hurt`, then `transformation` or `defeat`. The beats are produced outside it:

- `useCreatureAnimation` delays the dispatch of `deployResolved` by `DEPLOY_IMPACT_DELAY_MS` (beat 3). The delay is owned by the hook, like every timer (Requirement 33.10). Under reduced motion the delay is 0.
- The Results HUD, Deploy status and caption update from the same Simulation_Result immediately. Only the creature reaction and the city presentation are delayed.
- `battleOver` is true from the moment a deploy with `defeated` is accepted (pending or active), so the Deploy controls, Withdraw controls, Toggles and Intensity_Sliders all lock without waiting for the 450 ms delay.
- No attack is triggered by Deploy. The only attack is the periodic `attackTick` that `useCreatureAnimation` dispatches at `ATTACK_INTERVAL_MS` while the creature is idle and reduced motion is off (Requirements 33.10 and 33.11). Deploy neither schedules, delays nor resets an attack beyond the existing rule that the periodic interval runs only while idle.

#### Rapid repeated Deploy, Withdraw, Reset, new location, retry, dormant

| Situation | Rule |
|---|---|
| Deploy while a previous `deployResolved` is still pending (inside the impact delay) | The pending event merges with the new one: the target form is the lower of the two, score decreases add, `defeated` is OR-ed. One dispatch fires at the original time. No second timer |
| Deploy while a phase is active (attack, hurt, transformation) | The hook dispatches the new `deployResolved` no earlier than `DEPLOY_DISPATCH_MIN_GAP_MS` after the previous dispatch (so at most about one hurt pulse per second, within the three-flashes-per-second rule). The reducer then interrupts per Requirement 33.8: commit the pending form, discard the queue, process as idle |
| Deploy while in defeat or battle over | Ignored (Requirement 31.6) |
| Response effects | At most one effect plays at a time. A new accepted Deploy replaces the running effect and its timer, so `RESPONSE_EFFECT_PARTICLE_MAX` is never exceeded |
| Withdraw | Plays no effect, hurt or transformation (Requirement 31.8). A pending `deployResolved` from an earlier Deploy is not cancelled, because that Deploy already happened. Persistent element of that intervention is removed |
| Reset or new location | Cancels every pending dispatch, effect and attack timer (Requirement 33.10), clears staged and deployed state, then `rebase`s with a `STATE_TRANSITION_MS` cross-fade to the start form (reduced motion: at most 100 ms) |
| Retry for the same location with a new reading | `rebase` to the target form for the current improvement, no Transformation played (Requirement 30.11) |
| Dormant | Deploy updates the HUD, city and persistent element and plays the response effect. The creature stays dormant with no hurt, transformation or defeat (Requirement 31.12). The dormant caption keeps its text |
| Unmount | Every timer is cleared |

### Arsenal as themed battle abilities

The six interventions are presented as Halloween battle abilities. The theme is visual only. Each card keeps three things exactly: the real-world intervention name, the existing plain-language explanation as visible text (`description` from `src/data/interventions.js`, unchanged), and its existing Toggle, Intensity_Slider, Deploy and Withdraw behaviour. The names and explanations stay the single source of truth in `src/data/interventions.js`, which is not edited.

#### Card anatomy

| Part | Content |
|---|---|
| Rune frame | Border drawn with a corner-bracket and rune-notch pattern. The frame style encodes the state (see below) |
| Emblem | The existing `icon` of the intervention, kept, inside a small circular seal |
| Sigil | A per-ability geometric glyph drawn as SVG strokes. It sits behind the emblem and carries the state fill |
| Real-world name | The exact intervention name, as the card heading |
| Explanation | The existing `description`, always visible as body text |
| Flavour tag | One short line "Ability: {tag}" below the explanation, visually separate (smaller, italic small-caps, thematic accent), never replacing or merging with the explanation |
| Controls | Toggle, Intensity_Slider, then the primary Deploy button, then Withdraw |
| Status line | The existing deployment status text with an icon and border style (Requirement 31.13) |

Deploy is the primary action: the largest, filled button on the card with a cast-sigil icon, visible label "Deploy" (the accessible name stays the one required by Requirement 31.1). Withdraw is a secondary outline button.

#### Visual states (never colour alone)

| State | Frame | Sigil | Icon and text cue | Motion |
|---|---|---|---|---|
| Not staged | Dashed thin frame, dim | Outline only | "Not deployed" with an empty-seal icon | none |
| Staged (selected, not deployed) | Solid thin frame | Outline with a ring | "Not deployed" plus "Staged" chip with a pencil-rune icon | none |
| Deployed | Double frame with corner brackets, glow | Filled | "Deployed at N percent" with a sealed icon | one `BEAT_CAST_MS` pulse on deploy |
| Deployed, staged change not applied | Double frame, inner frame dashed | Filled with a broken ring | "Deployed at N percent, staged change not applied" with a warning-rune icon | none |
| Withdrawn | Returns to the staged or not-staged frame | Fill fades to outline | "Not deployed" | fade of at most 200 ms, none under reduced motion |
| Battle over | Dotted frame, locked | Outline, dimmed | "Battle over" with a padlock icon | none |

The deployed glow is an addition to, not a substitute for, the frame, icon and text cues. Contrast: all card text and the status line meet 4.5:1 (WCAG AA), frames, sigils and focus rings meet 3:1 against the card surface. Focus indicator is a 3 px ring with 3:1 contrast against both the card and the stage. Under reduced motion there is no pulse, glow animation or fade (a state change is instant, at most 100 ms).

#### Theme tokens (`src/features/arsenal/abilityTheme.js`)

A config module in `src/features/arsenal/` (it may import `data/` only for ids). It exports plain objects, set on the arsenal root as CSS custom properties, used by Tailwind arbitrary values.

| Token group | Contents (placeholders, to be contrast-checked) |
|---|---|
| `palette` | `night` (deep violet background), `surface`, `ink` (text), `frame`, `frameMuted`, `glow`, `focus`, and one accent per ability (`trafficAccent`, `dustAccent`, `burnAccent`, `energyAccent`, `industryAccent`, `greenAccent`) |
| `frame` | border widths, dash patterns per state, corner-bracket size, glow blur radius (static, no animated blur) |
| `typography` | heading: the system serif stack with small-caps and letter spacing, body: the existing sans stack, flavour tag: italic small-caps, minimum 14 px. No new font dependency |
| `sigil` | stroke width 2, 24 by 24 grid, round caps, one path per ability id |
| `motion` | cast pulse duration (`BEAT_CAST_MS`), withdraw fade duration |

A test (`abilityTheme.test.js`) computes the contrast ratio of every text and ink token against its surface (at least 4.5:1) and of every frame, sigil and focus token (at least 3:1), and asserts that all state frames use distinct dash or border patterns.

#### Copy rules for flavour tags (`src/data/abilityFlavour.js`)

A static data module, one tag per ability id, not AI-generated and never passed to the AI layer. Default placeholder tags: Traffic reduction "Ability: Spectral Express", Construction dust control "Ability: Dust Ward", Prevention of waste burning "Ability: Ember Snuffer", Cleaner energy adoption "Ability: Sunfire Seal", Industrial emission control "Ability: Chimney Seal", Urban green spaces "Ability: Hallowed Grove". The tags are editable.

Rules, enforced by the copy-lint test: a tag has at most 28 characters and starts with "Ability: "; it contains no digit or percent sign (no effect size); it contains none of "AQI", "air quality", "pollution", "reduce", "cut", "clean", "improve", "purify" or the banned phrases of Requirement 37.4; it never appears inside an announcement or an AI fact; and it is rendered in a separate element from the explanation, never as a replacement for it.

### Visual hierarchy: creature and haunted city as the hero

The page is reorganised around the stage. No component logic changes; components are repositioned and given compact presentations through layout props and CSS.

#### Layout shell (`ArenaLayout`)

```
Mobile, below 768 px (single column, hero first)
+----------------------------------+
| FRANK…  [search] [Use my loc]    |  header (role banner): compact bar
| [Station-measured] Source · Station · time TZ · US EPA |  provenance line + "Details" link
+----------------------------------+
| (Demo Banner / status banner)    |  unchanged content, above the stage
+----------------------------------+
| STAGE (about 60 svh)             |  hero: sky, city, creature
|  HUD: [Simulated burden 64.4 | Power ▮▮▮▯]  Simulated · illustrative
|  caption: latest battle text     |
+----------------------------------+
| ABILITY TRAY (horizontal scroll, |  docked to the lower stage edge,
|  snap, cards 260 px wide)        |  overlaps it by about 24 px
+----------------------------------+
| Illustrative disclaimer          |
| Results details [expand: chart]  |
| Reset                            |
+----------------------------------+
| Actual air quality (full panel,  |
|  provenance, pollutants,         |
|  disclaimers)                    |
+----------------------------------+
| AI panel (collapsible, closed)   |
+----------------------------------+

Desktop, 1024 px and above
+--------------------------------------------------------------+
| FRANK…  [search........] [Use my location]  [chip] provenance|
+--------------------------------------------------------------+
| (Demo Banner / status banner)                                |
+--------------------------------------------------------------+
|                    STAGE (min(72 vh, 760 px), full width)    |
|  HUD top-right: Simulated burden + Power meter [expand]      |
|                                                              |
+==== ability dock: six cards in one row, overlaps stage edge ==+
| Illustrative disclaimer · Reset                              |
| Actual air quality panel | Results details + chart | AI (collapsible) |
+--------------------------------------------------------------+
```

Tablet (768 to 1023 px): same as desktop, but the dock is a 3 by 2 grid below the stage edge and the three bottom columns stack to two.

Named config in `src/features/arena/layoutConfig.js`: breakpoints (accepted by the user: `LAYOUT_BREAKPOINT_MD` 768, `LAYOUT_BREAKPOINT_LG` 1024), `STAGE_MIN_HEIGHT_PX` 360, `STAGE_HEIGHT_MOBILE_SVH` 60, `STAGE_HEIGHT_DESKTOP_VH` 72, `STAGE_MAX_HEIGHT_PX` 760, `TRAY_OVERLAP_PX` 24. The first mobile viewport at 360 by 640 shows the header, the stage, the HUD and the top of the tray.

#### Stage layers (z-order, bottom to top)

| z | Layer | Contents |
|---|---|---|
| 0 | Sky | Sky art, lightning glow overlay |
| 1 | Far city | Far skyline, the haunted-city tint |
| 2 | Near city | Near skyline, street, persistent intervention elements (`interventionElements/*`) |
| 3 | Atmosphere | Smog layer, atmosphere particles (tier cap) |
| 4 | Creature | `CreatureView` with the shared motion layer and the renderer (and the target renderer during a Transformation) |
| 5 | Response effects | One-shot `interventionResponseEffects/*`, `aria-hidden` |
| 6 | HUD overlay | BattleHud, caption, the creature form pips and form label (text) |
| 7 | Ability tray | Docked and overlapping the lower stage edge, outside the stage clip so card focus rings are never cut off |

The stage clips z0 to z6 with `overflow: hidden`; the tray sits outside the clip. The creature may overflow the stage top on purpose (Leviathan) by being clipped, never by covering the HUD (the HUD is above it).

#### HUD (`BattleHud`)

- Compact, always visible: the heading "Simulated burden", the number with the unit "score points", the label "illustrative" and the Simulated tag (dotted border, spark icon, magenta), and the "Frank's power (fictional)" meter with its form pips and the form name and number as text. The one-line note "Simulated burden does not measure or change real air quality" stays beside the number.
- The HUD never shows an AQI value or a reading. Real air quality appears only in the header provenance line and in the Air Quality Panel, so real and simulated are always in separate, differently styled places (four-category visual language).
- The HUD sits on an opaque scrim of at least 0.85 alpha, chosen so text keeps 4.5:1 against the lightest and darkest sky layer states (checked by token-pair test), with 3:1 for the stage boundary and pips.
- The expandable "Results details" (`ResultsDashboard` in its full mode) holds the severity detail, the `ContributionChart` and its visually hidden table. The exact Illustrative_Disclaimer text from `src/data/disclaimers.js` is rendered visibly in the strip under the tray at all times, never inside the expander.
- Expander contract (accepted, Requirements 8.5, 8.10 to 8.12, 9.9 and 13.3): the trigger is a native `button` with `aria-expanded` and `aria-controls` pointing at the details region, operable with Enter and Space, with a visible focus indicator and a 44 by 44 pixel target. Collapsed, the HUD still shows the "Simulated" tag, the unit "score points" and the number, the power meter, and the strip under the tray still shows the Illustrative_Disclaimer. The details region is hidden from the accessibility tree only while collapsed (`hidden`), so a screen reader reaches it by activating the trigger. The chart's text alternative (the visually hidden table) is rendered in the details region and is also available while collapsed through the trigger's `aria-describedby` summary text listing each Intervention and its Contribution in simulated score points.

#### Provenance and disclaimers stay intact

- The header provenance line is a read-only presentation of the same view-model as the Air Quality Panel (data type chip with icon and border, source, station or location, timestamp with timezone or "Timestamp unavailable", US EPA AQI standard). It is not a second source of truth.
- The status and Demo Banner, with the reason and the retry action, render unchanged directly above the stage, so a fallback is visible in the first viewport.
- The full `AirQualityPanel` (attribution, pollutants with "Unavailable", Modelled, Demo and Stale disclaimers, the "not the Indian CPCB National AQI" note, the Health text) renders unchanged and fully expanded, directly below the tray and results strip. It is never collapsed, hidden behind a tab or reduced below the contrast and size requirements. The header chip has a "Details" link to it. **Accepted placement (final user decision):** the panel sits below the ability tray, not above the stage, provided that the header provenance line and the Demo Banner stay, the Data_Type label is visible without scrolling in the first viewport (through the header chip), and every provenance accessibility requirement stays met (Requirements 14.2, 14.7, 37.6).
- The AI panel and the mission sit below, collapsed by default (`details` pattern with a visible summary). Their request policy is unchanged (no request on expansion).

#### Accessibility: landmarks and focus order

| Order | Landmark and content |
|---|---|
| 0 | Skip links: "Skip to battle arena", "Skip to abilities" |
| 1 | `header` (banner): title, `search` landmark with location search and "Use my location", provenance line with the "Details" link |
| 2 | Status region: Demo or status banner with its retry |
| 3 | `main` > region "Battle arena": the stage (not focusable), the creature `aria-label` text alternative, the visible caption and the polite live region, the HUD (its expander is focusable) |
| 4 | Region "Abilities": six ability cards in DOM order, each with Toggle, slider, Deploy, Withdraw. Horizontal scroll uses scroll-snap, `scroll-padding` and scroll-into-view on focus |
| 5 | Region "Simulated results": disclaimer, details expander, Reset |
| 6 | Region "Actual air quality": the Air Quality Panel |
| 7 | Region "AI explanations": collapsed by default |

Visual order equals DOM order at every breakpoint (no CSS `order` reordering of interactive content). Every region has an accessible name. The dock on desktop uses `position: relative` with a negative margin, not `position: fixed`, so it never covers content or the browser UI at 320 px zoomed text. Reflow works at 320 px width with no horizontal page scroll (only the tray scrolls horizontally on mobile, with a visible "scroll for more abilities" cue and all six cards reachable by keyboard).

### Component tree (updated)

```
App
 └ ArenaLayout (header, status slot, stage slot, tray slot, results slot, reading slot, ai slot, skip links)
    ├ header
    │   ├ LocationSearch (UseMyLocationButton)            [moved into the compact header, logic unchanged]
    │   └ ProvenanceLine (data type chip, source, station, time, standard, Details link)  [new, view-model only]
    ├ DemoBanner / StatusBanner                            [moved above the stage, content unchanged]
    ├ ArenaStage
    │   ├ CityScene (SceneLayers, interventionElements/*, interventionResponseEffects/*, LightningGlow)
    │   ├ CreatureView
    │   │   ├ CreatureMotionLayer (shared motion, reads creatureMotionProfiles)
    │   │   ├ Creature renderer via registry (Wisp, Haze, Wraith, Banshee, Leviathan, Dormant)
    │   │   └ Creature_Text_Alternative, BattleLiveRegion, caption
    │   └ BattleHud (SimulatedBurdenCompact, PowerMeter, form pips, details expander -> ResultsDashboard full, ContributionChart)
    ├ AbilityTray (evolves Arsenal)
    │   └ AbilityCard x6 (evolves InterventionCard: RuneFrame, AbilitySigil, emblem, name, explanation, flavour tag, Toggle, IntensitySlider, DeployControl, WithdrawControl, status)
    ├ IllustrativeStrip (Illustrative disclaimer, ResetButton)
    ├ AirQualityPanel (ProvenanceBadge, PollutantList, Disclaimer)   [repositioned, unchanged]
    └ AiPanel (collapsible; unchanged; receives Simulation_Result and Deployed_Interventions only)
```

Dependency direction (unchanged rules of `structure.md`): `components`, `features` and `hooks` compose everything; `visuals` imports only `visuals`; `data` imports no React or providers; `ai` imports only its two data modules; `simulation` imports nothing. New config modules and where they live: `src/data/creatureForms.js` (identity fields, palette token names), `src/data/abilityFlavour.js` (flavour tags, static copy), `src/visuals/creatureMotionProfiles.js` (motion style keys and amplitudes, pure constants), `src/visuals/constants.js` (beat durations), `src/features/arsenal/abilityTheme.js` (ability theme tokens), `src/features/arena/creatureTheme.js` (resolves palette token names to colours for the arena, a features-level style module), and `src/features/arena/layoutConfig.js` (breakpoints and stage sizes).

### Arena redesign: final user decisions and change log

All five items below are final. They replace any earlier open question on the same topic.

| # | Decision | Status | Where it applies |
|---|---|---|---|
| F1 | No post-Deploy counter-attack ("menace") beat. The only attack is the periodic `attackTick` (Requirements 33.10, 33.11). Removed: beat 6, `POST_DEPLOY_MENACE_DELAY_MS`, `POST_DEPLOY_MENACE_ENABLED`, the menace bullet in the hook mapping, and the menace wording in the rapid-Deploy table. Worst-case sequence is now 1950 ms (2250 ms with Defeat), down from 3050 ms | Accepted, removed | "Battle sequence", "How the beats map", "Rapid repeated Deploy" |
| F2 | The chart and severity details sit behind an expander. The compact HUD, the "Simulated" label, the unit and the Illustrative_Disclaimer stay visible while collapsed | Accepted | HUD, Requirements 8.5 and 8.10 to 8.12, 9.9, 13.3 |
| F3 | The full Air Quality Panel sits below the tray. Header provenance line, Demo Banner and a first-viewport Data_Type label stay | Accepted | "Provenance and disclaimers stay intact", Requirements 14.2, 14.7 |
| F4 | Defeat lock-out: once a defeating Deploy is accepted, the entire intervention control area (Deploy, Withdraw, all Toggles, all Intensity_Sliders) is non-editable until Reset or a new location | Accepted | Battle_Over_State, Requirements 30.9, 31.6, 31.16 |
| F5 | Breakpoints 768 px and 1024 px | Accepted | `layoutConfig.js`, Requirement 14 |

Traceability: the beat numbering keeps "7. Settle" unchanged and beat 6 is intentionally absent. Property 30 and Property 32 are unchanged (`attackTick` is still ignored in `defeat` and still starts a purely theatrical `attack` phase). Test row 19 keeps its worst-case check against `BATTLE_SEQUENCE_MAX_MS` and adds: no `attackTick` is dispatched as a result of a Deploy.

### Arena redesign: impact and migration

| Module | Change |
|---|---|
| `src/data/creatureForms.js` | New: config and `getStartFormIndex` only; no `getTargetFormNumber` |
| `src/data/threatMapping.js` | Unchanged values; `aqiCategory.test.js`-style tests extended to assert the same category keys exist in `creatureForms.js` |
| `src/hooks/initialThreat.js` | Extended: `getInitialThreat` returns `startFormIndex` |
| `src/hooks/useDeployment.js` | New |
| `src/hooks/useCreatureAnimation.js` | New |
| `src/hooks/useArena.js` | Unchanged (still only Toggle/Intensity/Reset on the Staged_Selection) |
| `src/visuals/creatureStateMachine.js` | New |
| `src/visuals/creatureProgression.js` | New: pure `getTargetFormNumber(startFormIndex, improvementPercentage, thresholds, minFormNumber)`; imports nothing, config values passed in by `App.jsx` |
| `src/visuals/constants.js` | Extended with the constants above |
| `src/visuals/composeVisualState.js` | Extended: returns `cityAtmosphereTier`, `atmosphereParticleCount`; numeric `frank`/other `city` fields unchanged |
| `src/features/arena/FrankView.jsx`, `FrankPlaceholder.jsx` | Replaced by `CreatureView.jsx` and `creatureRenderers/*.jsx`; `FrankPlaceholder` is kept only as the `dormant`/fallback renderer or deleted if fully superseded |
| `src/features/arena/creatureRenderers/{Wisp,Haze,Wraith,Banshee,Leviathan,Dormant}Renderer.jsx` | New, six files, five distinct form renderers plus dormant; `registry.js` maps ids to them; `rendererParts.jsx` holds shared `data-part` and `data-anchor` helpers |
| `src/features/arena/CreatureMotionLayer.jsx`, `creatureMotionVariants.js` | New: shared motion layer, maps profile style keys to Framer Motion variants |
| `src/visuals/creatureMotionProfiles.js` | New: per-form motion style keys and amplitudes, pure constants |
| `src/data/creatureForms.js` | Extended with the `identity` fields of each form (config only) |
| `src/data/abilityFlavour.js` | New: static flavour tags |
| `src/features/arsenal/abilityTheme.js`, `abilitySigils.js` | New: theme tokens and sigil paths |
| `src/features/arsenal/AbilityTray.jsx`, `AbilityCard.jsx`, `RuneFrame.jsx`, `AbilitySigil.jsx` | `Arsenal.jsx` evolves into `AbilityTray.jsx` and `InterventionCard.jsx` into `AbilityCard.jsx`; same props and handlers, plus the themed presentation. `RuneFrame` and `AbilitySigil` are new presentational components |
| `src/features/arena/BattleHud.jsx`, `PowerMeter.jsx` | New: compact HUD. `BattleHud` renders `ResultsDashboard` in full mode inside its expander |
| `src/features/arena/ArenaLayout.jsx`, `layoutConfig.js`, `ProvenanceLine.jsx` | New: page shell, breakpoints, and the header provenance line (view-model only) |
| `src/features/arena/creatureTheme.js` | New: resolves form palette token names to colours |
| `src/features/location/LocationSearch.jsx`, `src/features/air-quality/AirQualityPanel.jsx`, `DemoBanner.jsx`, `src/features/results/ResultsDashboard.jsx`, AI panel | Repositioned by `ArenaLayout`; no logic or content change (`ResultsDashboard` gains a compact/full presentation prop only) |
| `src/visuals/constants.js` | Also gains the beat constants listed in "Battle sequence" |
| `src/features/arena/CityScene.jsx` | Extended: atmosphere tier particles, lightning, response-effect mount points |
| `src/features/arena/interventionElements/*` | Unchanged (persistent elements) |
| `src/features/arena/interventionResponseEffects/*.jsx` | New, six files |
| `src/features/arena/creatureRenderers/*.jsx`, `registry.js` | New |
| `src/features/arena/buildBattleAnnouncement.js` | New |
| `src/features/arsenal/InterventionCard.jsx` | Extended: Deploy/Withdraw controls, deployment status text |
| `src/features/arsenal/Arsenal.jsx` | Unchanged props shape, passes new handlers through |
| `src/features/results/ResultsDashboard.jsx` | Unchanged (already reads `simulation`, now always the deployed one) |
| `src/App.jsx` | Rewires: builds `simulationInput` from `deployed`, wires `useDeployment`, `useCreatureAnimation`, passes `deploy`/`withdraw` down, calls `rebase`/`resetDeployment` from Reset and location-change handlers |
| `src/features/arena/ResetControl.jsx` | Unchanged component; caller now also resets deployment and rebases the creature |
| `src/ai/*` | Unchanged |

Existing tests that need updating (not written by this workflow; listed for the implementation phase): `App.test.jsx` and `App.location.test.jsx` (toggle/slider no longer move the score; Deploy does), `BattleArena.test.jsx` (`frank-placeholder` testid and `data-expression` attribute are superseded by `CreatureView`/renderer testids and `data-form-number`), `composeVisualState.test.js` (extended for `cityAtmosphereTier`/particle count; expression assertions removed).

## Living Scene (cinematic creature and city)

This section is additive to "Arena Redesign: Creature System". It implements Requirements 39 to 45. It adds only decorative presentation. It changes no number, no state machine semantic, no timer owner and no provider or AI behaviour.

Final decisions: no prerecorded video or WebM (the final submission video is a screen recording of the app). SVG plus Framer Motion plus CSS only, in the existing architecture. Desktop and web only, verified at 1440 by 900, 1280 by 800 and 1024 by 768. No randomness. No new live region. No AI. No counter-attack or menace beat: the attack stays the periodic idle-only attack. Real or modelled AQI still sets only the starting form. Fog density, lighting and every other Living_Scene value follow the composed fictional values (`smogOpacity`, `lightLevel`, `cityAtmosphereTier`, effective threat, improvement), never a raw AQI or pollutant value.

Unchanged by this section: `runSimulation` and the math, the provider architecture, the battle timing rules (`DEPLOY_IMPACT_DELAY_MS` 450, `PHASE_DURATIONS_MS` hurt, transformation and defeat, `BATTLE_SEQUENCE_MAX_MS`), the Deploy rules, `creatureStateMachine.js`, the defeat lock, the data separation, the renderer registry, the HUD and the ability tray.

### Data flow (what drives each effect)

Nothing flows from providers, AQI, pollutants or AI. Every input is already a prop or a derived value of `BattleArena`.

| Effect | Inputs | Derived in | Notes |
|---|---|---|---|
| Emergence | steady layer key (form id plus `sceneEpoch`), `creature.animationState`, `reduceMotion` | `CreatureView` (local `emergedKey` state, no timer) | Plays when a steady layer mounts while idle. Cut when the state leaves idle |
| Roaming | `creature.animationState`, `responseEffect !== null`, `emerging`, `defeated`, `reduceMotion`, form id (profile roam config), stage size | `CreatureRoamLayer` (pure `getRoamMode`, `getRoamPose`, `resolveRoamAmplitudes`) | Mode `run`, `hold`, `centre` or `off` |
| Fog banks | `city.smogOpacity`, `city.cityAtmosphereTier`, `sceneVictory`, `reduceMotion` | `CityFogBanks` (pure `computeFogBankStates`) | No AQI input |
| Deploy reaction | `reactionId` from `useDeployReaction(creature)`, `creature.hurtTier`, `reduceMotion` | `BattleArena` passes the id to `CreatureView` (puff) and `CityScene` (pulse veil) | Counts entries into `hurt`. No timer, no new phase |
| Transformation burst | `creature.animationState === 'transformation'`, `phaseToken`, `reduceMotion` | `CreatureView` | Layered by the existing `role` of the two layers |
| Victory clearing | `creature.animationState === 'defeat'`, `reduceMotion` | `CreatureView` (retreat) and `CityScene` (fog slide, `VictoryGlow`) | Starts at defeat entry. Lights follow the existing `lightLevel` |

`BattleArena` gains one prop from `App`: `sceneEpoch` (integer, increases on Reset and on every location change, in the same handlers that already call `rebase`). `reactionId` is computed inside `BattleArena` by `useDeployReaction`. `sceneVictory` is `creature?.animationState === 'defeat'`. The victory message keeps using `severityLevel === 'Minimal'`, so the message and the control lock stay immediate (Requirements 30.9 and 44.6).

`useDeployReaction(creature)` (`src/hooks/useDeployReaction.js`) returns `{ reactionId, hurtTier }`. It increments `reactionId` each time `animationState` becomes `hurt` from another state, or `phaseToken` changes while in `hurt` (an interrupting Deploy). A creature can enter `hurt` only from `deployResolved` with a Hurt_Tier other than none (Requirements 33.5 and 33.14), so the id counts accepted, non-ignored Deploys that produced a hit and nothing else. The hook holds render-time derived state only and starts no timer. It resets `reactionId` to 0 when `animationState` is `dormant`. The pure helper `isHurtEntry(previous, next)` is exported for tests.

### Component and file plan

New files (names are the plan, tests sit next to them):

| File | Role |
|---|---|
| `src/visuals/livingSceneConstants.js` | Named constants for the Living_Scene (table below). Imports only `./constants.js` |
| `src/visuals/livingScene.js` | Pure functions: `getRoamMode`, `getRoamPose`, `resolveRoamAmplitudes`, `getRoamOffsetPx`, `computeFogBankStates`, `clampAuraSmoke`. Imports only `src/visuals/` modules. No React, no randomness, no clock |
| `src/visuals/creatureMotionProfiles.js` | Extended: each form profile gains `roam: { periodMs, xFraction, yFraction }` (pure constants, imports nothing, caps cross-checked by a test like the existing shake caps) |
| `src/hooks/useDeployReaction.js` | Counts hurt entries (above) |
| `src/features/arena/CreatureRoamLayer.jsx` | The Roam_Layer wrapper around all creature layers. Drives a `phase` and a `blend` motion value with Framer `animate()` (no `setTimeout`, no `setInterval`) |
| `src/features/arena/creatureMotionVariants.js` | Extended: `buildEmergenceTarget`, `buildRetreatTarget` (pure builders, reduced-motion aware) |
| `src/features/arena/CreatureEmergenceFog.jsx` | The Emergence fog group (3 soft gradient ellipses at the ground line) |
| `src/features/arena/CreatureMotionLayer.jsx` | Extended: optional `emerging` prop that sets `data-emerging` and the CSS variables for the late-eyes cue |
| `src/features/arena/SceneSmokePuff.jsx` | Dark puff for the Deploy_Reaction and the retreat (kind `deploy` or `retreat`) |
| `src/features/arena/TransformBurst.jsx` | Dark ring plus puffs for a Transformation |
| `src/features/arena/CityFogBanks.jsx` | Replaces the two flat haze rectangles in `CityScene`. Keeps the test id `city-haze` on its root group |
| `src/features/arena/VictoryGlow.jsx` | Warm bottom-to-top gradient layer |
| `src/features/arena/CreatureView.jsx`, `BattleArena.jsx`, `CityScene.jsx`, `src/index.css` | Extended (see impact table) |

All new components are decorative: `aria-hidden="true"`, `pointer-events-none`, no text, no focusable element. Their DOM carries only data attributes for tests: `data-emerging`, `data-roam-mode`, `data-retreating`, `data-fog-bank-count`, `data-reaction-id`.

#### Constants (`src/visuals/livingSceneConstants.js`)

| Constant | Default | Rule |
|---|---|---|
| `EMERGENCE_MS` | 1200 | 1000 to 1400 |
| `EMERGENCE_EYES_FRACTION` | 0.75 | At least 0.7 and below 1 |
| `EMERGENCE_RISE_FRACTION` | 0.12 | Of the Art_Box height, below the ground line at the start |
| `EMERGENCE_FOG_ELEMENT_COUNT` | 3 | At most 3 |
| `ROAM_X_FRACTION_MAX` | 0.18 | Of the Stage width |
| `ROAM_Y_FRACTION_MAX` | 0.03 | Of the Stage height. At most `ROAM_GROUND_MARGIN_FRACTION` |
| `ROAM_GROUND_LINE_FRACTION` | 0.95 | Ground line y = 190 of 200 |
| `ROAM_GROUND_MARGIN_FRACTION` | 0.05 | `1 - ROAM_GROUND_LINE_FRACTION` |
| `ROAM_PERIOD_MIN_MS`, `ROAM_PERIOD_MAX_MS` | 18000, 30000 | |
| `ROAM_TURN_MS` | 400 | Facing flip duration |
| `ROAM_TURN_PHASES` | `[0.25, 0.75]` | Loop phases where the horizontal extreme is reached |
| `ROAM_RECENTRE_MS` | 400 | Not above the shortest hurt phase (400) |
| `ROAM_CORE_FRACTION` | 0.6 | Central share of the Art_Box width that holds the creature body |
| `ROAM_STAGE_MARGIN_PX` | 16 | |
| `ROAM_LABEL_RESERVE_PX` | 300 | Width of the bottom-left label stack plus clearance, measured in task 9.1 (about 270 px worst case plus 30 px clearance; the real label row measures about 230 px at 1440) |
| `ROAM_IDLE_MARGIN_FRACTION` | 0.06 | Of the Stage width. Equals `MOTION_GLIDE_FRACTION_CAP` (a test keeps them equal) |
| `ROAM_MIN_STAGE_WIDTH_PX` | 900 | Roaming is `off` below this |
| `FOG_BANK_COUNT_MAX` | 4 | |
| `FOG_BANKS_BY_TIER` | `[2, 2, 3, 4, 4]` | Visible banks per City_Atmosphere_Tier, at most `FOG_BANK_COUNT_MAX` |
| `FOG_COVERAGE_MIN` | 0.55 | Vertical coverage at the lowest smog opacity |
| `FOG_PEAK_ALPHA` | 0.7 | Peak gradient stop alpha before the bank opacity |
| `FOG_DRIFT_PX_MAX`, `FOG_PERIOD_MIN_S` | 100, 15 | Drift in SVG viewBox units, period in seconds |
| `FOG_BANKS` | four entries (id, y, height, weight, driftPx, periodS, direction) | Parallax: far and slow, near and fast |
| `FOG_CLEAR_MS`, `FOG_CLEAR_SLIDE_PX` | 1500, 120 | Slide in the bank's direction |
| `DEPLOY_PUFF_MS`, `DEPLOY_PUFF_ELEMENT_COUNT` | 600, 3 | Opacity ramp 300 ms in and 300 ms out |
| `DEPLOY_PUFF_MAX_OPACITY` | 0.7 | |
| `DEPLOY_FOG_PULSE_MS`, `DEPLOY_FOG_PULSE_DELTA` | 700, 0.12 | Equal to `STATE_TRANSITION_MS` by default |
| `BURST_RING_COUNT`, `BURST_PUFF_COUNT` | 1, 5 | |
| `BURST_MAX_OPACITY`, `BURST_COVER_OPACITY_MIN` | 0.85, 0.6 | Cover reached by `TRANSFORM_LEAVE_FRACTION` |
| `RETREAT_MS`, `RETREAT_SINK_FRACTION`, `RETREAT_SCALE_END` | 1200, 0.06, 0.55 | Starts `PHASE_DURATIONS_MS.defeat.none` (1000) after defeat entry |
| `RETREAT_PUFF_COUNT` | 4 | |
| `RETREAT_REDUCED_OPACITY` | 0.35 | Dimmed rest pose under reduced motion |
| `VICTORY_GLOW_RAMP_MS`, `VICTORY_GLOW_PEAK_OPACITY` | 2000, 0.18 | Ramp at least 1500, peak at most 0.2 |
| `VICTORY_GLOW_REDUCED_OPACITY`, `VICTORY_GLOW_HEIGHT_FRACTION` | 0.12, 0.6 | |
| `LIVING_SCENE_LAYER_MAX` | 8 | Layer budget (below) |
| `PUFF_ANCHOR` | `{ x: 0.5, y: 0.62 }` | Creature anchor inside the Art_Box (shared 200 by 200 viewBox) |

Colour tokens for the new smoke and glow live in `creatureTheme.js`: `smoke-dark` and `smoke-mid` (both dark stone greys, relative luminance at or below 0.1), `fog-grey`, and `glow-amber` and `glow-gold`.

### Stage layers (updated z-order)

The table of "Stage layers (z-order, bottom to top)" stays valid. The Living_Scene adds sub-layers without a new z level.

| z | Layer | Living_Scene additions |
|---|---|---|
| 0 | Sky | Unchanged. Lightning glow overlay unchanged |
| 2 | Near city | Unchanged |
| 3 | Atmosphere | `CityFogBanks` (up to 4 drifting banks and one pulse veil) replaces the two flat haze rectangles. Atmosphere particles stay above the banks. `VictoryGlow` div sits above the SVG and below the lightning overlay |
| 4 | Creature | `CreatureRoamLayer` is the outermost wrapper inside the Art_Box. Inside it: the creature layers, then per layer the emergence fog group (above the art, at the ground line), `SceneSmokePuff`, `TransformBurst` and the retreat puff (all at `PUFF_ANCHOR`) |
| 5 to 7 | Response effects, HUD, tray | Unchanged |

Nesting inside the Art_Box (outside to inside): `CreatureRoamLayer` > `AnimatePresence` > layer `motion.div` (existing fade, plus the emergence keyframes for a steady layer and the burst opacity for the two Transformation layers) > retreat `motion.div` (steady layer, defeat only) > `CreatureMotionLayer` > renderer. The emergence fog, puff and burst elements are siblings of `CreatureMotionLayer` inside the layer `motion.div`, so they move with the Roam_Layer.

### Timing table

| Beat | Trigger | Start | Duration | Constant |
|---|---|---|---|---|
| Emergence | Steady layer mounts, state idle | Mount | 1200 ms. Face visible from 900 ms | `EMERGENCE_MS`, `EMERGENCE_EYES_FRACTION` |
| Roam loop | `getRoamMode === 'run'` | After emergence ends and no response effect | 18 to 30 s per form, looping | `ROAM_*`, profile roam config |
| Roam turn | Fixed phases 0.25 and 0.75 | Phase point | 400 ms | `ROAM_TURN_MS` |
| Roam recentre | Mode `centre` | Mode change | 400 ms | `ROAM_RECENTRE_MS` |
| Deploy puff | Hurt entry (`reactionId` change) | Hurt entry, which already carries the 450 ms impact delay | 600 ms | `DEPLOY_PUFF_MS` |
| Fog pulse | Same | Same | 700 ms | `DEPLOY_FOG_PULSE_MS` |
| Transformation burst | `animationState === 'transformation'` | Phase start | 700 ms (the phase). Cover by 280 ms | `PHASE_DURATIONS_MS.transformation`, `TRANSFORM_LEAVE_FRACTION` |
| Defeat animation | Existing | Defeat entry | 1000 ms | Unchanged |
| Retreat | `animationState === 'defeat'` | Defeat entry plus 1000 ms (Framer `delay`) | 1200 ms | `RETREAT_MS` |
| Fog clear | Same | Defeat entry | 1500 ms | `FOG_CLEAR_MS` |
| Victory glow | Same | Defeat entry | 2000 ms ramp, then steady | `VICTORY_GLOW_RAMP_MS` |

No beat adds a `setTimeout` or `setInterval`. Delays and durations are Framer Motion transition values. `BATTLE_SEQUENCE_MAX_MS` is unaffected because no beat extends a hurt, transformation or defeat phase: the retreat, clear and glow run after defeat entry in the terminal `defeat` state, and the puff and pulse end inside or shortly after hurt without delaying the next phase.

### Creature emergence

- The steady layer key becomes `${form.id}:${sceneEpoch}`. A key change mounts a new steady layer in these cases: dormant to form (including the first reading after load), Reset or location change (`sceneEpoch` changes), and a retry that changes the form id. A Transformation keeps the target layer key, so the entering layer becomes the steady layer without a remount and no Emergence replays. The `sceneEpoch` suffix is applied only to a steady layer. The two Transformation layers keep their form-id keys.
- `CreatureView` keeps one `emergedKey` in `useState`. `emerging` is `true` when the steady layer exists, `animationState === 'idle'`, `!reduceMotion`, and `emergedKey !== steadyKey`. The layer `motion.div` animates keyframes (`y` from `EMERGENCE_RISE_FRACTION` below to 0, `opacity` 0 to 1) through `animate`, not `initial`, so `AnimatePresence initial={false}` cannot skip them. `onAnimationComplete` sets `emergedKey`. An effect also sets `emergedKey` as soon as the steady layer exists and `animationState !== 'idle'`, so an event that cuts the Emergence cannot replay it when the state returns to idle.
- When `emerging` turns false, the layer target switches to the settled values with a zero-duration transition (cut, no queue). The hurt, transformation and defeat phases start on their own schedule from the hook, so the cut never delays or alters them (Requirement 39.6).
- Eyes open last: `CreatureMotionLayer` receives `emerging` and sets `data-emerging="true"`. A CSS rule in `src/index.css` reuses the `creature-face-late` keyframe: `.creature-motion[data-emerging='true'] [data-part='face'] { animation: creature-face-late var(--emergence-face-ms) ease-out var(--emergence-face-delay) backwards }`. The variables are set inline from constants (`EMERGENCE_EYES_FRACTION * EMERGENCE_MS` as the delay and the rest of the duration as the length). No magic number lives in the stylesheet.
- `CreatureEmergenceFog` mounts only while `emerging`: 3 ellipses with soft radial gradients at the ground line, opaque at the start, then drifting apart and fading to 0 over `EMERGENCE_MS`. The text alternative, form label and power label render from mount (Requirement 39.9).
- Reduced motion: `emerging` is always false. The layer fades in with the existing fade of at most `REDUCED_MOTION_TRANSITION_MS`. No fog group.

### Creature roaming

Pure functions in `src/visuals/livingScene.js`:

```js
// phase is the loop position in [0, 1]. roam = { periodMs, xFraction, yFraction } from the form profile.
getRoamMode({ animationState, responseEffectActive, emerging, victory, reduceMotion, hasForm, stageWidthPx })
  // 'off'    reduceMotion, no form, dormant, or stageWidthPx < ROAM_MIN_STAGE_WIDTH_PX (the creature stays centred)
  // 'hold'   animationState === 'attack' (freeze the phase, keep the pose; no recentre)
  // 'centre' hurt, transformation, defeat, victory, emerging, or responseEffectActive
  // 'run'    otherwise (idle)
getRoamPose(roam, phase) // -> { xUnit, yUnit, scaleX }
  // xUnit = sin(2 pi phase), yUnit = sin(4 pi phase), both 0 at phase 0 and 1
  // scaleX: +1, flips to -1 over ROAM_TURN_MS / periodMs of the loop starting at each ROAM_TURN_PHASES entry (linear), back to +1 at 0.75, +1 at phase 1
resolveRoamAmplitudes({ stageWidthPx, stageHeightPx, artSizePx }, roam) // -> { leftPx, rightPx, upPx, downPx }
getRoamOffsetPx(amplitudes, pose) // -> { dx, dy, scaleX }; dx = xUnit >= 0 ? xUnit * rightPx : xUnit * leftPx
```

Clamp math (the Roam_Clamp). With stage width `W`, stage height `H`, Art_Box side `A = H`, `coreHalf = ROAM_CORE_FRACTION * A / 2`, `centreX = W / 2` and `idle = ROAM_IDLE_MARGIN_FRACTION * W`:

- `rightRoom = W - ROAM_STAGE_MARGIN_PX - (centreX + coreHalf) - idle`
- `leftRoom = (centreX - coreHalf) - max(ROAM_STAGE_MARGIN_PX, ROAM_LABEL_RESERVE_PX) - idle`
- `rightPx = clamp(min(roam.xFraction * W, rightRoom), 0, +inf)`, `leftPx = clamp(min(roam.xFraction * W, leftRoom), 0, +inf)`
- `groundMarginPx = ROAM_GROUND_MARGIN_FRACTION * A`, `upPx = downPx = min(roam.yFraction * H, groundMarginPx)`

Scaling each side separately keeps the motion smooth (no flat spot against a wall) and keeps the bounds exact. The art box core never crosses the left reserve or the right margin, and the ground line (0.95 of the Art_Box) never leaves the Stage because `downPx` is at most the 0.05 margin. The Roam_Layer is `off` below `ROAM_MIN_STAGE_WIDTH_PX`, where the clamp could not hold.

Illustrative amplitudes with `A = 448` (Stage minimum height 28 rem; stage width taken as the viewport minus 48 px, confirmed by measurement in tasks 9.1 and 9.8):

| Viewport | `W` | `leftPx` | `rightPx` | Reading |
|---|---|---|---|---|
| 1440 by 900 | 1392 | 178 | 251 | Roams both ways (wisp, `xFraction` 0.18), left side limited by the label reserve and the idle margin |
| 1280 by 800 | 1232 | 108 | 222 | Roams mostly rightward |
| 1024 by 768 | 976 | 0 | 176 | Roams only to the right of the centre, never over the labels |
| 1024 wide, measured real stage about 913 to 928 | 920 | 0 | 166 | Above `ROAM_MIN_STAGE_WIDTH_PX` (900), so roaming is on and rightward only. Below 900 it is `off` |

Amplitudes use the wisp `xFraction` (0.18) and are rounded. Forms with a smaller `xFraction` roam less.

Per-form roam config (design defaults, caps checked by test; the Wraith already glides laterally in its idle loop, so its fraction is smaller):

| Form | `periodMs` | `xFraction` | `yFraction` |
|---|---|---|---|
| wisp | 22000 | 0.18 | 0.03 |
| haze | 28000 | 0.18 | 0.015 |
| wraith | 20000 | 0.14 | 0.02 |
| banshee | 18000 | 0.16 | 0.03 |
| leviathan | 30000 | 0.09 | 0.01 |

`CreatureRoamLayer` implementation: two Framer motion values. `phase` (0 to 1) loops with `animate(phase, [0, 1], { duration: periodMs / 1000, ease: 'linear', repeat: Infinity })` while the mode is `run`. `blend` (0 to 1) eases to 1 in `run` and `hold` and to 0 in `centre`, over `ROAM_RECENTRE_MS`. In `hold` the `phase` animation is stopped (`stop()`) and `blend` stays at 1. On leaving `hold` the loop restarts from the held phase to 1 and then repeats. In `centre` the phase animation is stopped, and on return to `run` the loop continues from the frozen phase while `blend` rises from 0, so the pose starts at the centre and no jump occurs. `x`, `y` and `scaleX` are `useTransform` values of `phase` and `blend` through `getRoamOffsetPx`. Mode `off` renders a plain wrapper with no transform. The stage size comes from one `ResizeObserver` (no timer). Tests pass the size through an optional `stageSize` prop because jsdom has no layout.

Pause rules: the Roam_Layer recentres for hurt, transformation and defeat, for a running Intervention_Response_Effect (the accepted Deploy reaction starts at the cast beat, before the hurt), during the Emergence, and while the victory state applies. It holds (no recentre) during `attack`, because the attack plays at the current position and recentring every 9 seconds would make the creature jump. The layer wraps all creature layers, so a Transformation's leaving and entering layers share one pose and one facing. Roaming does not run while the victory message is shown (defeat), so the creature never overlaps the victory message. The HUD sits in a strip under the Stage and the controls sit outside it, so Roaming cannot reach them.

Decorative Deploy-reaction suppression (flash budget): a hurt that interrupts a running Transformation follows a Transformation burst, which is already a flash-capable onset. That hurt shows no Scene_Smoke_Puff and no fog pulse, so rapid Deploys cannot stack a fourth onset inside one second (Property 48). The creature's hurt recoil is unchanged. The rule is the pure `isDecorativeReactionSuppressed(previous, next)` in `src/hooks/useDeployReaction.js`, and a suppressed hurt entry does not increment `reactionId`.

DEV-only verification override: opening the app with `?devMotion=force` makes motion run even when the system asks for reduced motion, so the Living Scene can be checked in a browser that has that setting on. `?devMotion=system` clears it. It is gated by `import.meta.env.DEV` (`src/utils/devMotionOverride.js`, `src/components/DevMotionBadge.jsx`, `src/main.jsx`, `src/hooks/useReducedMotionPreference.js`), shows a DEV badge, and is absent from production builds (the string `devMotion` must not appear in `dist/`). It never applies in production.

### Living city fog

`computeFogBankStates(smogOpacity, tier)` (pure) returns the visible banks with their opacity and coverage:

- `visibleCount = FOG_BANKS_BY_TIER[tier]`. The banks appear in a fixed order (ground, street, mid-high, far), so a higher tier only adds banks.
- `smogNorm = clamp((smogOpacity - CITY_SMOG_OPACITY_RANGE.min) / (CITY_SMOG_OPACITY_RANGE.max - CITY_SMOG_OPACITY_RANGE.min), 0, 1)`.
- `opacity = min(1, smogOpacity * bank.weight)` and `coverage = lerp(FOG_COVERAGE_MIN, 1, smogNorm)` (vertical scale about the bank's lower edge).

The function takes only these two numbers, so AQI, pollutants and providers cannot reach it (Requirement 41.4). It is non-decreasing in `smogOpacity` for every bank and non-decreasing in `tier` for the visible count. At Good with no deploys `smogOpacity` is near its minimum, so the banks are thin wisps. At Hazardous at the start it is near its maximum with 4 banks, so the city is smoke-captured. A strong improvement lowers `smogOpacity`, so the fog thins.

`CityFogBanks` draws each bank as an SVG `path` (a soft horizontal bank with an undulating top edge) filled by a `linearGradient` that fades at the left and right ends and at the top (`FOG_PEAK_ALPHA` at the core). It uses no SVG filter and no blur animation. The four banks are far (slow, rightward), mid-high (leftward), street (faster, rightward) and ground (fastest, leftward), so they drift with parallax: at least 2 directions and at least 3 distinct periods (Requirement 41.5). Each bank is two nested `motion.g`: the outer one carries opacity, coverage and the victory slide, the inner one carries the drift loop (`x` back and forth by `driftPx` with `repeat: Infinity`). Under reduced motion the inner drift is not rendered and the opacity and coverage use the fade of at most `REDUCED_MOTION_TRANSITION_MS`.

Fog banks are layers, not particles: they are not counted in `TOTAL_PARTICLE_MAX`. Their count is bounded by `FOG_BANK_COUNT_MAX`, and all simultaneously mounted Living_Scene layers are bounded by `LIVING_SCENE_LAYER_MAX` (budget table).

The root group keeps `data-testid="city-haze"` and gains `data-fog-bank-count`. No existing test asserts `city-haze` (checked by search), so no assertion is lost.

### Deploy reaction

On `reactionId` change (entry into `hurt`):

- Creature side: `CreatureView` mounts one `SceneSmokePuff kind="deploy"` keyed by `reactionId` at `PUFF_ANCHOR`. It has `DEPLOY_PUFF_ELEMENT_COUNT` dark circles that rise and spread, with the opacity ramping up over 300 ms and down over 300 ms (`DEPLOY_PUFF_MS` total), scaled by a named map by Hurt_Tier (light 0.7, medium 1, heavy 1.3, as scale only, never as a count). The key replaces a running puff. It is removed at once when `animationState` becomes `transformation` or `defeat`.
- City side: `CityFogBanks` has a pulse veil, a second `<g>` of `<use>` references to the visible bank shapes, with opacity 0 at rest. A `useAnimationControls` start on `reactionId` change animates the veil opacity `0 -> DEPLOY_FOG_PULSE_DELTA -> 0` over `DEPLOY_FOG_PULSE_MS`. The veil is separate from the declarative base opacity, so the two never fight. The swell is dark fog over a dark scene, never a brightening.
- Both are keyed to the hurt entry, which already includes `DEPLOY_IMPACT_DELAY_MS`. No phase, no delay, no timer and no `attackTick` is added. Reduced motion renders neither (the static hurt state is the only reaction).
- No reaction occurs for Toggle, slider, Withdraw, Reset, location change, reading change, an ignored Deploy, a Deploy with Hurt_Tier none, or a Deploy during the Battle_Over_State, because none of them enters `hurt`.

### Transformation burst

`TransformBurst` mounts while `animationState === 'transformation'` and `!reduceMotion`, at `PUFF_ANCHOR` inside the Roam_Layer. It has 1 ring (expanding from 0.4 to 1.6 of the base radius while fading from `BURST_MAX_OPACITY * 0.8` to 0) and `BURST_PUFF_COUNT` dark puffs. The puffs fade in to `BURST_MAX_OPACITY` by the `TRANSFORM_LEAVE_FRACTION` point (280 ms of 700 ms, which is at or above `BURST_COVER_OPACITY_MIN`), hold, and fade out by the end of the phase.

- Out layer: dissolves (opacity 1 to 0) over the first `TRANSFORM_LEAVE_FRACTION` of the phase, behind the burst. The existing `transformOut` variant still plays.
- In layer: starts at opacity 0, begins to emerge at the `TRANSFORM_LEAVE_FRACTION` point (Framer `delay`) and reaches opacity 1 and the resting position by the end of the phase, rising slightly (6 percent of the Art_Box height) out of the smoke. The existing `transformIn` variant and the "eyes open last" cue still play. This replaces the current fixed `initial` opacity 1 of the entering layer.
- Alignment: the Roam_Layer already recentres from the start of the hurt that precedes every Transformation (`ROAM_RECENTRE_MS` 400 is not longer than the shortest hurt, 400). Even if a Transformation starts with no hurt before it, the burst and both layers sit inside the same Roam_Layer, so they stay aligned at any pose.
- Multi-threshold jump: one `transformation` phase gives one burst. Interruption by a new `deployResolved` ends the phase, so the burst unmounts at once.
- Reduced motion: no burst and no static puff (decision). The form changes with the existing fade of at most `REDUCED_MOTION_TRANSITION_MS`. The transformation duration is already the reduced-motion duration.
- Smoke elements: 1 ring plus 5 puffs equals 6, counted against `CREATURE_SMOKE_MAX` (budget table).

### Victory clearing

Starts at defeat entry (`animationState === 'defeat'`). The existing defeat animation plays for 1000 ms. The victory message and the control lock were already shown and applied at the accepted defeating Deploy and are not touched.

- Retreat: a `motion.div` around `CreatureMotionLayer` in the steady layer animates to `y` +`RETREAT_SINK_FRACTION` of the Art_Box height, `scale` `RETREAT_SCALE_END` and `opacity` 0 over `RETREAT_MS`, with a Framer `delay` of the defeat duration (1000 ms), origin at the ground line. A `SceneSmokePuff kind="retreat"` (`RETREAT_PUFF_COUNT` dark puffs) swells at `PUFF_ANCHOR` as the creature fades and then shrinks and fades. The rest-pose requirement of Tasks 8.4 and 8.11 holds: `data-animation-state="defeat"`, `data-rest-pose`, `data-form-number` and the creature test ids stay in the DOM for the whole defeat state. The art fades to opacity 0 but its nodes stay mounted, and `data-retreating="true"` is set. The text alternative and labels are unchanged.
- Fog clear: `CityScene` receives `sceneVictory`. Each bank's outer group slides by `FOG_CLEAR_SLIDE_PX` in its drift direction and its opacity goes to 0 over `FOG_CLEAR_MS`. The banks stay cleared while the state is `defeat`. The composed `smogOpacity` is already low at Minimal, so the slide completes a state that the numbers have already reached.
- City lights recover through the existing `lightLevel` (no new value).
- `VictoryGlow`: a `div` with a vertical gradient from `glow-amber` at the bottom to `glow-gold` fading to transparent, covering `VICTORY_GLOW_HEIGHT_FRACTION` of the Stage height from the bottom. Opacity ramps 0 to `VICTORY_GLOW_PEAK_OPACITY` over `VICTORY_GLOW_RAMP_MS` and stays. No loop, no flash, no blend mode.
- Reduced motion: static end state. The creature is at its dimmed rest pose (`RETREAT_REDUCED_OPACITY`), the banks are cleared, the glow is a steady tint at `VICTORY_GLOW_REDUCED_OPACITY`. All changes use fades of at most `REDUCED_MOTION_TRANSITION_MS`.
- Reset or location change: the state leaves `defeat`. The glow fades out in `STATE_TRANSITION_MS`, the banks return to the composed values of the new start, and the new steady layer plays the Emergence.

### Reduced-motion table

| Effect | Normal motion | Reduced motion |
|---|---|---|
| Emergence | 1200 ms rise out of fog, eyes open last | Creature shown at once, fade of at most 100 ms, no fog group |
| Roaming | Looping Roam_Pose | Off, creature centred |
| Fog banks | Parallax drift, opacity and coverage follow smog | No drift, same opacity and coverage, fade of at most 100 ms |
| Deploy puff and fog pulse | 600 ms puff, 700 ms pulse | None (static hurt state only) |
| Transformation burst | Dark ring and puffs inside the 700 ms phase | None. Form changes with a fade of at most 100 ms |
| Retreat | Sink, shrink, fade over 1200 ms | Dimmed rest pose at `RETREAT_REDUCED_OPACITY`, fade of at most 100 ms |
| Fog clear | 1500 ms slide and fade | Cleared at once with a fade of at most 100 ms |
| Victory glow | 2000 ms ramp to 0.18 | Steady tint at 0.12, fade of at most 100 ms |

The single source is `useReducedMotionPreference` already read by `BattleArena`. A change during a session re-renders every effect with the new value without a reload (Requirement 36.8).

### Flash-safety analysis

- Dark smoke only for the puff, the burst and the retreat puff (`smoke-dark` and `smoke-mid`, relative luminance at most 0.1). No white, no bright element, no red full-screen flash. The fog pulse raises the opacity of dark grey fog by at most 0.12 over 700 ms.
- Glows: `VictoryGlow` ramps over at least 2000 ms (requirement: at least 1500 ms) to a peak of 0.18 (requirement: at most 0.2), then holds. The Emergence fog and the late eyes use ramps of 300 ms or longer. Lightning keeps its existing rules (`LIGHTNING_MAX_OPACITY`, `LIGHTNING_GLOW_MS`, `LIGHTNING_MIN_INTERVAL_MS`) and stays suppressed while `battleBusy` (any non-idle state or a running response effect), which covers hurt, transformation and the whole defeat state, so lightning never overlaps the burst, the retreat or the glow.
- Flash-capable onsets, counted conservatively: (a) the hurt pulse, together with its Scene_Smoke_Puff and fog pulse, because they start at the same instant, (b) each response effect (at least 1000 ms apart, `RESPONSE_EFFECT_MIN_GAP_MS`), (c) each lightning glow (suppressed in battle), (d) each Transformation_Burst. The Emergence, Roaming, fog drift, retreat, fog clear and glow ramp are not onsets: they have no step change and ramps of 300 ms or longer.
- Worst case (light hurt of 400 ms, a Transformation, then a second Deploy at the earliest allowed time). Deploy A at 0: response effect at 0, hurt (with puff and pulse) at 450, burst at 850 (hurt ends). Deploy B at 1000, the earliest second response effect: response effect at 1000, hurt at 1450, burst at 1850. Onsets: 0, 450, 850, 1000, 1450, 1850. Every 1000 ms window holds at most 3 onsets: [0,1000) has 0, 450, 850; [450,1450) has 450, 850, 1000; [850,1850) has 850, 1000, 1450; [1000,2000) has 1000, 1450, 1850. A Deploy that plays no response effect and arrives 800 ms after the first dispatch (`DEPLOY_DISPATCH_MIN_GAP_MS`) interrupts the transformation, so its hurt replaces the burst and the count stays at 3. A longer hurt moves the burst later and lowers the density. A deterministic test replays these timelines with fake timers and asserts the bound (Property 48).
- Defeat: the defeating Deploy has the response effect (0), the hurt (450) and the defeat (no flash onset, the defeat animation is not a flash). The retreat, fog clear and glow are slow and not onsets.

### Budgets

| Budget | Members | Limit |
|---|---|---|
| Creature smoke (`CREATURE_SMOKE_MAX` 12) | Aura smoke (renderer `smokeCount`), Scene_Smoke_Puff (3), Transformation_Burst (1 ring plus 5 puffs equals 6), retreat puff (4) | Aura plus transient at most 12. `CreatureView` passes `aura` with `smokeCount = clampAuraSmoke(aura.smokeCount, transientCount)` while a transient is mounted. Only one transient kind exists at a time (puff is removed on transformation or defeat, the burst is only in transformation, the retreat is only in defeat) |
| Atmosphere particles | `ATMOSPHERE_PARTICLE_CAP_BY_TIER` up to 16 | Unchanged |
| Response-effect particles | Up to 10 | Unchanged |
| `TOTAL_PARTICLE_MAX` 40 | Creature smoke plus atmosphere plus response effect | Unchanged. The Living_Scene adds no member, so the sum stays at or below 40 |
| Living_Scene layers (`LIVING_SCENE_LAYER_MAX` 8) | Up to 4 fog banks, the pulse veil (1), the Emergence fog group (1), the `VictoryGlow` (1) | At most 7 mounted at once, limit 8. Fog banks and the glow are not particles |

### Interpretation notes (no existing criterion is edited)

- Requirement 34.4 speaks of "animated particle elements". The Fog_Banks are animated shapes but are defined as layers (Requirement 41.7), with their own budget. The particle total is not changed.
- The Battle sequence beat 5b says the creature "settles to its rest pose" at the end of the defeat phase. That stays true at 1000 ms. The retreat is an additional beat after it, in the terminal defeat state, and the rest-pose attributes remain in the DOM.
- Requirement 33.10 says the Creature_Animation_Hook owns every timer for the creature. The Living_Scene starts no timer. Framer Motion transitions (delays, durations, loops) are not timers in component code. If a test or review finds a component calling `setTimeout` or `setInterval` for a Living_Scene effect, that is a defect.

### Testing the Living Scene

- Pure helpers carry the numbers. `getRoamPose`, `resolveRoamAmplitudes`, `getRoamOffsetPx`, `getRoamMode`, `computeFogBankStates` and `clampAuraSmoke` take plain numbers, so tests sweep a phase grid (0 to 1 in steps of 0.01 including the turn phases), the three desktop stage sizes (1392 by 448, 1232 by 448, 976 by 448 as `W` by `H`) plus a wide size, all five form profiles, all five tiers and a smog grid, and assert the bounds exactly. No jsdom layout is needed.
- Component tests use fake timers and the real Framer Motion with the test-only `stageSize` prop. Framer's `onAnimationComplete` does not run reliably under fake timers in jsdom, so tests that need natural completion render with a small `vi.mock('framer-motion')` wrapper that calls `onAnimationComplete` after the mocked duration (the same module-mock style used by the reduced-motion tests). Cut-by-event tests need no mock: they change the `creature` prop to a non-idle state and assert `data-emerging` turns false and does not return when the state is idle again.
- Reduced motion uses the existing `vi.mock('framer-motion')` with `useReducedMotion: () => true`.
- Timing tests for the Deploy reaction use `useCreatureAnimation` with fake timers and the impact delay (450 ms) and assert that `reactionId` increments exactly at hurt entry and the dispatch times of the hook are identical with and without the Living_Scene mounted.
- Flash-rate test (Property 48): a table of timelines (the worst case above plus the defeat case) produces onset times from the real constants and asserts at most 3 onsets in every sliding 1000 ms window.

### Living Scene: impact and migration

| Module | Change |
|---|---|
| `src/visuals/livingSceneConstants.js`, `src/visuals/livingScene.js` | New |
| `src/visuals/creatureMotionProfiles.js` | Extended: `roam` per form. Tests extended (caps, period range, glide-cap equality) |
| `src/visuals/constants.js`, `creatureStateMachine.js`, `composeVisualState.js`, `src/simulation/*`, `src/providers/*`, `src/ai/*`, `src/hooks/useCreatureAnimation.js`, `useResponseEffect.js`, `useDeployment.js` | Unchanged |
| `src/hooks/useDeployReaction.js` | New |
| `src/features/arena/CreatureRoamLayer.jsx`, `CreatureEmergenceFog.jsx`, `SceneSmokePuff.jsx`, `TransformBurst.jsx`, `CityFogBanks.jsx`, `VictoryGlow.jsx` | New |
| `src/features/arena/CreatureView.jsx` | Extended: `sceneEpoch` prop, layer key suffix, `emergedKey`, Roam_Layer wrapper, retreat wrapper, burst, puff, aura smoke clamp. Existing test ids (`creature-view`, `creature-layer`, `creature-renderer-N`, `creature-labels`, `creature-text-alternative`) and data attributes are kept |
| `src/features/arena/CreatureMotionLayer.jsx`, `creatureMotionVariants.js` | Extended: `emerging` attribute, emergence and retreat target builders |
| `src/features/arena/CityScene.jsx` | Changed: the two flat haze rectangles become `CityFogBanks`, new `reactionId` and `sceneVictory` props, `VictoryGlow`. `AtmosphereParticles`, lightning and response effects unchanged |
| `src/features/arena/BattleArena.jsx` | Extended: calls `useDeployReaction`, derives `sceneVictory`, passes `sceneEpoch`, `reactionId` and `sceneVictory` down |
| `src/App.jsx` | Extended: owns `sceneEpoch` and increments it in the Reset and location-change handlers (the same handlers that call `rebase`) |
| `src/index.css` | Extended: the late-eyes rule for `data-emerging` (variables from constants) |
| `src/features/arena/creatureTheme.js` | Extended: smoke, fog and glow colour tokens |
| `CityScene.test.jsx` | Updated: add fog bank assertions (count by tier, opacity follows smog, no drift under reduced motion). No existing assertion refers to `city-haze` |
| `BattleArena.test.jsx`, `App.creatureView*.test.jsx`, `accessibilityPass.test.jsx` | Reviewed: the new wrapper adds one element between the Art_Box and the layers, so tests that select `creature-layer` or `creature-renderer-N` by test id keep passing. The decorative sweep and the live-region count are extended |
| `creatureMotionProfiles.test.js`, `constants` tests, `importBoundaries.test.js` | Extended: roam config, new constants invariants, new `src/visuals/` modules and the rule that the new hooks and components import no provider, simulation or AI module |
| `docs/art-provenance.md` | One line: Living_Scene effects are hand-authored SVG and CSS, no generated asset |

## Components and Interfaces: AI layer

### Flow

The client builds a **facts object** from verified data. The deterministic mock text is computed synchronously and is shown first, so the arena never waits for AI. If AI is configured, the client also calls `POST /api/ai`, validates the result with the shared pure `validateAiOutput(kind, output, facts)`, and replaces the mock only if validation passes. On any failure the mock stays. The AI never calculates; every number it may use is in the facts.

### Request policy (explicit actions, no automatic strategy requests)

| Kind | When a request is made | Mock |
|---|---|---|
| `conditions` | Once automatically per loaded reading, deduplicated by a reading key (provider id, station, `measuredAt`), aborted when the location changes or a new reading starts loading | Shown immediately when the reading loads |
| `strategy` | Only when the user presses the "Explain my strategy" button. Never on slider or toggle changes | Shown immediately on the button press, then replaced if a valid AI result arrives |
| `mission` | Only when the user presses "Generate mission" | Shown immediately on the press, then replaced if a valid AI result arrives |

Rules:

- No request is made on slider or toggle changes and no debounce timer drives AI. The strategy panel shows a hint to press "Explain my strategy" until the user does.
- **Stale explanation handling.** If the selections change after a strategy explanation or mission was produced, the text stays visible and is marked "Based on earlier selections" with a "Regenerate" prompt. No request is made automatically. The check compares a selections key (ids, active flags, intensities) stored with the explanation.
- **Per-session client budget.** A named constant `AI_SESSION_REQUEST_BUDGET` (default 20) caps AI calls per page session, counted in memory only. When the budget is spent, the mock is used and a short note says AI requests are paused for this session.
- **Cancellation.** Every request uses an `AbortController`. A new request of the same kind aborts the previous one, and a location change or Reset aborts pending requests. An aborted request is not counted as an error.
- **Labels.** Text is labelled "Mock explanation" / "Mock mission" or "AI-generated", and "Actual air quality" or "Simulated strategy" (req 10.3, 11.10).

```mermaid
sequenceDiagram
    participant U as User
    participant A as AiPanel
    participant M as Mock (sync, pure)
    participant S as /api/ai
    participant V as validateAiOutput
    U->>A: presses "Explain my strategy"
    A->>M: mockExplainStrategy(facts)
    M-->>A: text (shown at once, label "Mock explanation")
    opt AI configured and session budget left
        A->>S: POST kind=strategy (AbortController)
        S-->>A: output or error code
        A->>V: validate(kind, output, facts)
        alt valid
            V-->>A: ok (replace text, label "AI-generated")
        else invalid, error, timeout or aborted
            V-->>A: keep mock
        end
    end
    U->>A: changes a slider
    Note over A: explanation marked "Based on earlier selections"; no request
```

Kinds:

| kind | Facts | Output |
|---|---|---|
| `conditions` | source, dataType, station, measuredAt, standard, aqi, category, pollutants (with kind and unit) | `{ "text": string }` |
| `strategy` | active interventions (id, name, intensity, contribution), improvementPercentage, baseline, simulatedBurdenScore, severityLevel | `{ "text": string }` |
| `mission` | `targetInterventionId` (chosen by the client as the largest contribution), `templateHint` | `{ "title", "description", "action" }` |

Mission target is chosen deterministically by the client (largest `contribution`, ties broken by fixed intervention order) and sent as a fact. The server rejects a mission request whose `targetInterventionId` is not an allowlisted id, and the validator rejects output that names a different intervention.

### Request contract

```json
POST /api/ai
{
  "kind": "strategy",
  "facts": {
    "baseline": 100,
    "simulatedBurdenScore": 64.4,
    "improvementPercentage": 35.6,
    "severityLevel": "High",
    "interventions": [
      { "id": "cleanerEnergy", "intensity": 100, "contribution": 22.0 },
      { "id": "trafficReduction", "intensity": 50, "contribution": 13.6 }
    ]
  }
}
```

Response:

```json
{ "ok": true, "kind": "strategy", "provider": "ai", "output": { "text": "..." } }
{ "ok": false, "code": "ai_disabled|invalid_request|rate_limited|timeout|upstream_error|invalid_output" }
```

Contract notes: the client sends at most one request per explicit action (plus one `conditions` request per loaded reading), counts it against `AI_SESSION_REQUEST_BUDGET`, and passes an `AbortSignal`. The server needs no change for aborts: a closed connection simply ends the call. Every error code maps to "use the mock" on the client. Mission requests carry `targetInterventionId`, and the server rejects ids outside the allowlist.

### Request schema (strict)

- Body at most 4 KB. `kind` is one of three values.
- Every id is an allowlisted intervention id; every enum (`dataType`, `standardId`, `categoryId`, `severityLevel`, pollutant key, `kind`, `unit`) is from a fixed list.
- Numbers are finite and within fixed ranges (AQI 0..500, intensity 0..100, contribution 0..100).
- Strings (station name, source name) are at most 80 characters, restricted to letters, digits, space and `,.-'()`. They are placed in the prompt only inside a JSON facts block, never concatenated into instructions.
- Timestamps must parse as ISO 8601. Unknown keys are rejected.
- No free text typed by the user reaches the prompt. Search text goes only to Open-Meteo geocoding.

### Prompts (fixed server-side templates)

System prompt (shared):

```
You explain air-quality information for a public awareness game.
Rules:
1. Use only the facts in the FACTS block. Do not add numbers, stations, sources, times, or pollutants that are not there.
2. Copy numbers exactly as given. Do not calculate, round, convert or compare numbers.
3. Do not give medical or health advice. Do not forecast or predict air quality.
4. State whether data is station-measured, modelled or demo. Modelled values are grid-cell estimates, not station measurements. Demo values are not real measurements.
5. Pollutant values with kind "subindex" are AQI sub-indices, not concentrations.
6. The simulation is fictional. Never say it changes real air quality.
7. Use plain language, at most 90 words. Reply with JSON only, in the requested shape.
```

User prompt (conditions): `Kind: conditions. Reply as {"text": "..."}. FACTS: <json>`.
Strategy and mission use the same pattern. The mission prompt adds: `Write one mission the user can do within 7 days that relates to the intervention {targetInterventionId}. Do not include any numbers.`

Limits: `max_tokens` 300, temperature 0.4, timeout 10 s (`AI_TIMEOUT_MS`).

### Output validation (`src/ai/validateAiOutput.js`, pure, deliberately small)

```js
/** @returns {{ok:true}|{ok:false, reasons:string[]}} */
export function validateAiOutput(kind, output, facts) {}
```

The MVP validator makes only these checks:

1. **Structure and schema.** The output is JSON of the shape required for the kind (`{text}` or `{title, description, action}`), with no extra keys and every field a string.
2. **Length limits.** Named constants cap each field (for example `AI_TEXT_MAX_CHARS`, `AI_MISSION_FIELD_MAX_CHARS`).
3. **Intervention-id allowlist.** Any intervention id in the output or facts is one of the six known ids.
4. **Mission target.** For `mission`, the returned intervention id equals the client-supplied `targetInterventionId`.
5. **Numeric tokens.** Every number token in the text (a simple regex for digits with an optional decimal part) appears in the set of numbers in the supplied facts, in raw or one-decimal form. Mission text contains no digits at all.
6. **Real-AQI claims.** A short list of forbidden patterns (a few regexes, for example `/\b(reduc|lower|improv|clean)\w*\b[^.]{0,30}\b(real|actual|measured)\b[^.]{0,15}\bAQI\b/i` and `/\bAQI\b[^.]{0,20}\bwill\b/i`) rejects text that says the simulation changes real air quality. The list stays under about five patterns and each has a test.

**Downgraded to optional or post-MVP:** long forbidden-phrase lists (medical and forecast wording), strict station and source name substring matching, the requirement that modelled or demo texts contain a particular word, and other text heuristics. Their intent is covered by fixed server-side prompts and by the mock, which is built from static templates. These rules may be added later without changing the validator's interface.

**On any validation failure the deterministic mock is used.** The same function runs on the server before responding (returning `invalid_output`) and on the client before display.

### Deterministic mocks

`mockExplainConditions(facts)`, `mockExplainStrategy(facts)`, `mockMission(facts, templateIndex)` are template based, copy values from facts, and are pure. `mockMission` selects from at least two templates per intervention in `data/missionTemplates.js` and returns a different one when `templateIndex` changes. The UI label is "AI-generated" or "Mock explanation" / "Mock mission", plus "Actual air quality" or "Simulated strategy".

### LLM adapter and vendor

```js
// api/_lib/llmAdapter.js
export async function complete({ system, user, maxTokens, signal, env }) { /* returns string */ }
```

Decision D2 (approved): **Gemini** is the AI vendor, behind this thin adapter so the vendor can be replaced by adding one file. Rules:

- The API key lives only in server-side environment variables. Nothing in `src/` holds it, and it never has a `VITE_` prefix.
- The model name is a server environment variable (`LLM_MODEL`). This design asserts no Gemini model names, free-tier limits or pricing; they are verified at integration time.
- The AI must not calculate AQI, simulation scores or numerical environmental improvements. It only rephrases numbers supplied in the facts, and `validateAiOutput` enforces this.
- The app is fully functional in mock mode with no key (`AI_ENABLED` false or key absent). Mock mode is built and complete before any Gemini work (Phase 4).
- Gemini key availability is an open item in the Decision log.

### Abuse controls

The endpoint is effectively a public LLM proxy, so controls are layered. In-memory limits on serverless are best-effort only, because instances are short-lived and not shared.

| Control | Strength |
|---|---|
| Strict schema, allowlisted ids, small bodies, fixed prompts | Strong: removes prompt injection from free text |
| `max_tokens` 300, 10 s timeout | Strong: bounds cost per call |
| `AI_ENABLED` kill switch env var | Strong: immediate off |
| Vendor-side monthly budget or quota cap | Strong: the real spend limit; set it |
| Origin/Referer check against `ALLOWED_ORIGIN` | Weak: stops casual browser abuse only; non-browser clients can spoof it |
| Per-IP in-memory limiter (for example 10 per minute) | Best-effort |
| Per-instance daily counter (`AI_DAILY_CAP`) | Best-effort |
| Platform firewall or rate limit rule, if the plan offers it | Verify availability |

## Server-side Architecture and Deployment

### Decision: Vercel (approved, D3)

Static Vite build plus Vercel Serverless Functions (Node runtime) in `/api`.

| Option | Pros | Cons |
|---|---|---|
| **Vercel** | Zero-config Vite and `/api`, free hobby tier, preview deploys, env var UI | Hobby plan terms are non-commercial (check against hackathon use); in-memory state is not shared |
| Netlify Functions | Similar | Different function signature; no advantage here |
| Cloudflare Pages Functions | Fast, generous limits | Workers runtime differences, more unknowns |
| Express on Render/Railway | Persistent memory, so true rate limiting | Cold starts, extra config, a second deploy target |

Vercel is the simplest for a 10-day window. The API layer is written as plain handlers compatible with Vercel Functions, with all logic in `api/_lib` so another host remains possible. All secrets are server-side environment variables, none via `VITE_`.

### Endpoints

| Endpoint | Behaviour |
|---|---|
| `GET /api/waqi?lat=&lon=` | Allowlisted params only. Validates lat -90..90 and lon -180..180 as decimals. Calls the fixed upstream `https://api.waqi.info/feed/geo:{lat};{lon}/?token=...` with an 8 s timeout. Returns `{ok:true, data}` (the upstream `data` object) or `{ok:false, code, retryAfterSec?}`. Sets `Cache-Control: no-store`. Never logs coordinates. |
| `POST /api/ai` | As above. |
| `GET /api/health` | `{ok:true, waqiConfigured:boolean, aiEnabled:boolean}`, no secrets. |

Error codes: `invalid_request`, `rate_limited`, `timeout`, `upstream_error`, `unavailable`, `config_missing`, `ai_disabled`, `invalid_output`.

Handlers are thin: `api/waqi.js` calls `handleWaqi({query, env, fetchImpl})` in `api/_lib/handleWaqi.js`, which returns `{status, headers, body}`. This makes the logic unit-testable with an injected `fetch`. Files starting with `_` are not routed on Vercel (confirm in the first deploy).

### Keyless calls

Open-Meteo geocoding and air-quality calls go directly from the browser. CORS support is to be confirmed in the spike. If CORS fails, route them through `GET /api/openmeteo?kind=geocode|aq&...` with the same allowlist pattern (fixed hosts, validated params). That route is not built unless the spike requires it.

### Local development

Approved approach (D3): a Vite dev proxy, implemented as a small Vite plugin in `vite.config.js` (`configureServer` middleware) that mounts `/api/waqi`, `/api/ai` and `/api/health` by calling the same `_lib` handlers with `process.env` loaded from `.env.local`. This avoids the Vercel CLI for daily work. Use `vercel dev` (or `vercel deploy` previews) once before submission to check parity. PowerShell: `npm run dev`.

### Environment variables (server-only)

| Name | Purpose | Notes |
|---|---|---|
| `WAQI_TOKEN` | WAQI token | Never `VITE_` |
| `LLM_VENDOR` | `gemini` / `anthropic` / `openai` / `bedrock` | |
| `LLM_API_KEY` | Vendor key | |
| `LLM_MODEL` | Model name, chosen by the operator at integration time | Not asserted in this design |
| `AI_ENABLED` | `true` / `false` kill switch | Default false |
| `AI_DAILY_CAP` | Best-effort per-instance cap | |
| `ALLOWED_ORIGIN` | Allowed browser origin | Exact origin |
| `AI_TIMEOUT_MS` | Default 10000 | Optional |

`.env.example` holds placeholders only. `.gitignore` excludes `.env`, `.env.*` (except `.env.example`), `.vercel`, `dist`, `node_modules`. Client-side config uses only non-secret `VITE_` values if needed (for example `VITE_API_BASE`), and none is required for the MVP.

### Security checklist

| Area | Control |
|---|---|
| SSRF and open proxy | Upstream host and path fixed in code; client supplies only `lat`/`lon`; reject any param named `url`, `host`, `path`, `token` |
| Input validation | Type, range, length and body size on every endpoint |
| Key leakage | `scripts/checkBundleSecrets.js` scans `dist/` for the token and key names/values; run in CI-like `npm run check:secrets` |
| CORS | `Access-Control-Allow-Origin` set to `ALLOWED_ORIGIN` only |
| Headers | `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Cache-Control: no-store` on API; a Content-Security-Policy in `vercel.json` allowing only self, Open-Meteo hosts and fonts if used |
| Dependencies | `npm audit` before submission; few dependencies |
| Logging | Log code and status only; no coordinates, no keys, no request bodies |
| Secret management | Set in Vercel project settings; local `.env.local` never committed |
| Incident step | If a key leaks: revoke and rotate at the vendor, update the Vercel env var, redeploy, check git history; if committed, treat as burned |

Bundle check command (PowerShell): `npm run build; node scripts/checkBundleSecrets.js`.

## Front-end Architecture

### State management

- `useArena` (`useReducer` plus Context): `{ selections: {[id]: {active, intensity, lastIntensity}} }`. Actions: `toggle`, `setIntensity`, `reset`. It holds no air-quality data.
- `useAirQuality(location)`: runs `resolveAirQuality`, owns the state machine above, cancels with `AbortController` on a new location or retry, and exposes `retry()`.
- Derived values (`simulationResult`, `visualState`, `facts`) are computed with pure functions in `useMemo`.
- AI requests follow the Request policy in the AI layer: `conditions` once per loaded reading, `strategy` only on "Explain my strategy", `mission` only on "Generate mission". There is no debounce on slider changes. Each request uses an `AbortController`, and the hook stores the selections key with each explanation so it can be marked "Based on earlier selections".
- No Redux or Zustand.

### Persistence

`localStorage` key `frank.location` stores `{label, lat, lon}` with coordinates rounded to 2 decimals. Nothing else is stored (no readings, no selections). Geolocation is requested only after the user presses "Use my location".

### Reset semantics

`reset` sets every selection to `{active:false, intensity:0}`, clears the strategy explanation and mission, and does not touch location or reading and issues no request. A location change also resets selections (req 20.12).

## Data Models

### Arena selections

```js
{ [interventionId]: { active: boolean, intensity: number /* 0..100 */, lastIntensity: number } }
```

### SimulationResult

```js
{ baselineBurdenScore: 100, simulatedBurdenScore: number, improvementPercentage: number,
  severityLevel: 'Critical'|'High'|'Moderate'|'Low'|'Minimal',
  contributions: [{ id, intensity, contribution }] }
```

### Naming

`measuredAqi` is used for station-measured values, `modelledAqi` for modelled values, `demoAqi` for demo values, and `simulatedBurdenScore` for simulation output. The reading carries `dataType` so UI never guesses. The reading model is defined under Provider interface above; `AirQualityState` and the AI facts shapes are defined in their own sections.

### Interventions data

```js
{ id: 'trafficReduction', name: 'Traffic reduction and public transport', description: '...', icon: 'bus' }
// six entries; ids match EFFECTIVENESS_WEIGHTS keys (verified by a test)
```

### Disclaimers (`src/data/disclaimers.js`)

Exports the six strings from the requirements glossary (`ILLUSTRATIVE`, `MODELLED`, `DEMO`, `STALE`, `COMPUTED`, `HEALTH`) as the single source for the UI and the AI validator.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

Verification note (D4): fast-check is deferred, so these statements are the specification and are verified initially by table-driven examples and deterministic sweeps, as mapped in Testing Strategy. The statements are written so that they can be moved to a property-based library later without rewording.

### Property 1: Simulation determinism and independence

For any list of selections, calling `runSimulation` twice with deep-equal input returns deep-equal results, and the result depends on nothing but that list (the function accepts no air-quality, location or time argument).

**Validates: Requirements 4.1, 4.2, 4.16**

### Property 2: Score formula and bounds

For any list of selections, `simulatedBurdenScore` equals `max(0, 100 - sum(contributions))` and lies between 0 and 100 inclusive.

**Validates: Requirements 4.5, 4.7**

### Property 3: No active intervention gives baseline

For any list of selections in which every entry is inactive (or the list is empty), `simulatedBurdenScore` is 100 and `improvementPercentage` is 0.

**Validates: Requirements 4.4**

### Property 4: Inactive interventions contribute zero

For any selections, every inactive entry has contribution 0 regardless of its stored intensity.

**Validates: Requirements 4.6**

### Property 5: Contribution is monotonic in intensity

For any intervention and any intensities `a <= b`, the contribution at `b` is greater than or equal to the contribution at `a`.

**Validates: Requirements 4.3**

### Property 6: Activating more never increases the score

For any selections and any inactive known intervention activated with intensity above 0, the new score is less than or equal to the previous score.

**Validates: Requirements 4.15**

### Property 7: Diminishing returns bound

For any selections, including all six at intensity 100, the sum of contributions is at most the baseline.

**Validates: Requirements 4.8**

### Property 8: Intensity clamping

For any input value (negative, above 100, fractional, `NaN`, `Infinity`, non-numeric), `clampIntensity` returns an integer from 0 to 100, and 0 for non-finite input.

**Validates: Requirements 4.12**

### Property 9: Unknown identifiers are ignored

For any selections with extra entries whose ids are not known, the result equals the result for the selections without those entries.

**Validates: Requirements 4.13**

### Property 10: Severity level is total and monotonic

For any score from 0 to 100, `deriveSeverityLevel` returns exactly one of the five levels, and a higher score never yields a less severe level.

**Validates: Requirements 4.14**

### Property 11: Visual state is monotonic and starts at the initial state

For any initial threat levels `t1 <= t2` and improvements `p1 <= p2`, every Frank parameter, the Frank power level, the city smog opacity, and `effectiveThreat` is non-decreasing in threat and non-increasing in improvement, city lighting and sky clarity are non-increasing in threat and non-decreasing in improvement, and at improvement 0 the composed state equals the state for the initial threat.

**Validates: Requirements 6.1, 6.2, 6.3, 6.4, 7.1, 7.2, 7.7**

### Property 12: Threat mapping is monotonic and the best category is calm

For any AQI standard, the initial threat level is non-decreasing in category severity, and the best category yields a threat at or below `CALM_THREAT_MAX` and the `calm` expression at zero improvement.

**Validates: Requirements 6.10, 23.4, 23.11**

### Property 13: City elements track contributions independently

For any simulation result, `activeElementIds` contains exactly the interventions with contribution above 0, and changing one intervention's contribution changes only that intervention's membership.

**Validates: Requirements 7.3, 7.4**

### Property 14: AQI interpretation is monotonic and range-checked

For any standard and values `a <= b` within range, the category severity of `a` is at most that of `b`; for any value at a breakpoint boundary the category matches the table; for any value outside `0..max`, non-finite, or non-numeric, the function returns an invalid marker.

**Validates: Requirements 22.5, 22.9, 25.4**

### Property 15: Normalization preserves provider data

For any valid provider fixture (generated by varying values, absent pollutants and units), normalization keeps the reported AQI and its standard unchanged, keeps each pollutant value and unit unchanged, sets `reportedAqi` to null when the provider gives none, lists all six pollutant keys with `available:false` for absent ones, and assigns exactly one `dataType`.

**Validates: Requirements 18.1, 18.2, 18.4, 18.5, 18.6, 18.8, 21.3**

### Property 16: Validators reject malformed payloads

For any payload that is not an object, lacks a required field, has a negative or non-finite pollutant, an AQI outside the standard's range, or a timestamp that is unparsable or beyond the clock-skew allowance, the validator returns an invalid result or flags that field absent, and never returns it as a valid number.

**Validates: Requirements 25.1, 25.2, 25.3, 25.4, 25.5, 25.6**

### Property 17: Freshness and distance classification

For any measurement time and distance, a reading is `stale` exactly when its age exceeds `STALENESS_THRESHOLD_MS`, and it is treated as `no_station` exactly when its distance exceeds `MAX_STATION_DISTANCE_KM`.

**Validates: Requirements 19.4, 24.5, 24.6**

### Property 18: Resolver never substitutes demo silently and never merges providers

For any sequence of outcomes from the primary and secondary providers (success, no station, each error code) and any online/offline flag, `resolveAirQuality` returns a state whose reading comes from exactly one provider; `demoFallback` appears only with a non-empty `reasons` list; and when online, the demo state appears only after the primary and the secondary (if configured) were both attempted.

**Validates: Requirements 17.6, 18.7, 24.10, 24.11, 24.12, 24.13, 24.14**

### Property 19: Provenance is complete for every displayed reading

For any reading shown by the panel view-model, the output contains the source name, the data type label, the AQI standard name, the measurement time (or "Timestamp unavailable"), the attribution, and, when `distanceKm` is above 0, the station name and distance; demo-derived states carry the "Demo Data" label.

**Validates: Requirements 13.1, 19.1, 19.3, 19.5, 19.6, 19.7**

### Property 20: Unavailable pollutants are never shown as numbers

For any pollutant list, a pollutant with `available:false` renders as "Unavailable", and no value is created for it.

**Validates: Requirements 21.2, 21.3**

### Property 21: Selections never alter measured data, and reset is a round trip

For any sequence of arena actions, the air-quality state is unchanged; and applying `reset` to the result yields the initial arena state while keeping the location and reading identical.

**Validates: Requirements 12.1, 12.2, 12.3, 12.6, 12.7, 13.4, 23.10**

### Property 22: AI output validator rejects unsupplied numbers and real-AQI claims

For any facts and any output, `validateAiOutput` rejects the output if it fails the schema or length limits, contains an intervention id outside the allowlist, names a mission target different from the client-supplied target, contains a number token not present in the facts, or matches one of the real-AQI-change patterns; and accepts an output built only from the facts that passes the schema. On any rejection the caller uses the deterministic mock. (Medical and forecast phrase lists and station or source name matching are optional and post-MVP.)

**Validates: Requirements 10.4, 10.10, 10.13, 11.3, 11.8, 13.8**

### Property 23: Mocks are deterministic and faithful

For any facts, the mock functions return identical text on repeated calls, and every number in the text is present in the facts and passes `validateAiOutput`; for modelled and demo facts the text says so.

**Validates: Requirements 10.2, 10.11, 10.12, 10.19**

### Property 24: Mission targets the largest contributor and contains no numbers

For any simulation result with at least one active intervention, the chosen mission target is the intervention with the largest contribution; the mission text contains no digits; and requesting the next template for the same selections returns a different template when more than one exists.

**Validates: Requirements 11.2, 11.3, 11.8, 11.9**

### Property 25: Proxy accepts only allowlisted, valid requests

For any request, the WAQI handler forwards to the fixed upstream only when the query has exactly `lat` and `lon` within range; any other parameter, out-of-range or malformed value returns `invalid_request` without calling upstream; and no response body or header ever contains the token.

**Validates: Requirements 26.6, 26.7, 26.8, 26.12**

### Property 26: Location input validation and persistence

For any search string that is empty, too long, or outside the allowed character set, no request is made; and for any stored location, the persisted coordinates are rounded to 2 decimals and no other data is written.

**Validates: Requirements 20.6, 20.13, 20.14**

### Property 27: AI requests follow explicit actions, and stale explanations are marked

For any sequence of arena actions (toggle, slider, reset, location change) that contains no "Explain my strategy" or "Generate mission" action, the explanation logic issues zero strategy or mission requests; for any strategy explanation or mission produced under selections key K, the explanation is marked "Based on earlier selections" exactly when the current selections key differs from K; and the number of requests issued never exceeds `AI_SESSION_REQUEST_BUDGET`. (Requirement 10.16 and 10.17 timing language conflicts with this policy; see O.1.)

**Validates: Requirements 10.3, 11.1**

### Arena redesign: additional correctness properties

These extend the set above for the creature system (Requirements 29 to 38). Same verification approach: table-driven examples and deterministic sweeps, no fast-check.

### Property 28: Target form is bounded, non-decreasing in threshold crossings, and never rises

For any start form 1 to 5 and any improvement percentage 0 to 100, `getTargetFormNumber` returns an integer between 1 and the start form inclusive; for fixed start form, the result is non-increasing as improvement percentage increases; and for any sequence of `deployResolved` events with non-decreasing improvement percentages and no `rebase`, the creature's `formNumber` is non-increasing.

**Validates: Requirements 29.3, 30.2, 30.3, 30.4, 30.5**

### Property 29: Multi-threshold jump is a single transformation

For any start form and any improvement percentage that crosses more than one `FORM_TRANSFORMATION_THRESHOLDS` entry in one `deployResolved` event, the creature reducer queues exactly one `transformation` phase whose pending form equals the full target form (never one phase per crossed threshold).

**Validates: Requirements 30.6**

### Property 30: Defeat is reached and is terminal

For any `deployResolved` event whose `defeated` flag is true, the reducer's queue ends in `defeat`; and for any state already in `defeat`, every `deployResolved`, `phaseEnded`, and `attackTick` event leaves the state unchanged.

**Validates: Requirements 30.8, 30.9, 33.7**

### Property 31: Rebase is the only way the form number rises

For any sequence of events containing at least one `deployResolved` that lowers the form, interleaved with any number of non-`rebase` events, the form number never exceeds its value from the previous `rebase` (or initial creation); and any `rebase` event sets the form number to exactly the supplied start form, discarding any pending phase or queue.

**Validates: Requirements 30.10, 33.6**

### Property 32: State machine is deterministic and token-gated

For any identical sequence of events, `creatureReducer` produces an identical sequence of states; and for any state with `phaseToken = k`, a `phaseEnded` event carrying a token other than `k` returns the state unchanged.

**Validates: Requirements 33.6, 33.13**

### Property 33: Interruption commits the pending form and discards the queue

For any state in `attack`, `hurt`, or `transformation` with a non-null `pendingFormNumber` and any `deployResolved` event, the resulting state's starting point for the new target has `formNumber` equal to the previous `pendingFormNumber` (if the interrupted phase was `transformation`) and an empty carried-over queue, before the new event's own queue is computed.

**Validates: Requirements 33.8**

### Property 34: Hurt tier is a non-decreasing step function with a true zero

For any score decrease `d1 <= d2`, `hurtTierFor(d1)` is no more severe than `hurtTierFor(d2)`; and for any decrease at or below `HURT_NONE_MAX_DELTA`, the tier is `none` and no phase is queued by a `deployResolved` event that also does not transform or defeat.

**Validates: Requirements 33.9, 31.5**

### Property 35: City atmosphere tier is stable within a battle and bounded by its cap

For any initial threat level, `cityAtmosphereTier` does not depend on `simulatedImprovementPct`; for any threat level and improvement percentage, `atmosphereParticleCount` is between 0 and `ATMOSPHERE_PARTICLE_CAP_BY_TIER[cityAtmosphereTier]` inclusive; and `cityAtmosphereTier` is non-decreasing as the initial threat level increases.

**Validates: Requirements 34.1, 34.2, 34.3**

### Property 36: Particle budgets never exceed the total cap

For any creature smoke count, atmosphere particle count, and response-effect particle count produced by the composer and the response-effect components at their documented maximums, the sum does not exceed `TOTAL_PARTICLE_MAX`.

**Validates: Requirements 34.4**

### Property 37: Deploy and Withdraw only change state through explicit activation

For any sequence of Toggle and Intensity_Slider changes with no Deploy activation, the Simulation_Result, the deployed map, and the creature state are unchanged; for any Deploy activation meeting the preconditions of Requirement 31.3, the deployed map gains or updates exactly the targeted intervention at its staged intensity; and for any Withdraw activation on a deployed intervention, the deployed map loses exactly that entry and no other.

**Validates: Requirements 31.2, 31.3, 31.4, 31.6, 31.8, 31.14**

### Property 38: Battle announcements are always labelled and never claim a real change

For any Deploy, Withdraw, Transformation, Defeat, Reset, or rebase event, `buildBattleAnnouncement` returns text containing "simulated" or "fictional", containing no AQI value, and matching none of the real-AQI-claim patterns used by `validateAiOutput`.

**Validates: Requirements 36.3, 36.4, 37.3, 37.4**

### Property 39: Creature identities are pairwise distinct and complete

For any two different forms in `CREATURE_FORMS`, the `silhouetteId`, `faceType`, `auraType` and `motionSignature` fields differ, and every form defines every identity field and every motion profile key (`idleLoop`, `hurtRecoil`, `transformOut`, `defeat`, plus `transformIn` for every form except form 5).

**Validates: Requirements 29.1, 29.9, 35.1**

### Living Scene: additional correctness properties

These extend the set above for the Living Scene upgrade (Requirements 39 to 45). Same verification approach: table-driven examples and deterministic sweeps, no fast-check. Each test title carries the tag `Feature: frank-battle-arena, Property N: <text>`.

### Property 40: Roam pose is deterministic, periodic and within its caps

For any roam configuration within the caps (`periodMs` from 18000 to 30000, `xFraction` at most 0.12, `yFraction` at most 0.03) and any loop phase from 0 to 1, `getRoamPose` returns the same value for the same inputs, returns the centre pose (`xUnit` 0, `yUnit` 0, `scaleX` 1) at phase 0 and phase 1, keeps `xUnit` and `yUnit` within -1 to 1, keeps `scaleX` within -1 to 1, changes the sign of `scaleX` only inside a window of `ROAM_TURN_MS` after a phase listed in `ROAM_TURN_PHASES`, and every form profile in `creatureMotionProfiles.js` satisfies the caps without a form-name conditional in the roam code.

**Validates: Requirements 40.1, 40.3, 40.4, 40.7, 45.8**

### Property 41: Roam clamp keeps the art inside the stage and clear of the label stack

For any stage width of at least `ROAM_MIN_STAGE_WIDTH_PX`, any stage height, any form profile and any loop phase, the offsets from `getRoamOffsetPx` keep the Art_Box core (the central `ROAM_CORE_FRACTION` of its width), after adding the idle margin, at least `ROAM_STAGE_MARGIN_PX` from the right edge of the Stage, at least `ROAM_LABEL_RESERVE_PX` from the left edge of the Stage, and keep the ground line (0.95 of the Art_Box) at or above the bottom of the Stage; and for any stage width below `ROAM_MIN_STAGE_WIDTH_PX`, `getRoamMode` returns `off`.

**Validates: Requirements 40.5, 40.6, 40.1**

### Property 42: Roam mode is a total, state-driven predicate that never touches the state machine

For any combination of animation state (dormant, idle, attack, hurt, transformation, defeat), running response effect, emerging flag, victory flag, reduced-motion flag, form presence and stage width, `getRoamMode` returns exactly one of `off`, `hold`, `centre` or `run`; it returns `run` only for idle with no response effect, no emergence, no victory and motion allowed, `hold` only for attack, `centre` for hurt, transformation, defeat, victory, emergence and a running response effect, and `off` for reduced motion; and for any event sequence, the state sequence of `creatureReducer` and the timer schedule of `useCreatureAnimation` are identical whether or not the Roam_Layer is mounted.

**Validates: Requirements 40.1, 40.8, 40.9, 40.11, 40.12, 40.13, 45.10**

### Property 43: Emergence is mount-derived and a cut never replays

For any sequence of `creature` prop changes after a steady layer mounts, `emerging` is true only while the steady layer key differs from `emergedKey`, the state is idle and motion is allowed; once the state leaves idle or the animation completes, `emerging` stays false for the same layer key even when the state returns to idle; a Transformation that completes keeps the layer key and plays no Emergence; and a change of `sceneEpoch`, a dormant to form change or a form id change mounts a new key that plays the Emergence again.

**Validates: Requirements 39.1, 39.2, 39.5, 39.6, 39.7, 39.8**

### Property 44: Fog banks follow smog and tier only

For any smog opacity within `CITY_SMOG_OPACITY_RANGE` and any City_Atmosphere_Tier from 0 to 4, `computeFogBankStates` returns between 2 and `FOG_BANK_COUNT_MAX` banks, every opacity at most 1, a bank opacity that is non-decreasing in the smog opacity, a coverage that is non-decreasing in the smog opacity, a visible count that is non-decreasing in the tier, the same output for the same two numbers, and no other input (the function has exactly two parameters); and the bank configuration has at least 2 drift directions, at least 3 distinct periods, drift distances at most `FOG_DRIFT_PX_MAX` and periods at least `FOG_PERIOD_MIN_S`.

**Validates: Requirements 41.1, 41.2, 41.3, 41.4, 41.5, 41.9**

### Property 45: Transient smoke and layers stay within their budgets

For any aura smoke count from 0 to `CREATURE_SMOKE_MAX` and any transient kind (Scene_Smoke_Puff, Transformation_Burst, retreat puff), `clampAuraSmoke` returns a count such that the clamped aura smoke plus the transient elements is at most `CREATURE_SMOKE_MAX`; the sum of `CREATURE_SMOKE_MAX`, the largest atmosphere cap and `RESPONSE_EFFECT_PARTICLE_MAX` stays at most `TOTAL_PARTICLE_MAX`; and for any combination of mounted Living_Scene layers the count is at most `LIVING_SCENE_LAYER_MAX`.

**Validates: Requirements 41.7, 43.10, 45.7**

### Property 46: Deploy reaction fires only on a hurt entry

For any sequence of creature states produced by `creatureReducer` from any event sequence (including Toggle and slider changes, Withdraw, Reset, rebase, ignored Deploys and Deploys with Hurt_Tier none, which dispatch nothing or queue no hurt), `useDeployReaction` increments `reactionId` exactly once per entry into `hurt` (including an interrupting hurt that changes the phase token), never for any other state change, and never starts an `attackTick`.

**Validates: Requirements 42.1, 42.2, 42.3, 42.4, 42.5, 42.7**

### Property 47: Victory timing, glow and reduced-motion values are within their bounds

For the Living_Scene constants, the Victory_Glow ramp is at least 1500 ms and its peak opacity and reduced-motion opacity are at most 0.2; the retreat starts after `PHASE_DURATIONS_MS.defeat` and lasts `RETREAT_MS`; `FOG_CLEAR_MS` is positive; the burst cover opacity is at least `BURST_COVER_OPACITY_MIN` by the `TRANSFORM_LEAVE_FRACTION` point and never above `BURST_MAX_OPACITY`; and for any effect under reduced motion every transition duration is at most `REDUCED_MOTION_TRANSITION_MS` and no looping animation is rendered.

**Validates: Requirements 39.8, 40.11, 41.6, 42.8, 43.2, 43.3, 43.9, 44.1, 44.5, 44.7, 45.3, 45.5**

### Property 48: Combined flash budget

For any Deploy sequence built from the worst-case timing (response effects at least `RESPONSE_EFFECT_MIN_GAP_MS` apart, dispatches at least `DEPLOY_DISPATCH_MIN_GAP_MS` apart, the shortest hurt phase, a Transformation after the hurt, and lightning suppressed while the battle is busy), the number of flash-capable onsets (hurt with its puff and fog pulse, response effects, lightning glows, Transformation bursts) in any window of 1000 milliseconds is at most 3.

**Validates: Requirements 36.9, 45.5, 45.6**

### Property 49: The Living_Scene is decorative and silent

For any render of a new Living_Scene component in any animation state, with and without reduced motion, the root element has `aria-hidden="true"` and the pointer-events-none class, contains no text node, no focusable or interactive element and no `aria-live`, `role="status"` or `role="alert"`; and the number of live regions in the whole Arena stays equal to its value before the Living_Scene.

**Validates: Requirements 39.10, 41.8, 44.9, 45.1, 45.2**

## Error Handling

### User-visible states

The many internal error variants collapse into a small set of user-visible states. Internal codes (`rate_limited`, `timeout`, `offline`, `invalid_response`, `upstream_error`, `config_missing`, `unavailable`) stay in `AirQualityState` and in the proxy responses, but the UI maps them to the states below. Detailed copy polish per variant is non-blocking.

| User-visible state | Internal status or code mapped to it | Label and icon | Copy (short) | Retry | Live announcement |
|---|---|---|---|---|---|
| Loading | `loading` | Skeleton, spinner (static under reduced motion) | "Fetching air quality…" | n/a | "Loading air quality" |
| Live reading | `success`, `partial` (absent fields show "Unavailable") | Provenance badge | n/a | Refresh | "Air quality loaded" |
| Modelled fallback | `modelledFallback` (primary `no_station`, `stale` or failed) | Modelled badge, dashed border | Modelled disclaimer | Retry real | "Showing modelled estimate" |
| Stale | `stale` (no secondary available) | Clock icon | Stale disclaimer with time | Refresh | "Reading is stale" |
| No station | `no_station` shown with the nearest station name and km when known; `noStation` | Map-pin-off icon | "No monitoring station nearby" | Retry | "No nearby station" |
| Error with retry | `rate_limited` (adds the delay when supplied), `timeout`, `offline`, `invalid_response`, `upstream_error`, `config_missing` while a retry is possible | Alert icon | One short sentence naming the kind, for example "The data source did not respond." | Retry (waits for the delay or for the browser to be online) | Same sentence |
| Demo Mode | `demoFallback` | Demo banner, striped | "Demo Data" plus reason and Retry | Retry real | "Using demo data: {reason}" |

All errors are non-blocking banners above the panel; the arena and arsenal stay usable. Status text and icons accompany any colour. Under reduced motion, spinners become static icons. One polite live region announces status changes (req 24.17).

Req 24.1 (exactly one status) and req 24.12 (demo after failures): `demoFallback` carries a reason code and the panel shows the status label for the first reason (for example "Offline"), so the user sees one primary status with the demo banner.

### Battle_Over_State (Arena redesign)

Lock-out (accepted by the user): the lock starts the moment a defeating Deploy is accepted, before the creature reaches `defeat` (see `battleOver` in "How the beats map to the state machine and hook"). From then on the entire intervention control area is non-editable: every `Deploy_Control`, every `Withdraw_Control`, every Toggle and every Intensity_Slider exposes `aria-disabled="true"`, stays focusable, and ignores activation and value changes (the battle is complete, so staging has no purpose), and any further Deploy activation is ignored (Requirements 30.9 and 31.6) until the Reset_Control is activated or the Selected_Location changes. When the creature state machine reaches `defeat`, `App.jsx` keeps those controls disabled and shows "The fictional battle is over" near the Arsenal. The Reset_Control stays enabled and is the only way out besides a location change. No new `AirQualityState` or proxy error code is introduced; this is purely a creature/arena UI state.

### Living Scene failure handling

The Living_Scene has no network and no user input, so its failures are layout and timing cases. Every case degrades to the plain, correct scene and never to a wrong number or label.

| Case | Handling |
|---|---|
| Stage size unknown (no `ResizeObserver`, or a zero size) | `getRoamMode` returns `off`, the creature stays centred, every other effect is unaffected |
| Stage narrower than `ROAM_MIN_STAGE_WIDTH_PX` | Roaming `off` (desktop-only scope). Other effects render and are not verified below 1024 pixels |
| Event during the Emergence, a Transformation or a Deploy reaction | The effect is cut at once with no queue. The state machine and hook timing are never changed |
| Unknown form id or missing profile roam config | `getRoamMode` returns `off` for that form, the creature renders without Roaming |
| Reduced-motion preference changes mid-effect | The effect re-renders in its reduced-motion form without a reload. Transient smoke unmounts |
| Smog opacity out of range | `computeFogBankStates` clamps the normalised value to 0 to 1 and the opacity to at most 1 |

### AI errors

Missing key, disabled kill switch, timeout, 5xx, invalid JSON, spent session budget, or validator rejection all keep the deterministic mock with the "Mock" label. An aborted request is silent. A console warning logs the code, with no payloads.

### Geolocation errors

Denied, timeout and unavailable show a non-blocking message; search remains operable.

## Testing Strategy

The formal properties in the Correctness Properties section apply to the simulation, composer, AQI interpretation, normalization and validators, resolver, AI validator, mocks, proxy handlers and reducers, because they are pure or injectable and vary meaningfully with input. They remain the specification. They do not apply to raster art, Framer Motion animation, layout, or third-party service behaviour; those use example tests, a manual checklist and smoke checks.

### Tooling (approved, D4)

- **Vitest** is the test runner (Vite-native). Approved.
- **React Testing Library** with jsdom is approved, used for key user interactions and reset behaviour only. jsdom is enabled per test file, not globally.
- **fast-check is deferred.** It is an optional later upgrade. Until then, each property is verified by table-driven example tests plus deterministic sweeps (below).
- No extra testing infrastructure: no snapshot tooling, no E2E runner, no coverage gates.
- No live network in any test. Fixtures live next to the provider code under `__fixtures__/` as sanitized recorded payloads (WAQI ok, `aqi:"-"`, missing iaqi keys, error statuses, Open-Meteo normal and null values).

Run once: `npx vitest --run`.

### Verification approach without fast-check

- **Table-driven examples** cover the worked-example table, boundary values, and each error code.
- **Deterministic sweeps** iterate a fixed grid (for example every on/off combination of the six interventions crossed with intensities `0, 1, 25, 50, 75, 99, 100, -5, 150, 33.7, NaN, Infinity`; or every integer AQI from 0 to 500 for each standard).
- **Seeded pseudo-random sweeps** use a small generator written in the test helper (for example a mulberry32-style function of about six lines) with a fixed seed constant and a fixed iteration count constant (200). The same seed gives the same inputs on every run, so failures are reproducible.
- Each test title carries a tag: `Feature: frank-battle-arena, Property N: <text>`, so the property statement stays traceable.
- Sweeps are weaker than a shrinking property-based tool: they do not minimise failing inputs. That is accepted for now.

| Properties | Verified now by |
|---|---|
| 1-10 (simulation) | Worked-example table; full grid sweep over on/off combinations and intensity values; seeded random selections with unknown ids; monotonicity checked on neighbouring intensities |
| 11, 13 (composer) | Grid of threat 0..100 and improvement 0..100 in steps of 5; adjacent-cell comparisons for monotonicity; boundary examples |
| 12, 14 (threat mapping, AQI interpretation) | Every integer 0..500 for US EPA; every breakpoint and its neighbours; invalid values (negative, 501, NaN, strings) |
| 15, 16, 17, 20 (normalization, validators, freshness, pollutants) | Recorded fixtures; mutation table (remove each field, negative value, NaN, wrong type, future timestamp); seeded variants of valid fixtures |
| 18 (resolver) | Enumerated grid of outcomes: primary (ok, no_station, each error code) x secondary (ok, each error code, disabled) x online flag, with fake providers and a fake clock |
| 19 (provenance) | View-model examples over fixtures for each data type; RTL examples for the panel |
| 21 (selections and reset) | Reducer examples; seeded random action sequences; RTL example for the Reset control |
| 22, 23, 24, 27 (AI validator, mocks, mission, request policy) | Table of accepted and rejected outputs (schema, length, ids, target, number tokens, each real-AQI pattern); mocks swept over seeded facts; mission target checked across all intervention subsets; reducer or hook examples showing no request without an explicit action and the stale marker |
| 25 (proxy) | Table of allowed and rejected query cases; seeded random parameter names and values; token-leak checks on every response |
| 26 (location input) | Table of strings (empty, long, disallowed characters); rounding examples |
| 28-34 (creature progression, state machine, atmosphere tiers) | Every threshold boundary and its neighbours for `getTargetFormNumber` (`creatureProgression.test.js`, thresholds and minimum passed as arguments); full event-sequence table for `creatureReducer` (every phase x every event, interruption, token mismatch, defeat terminal, rebase); grid of initial threat levels crossed against the tier boundaries; particle-count grid at `e` steps of 0.1 per tier |
| 37 (Deploy/Withdraw reducer) | Reducer examples: select-but-no-deploy, deploy, redeploy with changed intensity, redeploy with same intensity (no-op), withdraw, reset; RTL example that a Toggle/slider change alone causes no Results_Dashboard change |
| 38 (battle announcements) | Table of one example per event kind, asserting the required words are present and the banned phrases are absent (reuses the Requirement 10.10 pattern list) |
| 40-42 (roam pose, clamp, mode) | Phase grid 0 to 1 in steps of 0.01 including the turn phases, the three desktop stage widths plus a wide one, all five form profiles, and the full animation-state by flag table for `getRoamMode` |
| 43, 46 (emergence, deploy reaction) | `CreatureView` and `useDeployReaction` examples over creature-prop sequences (cut by hurt, no replay, new epoch replays, Transformation does not replay); hurt-entry counting over the reducer event table of Properties 32 and 33 |
| 44, 45 (fog banks, budgets) | Grid of smog opacity in steps of 0.05 across `CITY_SMOG_OPACITY_RANGE` crossed with tiers 0 to 4; aura smoke 0 to 12 crossed with each transient kind |
| 47, 48 (victory bounds, flash budget) | Constant invariants; timeline table (worst case and defeat case) with a sliding 1000 ms window over real constants |
| 49 (decorative, silent) | RTL sweep over each new component in every animation state with and without reduced motion; live-region count before and after |

### Priority order

The test priorities follow D4: simulation invariants, AQI interpretation, provider data validation, AI output validation, key user interactions, and reset behaviour. In the table, "Properties N" means the numbered property is verified by examples and sweeps as described above.

| Order | Area | Type | Files |
|---|---|---|---|
| 1 | Simulation | Properties 1-10, plus the worked-example table as example tests | `src/simulation/*.test.js` |
| 2 | AQI interpretation and threat mapping | Properties 12, 14 | `src/data/*.test.js` |
| 3 | Composer | Property 11, 13 | `src/visuals/*.test.js` |
| 4 | Normalization and validators | Properties 15, 16, 17, 20 against fixtures | `src/providers/**/*.test.js` |
| 5 | Resolver | Property 18 with fake providers and a fake clock | `src/providers/resolveAirQuality.test.js` |
| 6 | AI validator and mocks | Properties 22, 23, 24 | `src/ai/*.test.js` |
| 7 | Proxy handlers | Property 25 plus examples (no token leak, error codes) | `api/_lib/*.test.js` |
| 8 | Reducer and persistence | Properties 21, 26 | `src/hooks/*.test.js` |
| 9 | Provenance view-model | Property 19 | `src/features/air-quality/*.test.js` |
| 10 | Import boundary | Smoke: scans `src/**` and `api/**` imports for the rules above, and that `src/simulation` imports no providers, AQI modules or data | `src/boundary.test.js` |
| 11 | Bundle secret scan | Smoke: `scripts/checkBundleSecrets.js` over `dist/` | script |
| 12 | Copy lint | Example: forbidden strings ("improved AQI", "AQI reduced") absent from UI source and the mission/mock data | `src/data/copy.test.js` |
| 13 | Key interactions and reset | RTL examples: toggle sets default intensity 50, Deploy applies the staged intensity and updates the score, Withdraw removes it, Reset restores the initial state (including deployment and creature form) and issues no request, Demo Banner retry | `src/features/**/*.test.jsx` |
| 14 | Creature progression and state machine | Properties 28-33 | `src/visuals/creatureProgression.test.js`, `src/visuals/creatureStateMachine.test.js`, `src/data/creatureForms.test.js` |
| 15 | City atmosphere tiers and particle budgets | Properties 35, 36 | `src/visuals/composeVisualState.test.js` |
| 16 | Deployment reducer and battle announcements | Properties 37, 38 | `src/hooks/useDeployment.test.js`, `src/features/arena/buildBattleAnnouncement.test.js` |
| 17 | Creature identity, motion profiles, renderer contract, reduced motion | Property 39 plus examples (registry returns five distinct renderers, required parts and anchors, reduced-motion variants) | `src/data/creatureForms.test.js`, `src/visuals/creatureMotionProfiles.test.js`, `src/features/arena/creatureRenderers/*.test.jsx` |
| 18 | Ability theme and flavour copy | Examples: contrast ratios of token pairs, distinct state frames, flavour-tag copy lint | `src/features/arsenal/abilityTheme.test.js`, `src/data/abilityFlavour.test.js` |
| 19 | Battle sequence timing and rapid Deploy | Examples with fake timers on `useCreatureAnimation`: impact delay, merge of pending deploys, minimum dispatch gap, cancel on Reset, worst-case length (1950 ms, 2250 ms with Defeat) at or below `BATTLE_SEQUENCE_MAX_MS`, no `attackTick` caused by a Deploy | `src/hooks/useCreatureAnimation.test.js` |
| 20 | Layout, landmarks and provenance retention | RTL examples: landmark names and DOM order, header provenance line equals panel view-model, Illustrative disclaimer and Air Quality Panel always rendered | `src/features/arena/ArenaLayout.test.jsx` |
| 21 | Living Scene pure functions and constants | Properties 40, 41, 42 (mode part), 44, 45, 47 (constants part): roam pose, clamp, mode, fog banks, smoke clamp, constants invariants, roam config in the profiles | `src/visuals/livingScene.test.js`, `src/visuals/livingSceneConstants.test.js`, `src/visuals/creatureMotionProfiles.test.js` |
| 22 | Living Scene components with fake timers | Properties 43, 46, 47 (reduced-motion part), 49: emergence and cut, roam modes, fog banks and drift, deploy puff and pulse, burst, retreat, clear and glow, decorative sweep, no live region | `src/features/arena/*.test.jsx`, `src/hooks/useDeployReaction.test.js` |
| 23 | Living Scene flash budget and unchanged timing | Property 48 timeline test, and the existing `useCreatureAnimation` timing tests unchanged and passing | `src/features/arena/livingSceneFlash.test.js`, `src/hooks/useCreatureAnimation.test.js` |

The import-boundary test uses a plain file scan (Node `fs` plus a regex on `import ... from`) rather than an ESLint plugin, since no ESLint config is mandated.

### Implementation priority and blocking policy

This is an overhead reduction for the shorter schedule, not a removal of anything. Items marked non-blocking stay in the design and are done only after the playable build exists.

| BLOCKING (must pass before deploy) | NON-BLOCKING (after the playable build) |
|---|---|
| Simulation invariant tests (properties 1-10 essentials: determinism, bounds, baseline, monotonicity, clamping, unknown ids, diminishing returns) | Full property sweeps beyond the essentials |
| Provider payload validation and normalization tests against fixtures | Most error-variant copy polish (variants already map to the seven user-visible states) |
| AQI interpretation basics (breakpoints, out-of-range, monotonic categories for US EPA) | Extensive manual QA matrices |
| AI validator tests (schema, length, ids, target, number tokens, real-AQI patterns) | Extra hooks beyond the essential set |
| Import-boundary test | Advanced accessibility refinements beyond keyboard operability, labels, contrast and reduced-motion basics |
| Key interaction tests: toggle, slider, Deploy, Withdraw, reset, provider state and Demo Banner retry | Proxy tests beyond the allowlist test |
| Creature progression and state machine tests (properties 28-33) | Lightning glow and response-effect visual polish |
| Proxy allowlist and validation test | Composer sweeps beyond the monotonicity and boundary basics |
| Secret-grep check of `dist/` and `src/` before deploy | Bundle and Lighthouse tuning beyond the budget check |

### Manual QA checklist (non-blocking except the first two lines, which are done once before recording)

- 320 px, 768 px and 1920 px: no horizontal scroll; Frank and the score visible on mobile while dragging sliders.
- Reduced motion on: no looping animation; transitions near-instant; no count-up.
- Keyboard only: search combobox, toggles, sliders, tabs, reset; visible focus.
- Screen reader: live region announcements for status and score.
- Contrast check on badges and text in all four categories.
- Offline mode: demo banner with reason and retry.
- Each status in the matrix reached at least once (use fixtures or a debug query flag in development only).

### Pre-submission checklist

Build passes; tests pass; `npm audit` reviewed; bundle secret scan clean; `.kiro/` committed; README complete; WAQI attribution visible (if WAQI is used); WAQI public-demo suitability decision recorded; no WAQI email sent; deployed URL works on a phone; demo video recorded; hackathon rules for repository visibility and licence verified (not assumed).

## Implementation Sequence

Re-baselined on Fri 27 Nov 2026 (D12). The internal target is a playable, polished MVP by Sun 29 Nov evening. Mon 30 Nov is buffer. Submission is Thu 3 Dec, and Fri 4 Dec is an emergency buffer only. Build order: the core Arena first (the smallest task that gets Frank… and the six intervention controls working in the browser), then simulation wiring, reset, demo-data provenance, real data and fallback, deploy. AI and extra polish start only after the core works. Cut lines apply in the order given at the bottom.

| Date | Phases | Milestones | Gate |
|---|---|---|---|
| Fri 27 Nov (partly used) | 0, 1 | **First build task: scaffold Vite, Tailwind, Framer Motion, Vitest and React Testing Library, then a static Arena with `FrankPlaceholder` and the six intervention controls (toggle and slider) working in the browser.** Then the simulation engine and its tests. In parallel and never blocking: the WAQI spike (3-hour time-box, terms and public-demo suitability notes, no email to WAQI), the OpenAQ feasibility check (30 to 45 minutes, skipped unless a suitable no-computed-AQI path exists), and the start of art generation (tool, licence check, first prompts) | Six controls work in the browser; simulation tests pass; spike outcome in `docs/provider-spike.md` |
| Sat 28 Nov | 1, 2, 3 | Simulation wired to the Arena, Results Dashboard, Reset, US EPA interpretation, threat mapping, composer, Demo provider with the Air Quality Panel provenance and Demo Banner, CSS/SVG city layers, six SVG/CSS intervention elements. Then Open-Meteo geocoding and search, `resolveAirQuality`, Open-Meteo Modelled reading, and WAQI client, validators and `/api/waqi` only if WAQI is cleared or still being evaluated (never blocking) | Playable battle on demo data with provenance and reset; a real or Modelled reading reaches the Arena |
| Sun 29 Nov | 3, 4, 5, 6 | Real data and fallback finished (user-visible states, Demo Banner retry, geolocation button). **First Vercel deploy** with env vars and the secret-grep check. After the core works: mocks, "Explain my strategy" and "Generate mission" actions, conditions mock, Contribution Chart, live regions, reduced motion basics, 320 px pass, copy-lint, BLOCKING tests green. **Internal MVP target: playable and polished by the evening** | Deployed public preview; playable polished MVP |
| Mon 30 Nov | buffer | Buffer for slips. Live Gemini through `/api/ai` only if the core is stable and a key exists. **Art freeze: art generation and selection end today.** Placeholders stay unless final art is accepted | Art selected or placeholder kept |
| Tue 1 Dec | 5, 6 | **Final asset integration freeze today**: accepted art is swapped in (no art redesign after the freeze). **Hard feature freeze at the end of the evening**: after this only bug fixes, copy and recording prep | Feature freeze; BLOCKING tests green |
| Wed 2 Dec | 6 | Fix bugs, redeploy, secret scan, README, "Built with Kiro" docs, `docs/art-provenance.md`. **Record the demo video** and capture screenshots | Public URL works on a phone; video recorded |
| Thu 3 Dec | 6 | Submission text and submit, with a morning check of the deployed URL | Submitted |
| Fri 4 Dec | n/a | Emergency buffer only. No planned work | n/a |

Rules:

- **Core first.** AI work, art integration and polish start only after the core Arena (controls, simulation, reset, demo-data provenance, real data and fallback, deploy) works.
- **Deploy early.** The first Vercel deploy happens by Sun 29 Nov. A deploy failure is easier to fix then than on 2 Dec.
- **Art.** Placeholder SVG Frank… first. Final art is used only when available. Art generation and selection freeze on Mon 30 Nov, final asset integration freezes on Tue 1 Dec, and there is no art redesign after the freeze.
- **Hard feature freeze** at the end of Tue 1 Dec. Nothing new is merged after it except fixes.
- **Public deployment gate.** A public URL shows WAQI data only if WAQI is cleared (spike checks 1-5, 8 and 9, including public-demo suitability). Otherwise the public build uses Open-Meteo labelled Modelled or clearly labelled Demo Data. No email is sent to WAQI this sprint.

Risk gates: Fri 27 Nov the six controls work in the browser; Sat 28 Nov a playable battle with provenance and reset; Sun 29 Nov a working deploy and the internal MVP target; Mon 30 Nov buffer and art freeze; Tue 1 Dec asset integration freeze and feature freeze; Wed 2 Dec the demo video must be recorded even from the local build if the deploy is broken.

Cut lines, first to drop (each item moves to a downgraded form, then is dropped):

1. Live Gemini: ship mocks only.
2. Generated raster art: ship the SVG placeholder Frank… and CSS/SVG city.
3. Parallax drift and idle bob polish.
4. Chart polish: keep the text table and a plain bar chart.
5. Geolocation button: city search only.
6. WAQI (already conditional): ship Open-Meteo Modelled plus Demo, labelled honestly. If Open-Meteo also fails, ship Demo with the banner.
7. Proxy tests beyond the allowlist test, component tests beyond key interactions and reset, and extra hooks.
8. Advanced accessibility refinements beyond keyboard operability, labels, contrast and reduced-motion basics.

### Phased delivery plan overview

Each phase is verified against its concise exit criteria before the work depends on it. Phases overlap on the compressed schedule; dates are from the table above.

| Phase | Dates | Scope | Exit criteria |
|---|---|---|---|
| 0. Setup and core Arena | Fri 27 Nov | Scaffold, `.env.example`, `.gitignore`, static Arena with placeholder Frank… and six working controls; WAQI spike, OpenAQ feasibility check and art tool and licence check in parallel | `npm run dev` runs with no secret; six controls work in the browser; spike note and art licence recorded |
| 1. Simulation core | Fri 27 to Sat 28 Nov | `simulation/`, US EPA interpretation, threat mapping, composer, wiring to the Arena, Reset | BLOCKING simulation and interpretation tests pass; import-boundary test passes |
| 2. Arena UI | Sat 28 Nov | Dashboard, demo provider and provenance panel, city layers, SVG/CSS intervention elements | Playable battle on demo data with the Demo Banner; toggle, slider and reset tests pass |
| 3. Air-quality pipeline | Sat 28 to Sun 29 Nov | Open-Meteo client and geocoding, `resolveAirQuality`, validators, normalizers, provenance UI; `/api/waqi` and the WAQI client if WAQI is cleared | Fixture tests pass; each user-visible state reachable; no token in `dist/` |
| 4. AI layer | Sun 29 Nov (mocks), Mon 30 Nov (live Gemini only if the core is stable) | Mocks, `validateAiOutput`, explicit-action AI panel, missions; `/api/ai` and the Gemini adapter | Works with no key in mock mode; validator tests pass; failures fall back to the mock |
| 5. Dashboard polish and freeze | Sun 29 Nov to Tue 1 Dec | Chart, live regions, reduced motion basics, score display rules, copy-lint, art integration (freeze Tue 1 Dec) | BLOCKING tests green; 320 px pass; feature freeze at end of Tue 1 Dec |
| 6. Release | Sun 29 Nov (first deploy), Wed 2 to Thu 3 Dec | Vercel deploy, secret scan, README, provenance docs, demo recording, submission | Public URL works on a phone; secret scan clean; submitted |

## Kiro Usage Showcase

Approved (D7). `product.md`, `requirements.md` and `structure.md` remain the sources of truth. Any conflict between them and this design is listed in section O.1 and O.1b, not resolved silently.

| Item | Plan |
|---|---|
| Specs | `.kiro/specs/frank-battle-arena/` requirements, design, tasks; execute tasks one by one and keep the task history visible |
| Existing steering | `product.md`, `structure.md`, `tech.md`. `tech.md` is aligned with this design (approved): remove the stray "Frank… transitions" wording, add the `api/` Vercel functions and the server-side AI endpoint with the Gemini adapter, record Vitest and React Testing Library as approved and fast-check as deferred, and add the raster art plus SVG/CSS approach. `structure.md` needs a small update, tracked as a pending conflict in O.1b |
| New steering (approved) | `security.md` (no secrets in client, no `VITE_` secrets, allowlist rules, log hygiene) and `data-integrity.md` (four-category labelling, no AQI relabelling, no invented values, forbidden phrases, US EPA only displayed standard) |
| Hooks (minimal essential set, reduced after the 27 Nov re-baseline) | Essential: 1. Test-on-save: PostFileSave on `src/simulation/**`, `src/visuals/**`, `src/data/aqi*.js`, `src/ai/**`, runs `npx vitest --run` for that folder. 2. Secret-file guard: PreToolUse on write tools matching `.env`, `*.pem`, `*secret*`, asks for confirmation. 3. Secret scan before deploy: command hook (or `npm run check:secrets`) running `node scripts/checkBundleSecrets.js` plus a grep for token values in `src/`. Optional (non-blocking, only if time remains): full test run on PostTaskExec, and the labelling reminder on UserPromptSubmit. The reduction does not remove the optional hooks from the design |
| Spec task iterations | Keep tasks small and traceable to properties; note which tasks the agent completed |
| Documentation for judges | README section "Built with Kiro" with screenshots of specs, steering and hooks; a 60-second demo script; `.kiro/` committed and not in `.gitignore` |
| Rules to verify | Hackathon rules for repository visibility, licence and Kiro usage evidence are checked on the official page, not assumed |

## Requirement Conflicts, Infeasible Items and Scope Recommendations

### O.1 Conflicts and recommended changes (requirements.md is not edited)

`requirements.md` has been reconciled with the approved decisions. The following items are now resolved in the requirements and are no longer listed as conflicts: AI explanation timing and validation (10.10, 10.13, 10.16 to 10.18, with 10.20 and 10.21 for explicit-action requests and the "Based on earlier selections" marker, and 11.7), folder layout (16.2), property-test wording for AQI interpretation (16.13, 16.17), computed AQI and extra AQI standards (22.1, 22.3, 22.7, 23.7), and caching (27). The rows below are design clarifications that remain.

| Req | Problem | Recommended change |
|---|---|---|
| 21.1, 21.4 | WAQI `iaqi` are probably sub-indices, not "source units" | Add pollutant `kind` (`concentration` or `subindex`); show the unit as "AQI sub-index (US EPA scale)" |
| 26.9 | In-memory rate limiting on serverless is best-effort | Say "best-effort per-instance rate limiting plus vendor-side budget caps" |
| 17.5, 24.10 | "Failover order" implies a general chain | Define a fixed chain: WAQI (only if cleared), Open-Meteo Modelled, Demo. If WAQI is not cleared the chain is Open-Meteo Modelled, Demo |
| All | 28 requirements in a short schedule | Adopt the MoSCoW tiers above |
| 20.13 | localStorage of the location conflicts with the "no personal data" stance if coordinates are precise | Keep as written (2-decimal rounding), disclose it in the README |
| 24.1 vs 24.12 | "Exactly one status" and demo with a reason overlap | Treat demo as the status and carry the first reason as a sub-label |
| 24.6 vs 19.4 | `no_station` is a status, but the arena shows a modelled reading in that case | Status `modelledFallback` with `primaryOutcome.code = no_station` |
| 6.2 | "threat expression non-increasing" needs an ordering | Order expressions as calm < weak < strained < angry < menacing |
| 10.7, 11.11 | "Through the Air_Quality_Proxy" | Use the `/api/ai` endpoint of the same deployment |
| 26.14 | Browser-direct keyless calls | Allowed after the CORS check in the spike |
| 15.7 | Max particles | Defined as `MAX_SMOKE_ELEMENTS = 12` |
| 14.5 | Frank and score visible while sliding on mobile | Satisfied by the sticky header and mini stats |

### O.1b Additional items from the approved decisions

| Source | Item | Recommendation | Status |
|---|---|---|---|
| D6 vs Req 16.19 and structure.md | Raster assets are not covered by the file-naming rule (`PascalCase.jsx` / `camelCase.js`) and `structure.md` says only "Images, SVGs, fonts" | Art files are kebab-case under `src/assets/art/` (fixed list in the Art plan, 600 KB WebP budget, PNG fallbacks excluded from transfer). The exception applies to assets only | **Resolved by design** |
| D6, no requirement | No requirement covers art licence and provenance for generated images | Provenance is recorded in `docs/art-provenance.md` and the README | **Resolved by design** |
| D7 vs structure.md | `structure.md` needs a small update (see the edit list below) | Apply the edits listed below once the user confirms | Pending user resolution (edit approval) |
| D7 vs tech.md | `tech.md` needs a small update (see the edit list below) | Apply the edits listed below once the user confirms | Pending user resolution (edit approval) |
| D2 vs Req 10.7, 11.11 | Req 10.7 and 11.11 say AI goes "through the Air_Quality_Proxy". The design uses a separate `/api/ai` function in the same deployment | `/api/ai` is part of the same server-side layer under `api/`, so the intent (server-side only, secrets hidden) is met | **Resolved by design** |

#### Arena redesign: additional steering notes (not applied; for user approval)

The new modules fit the existing `structure.md` placement rules without needing a rule change: `src/data/creatureForms.js` is pure data like `threatMapping.js`; `src/visuals/creatureStateMachine.js` and the atmosphere-tier additions to `composeVisualState.js`/`constants.js` stay inside `src/visuals/` and keep importing only their own files and plain numbers; `src/hooks/useDeployment.js` and `useCreatureAnimation.js` follow the existing hook pattern (compose `data/`/`visuals/` results, pass plain data up); the renderer files live under `src/features/arena/` like the current `FrankView`/`FrankPlaceholder`. No change to the dependency-direction bullets in `structure.md` is needed. One documentation-only addition is suggested, for the user's approval, not applied here: add one line to `structure.md`'s Conventions noting that the creature renderer registry is the single place allowed to choose a specific creature renderer file (mirrors the existing provider-registry pattern already described there).

#### Edits needed in structure.md and tech.md (not applied; for user approval)

`structure.md`:

1. Under the layout, change "server/ (or api/)" to "api/ at the repo root (Vercel functions): the Air_Quality_Proxy and the AI endpoint".
2. Add `docs/` (art provenance and the provider spike note only) and `scripts/` (secret-scan script, throwaway spike script only).
3. Under `assets/`, add: art files are kebab-case under `src/assets/art/`; this is the only exception to the camelCase and PascalCase naming rule.
4. Replace "Vitest is the natural fit but still needs user confirmation before it is added." with "Vitest and React Testing Library are approved; fast-check is deferred."
5. Keep `src/visuals/`, `src/hooks/` and `src/utils/` as listed.

`tech.md`:

1. Record Vitest and React Testing Library as approved and fast-check as deferred.
2. Add the `api/` Vercel functions (WAQI proxy and `/api/ai`), the Vite dev proxy, and Gemini behind a thin adapter with server-side key and model name.
3. Add the raster art plus SVG/CSS approach and the 600 KB WebP budget.
4. Add the AI request policy: explicit actions only for strategy and missions, one automatic conditions request per loaded reading.
5. Remove the stray "Frank… transitions" wording in the Framer Motion line if it is still present.

### O.2 Decision log

| ID | Decision | Status | Remaining open items |
|---|---|---|---|
| D1 | WAQI as a conditional primary station-based provider. Spike hard limit 3 hours. Open-Meteo Modelled secondary and geocoder stay. Demo is the labelled last fallback. See D13 and D14 for the OpenAQ and WAQI refinements | Approved conditionally | WAQI terms and public-demo suitability outcome from the spike |
| D2 | Gemini behind a thin replaceable adapter. Key server-side only. AI never calculates AQI, scores or numeric improvements. Fully functional in mock mode | Approved | Gemini key availability and who supplies it. Model name and free-tier limits to verify at integration time |
| D3 | Vercel deployment, Vite dev proxy locally, Vercel-compatible API layer, no `VITE_` secrets | Approved | Vercel plan terms for this hackathon. Public URL and domain (default `*.vercel.app` assumed) |
| D4 | Vitest and React Testing Library approved. fast-check deferred. Table-driven examples and deterministic sweeps | Approved (Vitest, RTL). Deferred (fast-check) | Whether to adopt fast-check after submission |
| D5 | MoSCoW tiers approved. No computed AQI, no extra AQI standards initially | Approved | None |
| D6 | AI-generated original raster art for Frank and the city, SVG/CSS for interventions, SVG placeholder as the guard | Approved | Art generation tool choice and licence check. Who generates the art. Art starts 27 Nov; first review 28 Nov; art generation and selection freeze Mon 30 Nov; final asset integration freeze Tue 1 Dec; no art redesign after the freeze |
| D7 | `security.md`, `data-integrity.md`, the hook set (reduced on 27 Nov to three essential hooks, others optional), and `tech.md` aligned | Approved | `structure.md` and `tech.md` edits pending user confirmation (edit list in O.1b) |
| Carried over | CPCB is not built. Hackathon repository and licence rules are not yet verified | Not requested | Verify rules on the official page |
| D8 | Superseded by D12 | Superseded | None |
| D9 | AI request policy: strategy and missions only on explicit action, one automatic conditions request per loaded reading, mock shown first, stale-explanation marker, per-session budget, AbortController | Applied in this revision | Approve the requirement 10.16 and 10.17 conflict notes in O.1 |
| D10 | AI validation simplified to schema, length, id allowlist, mission target, number tokens and a few real-AQI-claim patterns; other heuristics are post-MVP; any failure uses the mock | Applied in this revision | None |
| D11 | Overhead reduction: BLOCKING versus NON-BLOCKING policy, minimal hook set, seven user-visible data states | Applied in this revision | None |
| D12 | Sprint re-baseline: playable polished MVP by Sun 29 Nov evening, Mon 30 Nov buffer, submission Thu 3 Dec, Fri 4 Dec emergency buffer. Build order: core Arena, simulation wiring, reset, demo-data provenance, real data and fallback, deploy, then AI and polish. Art generation and selection freeze Mon 30 Nov, final asset integration freeze Tue 1 Dec, feature freeze end of Tue 1 Dec | Approved | None |
| D13 | OpenAQ feasibility spike is limited to 30 to 45 minutes and is skipped this sprint unless a suitable path without computed AQI exists. It never blocks the Arena or core work | Approved | None |
| D14 | WAQI is conditional and not assumed public-demo-approved. Verify terms, attribution, caching and public-demo suitability. No email to WAQI this sprint. No WAQI caching (
| D15 | Arena redesign final decisions F1 to F5 (no menace beat, results expander, panel below tray, defeat lock-out, breakpoints 768 and 1024). See "Arena redesign: final user decisions and change log" | Approved | None |
o-store, in-flight de-duplication and component state only). If public-demo suitability cannot be established, use Open-Meteo labelled Modelled or clearly labelled Demo Data. Chain: WAQI (only if cleared), Open-Meteo Modelled, Demo; otherwise Open-Meteo Modelled, Demo | Approved | Spike outcome (checks 1-5, 8, 9) |

### O.3 Dependencies, security risks, API limitations and unverified assumptions

| Item | Type | Severity | Mitigation |
|---|---|---|---|
| WAQI ToS (no cache, attribution, public-demo suitability, may change) | Dependency | High | No caching; attribution; no email to WAQI this sprint; if not cleared, Open-Meteo Modelled plus Demo |
| WAQI JSON shape and iaqi semantics unverified | Assumption | High | Provider spike; validators tolerant of missing keys |
| WAQI Indian station freshness and coverage | Assumption | High | Spike criteria 2 and 3; modelled and demo fallbacks |
| WAQI quota exhaustion | Limitation | Medium | Rate limit on proxy; clear `rate_limited` state |
| Open-Meteo CORS and rate limits unverified | Assumption | Medium | Spike; `/api/openmeteo` route fallback |
| Open-Meteo is coarse over India and modelled | Limitation | Medium | Always labelled Modelled with the disclaimer |
| LLM key abuse via public endpoint | Security | High | Schema, token cap, kill switch, vendor budget cap, origin check, best-effort limiter |
| Prompt injection | Security | Medium | No free text reaches the prompt; output validator |
| Secret leakage in bundle or repo | Security | High | No `VITE_` secrets; bundle scan; PreToolUse hook; `.gitignore` |
| SSRF through the proxy | Security | High | Fixed host and path; only `lat`/`lon` |
| Serverless in-memory limits are best-effort | Limitation | Medium | Vendor-side caps; kill switch |
| Vercel Hobby terms for the hackathon | Dependency | Low | Check terms; alternative hosts listed |
| Visual polish in the short schedule | Schedule | Medium | Placeholder-first plan, art checkpoints, cut lines |
| WAQI cleared only conditionally (terms, public-demo suitability, time-boxed spike) | Dependency | Medium | Decision tree; implementation never blocked on WAQI; Open-Meteo Modelled and Demo Mode guard |
| Hackathon repository and licence rules | Assumption | Medium | Verify on the official page |
| Gemini free-tier limits and model names | Assumption | Low | Verify at integration time; model name is an env variable; mock fallback |
| AI-generated art quality, licence or originality problem | Dependency | Medium | Licence check before generating; provenance record; SVG placeholder guard; art freeze 30 Nov, asset integration freeze 1 Dec |
| Art file size and load time on mobile | Limitation | Low | 600 KB WebP budget; preload only two images; placeholder while loading |
| fast-check deferred, so sweeps do not shrink failing inputs | Limitation | Low | Fixed seeds and grids make failures reproducible; optional later upgrade |
