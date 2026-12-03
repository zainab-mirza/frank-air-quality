# Implementation Plan: Frank Battle Arena

## Overview

A short, milestone-based plan in JavaScript (React, Vite, Tailwind, Framer Motion, Recharts, Vitest, React Testing Library). The first task is the smallest playable thing: Frank (SVG placeholder) reacting to six working intervention controls. Infrastructure (proxy, providers, AI, hooks, art) comes only after the playable Arena exists.

Schedule (today is Fri 27 Nov 2026):

| Milestone | Target | Result |
|---|---|---|
| M1 First playable Arena | Fri 27 Nov | Frank placeholder and six controls work in the browser, driven by the real simulation engine |
| M2 Battle on demo data | Fri 27 to Sat 28 Nov | Visual state, dashboard, chart, reset, Demo Data labelling, essential tests |
| M2A Arena redesign: creature system | After M2 and 3.1 to 3.6, before 3.7 (dates set by the user) | Five-form creature, explicit Deploy and Withdraw, battle state machine, city atmosphere tiers, response effects, themed tray, new layout. Task group 8, checkpoint 8.22 |
| M2B Living scene upgrade (cinematic creature and city) | After M2A (checkpoint 8.22), before the AI layer (4.1) | Creature emergence, slow roaming, layered drifting fog banks, Deploy smoke puff and fog pulse, Transformation smoke burst, victory clearing with warm glow. Desktop and web only, SVG plus Framer Motion plus CSS, no video. Task group 9, checkpoint 9.9 |
| M3 Real data and first deploy | Sat 28 to Sun 29 Nov | Provider chain, location search, provenance, seven states, first Vercel deploy. Playable and polished MVP by Sun evening |
| M4 AI layer (mocks first) | Mon 30 Nov (buffer day) | Explicit-action explanations and missions |
| M5 Art and basics polish | Mon 30 Nov to Tue 1 Dec | Art generation freeze Mon 30 Nov. Art integration and feature freeze end of Tue 1 Dec. Placeholders first, no redesign after the freeze |
| M6 Release | Tue 1 to Thu 3 Dec | Hooks, security checklist, README, deploy. Demo recording Wed 2 Dec. Submission Thu 3 Dec. Fri 4 Dec is an emergency buffer only |
| M7 Optional polish | Only if time remains | Extra tests and polish |

Dependencies: M2 needs M1. M3 needs M2. M2A needs M2 and the completed tasks 3.1 to 3.6; the remaining M3 tasks (3.7 first deploy and 3.8) need M2A (checkpoint 8.22). M2B needs M2A (checkpoint 8.22) and is placed in the file before group 4: task 4.1 is blocked until checkpoint 9.9 (tasks 3.7 and 3.8 are already done and stay unchanged). M4 needs M3 and M2B. M5 needs M3 (art can be generated in parallel by the user). WAQI is conditional: the spike (task 3.1) decides whether it is used publicly. If it is not cleared, the chain is Open-Meteo Modelled then Demo. No fast-check. No WebGL, Canvas or Three.js. No computed AQI, no extra AQI standards.

## Tasks

- [x] 1. M1 First playable Arena (Fri 27 Nov)
  - [x] 1.1 Scaffold and build the minimal playable Arena
    - Vite React app with Tailwind, Framer Motion, Recharts, Vitest, React Testing Library, committed lockfile, `.env.example` (placeholders only), `.gitignore` (`.env`, `.env.*` except `.env.example`, `.vercel`, `dist`, `node_modules`), `npm run test`
    - Minimal arena page with `FrankPlaceholder` (SVG) that visibly reacts (scale, smoke or glow) to a simple provisional value, and six `InterventionCard`s with `Toggle` and `IntensitySlider` (toggle on sets intensity 50, slider disabled while off, keyboard operable, accessible names)
    - Interventions defined in `src/data/interventions.js`; state in a `useArena` reducer
    - _Requirements: 2.1 to 2.4, 3.1 to 3.7, 16.2, 16.6, 16.7, 16.17, 16.18, 16.19, 26.1, 26.2, 26.5_
  - [x] 1.2 Implement the simulation engine and wire it into the Arena
    - `src/simulation/constants.js`, `runSimulation.js`, `deriveSeverityLevel.js`: fictional weights marked as fictional, diminishing returns, `clampIntensity`, unknown ids ignored; imports nothing outside the folder
    - Essential Vitest tests: determinism, bounds, no active gives baseline 100 and 0%, inactive contributes 0, monotonicity, clamping, unknown ids, diminishing returns, severity
    - Replace the provisional value with the simulated burden score so Frank reacts to the real engine
    - _Requirements: 4.1 to 4.16, 5.1 to 5.3, 13.7, 16.8_
  - [x] 1.3 Checkpoint M1
    - Six controls work and Frank weakens as the simulated score falls. Ensure all tests pass, ask the user if questions arise.

- [x] 2. M2 Battle on demo data (Fri 27 to Sat 28 Nov)
  - [x] 2.1 Add pure data modules and demo provider
    - `src/data/`: `disclaimers.js` (exact strings), `aqiStandards.js` (US EPA only), `aqiCategory.js` (`interpretAqi`), `threatMapping.js`, `demoReadings.js`, `missionTemplates.js` (at least two templates per intervention); `src/providers/demo/demoProvider.js` behind the provider shape
    - Essential tests: every integer 0 to 500, breakpoint boundaries and neighbours, invalid values, monotonic categories, Good maps to a calm threat
    - _Requirements: 11.5, 13.15, 16.13, 17.6, 22.1, 22.2, 22.5, 22.8, 22.9, 23.3, 23.4, 23.11_
  - [x] 2.2 Implement the visual-state composer and the city scene
    - `src/visuals/constants.js` and `composeVisualState.js` (pure; initial threat plus improvement percentage), with tests for boundaries, monotonicity on a coarse grid and the Good calm state
    - CSS/SVG `CityScene` with layered haze, six independent SVG/CSS intervention elements mounted per contribution, `FrankView` driven by the composed state, Frank power label containing "Simulated", victory message at Minimal, smoke capped at `MAX_SMOKE_ELEMENTS`; initial threat taken from the demo reading's category
    - _Requirements: 1.1 to 1.4, 1.6, 6.1 to 6.8, 6.10, 7.1 to 7.5, 7.7, 15.2, 15.7, 16.9, 23.5, 23.6, 23.9_
  - [x] 2.3 Build dashboard, chart, reset and demo-data labelling
    - `ResultsDashboard` (baseline, simulated burden in score points, "lower simulated burden", severity, Illustrative disclaimer, empty state), `ContributionChart` (Recharts, unit "Simulated score points", text table, empty state), polite live region
    - Score-display separation: Actual AQI only in the Air Quality Panel with data-type label, Simulated burden only in the dashboard, Frank's power in the stage
    - Reset control (clears selections, explanations; keeps location and reading; no request); demo-data `AirQualityPanel` with provenance and "Demo Data" label, Demo Banner with reason and a retry placeholder
    - _Requirements: 5.4, 8.1 to 8.9, 9.1 to 9.6, 12.1 to 12.7, 13.1 to 13.3, 13.5, 13.8, 13.10, 19.6, 24.14_
  - [x] 2.4 Write key interaction and import-boundary tests
    - React Testing Library: toggle sets intensity 50, slider updates the score, Reset restores the initial state and issues no request
    - Plain file-scan test (`fs` plus regex) enforcing the dependency rules, including that `src/simulation` imports nothing outside itself
    - _Requirements: 3.1, 3.3, 5.1, 12.1, 12.2, 12.7, 16.3, 16.4, 16.5, 16.15, 23.2_
  - [x] 2.5 Checkpoint M2
    - The battle is playable end to end on demo data with Frank weakening and the city recovering. Ensure all tests pass, ask the user if questions arise.

- [x] 8. M2A Arena redesign: creature system (inserted after M2, before the first deploy task 3.7)
  - Implements Requirements 29 to 38 and the criteria changed in the "Arena Redesign: Supersession and Traceability" table. Design source: "Arena Redesign: Creature System", "Battle sequence", "Arsenal as themed battle abilities", "Visual hierarchy", "Component tree (updated)", "Arena redesign: impact and migration" and Properties 28 to 39.
  - Completed tasks 1.x, 2.x and 3.1 to 3.6 are not reopened. Where this group replaces their output (single-face `FrankView`, live slider-driven results), the replacement happens here. Task 3.7 and everything after it are deferred behind checkpoint 8.22.
  - Playable first: 8.1 to 8.8 deliver a working Deploy battle with the existing visuals. Art-heavy and layout tasks (8.9 onward) must not block that.
  - Rules for every sub-task: Vitest and React Testing Library only, no live network, no fast-check (use table-driven examples and deterministic sweeps), dependency rules of `structure.md` (`src/visuals/` imports only `src/visuals/`, `src/simulation/` imports nothing, `src/ai/` unchanged), named constants for every tuning value.
  - [x] 8.1 Add the Creature_Form_Config (`src/data/creatureForms.js`) and its tests
    - Five forms (Wisp, Haze, Wraith, Banshee, Leviathan) with `formNumber`, stable `id`, editable `name`, `silhouetteKey`, `description` and the `identity` fields (`silhouetteId`, `faceType`, `auraType`, `motionSignature`, `differsFrom`, `relativeSize`, `auraEmitters`, palette token names); `START_FORM_MAPPING` (US EPA: Good 1, Moderate 2, Unhealthy for Sensitive Groups 3, Unhealthy 4, Very Unhealthy 5, Hazardous 5); `getStartFormIndex`; `FORM_TRANSFORMATION_THRESHOLDS` `[20, 40, 60, 80]`; `MIN_FORM_NUMBER`, `MAX_FORM_NUMBER`; placeholder-content marker comment
    - Tests (`creatureForms.test.js`, table-driven): exactly five forms with unique ids and silhouettes; pairwise distinct `silhouetteId`, `faceType`, `auraType`, `motionSignature` and non-empty `differsFrom`; `relativeSize` in (0, 1] with Leviathan largest; every start-mapping key equals the `threatMapping.js` category keys; mapping non-decreasing in category severity; thresholds strictly increasing, one fewer than forms, each below the improvement at which severity becomes Minimal (use the literal 85 as a named test constant, no simulation import); an edited display name appears via the config only and ids stay unchanged
    - Design: "Data model: Creature_Form_Config", "Per-form visual identity", "Distinctness and reduced-motion test strategy". Property 39 (config part)
    - _Requirements: 29.1 to 29.3, 29.5, 29.8 to 29.10, 30.1, 30.12, 38.1, 38.3_
  - [x] 8.2 Add visuals constants, `creatureMotionProfiles.js` and the pure creature progression
    - Extend `src/visuals/constants.js` with named constants: `PHASE_DURATIONS_MS` (hurt per tier, transformation 700, attack, defeat), `STATE_TRANSITION_MS` (700), `REDUCED_MOTION_TRANSITION_MS` (at most 100), `ATTACK_INTERVAL_MS`, hurt tier boundaries (`HURT_NONE_MAX_DELTA`, `HURT_TIER_LIGHT_MIN`, `HURT_TIER_MEDIUM_MIN`, `HURT_TIER_HEAVY_MIN`), `CITY_ATMOSPHERE_TIER_THRESHOLDS`, `ATMOSPHERE_PARTICLE_CAP_BY_TIER`, `CREATURE_SMOKE_MAX`, `RESPONSE_EFFECT_PARTICLE_MAX`, `TOTAL_PARTICLE_MAX`, lightning constants, `RESPONSE_EFFECT_DURATION_MS`, and the beat constants (`BEAT_CAST_MS`, `DEPLOY_IMPACT_DELAY_MS`, `CITY_EASE_DELAY_MS`, `DEPLOY_DISPATCH_MIN_GAP_MS`, `TRANSFORM_LEAVE_FRACTION`, `BATTLE_SEQUENCE_MAX_MS`, `BANSHEE_SHAKE_PX`, `LEVIATHAN_SHAKE_PX`). No menace-beat constants (`POST_DEPLOY_MENACE_*` are not created)
    - `src/visuals/creatureMotionProfiles.js`: pure constants per form id with `idleLoop`, `hurtRecoil`, `transformOut`, `defeat` (and `transformIn` for forms 1 to 4), amplitudes within named caps, `restPose`; imports nothing
    - `src/visuals/creatureProgression.js`: `getTargetFormNumber(startFormIndex, improvementPercentage, thresholds, minFormNumber)` (rounded to one decimal, never below the minimum, never above the start form), receiving the config values as arguments (Requirement 38.2). The function lives in `src/visuals/creatureProgression.js` (the approved location, matching Requirements 38.1 and 38.2 and design.md), and `src/data/creatureForms.js` only exports the config values (thresholds, minimum form number)
    - Tests: constants invariants (transformation duration within 400 to 1200 ms, reduced-motion duration at most 100 ms, particle maximums sum at or below `TOTAL_PARTICLE_MAX`, lightning interval at least 4000 ms, glow at least 300 ms, response effect duration at most 1200 ms, `BATTLE_SEQUENCE_MAX_MS` at least 2250 ms); motion profile completeness and pairwise distinct `idleLoop` and `defeat`; progression at every threshold boundary and neighbour, minimum 1, multi-threshold jump, deterministic sweep over start 1 to 5 and improvement 0 to 100 in steps of 0.5 (bounded, non-increasing in improvement). Property 28 (progression part), Property 36 (constants part), Property 39 (motion profile part)
    - Design: "City atmosphere tiers", "Battle sequence", "Per-form visual identity" (motion profiles), "Pure creature state machine" (constants)
    - _Requirements: 30.2, 33.4, 33.9, 34.1, 34.4, 34.5, 34.8, 35.3, 36.9, 38.2, 38.3_
  - [x] 8.3 Update `composeVisualState` and `initialThreat` for the redesign
    - `composeVisualState`: add `city.cityAtmosphereTier` (step function of `initialThreatLevel` only) and `city.atmosphereParticleCount` (never above its tier cap); remove the `frank.expression` field and every consumer of it. The numeric `frank` and `city` fields are unchanged. Keep the old `FrankView` working by removing only its reads of `expression`
    - `src/hooks/initialThreat.js`: `getInitialThreat` also returns `startFormIndex` from the same category lookup as the threat level, and `null` when no usable category exists (Dormant_State); `NEUTRAL_THREAT_LEVEL` behaviour unchanged
    - Update `composeVisualState.test.js` (remove expression assertions, add tier boundary and neighbour table, tier independent of improvement, particle count non-decreasing in threat and non-increasing in improvement, never above cap, Good gives tier 0 and form 1, coarse deterministic grid). Add an `initialThreat` test (every US EPA category gives the expected form and threat from one lookup, no category gives `null`). Remove only the `data-expression` assertions from `BattleArena.test.jsx`. Properties 35 and 36 (composer part)
    - Design: "City atmosphere tiers", "Extending `src/hooks/initialThreat.js`", impact table rows for `composeVisualState.js` and `initialThreat.js`
    - _Requirements: 6.2, 6.3, 6.10, 23.2, 23.3, 23.5, 29.4, 29.5, 29.7, 34.1 to 34.3, 34.4_
  - [x] 8.4 Implement the pure `creatureStateMachine` and Hurt_Tier
    - `src/visuals/creatureStateMachine.js`: `createCreatureState(startFormIndex, minFormNumber)`, `creatureReducer`, `hurtTierFor`. The minimum form number is an argument (the `rebase` event carries `minFormNumber`), never imported from `src/data/`; the reducer does not clamp to the minimum itself because `getTargetFormNumber` already does. States dormant, idle, attack, hurt, transformation, defeat. Events `rebase`, `deployResolved`, `phaseEnded` (token-gated), `attackTick`. The only attack is the periodic `attackTick`: no menace or post-Deploy counter-attack phase exists and `deployResolved` never queues `attack`. Interrupt rule (commit pending form, discard queue, process as idle), form ratchet (only `rebase` raises the form), defeat terminal (ignores `deployResolved`, `phaseEnded`, `attackTick`), dormant ignores `deployResolved` and `attackTick`, one transformation for a multi-threshold jump, hurt then transformation or defeat. Imports only `src/visuals/`
    - Tests (`creatureStateMachine.test.js`, table-driven over every phase and event pair): queue results for each tier and flag combination, token invalidation, interruption from attack, hurt and transformation, defeat terminal, dormant rules, `attackTick` only from idle, no `attack` ever queued by `deployResolved`, a hurt tier of `none` with no transform queues nothing, `rebase` sets the exact start form and discards queues, `rebase` with `null` gives dormant, determinism (identical event sequences give identical states), seeded event-sequence sweep (form number non-increasing between rebases). Properties 28 (state part), 29, 30, 31, 32, 33, 34
    - Design: "Pure creature state machine", "How the beats map to the state machine and hook", "Arena redesign: final user decisions" (F1)
    - _Requirements: 30.3 to 30.10, 31.5, 33.1 to 33.3, 33.5 to 33.9, 33.11, 33.13, 33.14, 38.2, 38.3_
  - [x] 8.5 Implement the `useDeployment` reducer and hook
    - `src/hooks/useDeployment.js`: state `deployed` (map of id to `{ intensity }`), actions deploy, withdraw, reset, plus the battle-over latch (set when an accepted Deploy has a Minimal result, cleared only by reset or a new location). Deploy is ignored when the Intervention is not selected, the staged intensity is 0, the staged intensity equals the deployed intensity, or the battle is over; Deploy of a deployed Intervention with a different staged intensity replaces the intensity; Withdraw removes exactly one entry and is ignored in the battle-over state. `useArena` stays unchanged and keeps owning the Staged_Selection. Pure helper to derive the deployment status text ("Not deployed", "Deployed at N percent", "Deployed at N percent, staged change not applied") and the `simulationInput` list (deployed entries `active` true at their intensity, all others `active` false and 0)
    - Tests (`useDeployment.test.js`): select then no deployment, deploy, redeploy at a new intensity, same-intensity no-op, withdraw, reset, battle-over lock-out of deploy and withdraw, independent Deploys in any order (final map identical for the same set), staged-only changes never touch `deployed`, simulation input builder (all known ids, unknown ignored), status text table. Property 37 (reducer part)
    - Design: "Arena interaction state: staged vs. deployed"
    - _Requirements: 3.9, 4.17, 31.2 to 31.4, 31.6, 31.8, 31.10, 31.13, 31.14, 31.16, 32.1, 32.3, 38.3_
  - [x] 8.6 Rewire `App` to the Deployed_Interventions and add Deploy and Withdraw controls
    - Approved deployment contract (`src/hooks/useDeployment.js` is approved and must not be changed): the hook call is `deploy(id, intensity, { selected, defeated })` and the reducer action is `{ type, id, intensity, selected, defeated }`. `App` computes `defeated` as a pure lookahead: run the deterministic simulation on `buildSimulationInput` of the deployed set that WOULD result from the requested Deploy (the current deployed map plus this id at this intensity) and check `severityLevel === 'Minimal'`. The lookahead changes no state. A defeating result latches the battle-over lock only when the reducer accepts that Deploy; ignored Deploys (same intensity, not selected, intensity 0, battle already over) never latch. Staged Toggle and slider state never triggers the simulation, the battle animation or any defeat logic, and the simulation input is always built from the deployed set only
    - Interaction sequence to preserve: select or change an intervention, set the intensity (nothing happens to the battle), press Deploy, the intervention and intensity enter the deployed set, the deterministic simulation runs on the deployed set, the resulting fictional improvement or defeat drives the creature (target form via `getTargetFormNumber`; creature animation hook wiring is Task 8.8, so in 8.6 only compute and expose the target form and `defeated` without animating), and on defeat the reducer locks the whole control area (Deploy, Withdraw, Toggles, Sliders) until Reset or a new location. Reset and a new location call `resetDeployment`
    - `App.jsx`: build the simulation input from `deployed` only, memoised on `deployed`; pass `deployed`, `deploy`, `withdraw`, `battleOver` and the status text to the Arsenal; Reset and the location-change handlers also call `resetDeployment`; no data or AI request on Deploy, Withdraw or Reset; `ResultsDashboard`, `ContributionChart`, `FrankView` and persistent city elements now read the deployed simulation result; the "Staged changes are not applied until you press Deploy" text shows while staged differs from deployed
    - Extend the existing `InterventionCard` (plain presentation, themed later in 8.15) with a Deploy control (accessible name includes the Intervention name and staged intensity, for example "Deploy Traffic reduction and public transport adoption at 50 percent"), a Withdraw control (name includes the Intervention name), `aria-disabled="true"` plus focusability plus `aria-describedby` reason text where not applicable, deployment status text with icon and border style, Enter and Space operation, focus stays on the control after Deploy and moves to the same card's Deploy control after Withdraw, and `aria-disabled` on Toggle and slider in the battle-over state with a "fictional battle is over" text
    - Tests (RTL, update `App.test.jsx` and `BattleArena.test.jsx` as needed): toggle and slider changes leave the score, dashboard, chart and city unchanged; Deploy updates them; Withdraw removes the contribution and city element; Reset clears deployment with no request; a location change clears deployment; keyboard operation and accessible names; battle-over lock-out; dormant creature still allows Deploy to update results; a slider or toggle change causes no simulation result change and no creature change (target form and `defeated` unchanged); Deploy changes the Results; a defeating Deploy locks all controls (Deploy, Withdraw, Toggles, Sliders) until Reset or a new location; an ignored Deploy (same intensity, not selected, battle already over) never locks; the Deploy handler passes `{ selected, defeated }` from the lookahead and `defeated` comes from the would-be deployed set. Property 37 (UI part). The full rework of the other existing tests stays in 8.18
    - Design: "Arena interaction state: staged vs. deployed", impact table row for `App.jsx` and `InterventionCard.jsx`
    - _Requirements: 3.9, 5.1 to 5.4, 12.1, 12.2, 12.4, 14.4, 20.12, 31.1 to 31.16, 32.1 to 32.7, 38.4_
  - [x] 8.7 Implement `buildBattleAnnouncement` (pure) and its tests
    - `src/features/arena/buildBattleAnnouncement.js`: one string per event kind (deploy, withdraw, hurt, transformation, defeat, reset, rebase) and one combined message for a Deploy that causes hurt plus transformation or defeat; contains "simulated" or "fictional"; names the Intervention or Creature_Form by its display name from config (read through arguments); contains no AQI value; no attack announcement exists. Also a pure `buildCreatureTextAlternative` (form name, form number out of five, power labelled "Simulated", state dormant, idle or defeated, the word "fictional") and the dormant caption text
    - Tests: one table example per event kind, "simulated" or "fictional" present, no digits that look like an AQI, banned phrases of Requirement 37.4 absent (reuse the real-AQI-claim patterns of `validateAiOutput` through a test-local copy, no import into `src/features/arena/` of `src/ai/`), edited form names flow into the text, combined message for a multi-phase Deploy, no text for attack. Property 38
    - Design: "Battle announcements and text alternative"
    - _Requirements: 29.7, 29.8, 36.1 to 36.6, 37.2 to 37.4, 38.3_
  - [x] 8.8 Implement `useCreatureAnimation` and the live region, and wire the creature state into `App`
    - `src/hooks/useCreatureAnimation.js`: signature `useCreatureAnimation(startFormIndex, minFormNumber, reduceMotion)`; wraps `creatureReducer` with `useReducer` (initial state from `createCreatureState(startFormIndex, minFormNumber)`; `rebase` events carry `minFormNumber`); owns every timer: `phaseEnded` after each entered phase (token-gated), periodic `attackTick` only while idle and reduced motion is off, `deployResolved` dispatch delayed by `DEPLOY_IMPACT_DELAY_MS` (0 under reduced motion), merge of pending deploys (lower target form, summed decrease, OR-ed defeated, one timer), minimum gap `DEPLOY_DISPATCH_MIN_GAP_MS` while a phase is active, cancel on unmount, Reset and location change, reduced-motion durations for hurt, transformation and defeat. Deploy never dispatches `attackTick`
    - Timer re-arm note: the phase timer effect must re-arm whenever `animationState` changes (not only when `phaseToken` changes), because `phaseToken` does not increment when the queue advances from hurt to transformation. Add a fake-timer test for the hurt to transformation advance
    - Defeat note: during defeat `formNumber` remains the pre-Deploy form while `pendingFormNumber` holds the target (defeat ignores `phaseEnded`, so nothing commits it). The creature view and the hook must pick the defeat and rest pose from `animationState === 'defeat'` (and `pendingFormNumber` for which form's defeat plays) and must not assume `formNumber` has been committed
    - `App.jsx`: pass `MIN_FORM_NUMBER` from `src/data/creatureForms.js` to `useCreatureAnimation`; call `deployResolved` once per accepted Deploy with `getTargetFormNumber`, the score decrease and the defeated flag; call `rebase` from the Reset and new-location handlers; rebase without a transformation when a retry replaces the reading for the same location. Add the polite live region and visible caption holding the latest announcement, one combined message per Deploy, no attack announcement, never an assertive region
    - Fake-timer tests (`useCreatureAnimation.test.js`): impact delay, merge of pending deploys, minimum dispatch gap, cancel on Reset and location change, attack interval only while idle, no `attackTick` after a Deploy, no `attackTick` under reduced motion, reduced-motion durations, outdated-token timers ignored, worst-case sequence 1950 ms (2250 ms with Defeat) at or below `BATTLE_SEQUENCE_MAX_MS`, battle-over latch is set at once. RTL: live region is polite and receives one message per Deploy; caption visible; a Withdraw announces without animation
    - Design: "Timers: `useCreatureAnimation`", "Battle sequence", "Rapid repeated Deploy, Withdraw, Reset, new location, retry, dormant", "Battle announcements and text alternative"
    - _Requirements: 30.11, 31.12, 33.10 to 33.12, 33.14, 36.2 to 36.6, 36.8, 38.4_
  - [x] 8.9 Define the creature renderer contract and registry, and build Wisp and Leviathan
    - `src/features/arena/creatureRenderers/`: `registry.js` (`getCreatureRenderer(formId, kind)`: raster when registered, else SVG, else Dormant), `rendererParts.jsx` (shared `data-part` and `data-anchor` helpers, 200 by 200 `viewBox`, ground line y 190), `creatureTheme.js` in `src/features/arena/` (palette token names to colours), `WispRenderer.jsx` and `LeviathanRenderer.jsx` as the first two forms to validate the look. Each draws `body`, `face`, `aura` (plus optional `limbs` and `fringe` per identity), anchors `core`, `ground`, `eyes`, `mouth`, `emitter-N`, is `aria-hidden`, has no text and no interactive element, accepts exactly the `CreatureRendererProps` contract, reads its drawing choices from its form identity, and uses no Canvas, WebGL or Three.js. Smoke, rings and embers are clamped to the composer's `smokeCount`
    - Tests: registry returns distinct components for the two ids, returns the Dormant renderer for `null` and unknown ids, raster only when registered; contract test (required parts and anchors, `aria-hidden`, no text node, optional layers exactly where the identity lists them); the two renderers differ in silhouette markup; palette tokens resolve. Property 39 (renderer part)
    - Design: "Renderer abstraction", "Stable renderer contract (layered parts and anchors)", "Per-form visual identity"
    - _Requirements: 29.9, 35.1, 35.2, 35.4, 35.6, 35.8, 35.9, 38.1_
  - [x] 8.10 Build the remaining three renderers (Haze, Wraith, Banshee) and distinctness tests
    - `HazeRenderer.jsx`, `WraithRenderer.jsx`, `BansheeRenderer.jsx` registered in `registry.js`, same contract as 8.9, each with a silhouette, face type and aura type that differ from every other form
    - Tests: registry returns five pairwise distinct renderer components for the five ids; every renderer passes the contract test; markup differs pairwise (distinct root silhouette signature per form); smoke elements across any renderer stay at or below `CREATURE_SMOKE_MAX` for the maximum `smokeCount`. Visual distinctness (greyscale at 320 px) is a manual checklist item, not an automated test
    - Design: "Per-form visual identity (five distinct Halloween creatures)", "Distinctness and reduced-motion test strategy"
    - _Requirements: 29.1, 29.9, 34.4, 35.1, 35.2, 35.4, 35.9, 38.3_
  - [x] 8.11 Build `CreatureMotionLayer`, `CreatureView` and the Dormant renderer, and replace `FrankView` in the stage
    - `CreatureMotionLayer.jsx` and `creatureMotionVariants.js` (Framer Motion variants keyed by profile style keys; applies idle, attack, hurt, transformation and defeat motion through part groups and anchors, not inside renderers), `CreatureView.jsx` (resolves aura numbers from the composer's `frank` object, looks up the renderer through the registry, mounts the current and target renderer only for a Transformation with the first `TRANSFORM_LEAVE_FRACTION` leaving, shows the Creature_Text_Alternative, the form name and number as text, the "Modelled" or "Demo Data" label next to the form for those data types, the "Simulated" power label and the caption, victory message at defeat), `DormantRenderer.jsx` (dim static outline plus the dormant text). Reduced-motion variants: no looping motion, no attack, form and state still change, fades of at most `REDUCED_MOTION_TRANSITION_MS`. Hurt is one non-repeating pulse with a ramp of at least 300 ms and no full-screen red flash. `BattleArena` renders `CreatureView` in place of `FrankView`
    - Tests (RTL): text alternative states form name, number of five, "Simulated" power, state and "fictional" and updates on change; dormant text when no location or no category; Modelled and Demo Data label present for those readings; transformation shows both renderers only during the phase; reduced motion renders no looping class and no attack; Defeat shows the victory message; `data-form-number` and creature test ids exist for the later test rework
    - Design: "Renderer abstraction" (motion layer, transformation), "Battle announcements and text alternative", "Per-form visual identity" (transformation table), impact table rows for `CreatureMotionLayer.jsx` and `CreatureView.jsx`
    - _Requirements: 1.8, 6.7, 29.6 to 29.10, 30.6, 30.8, 33.12, 35.3, 35.9, 36.1, 36.7, 36.9, 36.12_
  - [x] 8.12 Add city atmosphere tiers, particles and lightning gating to `CityScene`
    - `CityTierLayers.jsx` (tier-specific static layers for tiers 0 to 4) and `CityScene.jsx` changes: atmosphere particles from `atmosphereParticleCount`, total animated particle elements bounded by `TOTAL_PARTICLE_MAX`, a `LightningGlow` sub-component shown only at or above `LIGHTNING_MIN_TIER` and with reduced motion off, using a deterministic no-`Math.random` schedule (at least `LIGHTNING_MIN_INTERVAL_MS` apart, `LIGHTNING_GLOW_MS`, opacity at most `LIGHTNING_MAX_OPACITY`). The tier is stable during a battle while smog, light and tint keep following the improvement; persistent intervention elements keep their current behaviour and follow the Deployed_Interventions only
    - Tests (RTL plus pure scheduler tests): tier layer per tier, tier unchanged after a Deploy, particle count never above the tier cap and total never above `TOTAL_PARTICLE_MAX`, lightning absent below the lightning tier and under reduced motion, schedule spacing and no more than three flashes in any second, no ambient particle motion under reduced motion, persistent element removed on Withdraw and Reset. Properties 35, 36
    - Design: "City atmosphere tiers", "Intervention response effects" (lightning), impact table row for `CityScene.jsx`
    - _Requirements: 7.8, 15.7, 34.1 to 34.5, 34.9, 34.10, 36.7, 36.9_
  - [x] 8.13 Build the six Intervention_Response_Effects and the effect trigger
    - `src/features/arena/interventionResponseEffects/` with `TrafficResponseEffect.jsx`, `ConstructionResponseEffect.jsx`, `WasteBurningResponseEffect.jsx`, `CleanerEnergyResponseEffect.jsx`, `IndustrialResponseEffect.jsx`, `GreenSpacesResponseEffect.jsx` (six distinct SVG/CSS effects, `aria-hidden`, one-shot, end by themselves within `RESPONSE_EFFECT_DURATION_MS`, never loop), plus a short-lived `lastDeployedId` trigger owned by a hook (`useResponseEffect`, timers kept in the hook like `useCreatureAnimation`). `CityScene` mounts the effect for one pass after an accepted Deploy that raises that Intervention's Contribution; at most one effect plays at a time and a new accepted Deploy replaces the running one; no effect for Toggle, slider, Withdraw, Reset, location change or reading change; reduced motion replaces it with a static highlight of at most 100 ms and no motion element
    - Tests: six effects pairwise distinct; effect plays once after Deploy (fake timers) and unmounts; none on Toggle, slider, Withdraw, Reset, location change; a Deploy that lowers or does not raise the Contribution plays none; replacement of the running effect; response-effect particles at most `RESPONSE_EFFECT_PARTICLE_MAX`; reduced-motion static highlight; `aria-hidden`
    - Design: "Intervention response effects", "Battle sequence" (beat 2), "Rapid repeated Deploy" (response effects row)
    - _Requirements: 31.2, 31.5, 31.8, 34.4, 34.6 to 34.9, 36.7_
  - [x] 8.14 Add ability theme tokens, flavour copy, sigils and the `RuneFrame` and `AbilitySigil` components
    - `src/features/arsenal/abilityTheme.js` (theme tokens as CSS custom properties, state frame tokens for the six card states), `abilitySigils.js` (six sigil paths), `src/data/abilityFlavour.js` (static flavour tags, "Ability: " prefix, at most 28 characters), `RuneFrame.jsx` and `AbilitySigil.jsx` (decorative, `aria-hidden`). `src/data/interventions.js` is not edited
    - Tests: contrast table for every text and token pair (4.5:1 for text, 3:1 for frames, sigils and focus rings, computed by a small test helper); the six card states have distinct frame styles (not colour alone); `abilityFlavour.test.js` copy lint (prefix, length, no digit or percent sign, none of the forbidden words "AQI", "air quality", "pollution", "reduce", "cut", "clean", "improve", "purify" or the banned phrases of Requirement 37.4); creature palette token names from 8.1 exist in the theme tokens
    - Design: "Arsenal as themed battle abilities", "Theme tokens (`src/features/arsenal/abilityTheme.js`)"
    - _Requirements: 2.2, 13.8, 36.10, 36.11, 37.4_
  - [x] 8.15 Evolve the Arsenal into `AbilityTray` and `AbilityCard`
    - `Arsenal.jsx` becomes `AbilityTray.jsx` and `InterventionCard.jsx` becomes `AbilityCard.jsx` (use `smart_relocate`/rename so imports update; same props and handlers plus the themed presentation): `RuneFrame`, `AbilitySigil`, emblem, intervention name, the existing plain-language explanation as visible text, flavour tag in a separate element, Toggle, Intensity_Slider, Deploy and Withdraw controls, deployment status text. Six card states (Not selected, Staged, Deployed, Deployed with staged change, Disabled by battle over, Unavailable) each with text, icon and border style. The tray scrolls horizontally on mobile with a visible "scroll for more abilities" cue and all six cards reachable by keyboard. Hover and focus highlight, deployed glow as an addition to frame, icon and text cues, no pulse or glow animation under reduced motion
    - Tests (RTL, move or update the `InterventionCard` assertions from 8.6): name, explanation text and controls present on all six cards; each state's text, icon and border style; keyboard operation; flavour tag never replaces the explanation; reduced-motion renders no pulse class
    - Design: "Arsenal as themed battle abilities", impact table rows for `AbilityTray.jsx` and `AbilityCard.jsx`
    - _Requirements: 2.1 to 2.5, 14.4, 31.1, 31.7, 31.9, 31.13, 36.7, 36.10, 36.11_
  - [x] 8.16 Build `BattleHud`, `PowerMeter` and the Results expander
    - `BattleHud.jsx` (compact simulated burden with the "Simulated" label and unit "score points", `PowerMeter.jsx`, form pips with at least 3:1 contrast and text, details expander), `ResultsDashboard` gains a compact/full presentation prop only. Expander: native `button` with `aria-expanded` and `aria-controls`, Enter and Space, visible focus, 44 by 44 pixel target; the details region (full dashboard, `ContributionChart`, severity) is `hidden` only while collapsed, the chart text alternative is in the details region and summarised through the trigger's `aria-describedby`; the Illustrative_Disclaimer stays always visible in the strip under the tray, and the "Simulated" label and unit stay visible while collapsed. The dashboard shows no AQI value and the empty-state copy of Requirement 8.3 as changed
    - Tests (`ResultsDashboard.test.jsx` updates plus new `BattleHud` tests): collapsed state shows number, "Simulated" label, unit, power meter and disclaimer; expanding exposes every Contribution and the severity; `aria-expanded` and `aria-controls` toggle; keyboard operation; chart text alternative reachable collapsed and expanded; dashboard updates within the Deploy activation render (no debounce); no AQI value anywhere in the HUD
    - Design: "Visual hierarchy" (HUD and expander contract), impact table rows for `BattleHud.jsx`, `PowerMeter.jsx`, `ResultsDashboard.jsx`
    - _Requirements: 5.4, 8.1 to 8.12, 9.6, 9.9, 13.3, 32.5, 32.6, 36.10_
  - [x] 8.17 Build `ArenaLayout`, `layoutConfig.js` and `ProvenanceLine`, and reposition existing panels
    - `layoutConfig.js` (breakpoints 768 and 1024 as named constants, stage sizes), `ArenaLayout.jsx` (header, status slot, stage slot, tray slot, results slot, reading slot, AI slot, skip links; visual order equals DOM order, no CSS `order` reordering of interactive content; reflow at 320 px with no horizontal page scroll except the tray; the desktop dock uses relative positioning, not `fixed`), `ProvenanceLine.jsx` (read-only presentation of the Air Quality Panel view-model: data type chip with icon and border, source, station or location, timestamp with timezone or "Timestamp unavailable", US EPA AQI standard, Details link). `LocationSearch`, `UseMyLocationButton`, `DemoBanner`, `AirQualityPanel` and the AI panel are repositioned with no logic or content change; the full Air Quality Panel sits below the tray, the Demo Banner above the stage, and a Data_Type label stays in the first viewport. Landmarks have accessible names and the focus order follows the DOM order
    - Tests (`ArenaLayout.test.jsx`, RTL): landmark names and DOM order, header provenance line equals the panel view-model for real, modelled, demo and stale readings, Illustrative_Disclaimer and Air Quality Panel always rendered, Demo Banner reason and Retry still work, breakpoint constants are 768 and 1024, AI panel unchanged and receives only the Simulation_Result and Deployed_Interventions
    - Design: "Layout shell (`ArenaLayout`)", "Provenance and disclaimers stay intact", "Component tree (updated)", impact table rows for `ArenaLayout.jsx`, `layoutConfig.js`, `ProvenanceLine.jsx`
    - _Requirements: 14.1 to 14.8, 19.1 to 19.5, 20.12, 24.16 to 24.19, 28.3, 37.6_
  - [x] 8.18 Remove the single-face Frank and rework the affected existing tests
    - Delete `FrankView.jsx` and `FrankPlaceholder.jsx` once nothing imports them (the Dormant renderer replaces the placeholder); record the prototype SVG renderers in `docs/art-provenance.md` (prompt "not applicable, hand-authored SVG", tool, date, licence)
    - Rework the existing tests: `App.test.jsx` and `App.location.test.jsx` (toggle and slider no longer move the score, Deploy does, location change clears deployment and rebases), `BattleArena.test.jsx` (`frank-placeholder` testid and `data-expression` replaced by `CreatureView` and renderer test ids and `data-form-number`), `composeVisualState.test.js` (confirm no leftover expression assertion), `ResultsDashboard.test.jsx` (compact and full modes), `importBoundaries.test.js` (cover `src/visuals/creatureStateMachine.js`, `creatureProgression.js`, `creatureMotionProfiles.js`, `src/data/creatureForms.js`, `src/data/abilityFlavour.js`; assert `src/visuals/` imports only `src/visuals/`, `src/simulation/` still imports nothing, `src/ai/` imports no creature module and receives no creature field, existing rules unchanged). The existing Simulation_Engine tests stay unchanged and passing
    - Design: "Arena redesign: impact and migration" (the paragraph listing existing tests that need updating)
    - _Requirements: 16.9, 35.4, 37.7, 38.4 to 38.6_
  - [x] 8.19 Accessibility, reduced-motion and flash-safety pass
    - Verify and fix across the redesigned arena: Creature_Text_Alternative and caption update; the live region is polite and announces nothing for an attack; reduced motion (no looping motion, no attack, no lightning, no particle motion, no response-effect motion, fades of at most 100 ms, form and state still change) and a preference change during a session applies without reload; no more than three flashes in any second (hurt pulse ramp at least 300 ms, hurt dispatch gap, lightning spacing), no full-screen red flash; contrast of creature labels, status text and caption at 4.5:1 and stage boundary and form pips at 3:1; Deployed, Staged and Not deployed distinguished by text, icon and border; simulated and fictional labelling present in every creature animation state; AI facts, explainers and mission input carry no creature field
    - Tests: a table-driven sweep over every Creature_Animation_State asserting the "Simulated" and "fictional" labels, a reduced-motion render sweep over all forms and states (no looping class, no attack, durations at most 100 ms), a deterministic flash-rate check over the lightning schedule and hurt gap, a `matchMedia` change test, a facts-builder test that no creature field appears. Manual checklist (not a coding task): greyscale distinctness at 320 px and a keyboard-only play-through
    - Design: "Battle sequence", "Visual hierarchy" (accessibility rules), Testing Strategy rows 14 to 20
    - _Requirements: 15.3 to 15.5, 28.3, 28.5 to 28.7, 33.12, 34.5, 34.9, 36.1 to 36.12, 37.3 to 37.7_
  - [ ]* 8.20 Extra deterministic sweeps for the redesign (optional)
    - Seeded random Deploy, Withdraw, Toggle, slider, Reset and rebase sequences through `useDeployment` plus `creatureReducer` asserting the form never rises without Reset or location change, results always equal the deployed set, and Defeat is terminal; a denser grid for `getTargetFormNumber`, atmosphere tier and particle count; per-form reduced-motion durations
    - Design: Testing Strategy rows 14 to 17. Properties 28, 31, 35, 36, 37
    - _Requirements: 30.4, 30.10, 33.13, 34.3, 38.3, 38.7_
  - [ ]* 8.21 Extra component tests for the redesign (optional)
    - Per-card state snapshots-by-assertion for the six ability cards, per-form renderer part inventory, `ProvenanceLine` examples for every Data_Type, and extra rapid-Deploy fake-timer cases
    - _Requirements: 29.9, 31.13, 35.2, 38.4_
  - [x] 8.22 Checkpoint M2A: redesign complete
    - Run the full test suite (`npm run test -- --run`) and `npm run build`. The Deploy battle is playable end to end on demo and real readings: five forms, downward-only transformation, Defeat lock-out, per-intervention response effects, atmosphere tiers, the themed tray and the new layout; essential redesign tests pass and the existing Simulation_Engine tests are unchanged. Task 3.7 starts only after this checkpoint. Ensure all tests pass, ask the user if questions arise.
    - _Requirements: 29.1 to 38.7_

- [x] 3. M3 Real data and first deploy (Sat 28 to Sun 29 Nov)
  - [x] 3.1 Run the WAQI spike (hard limit 3 hours)
    - Throwaway `scripts/providerSpike.js`; record in `docs/provider-spike.md`: design checks 1 to 9, live WAQI terms (attribution, no cache or archive, no paid use, for-profit versus non-profit rules) and public-demo suitability. No email to WAQI
    - Outcome: cleared, or not cleared (chain becomes Open-Meteo Modelled then Demo). Needs a WAQI token in `.env.local` from the user
    - _Requirements: 17.9, 17.10, 26.14, 27.8_
  - [ ]* 3.2 Conditional: OpenAQ feasibility check (30 to 45 minutes, never blocking)
    - Skip unless a suitable path without computed AQI exists. If skipped, record that in `docs/provider-spike.md` and do nothing else
    - _Requirements: 17.9, 17.10_
  - [x] 3.3 Implement the server proxy, dev proxy and allowlist test
    - `api/waqi.js`, `api/health.js`, `api/_lib` (`handleWaqi`, `validateWaqiQuery`, `errors`, `env`): fixed upstream, only `lat` and `lon`, 8 s timeout, `Cache-Control: no-store`, normalized errors, CORS limited to `ALLOWED_ORIGIN`, no logging of coordinates or secrets; Vite dev proxy plugin running the same handlers from `.env.local`
    - Proxy allowlist test: allowed and rejected queries, out-of-range values, client-supplied url, host or token params, no token in any response
    - _Requirements: 16.16, 26.3 to 26.13, 26.15, 27.2_
  - [x] 3.4 Implement providers, normalization, geocoding and fixture tests
    - `src/providers/` registry, WAQI client (built if cleared or still under evaluation, used publicly only if cleared), Open-Meteo client (Modelled), keyless `geocode.js`, handwritten validators and normalizers, `__fixtures__/` of recorded payloads; WAQI pollutants labelled as sub-indices
    - Tests: normalization preserves AQI, standard, values and units; malformed payloads, negative values, `aqi: "-"`, missing keys, future timestamps, out-of-range AQI
    - _Requirements: 16.11, 16.12, 16.14, 17.1 to 17.8, 18.1 to 18.8, 21.3, 25.1 to 25.6_
  - [x] 3.5 Implement the resolver and `useAirQuality`
    - `resolveAirQuality` with the fixed chain (WAQI if cleared, Open-Meteo, Demo), distance and staleness rules, one provider per reading, Demo only with reasons, AbortController, offline handling; `useAirQuality` with `retry()`; initial threat derived from the reading's category (neutral when no AQI)
    - Resolver tests with fake providers and a fake clock
    - _Requirements: 17.5, 23.6 to 23.9, 24.1 to 24.15, 27.3, 27.4_
  - [x] 3.6 Build location search, geolocation and the provenance panel
    - `LocationSearch` (ARIA combobox, input validation, disambiguation, no results), "Use my location" (explicit action only), location persisted with 2-decimal coordinates, `AirQualityPanel` with provenance (source, station, distance, timestamp with timezone or "Timestamp unavailable", data type, AQI standard, attribution), `PollutantList` ("Unavailable"), the seven user-visible states with text and icon and live announcements, Modelled, Demo and Stale disclaimers, US EPA note for Indian users; wire real readings into the Arena and the Demo Banner retry
    - Test: Demo Banner shows reason and Retry repeats the real-provider attempt
    - _Requirements: 1.5, 1.7, 1.8, 13.9, 13.12, 19.1 to 19.5, 19.7, 20.1 to 20.14, 21.1, 21.2, 21.5, 22.4, 24.16 to 24.19, 27.5_
  - [x] 3.7 Add Vercel configuration, secret scan script and first deploy
    - `vercel.json` (security headers, CSP), env var names in `.env.example`, `scripts/checkBundleSecrets.js` with `npm run check:secrets` over `dist/` and `src/`
    - The user deploys to Vercel and sets env vars server-side
    - Deferred behind the Arena redesign: starts only after checkpoint 8.22
    - _Requirements: 26.1 to 26.5, 26.10_
  - [x] 3.8 Checkpoint M3
    - A real, Modelled or Demo reading drives the Arena with full provenance. Fixture, proxy and banner tests pass, secret scan is clean, first deploy done by Sun 29 Nov. Ensure all tests pass, ask the user if questions arise.

- [x] 9. M2B Living scene upgrade (cinematic creature and city) (placed before group 4; done after checkpoint 8.22 and before 4.1)
  - Implements Requirements 39 to 45. Design source: "Living Scene (cinematic creature and city)" (data flow, component and file plan, constants, z-order, timing table, emergence, roaming, fog, Deploy reaction, burst, victory clearing, reduced-motion table, flash-safety analysis, budgets, impact and migration) and Properties 40 to 49.
  - Scope rules for every sub-task: desktop and web only (verify at Stage sizes of 1440 by 900, 1280 by 800 and 1024 by 768, no mobile implementation or test); no prerecorded video or WebM; SVG plus Framer Motion plus CSS only; no randomness and no clock reads in render or pure functions; every new visual is decorative (`aria-hidden`, pointer-events none, no text, not focusable); no new live region; no AI; reduced motion respected per effect; no component starts a `setTimeout` or `setInterval` for a Living_Scene effect (Framer transitions and the existing hook timers only); timing tests use Vitest fake timers; tuning values are named constants.
  - Must stay unchanged: the simulation engine and math, the provider architecture, `DEPLOY_IMPACT_DELAY_MS` 450, the hurt, transformation and defeat durations, `BATTLE_SEQUENCE_MAX_MS`, the Deploy rules, `src/visuals/creatureStateMachine.js` semantics, the defeat lock and the immediate victory message, the data separation, the renderer registry, the HUD and the ability tray. Existing tests stay unchanged except for the deliberate updates listed in each sub-task.
  - [x] 9.1 Add the Living_Scene constants, roam configs and pure functions, with tests
    - `src/visuals/livingSceneConstants.js` (every constant of the design table: `EMERGENCE_*`, `ROAM_*`, `FOG_*`, `DEPLOY_PUFF_*`, `DEPLOY_FOG_PULSE_*`, `BURST_*`, `RETREAT_*`, `VICTORY_GLOW_*`, `LIVING_SCENE_LAYER_MAX`, `PUFF_ANCHOR`; imports only `./constants.js`). Measure the label stack width in the current `CreatureView` and set `ROAM_LABEL_RESERVE_PX` from it
    - `src/visuals/creatureMotionProfiles.js`: add a `roam` entry per form (`periodMs`, `xFraction`, `yFraction`, per the design table), with no form-name conditional anywhere
    - `src/visuals/livingScene.js` (pure, imports only `src/visuals/`): `getRoamMode`, `getRoamPose`, `resolveRoamAmplitudes`, `getRoamOffsetPx`, `computeFogBankStates(smogOpacity, tier)`, `clampAuraSmoke`. No `Math.random`, no `Date`
    - Tests (`livingScene.test.js`, `livingSceneConstants.test.js`, extend `creatureMotionProfiles.test.js`): pose determinism, periodicity (centre at phase 0 and 1), turn windows only after the listed phases, amplitudes within caps for all five profiles; roam bounds over a phase grid of 0.01 for stage widths 1392, 1232, 976 and a wide size (core at least `ROAM_LABEL_RESERVE_PX` from the left and `ROAM_STAGE_MARGIN_PX` from the right after the idle margin, ground line inside the Stage), `off` below `ROAM_MIN_STAGE_WIDTH_PX`; the full `getRoamMode` table (state by flag); fog bank states over a smog by tier grid (monotone, bounded, at least 2 banks, at most `FOG_BANK_COUNT_MAX`, exactly two parameters); `clampAuraSmoke` sums; constants invariants (emergence 1000 to 1400, eyes fraction at least 0.7, glow ramp at least 1500 and peak at most 0.2, roam periods 18000 to 30000, `ROAM_Y_FRACTION_MAX` at most the ground margin, `ROAM_RECENTRE_MS` at most 400, the idle margin equals `MOTION_GLIDE_FRACTION_CAP`, at least 2 drift directions and 3 periods, layers and smoke sums within budgets). Properties 40, 41, 42 (mode part), 44, 45, 47 (constants part)
    - Design: "Component and file plan", "Constants", "Creature roaming" (pure functions and clamp math), "Living city fog", "Budgets"
    - _Requirements: 39.1, 40.1, 40.3 to 40.7, 41.1, 41.2, 41.5, 41.7, 43.10, 44.5, 45.5, 45.7, 45.8_
  - [x] 9.2 Implement the creature emergence (variant, fog rise and late eyes), with tests
    - `CreatureView.jsx`: `sceneEpoch` prop and steady layer key `${form.id}:${sceneEpoch}` (steady layers only), `emergedKey` state, `emerging` derivation, `onAnimationComplete` and the cut effect; `creatureMotionVariants.js`: `buildEmergenceTarget` (keyframes through `animate`, not `initial`); `CreatureEmergenceFog.jsx` (3 soft gradient ellipses at the ground line, `aria-hidden`); `CreatureMotionLayer.jsx` `emerging` prop (`data-emerging`, CSS variables from constants); `src/index.css` late-eyes rule reusing `creature-face-late`; `BattleArena.jsx` passes `sceneEpoch`; `App.jsx` owns `sceneEpoch` and increments it in the Reset and location-change handlers that already call `rebase`
    - No state machine change, no new animation state, no timer, no change to the hurt, transformation or defeat timing. Reduced motion: no fog, no rise, fade of at most `REDUCED_MOTION_TRANSITION_MS`
    - Tests (RTL, fake timers where a duration applies, `framer-motion` mock that completes animations): emergence on dormant to form, first reading after load, Reset and location change (`sceneEpoch`), a retry that changes the form id; none after a Transformation completes, none on a same-key rerender, none on a reduced-motion change; cut by a hurt state with no replay when the state returns to idle; face part cue present until the late-eyes delay (`data-emerging`, variables from constants); text alternative and labels present from mount; reduced motion renders no fog group; the creature reducer state sequence and the hook timer schedule are identical with and without the emergence. Property 43
    - Design: "Creature emergence", "Data flow", impact rows for `CreatureView.jsx`, `CreatureMotionLayer.jsx`, `App.jsx`, `index.css`
    - _Requirements: 39.1 to 39.10, 45.1, 45.3, 45.4, 45.10_
  - [x] 9.3 Implement the Roam_Layer (`CreatureRoamLayer`), pause rules and bounds, with tests
    - `src/features/arena/CreatureRoamLayer.jsx` wrapping all creature layers inside the Art_Box: `phase` and `blend` motion values driven by Framer `animate()` (no timers), `x`, `y` and `scaleX` from `getRoamOffsetPx`, one `ResizeObserver` for the Stage size and an optional `stageSize` prop for tests, modes `run`, `hold` (attack: freeze phase, keep pose, no recentre), `centre` (hurt, transformation, defeat, victory, emergence, running response effect: recentre in `ROAM_RECENTRE_MS`) and `off` (reduced motion, dormant, no form, narrow or unknown Stage); resume from the frozen phase with `blend` rising from 0. `CreatureView` passes `emerging`, `defeated` (victory) and `responseEffectActive` (`BattleArena` passes `responseEffect !== null`). The leaving and entering Transformation layers share this wrapper. `data-roam-mode` attribute for tests
    - No timers, no state machine event, no change to the attack interval or phase
    - Tests (RTL with `stageSize` and a controllable `framer-motion` mock): mode per state and flag, attributes `data-roam-mode`; recentre to the centre pose for hurt, transformation, defeat, response effect and emergence; hold during attack without recentre and resume from the held phase; resume from centre after hurt; off under reduced motion and below the minimum width; roam offsets for each form at the three desktop widths stay inside the clamp; the leaving and entering layers of a Transformation render inside the same Roam_Layer element; the victory message never overlaps (mode `centre` while the victory message shows); `useCreatureAnimation` timer schedule and attack interval unchanged. Properties 40, 41, 42
    - Design: "Creature roaming", "Stage layers (updated z-order)", impact row for `CreatureView.jsx`
    - _Requirements: 40.1 to 40.13, 45.1, 45.3, 45.10, 45.11_
  - [x] 9.4 Replace the flat haze with `CityFogBanks` (layered, drifting, smog-driven), and update the CityScene tests
    - `src/features/arena/CityFogBanks.jsx`: 2 to 4 SVG banks with soft gradient fills (no filter blur animation) from `computeFogBankStates(city.smogOpacity, city.cityAtmosphereTier)`; nested groups (outer opacity, coverage and clear slide, inner drift loop with parallax directions and periods from `FOG_BANKS`); pulse veil of `<use>` references with opacity 0 at rest, driven by `useAnimationControls` on `reactionId` (the hook-up for 9.5, inert until 9.5 passes the id); `sceneVictory` prop clears the banks (slide and fade over `FOG_CLEAR_MS`); reduced motion renders no drift and uses fades of at most `REDUCED_MOTION_TRANSITION_MS`. Root group keeps `data-testid="city-haze"` and adds `data-fog-bank-count`. `CityScene.jsx` replaces the two flat haze rectangles, keeps the smog, tier, lighting, atmosphere particles, lightning and response effects unchanged, and accepts `reactionId` and `sceneVictory` props (default 0 and false)
    - Fog banks are layers and are not counted in `TOTAL_PARTICLE_MAX`. No AQI, pollutant or provider input
    - Tests (update `CityScene.test.jsx`): bank count by tier within 2 to `FOG_BANK_COUNT_MAX`; opacity and coverage follow `smogOpacity` (heavy at a high threat, thin after a high improvement) with the same tier; no input other than smog and tier changes the fog; no drift elements under reduced motion and the same opacity; `aria-hidden`, pointer-events none; existing city tests (tier layers, particles, lightning, windows, skyline) still pass unchanged; no existing assertion refers to `city-haze`. Properties 44, 49 (fog part)
    - Design: "Living city fog", impact row for `CityScene.jsx`
    - _Requirements: 41.1 to 41.9, 45.1, 45.3, 45.9_
  - [x] 9.5 Implement the Deploy reaction (smoke puff and city fog pulse), hook-driven, with tests
    - `src/hooks/useDeployReaction.js` (render-time derived `reactionId` incremented on each entry into `hurt`, including an interrupting hurt with a new phase token; reset to 0 when dormant; exports `isHurtEntry`; no timer). `BattleArena.jsx` calls it and passes `reactionId` to `CreatureView` and `CityScene`
    - `src/features/arena/SceneSmokePuff.jsx` (kind `deploy`: `DEPLOY_PUFF_ELEMENT_COUNT` dark elements at `PUFF_ANCHOR`, 300 ms ramp in and out, scale by Hurt_Tier, keyed by `reactionId`, removed at once when the state becomes transformation or defeat). The pulse veil in `CityFogBanks` (from 9.4) swells by `DEPLOY_FOG_PULSE_DELTA` over `DEPLOY_FOG_PULSE_MS`. `CreatureView` passes the aura to the renderer with `smokeCount` from `clampAuraSmoke`. Reduced motion renders neither
    - No new phase, event, delay or timer, no `attackTick`. Timing equals the existing hurt entry (which already carries the 450 ms impact delay)
    - Tests (fake timers with `useCreatureAnimation`): `reactionId` increments exactly at hurt entry after the impact delay and not before; none for Toggle, slider, Withdraw, Reset, location change, reading change, an ignored Deploy, a Deploy with Hurt_Tier none and a Deploy in the Battle_Over_State; an interrupting hurt replaces the running puff (one puff at a time); the puff is removed on transformation and defeat; the veil swells and returns (control calls recorded); puff elements at most 3 and aura smoke plus puff at most `CREATURE_SMOKE_MAX`; no `attackTick` after a Deploy; reduced motion renders no puff and no pulse; the hook dispatch times are identical with and without the Deploy reaction mounted; existing `useCreatureAnimation.test.js` unchanged and passing. Properties 45, 46
    - Design: "Deploy reaction", "Data flow" (`useDeployReaction`), "Budgets"
    - _Requirements: 42.1 to 42.8, 43.10, 45.2, 45.7, 45.10_
  - [x] 9.6 Implement the TransformBurst and the out and in alignment, with tests
    - `src/features/arena/TransformBurst.jsx` (1 ring and `BURST_PUFF_COUNT` dark puffs at `PUFF_ANCHOR` inside the Roam_Layer, cover opacity at least `BURST_COVER_OPACITY_MIN` by the `TRANSFORM_LEAVE_FRACTION` point, peak at most `BURST_MAX_OPACITY`, ends with the phase). `CreatureView.jsx`: the leaving layer dissolves into the smoke during the first `TRANSFORM_LEAVE_FRACTION` of the phase, the entering layer starts at opacity 0 and emerges from the smoke at that point (Framer `delay`) and reaches full opacity by the phase end (replaces the fixed initial opacity 1 of the entering layer, keeps `transformOut`, `transformIn` and the eyes-last cue). One burst per `transformation` phase, removed at once on interruption. Reduced motion: no burst and no static puff, fade of at most `REDUCED_MOTION_TRANSITION_MS`. Burst elements counted in `clampAuraSmoke`
    - No change to the transformation duration, `TRANSFORM_LEAVE_FRACTION` or the worst-case sequence length
    - Tests: burst mounts on transformation and unmounts at phase end (fake timers) and on interruption; one burst for a multi-threshold jump; ring and puff counts, dark colour tokens only, opacity caps; leaving and entering layers and the burst share one Roam_Layer element; layers still render only during the phase (existing creature view tests unchanged); reduced motion renders no burst; aura smoke plus burst at most `CREATURE_SMOKE_MAX`; the existing creature reducer and hook tests unchanged. Properties 45, 47 (burst part)
    - Design: "Transformation burst", "Transformation choreography between forms" (existing), "Flash-safety analysis"
    - _Requirements: 43.1 to 43.10, 45.5, 45.7, 45.10_
  - [x] 9.7 Implement the victory retreat, fog clear and VictoryGlow, with tests
    - `CreatureView.jsx`: retreat wrapper around `CreatureMotionLayer` in the steady layer (sink by `RETREAT_SINK_FRACTION`, scale to `RETREAT_SCALE_END`, opacity to 0 over `RETREAT_MS` with a Framer `delay` of `PHASE_DURATIONS_MS.defeat`), `SceneSmokePuff kind="retreat"` (`RETREAT_PUFF_COUNT` elements), `data-retreating`; the rest-pose data attributes, `data-animation-state="defeat"`, `data-form-number` and the creature test ids stay in the DOM. `CityScene.jsx` passes `sceneVictory` (derived in `BattleArena` from `creature.animationState === 'defeat'`) to `CityFogBanks` (clear slide and fade over `FOG_CLEAR_MS`) and renders `src/features/arena/VictoryGlow.jsx` (warm amber to gold bottom-to-top gradient, ramp `VICTORY_GLOW_RAMP_MS`, peak `VICTORY_GLOW_PEAK_OPACITY`, steady, no loop, no flash). Lights keep following `lightLevel`. The victory message and the Battle_Over lock are untouched
    - Reduced motion: static end state (dimmed rest pose at `RETREAT_REDUCED_OPACITY`, cleared banks, steady tint at `VICTORY_GLOW_REDUCED_OPACITY`, fades of at most `REDUCED_MOTION_TRANSITION_MS`). Reset and location change remove the glow in `STATE_TRANSITION_MS`, restore the banks and replay the emergence
    - Tests (fake timers, `framer-motion` mock): retreat starts after the defeat duration and lasts `RETREAT_MS` (animation props asserted); rest-pose attributes and test ids present through and after the retreat; retreat puff at most 4 elements within the smoke budget; fog banks cleared in defeat and restored after Reset; glow ramp at least 1500, peak at most 0.2, no loop; glow absent before defeat and removed after Reset; victory message and the control lock still immediate at the accepted defeating Deploy (existing tests unchanged); reduced motion static end state values; decorative attributes. Properties 47, 49
    - Design: "Victory clearing", "Reduced-motion table", impact rows for `CreatureView.jsx`, `CityScene.jsx`
    - _Requirements: 44.1 to 44.9, 45.1, 45.3, 45.5, 45.7_
  - [x] 9.8 Safety pass, determinism and desktop review (reduced motion, flash rate, decorative sweep, no live region, desktop sizes), full suite and build
    - Reduced-motion sweep over every effect and all five forms (no loop class, no drift, no roam, no puff, no burst, no glow ramp, durations at most `REDUCED_MOTION_TRANSITION_MS`, form and state still change) and a `matchMedia` change test without reload
    - Flash-rate test `livingSceneFlash.test.js`: timelines from the real constants (worst case with a light hurt, a Transformation and a second Deploy at the earliest allowed times, and the defeat case); at most 3 flash-capable onsets in every sliding 1000 ms window; lightning stays suppressed while battle-busy. Property 48
    - Decorative sweep: every new component in every animation state has `aria-hidden="true"`, pointer-events none, no text, no focusable element, no `aria-live`, `role="status"` or `role="alert"`; the live region count of the whole Arena is unchanged; keyboard focus order and focus position unchanged by any effect. Property 49
    - Determinism and boundaries: a file scan that `livingScene.js`, `livingSceneConstants.js` and the new components contain no `Math.random`, `Date.now`, `performance.now`, `setTimeout` or `setInterval`; extend `importBoundaries.test.js` (the new `src/visuals/` modules import only `src/visuals/`, the new components and hook import no provider, simulation or AI module, `src/hooks/useDeployReaction.js` imports no provider or simulation module); a test that no Living_Scene module reads `measuredAqi`, `modelledAqi`, `demoAqi`, a category or a pollutant field
    - Desktop viewport tests at the Stage sizes 1440 by 900, 1280 by 800 and 1024 by 768 (computed widths 1392, 1232 and 976 and height 448 passed through `stageSize`): roam amplitudes match the design table, no overlap with the label stack reserve. Manual checklist (not a coding task): a desktop browser review at those three sizes with the full battle (emergence, roam, Deploy hit, Transformation, victory) and a reduced-motion run. No mobile test
    - Run the full suite (`npm run test -- --run`) and `npm run build`; the existing Simulation_Engine, state machine, hook timing, Deploy and boundary tests are unchanged and passing
    - Design: "Reduced-motion table", "Flash-safety analysis", "Testing the Living Scene", "Living Scene failure handling". Properties 40 to 49
    - _Requirements: 36.7 to 36.9, 39.8, 40.11, 41.6, 42.8, 43.9, 44.7, 45.1 to 45.13_
  - [x] 9.9 Checkpoint: Living scene complete
    - Run the full test suite (`npm run test -- --run`) and `npm run build`. The emergence, roaming, fog banks, Deploy reaction, Transformation burst and victory clearing work together on demo and real readings at the three desktop sizes; reduced motion shows the static equivalents; no new live region; existing tests are unchanged apart from the deliberate updates in 9.2 to 9.7. Task 4.1 starts only after this checkpoint. Ensure all tests pass, ask the user if questions arise.
    - _Requirements: 39.1 to 45.13_

- [x] 4. M4 AI layer, mocks first (Mon 30 Nov)
  - [x] 4.1 Implement AI core, mocks and validator with tests
    - `src/ai/` `buildFacts.js`, deterministic `mockExplain.js` (conditions and strategy), `mockMission.js` (largest contributor, template rotation, no digits), `validateAiOutput.js` (schema, length limits, id allowlist, mission target, number tokens present in facts, a few real-AQI-claim patterns); imports only `data/disclaimers.js` and `data/missionTemplates.js`
    - Table tests of accepted and rejected outputs; mocks deterministic and built only from facts, saying Modelled or Demo where applicable
    - Redesign: strategy and mission facts are built from the Simulation_Result and the Deployed_Interventions only, and carry no Creature_Form, Transformation, Hurt_Tier or Creature_Animation_State field. Add a test that no such field appears in the facts
    - _Requirements: 10.1, 10.2, 10.4 to 10.6, 10.10 to 10.15, 10.19, 11.2, 11.3, 11.8, 11.9, 16.10, 32.7, 37.7_
  - [x] 4.2 Implement `/api/ai` and the Gemini adapter
    - `api/ai.js`, `api/_lib` `handleAi`, `validateAiRequest` (strict schema, allowlisted ids and enums, unknown keys rejected, 4 KB body), fixed prompts, thin `llmAdapter.js` (key and `LLM_MODEL` from server env), `AI_ENABLED` kill switch, token cap, 10 s timeout, best-effort limiter, server-side output validation; dev proxy mounts it. Verify Gemini model names and limits at integration time. The app works with no key
    - _Requirements: 10.7 to 10.9, 11.6, 11.7, 11.11, 26.3, 26.8, 26.9_
  - [x] 4.3 Build the AI panel and request policy
    - `aiClient.js`, `useExplanations`, `AiPanel` (Conditions, Strategy, Mission): conditions once per loaded reading and aborted on location change; strategy only on "Explain my strategy"; mission only on "Generate mission" (disabled with a message when nothing is active); mock shown first and replaced only if valid; "Based on earlier selections" marker with a regenerate control; `AI_SESSION_REQUEST_BUDGET`; labels "Mock" or "AI-generated" and "Actual air quality" or "Simulated strategy"; health text from the static module; loading indicator; no request on slider or toggle changes
    - Redesign: the strategy and mission inputs and the selections key behind the "Based on earlier selections" marker use the Deployed_Interventions and the Simulation_Result. A change of the Staged_Selection alone neither marks an explanation nor issues a request, and Deploy, Withdraw and Reset issue no AI request (Reset aborts pending AI requests and clears the explanation and mission). Add RTL tests for these cases
    - _Requirements: 10.3, 10.14 to 10.18, 10.20, 10.21, 11.1, 11.4, 11.10, 12.3, 31.15, 32.7_
  - [-] 4.4 Checkpoint M4
    - Mock mode is complete with no key; validator tests pass; live Gemini is optional per the cut lines. Ensure all tests pass, ask the user if questions arise.

- [ ] 5. M5 Art and basics polish (Mon 30 Nov to Tue 1 Dec)
  - [ ] 5.1 Integrate raster art if accepted (freeze Tue 1 Dec)
    - Raster creature renderers per form id (five forms plus the dormant state) registered in the Creature_Renderer_Registry (`kind: 'raster'`) behind the same renderer contract, `ArtLayer` for the city, `<picture>` WebP with PNG fallback, kebab-case files in `src/assets/art/`, explicit sizes, preload only `city-sky` and the first-viewport creature body image, `ART_LOAD_TIMEOUT_MS` fallback to the SVG renderer of that form id, 600 KB WebP budget, decorative layers `aria-hidden` plus the Creature_Text_Alternative; `docs/art-provenance.md` filled per asset. The state machine, hooks and motion layer are not changed
    - If art is not accepted by the freeze, keep the prototype SVG renderers from Group 8 and skip the swap. No redesign after the freeze
    - _Requirements: 1.2, 6.5, 15.1, 15.6, 35.5, 35.7_
  - [ ] 5.2 Responsive and reduced-motion basics
    - Verify across the whole app (the arena layout, breakpoints at 768 and 1024 px and the creature and effect reduced-motion rules are built and tested in Group 8, so this task checks and fixes gaps only): 320 to 1920 px without horizontal scroll, sticky mobile header (location with data-type badge and simulated score as separate items, using the `ArenaLayout` header and `ProvenanceLine`), 44 px targets, the single `useReducedMotion` source disabling loops and count-up, chart animation off, visible focus, contrast-checked badges with label, icon and border per data category
    - _Requirements: 6.9, 7.6, 8.8, 9.7, 9.8, 14.1 to 14.6, 15.3 to 15.5, 19.2, 28.3, 28.5 to 28.7_
  - [ ] 5.3 Checkpoint M5 and feature freeze (end of Tue 1 Dec)
    - All blocking tests pass: simulation, AQI, provider fixtures, AI validator, import boundary, key interactions (including Deploy, Withdraw and Reset), creature progression and state machine, deployment reducer, battle announcements, proxy allowlist, secret scan. After this only fixes. Ensure all tests pass, ask the user if questions arise.

- [ ] 6. M6 Release (Tue 1 to Thu 3 Dec)
  - [ ] 6.1 Add the three minimal hooks
    - PostFileSave test run for `src/simulation`, `src/visuals`, `src/data`, `src/ai`; PreToolUse guard for `.env` and secret files; secret scan (`npm run check:secrets`) before deploy
    - _Requirements: 26.1, 26.2_
  - [ ] 6.2 Run the security and release checks
    - `npm run build` then `npm run check:secrets`, confirm `.env` files are untracked, `npm audit` reviewed, CORS and headers confirmed, redeploy
    - _Requirements: 16.7, 26.1, 26.2, 26.5, 28.8_
  - [ ] 6.3 Write the README and docs
    - Run and deploy instructions, env var names, WAQI decision and attribution (if used), Open-Meteo and CAMS attribution, the four data categories and simulation disclaimer, the five fictional creature forms and the explicit Deploy interaction, location storage disclosure, a "Built with Kiro" section (specs, steering, hooks), demo script and the finished `docs/art-provenance.md`
    - _Requirements: 13.3, 19.7, 20.13, 27.5, 27.8_
  - [ ] 6.4 Final checkpoint
    - Ensure all tests pass, ask the user if questions arise.

- [ ] 7. M7 Optional polish (only after the product is stable)
  - [ ]* 7.1 Write the copy-lint test
    - Forbidden strings such as "improved AQI", "AQI reduced", "air quality improved" and "cleaner air" (as a claim) are absent from UI source, battle copy, flavour tags and mock data
    - _Requirements: 8.9, 13.8, 13.14, 37.4_
  - [ ]* 7.2 Add extra handler and component tests
    - AI handler tests, extra proxy cases, provenance view-model examples
    - _Requirements: 16.16, 19.1, 20.6_
  - [ ]* 7.3 Add deterministic sweeps
    - Composer grid, resolver outcome grid, seeded random selections and facts
    - _Requirements: 6.2, 6.3, 24.10 to 24.14_
  - [ ]* 7.4 Visual and accessibility polish
    - Parallax drift, tuning of the per-form idle micro-motion in `creatureMotionProfiles.js`, chart polish, screen reader pass, bundle tuning
    - _Requirements: 15.1, 15.2, 28.4_

## Notes

- Tasks marked with `*` are optional and can be skipped without delaying the playable product. Essential tests are required sub-tasks inside their milestone.
- Cut lines if time runs short, in order: live Gemini, raster art, motion polish, chart polish, geolocation button, WAQI (ship Open-Meteo Modelled then Demo), extra tests, advanced accessibility.
- Group 8 (Arena redesign) is inserted before 3.7 without renumbering other tasks. It must pass checkpoint 8.22 before the first deploy. Tasks 8.20 and 8.21 are optional. Raster creature art (5.1) stays behind the art freeze and the SVG prototype renderers ship if it is not accepted.
- Group 9 (Living scene upgrade) is placed in the file before group 4, after checkpoint 8.22, without renumbering other tasks. It is desktop and web only, uses no video, and keeps the simulation, providers, battle timing, Deploy rules and state machine unchanged. Task 4.1 starts only after checkpoint 9.9. The statuses of all existing tasks are unchanged.
- Task 3.1 needs a WAQI token from the user. WAQI data is never cached and no email is sent to WAQI.
- Manual steps outside coding: generating art (freeze Mon 30 Nov), Vercel deploys and env vars, demo recording on Wed 2 Dec, checking hackathon repository and licence rules, submission on Thu 3 Dec. Fri 4 Dec is an emergency buffer only.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["1.3"] },
    { "id": 3, "tasks": ["2.1"] },
    { "id": 4, "tasks": ["2.2"] },
    { "id": 5, "tasks": ["2.3"] },
    { "id": 6, "tasks": ["2.4"] },
    { "id": 7, "tasks": ["2.5"] },
    { "id": 8, "tasks": ["3.1", "3.3"] },
    { "id": 9, "tasks": ["3.4"] },
    { "id": 10, "tasks": ["3.5"] },
    { "id": 11, "tasks": ["3.2", "3.6"] },
    { "id": 12, "tasks": ["8.1", "8.2"] },
    { "id": 13, "tasks": ["8.3", "8.4", "8.5"] },
    { "id": 14, "tasks": ["8.6", "8.7", "8.9", "8.12", "8.14"] },
    { "id": 15, "tasks": ["8.8", "8.10", "8.15"] },
    { "id": 16, "tasks": ["8.11"] },
    { "id": 17, "tasks": ["8.13"] },
    { "id": 18, "tasks": ["8.16"] },
    { "id": 19, "tasks": ["8.17"] },
    { "id": 20, "tasks": ["8.18"] },
    { "id": 21, "tasks": ["8.19"] },
    { "id": 22, "tasks": ["8.20", "8.21"] },
    { "id": 23, "tasks": ["8.22"] },
    { "id": 24, "tasks": ["3.7"] },
    { "id": 25, "tasks": ["3.8"] },
    { "id": 26, "tasks": ["9.1"] },
    { "id": 27, "tasks": ["9.2", "9.4"] },
    { "id": 28, "tasks": ["9.3"] },
    { "id": 29, "tasks": ["9.5"] },
    { "id": 30, "tasks": ["9.6"] },
    { "id": 31, "tasks": ["9.7"] },
    { "id": 32, "tasks": ["9.8"] },
    { "id": 33, "tasks": ["9.9"] },
    { "id": 34, "tasks": ["4.1"] },
    { "id": 35, "tasks": ["4.2"] },
    { "id": 36, "tasks": ["4.3"] },
    { "id": 37, "tasks": ["4.4"] },
    { "id": 38, "tasks": ["5.1"] },
    { "id": 39, "tasks": ["5.2"] },
    { "id": 40, "tasks": ["5.3"] },
    { "id": 41, "tasks": ["6.1", "6.2", "6.3"] },
    { "id": 42, "tasks": ["6.4"] },
    { "id": 43, "tasks": ["7.1", "7.2", "7.3", "7.4"] }
  ]
}
```
