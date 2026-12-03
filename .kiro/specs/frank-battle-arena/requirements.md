# Requirements Document

## Introduction

"The Battle with Frank…" is the flagship feature of FRANK… – The Air Has a Face, an air-pollution awareness web app built for Kiroween 2026. The user selects a location. The app fetches a real air-quality reading for that location. The real reading sets the initial environmental condition: the pollution severity, and the initial visual state of Frank… and the city. A reading with a Good category produces a calm Frank… and a calm city. A reading with a Hazardous category produces a menacing Frank… and a heavily polluted city.

**Arena redesign (creature system).** Frank… is the flagship entity and the umbrella for five distinct Creature_Forms (placeholder names Wisp, Haze, Wraith, Banshee, Leviathan, editable in one configuration module). The Creature_Form the battle starts with is fixed by the reading's Aqi_Category through the Threat_Mapping (a Good reading starts the weakest form, a Hazardous reading starts the strongest form). During the fictional battle the creature can only transform downward into weaker forms, and only as a discrete Transformation when the result of a Deploy action crosses a configured threshold of the fictional Improvement_Percentage. Real data never moves the creature after the starting form is set. Requirements 29 to 38 define the redesign. Requirements and criteria that the redesign changes or replaces are marked "Changed by the Arena redesign" or "Superseded by the Arena redesign" and are listed in the section "Arena Redesign: Supersession and Traceability".

The user then enters a cinematic Battle Arena and selects and tunes six pollution-control interventions in an Arsenal. Selecting an Intervention and moving its slider only stages the choice. The user presses an explicit Deploy action per Intervention to apply it. A deterministic Simulation_Engine computes an illustrative Simulated_Burden_Score from the Deployed_Interventions. The simulation is fictional. It never reads, alters, predicts, or claims to reduce measured AQI. The creature and the city respond visually to Deploy actions, a results dashboard and Recharts chart show each deployed intervention's contribution, and an AI layer (with an offline mock fallback) provides two separate explanations (actual air-quality conditions, and the fictional strategy) and a real-world sustainability mission.

Real data comes from pluggable Air_Quality_Providers whose outputs are normalized into one Normalized_Air_Quality_Reading model that keeps source metadata. Demo_Data is an explicit, labelled fallback and is never a silent substitute for real data. Providers that need secrets are called only through a minimal server-side Air_Quality_Proxy. No secret appears in frontend code or in the repository.

The feature is an awareness tool. It does not forecast or predict real-world air quality and gives no medical advice.

Technical constraints: React (function components and hooks), Vite, JavaScript (ES modules), Tailwind CSS (mobile-first), Framer Motion, Recharts, plus a minimal server-side API layer. The Simulation_Engine is pure and separate from the UI and from all provider and measured-AQI code. The AI layer is separate from the math. Tuning values are named constants. Vitest and React Testing Library are approved test tools; fast-check is deferred. The provider chain is decided at design time after provider terms are verified, and the requirements are provider-agnostic. For this sprint, US EPA AQI is the only displayed AQI_Standard and no AQI is computed from pollutant concentrations (see "Out of Scope for This Sprint").

## Glossary

- **Battle_Arena**: The full-screen cinematic view containing Frank…, the City_Scene, the Location_Search, the Air_Quality_Panel, the Arsenal, and the Results_Dashboard.
- **Frank**: The fictional pollution monster entity (written "Frank…" in user-facing copy). Frank… is the umbrella for the Creature_Forms. (Changed by the Arena redesign: the starting Creature_Form reflects the Initial_Threat through the Threat_Mapping, and later changes of form reflect only the Simulation_Result. The earlier single face with changing expressions is superseded.)
- **City_Scene**: The visual background of the Battle_Arena depicting a city whose atmosphere responds to the Initial_Threat_Level and the Simulation_Result.
- **Arsenal**: The panel containing the six Intervention_Cards.
- **Intervention**: One of six pollution-control actions: Traffic reduction and public transport adoption; Construction dust control; Prevention of waste burning; Cleaner energy adoption; Industrial emission control; Urban green spaces.
- **Intervention_Card**: The interactive UI card for one Intervention, containing a Toggle, an Intensity_Slider, a Deploy_Control, a Withdraw_Control, and a deployment status text. (Changed by the Arena redesign.)
- **Toggle**: The control that selects or deselects an Intervention in the Staged_Selection. Changing a Toggle never applies the Intervention. (Changed by the Arena redesign.)
- **Intensity_Slider**: The control that sets an Intervention's intensity.
- **Intensity**: A number from 0 to 100 inclusive representing how strongly an Intervention is applied. The default Intensity of every Intervention is 50 when first activated.
- **Effectiveness_Weight**: A fictional, configurable, non-negative number per Intervention, defined in a dedicated configuration module, that scales the Intervention's contribution.
- **Simulation_Engine**: The pure, deterministic JavaScript module that computes simulation outputs from Intervention selections, Intensities, and Effectiveness_Weights. It has no React, DOM, randomness, time, network, provider, or measured-AQI dependence.
- **Baseline_Burden_Score**: The fixed illustrative Simulated_Burden_Score of the scenario with no Interventions active. Its value is a named constant of 100. The Baseline_Burden_Score is normalised and independent of any Measured_Aqi.
- **Simulated_Burden_Score**: A fictional, illustrative number from 0 to 100 representing relative pollution burden in the fictional battle. It is not an AQI value and not a forecast.
- **Contribution**: The reduction in Simulated_Burden_Score attributed to one active Intervention, expressed in simulated score points.
- **Improvement_Percentage**: ((Baseline_Burden_Score − Simulated_Burden_Score) / Baseline_Burden_Score) × 100, rounded for display to one decimal place. It describes only the fictional battle's relative reduction from baseline.
- **Simulation_Result**: The Simulation_Engine output containing Simulated_Burden_Score, Improvement_Percentage, per-Intervention Contributions, and a Simulated_Severity_Level. Under the Arena redesign the Simulation_Engine receives only the Deployed_Interventions.
- **Simulated_Severity_Level**: A discrete category (Critical, High, Moderate, Low, Minimal) derived from Simulated_Burden_Score using named threshold constants. It is distinct from Aqi_Category.
- **Air_Quality_Provider**: A module that implements the provider interface: search locations, fetch the current observation by coordinates or location identifier, and report capabilities and attribution.
- **Provider_Registry**: The configuration that lists the registered Air_Quality_Providers and the Provider_Selection_Policy.
- **Provider_Selection_Policy**: The configured, ordered priority rules that determine which Air_Quality_Provider is tried first and which is tried next on failure.
- **Normalized_Air_Quality_Reading**: The single data shape into which every Air_Quality_Provider output is converted. It contains the provider-reported AQI value (if any), the AQI standard of that value, per-pollutant values with original units, source name, station or location name, station coordinates, Station_Distance, measurement timestamp with timezone, Data_Type, attribution text, licence text, and a reading status.
- **Data_Type**: A classification of a reading as exactly one of station_measured, modelled, or demo. User-facing labels are "Station-measured", "Modelled", and "Demo".
- **Measured_Aqi**: The AQI value reported by a provider for a real reading (station_measured or modelled) in the provider's own AQI_Standard. In code it is named `measuredAqi`. Despite the name, a value with Data_Type modelled is labelled "Modelled" in the UI.
- **Computed_Aqi**: Deferred (not in this sprint; no AQI is computed). An AQI value calculated by FRANK… from pollutant concentrations using a named AQI_Standard. It is labelled "Computed" and is never presented as provider-reported.
- **Demo_Data**: Sample readings stored in a dedicated data module that implements the Air_Quality_Provider interface with Data_Type demo.
- **Demo_Data_Fallback**: The state in which the Battle_Arena derives its initial state from Demo_Data because no real reading could be obtained.
- **Demo_Banner**: The persistent visible banner shown during Demo_Data_Fallback that states "Demo Data", the reason, and a retry action.
- **Air_Quality_Panel**: The UI panel that displays the current reading, its provenance, its pollutants, its Aqi_Category, and its status.
- **AQI_Standard**: A named AQI scale defined in a dedicated data module with breakpoints and category names. For this sprint the only AQI_Standard is US EPA AQI. India CPCB National AQI and European AQI are future items (Deferred).
- **Aqi_Category**: The category (for the US EPA AQI: Good, Moderate, Unhealthy for Sensitive Groups, Unhealthy, Very Unhealthy, Hazardous) assigned to an AQI value by the category interpretation function.
- **Pollutant_Reading**: One pollutant value (PM2.5, PM10, NO2, SO2, CO, or O3) with its original unit, or the status "Unavailable".
- **Location_Search**: The keyboard-operable search control that lets the user find a city or location by name.
- **Location_Candidate**: One result of a Location_Search, containing a display name, region, country, and coordinates.
- **Selected_Location**: The location currently chosen by the user for the Battle_Arena.
- **Station_Distance**: The great-circle distance between the Selected_Location and the monitoring station that produced the reading.
- **Max_Station_Distance**: The configurable maximum Station_Distance, in kilometres, beyond which a station is not treated as local.
- **Staleness_Threshold**: The configurable maximum age of a reading's measurement timestamp beyond which the reading is labelled stale.
- **Reading_Status**: One of loading, success, partial, stale, no_station, unavailable, rate_limited, timeout, offline, invalid_response, or demo_fallback.
- **Initial_Threat_Level**: A number from 0 to 100 derived from the Aqi_Category of the current reading through the Threat_Mapping. It is not a Simulated_Burden_Score.
- **Threat_Mapping**: The configurable data that maps each Aqi_Category of each AQI_Standard to an Initial_Threat_Level, to a Start_Form_Index, and to initial City_Visual_State parameters (lighting, smog). The Initial_Threat_Level table lives in `src/data/threatMapping.js` and the Start_Form_Mapping lives in the Creature_Form_Config; both are keyed by the same standard and category ids. (Changed by the Arena redesign: the earlier "expression" parameter is superseded by the Start_Form_Index.)
- **Initial_Threat**: The pair of the Initial_Threat_Level and the Start_Form_Index produced by one Threat_Mapping lookup for the current reading. It is the only product of a real, modelled, or demo reading that reaches the visuals.
- **Visual_State_Composer**: The pure function that composes the Frank_Visual_State and City_Visual_State from the Initial_Threat_Level (initial threat) and the Improvement_Percentage (battle progress).
- **Frank_Visual_State**: The set of continuous visual parameters of the creature (scale, smoke density, glow intensity, eye intensity, idle amplitude) produced by the Visual_State_Composer. (Changed by the Arena redesign: the "threat expression" parameter is superseded by the Creature_Form.)
- **City_Visual_State**: The set of visual parameters of the City_Scene (lighting, smog density, sky clarity, City_Atmosphere_Tier, atmosphere particle count, environmental elements) produced by the Visual_State_Composer.
- **Frank_Power_Level**: A number from 0 to 100 shown to the user representing Frank…'s strength, produced by the Visual_State_Composer from the Initial_Threat_Level and the Improvement_Percentage of the Deployed_Interventions. It is fictional and is not an AQI value.
- **Results_Dashboard**: The UI panel presenting baseline, simulated score, Improvement_Percentage, and active Interventions with Contributions.
- **Contribution_Chart**: The Recharts chart showing each Intervention's Contribution.
- **Results_Expander**: The button that expands and collapses the Results_Details_Region.
- **Results_Details_Region**: The collapsible region that holds the Contribution_Chart and the severity level. The compact summary (Simulated_Burden_Score, Frank_Power_Level meter, "Simulated" label, unit) and the Illustrative_Disclaimer sit outside it.
- **Conditions_Explainer**: The AI service module that produces a text explanation of the current actual air-quality conditions from a verified structured reading. It performs no calculation.
- **Strategy_Explainer**: The AI service module that produces a text explanation of the user's fictional intervention strategy from a Simulation_Result. It performs no calculation.
- **Mission_Generator**: The AI service module that produces a real-world sustainability mission from the active Interventions. It performs no calculation.
- **Mock_Provider**: The built-in offline provider used by the Conditions_Explainer, Strategy_Explainer, and Mission_Generator when no AI is available, configured, or valid.
- **Air_Quality_Proxy**: The minimal server-side API layer (for example serverless functions or a small Node server) that injects credentials, restricts upstream access, and returns normalized errors.
- **Health_Text_Module**: The vetted static data module containing general health-category text for each AQI_Standard. This text is never generated by AI.
- **Disclaimer_Strings**: The fixed user-facing strings defined in a dedicated data module:
  - Illustrative_Disclaimer: "Simulation values are fictional and illustrative. They are not an air-quality forecast or prediction and do not change measured air quality."
  - Modelled_Disclaimer: "Modelled estimate for a grid cell around this location, not a street-level or station measurement."
  - Demo_Disclaimer: "Demo Data: sample values, not real measurements for this location."
  - Stale_Disclaimer: "Stale reading: older than the freshness limit."
  - Computed_Disclaimer (Deferred, not in this sprint): "Computed AQI: calculated by FRANK… from pollutant concentrations using the named standard. The data source did not report this value."
  - Health_Disclaimer: "General information only, not medical advice."
- **Reduced_Motion_Preference**: The user's operating-system `prefers-reduced-motion: reduce` setting.
- **Reset_Control**: The UI control that returns the Battle_Arena simulation, the Staged_Selection, the Deployed_Interventions, and the creature to the initial scenario for the current Selected_Location.
- **Explicit_Action**: A deliberate user activation of a specific control ("Explain my strategy" or "Generate mission"). Changing a Toggle or moving an Intensity_Slider is not an Explicit_Action.
- **Earlier_Selections_Marker**: The label "Based on earlier selections" shown on a strategy explanation or mission whose Intervention selections differ from the current selections. Under the Arena redesign, "selections" for this marker means the Deployed_Interventions.
- **Creature_Form**: One of five distinct fictional creature forms of Frank…, numbered 1 (weakest) to 5 (strongest), each with a stable form id (`form1` to `form5`), an editable display name, and a distinct silhouette. Default placeholder names are Wisp (1), Haze (2), Wraith (3), Banshee (4), and Leviathan (5).
- **Creature_Form_Config**: The single editable data module `src/data/creatureForms.js` that holds the Creature_Forms (ids, names, silhouette keys, descriptions), the Start_Form_Mapping, and the Form_Transformation_Thresholds.
- **Start_Form_Index**: The form number (1 to 5) the creature has when the battle starts, taken from the Start_Form_Mapping for the Aqi_Category of the current reading. It is null when no category is available.
- **Start_Form_Mapping**: The configuration in the Creature_Form_Config that maps each Aqi_Category of each AQI_Standard to a Start_Form_Index. Defaults for US EPA AQI: Good to 1, Moderate to 2, Unhealthy for Sensitive Groups to 3, Unhealthy to 4, Very Unhealthy to 5, Hazardous to 5.
- **Form_Transformation_Thresholds**: The ordered list of named constants in the Creature_Form_Config, expressed as Improvement_Percentage values, each of which lowers the creature by one form when crossed. Defaults: 20, 40, 60, and 80.
- **Transformation**: The discrete event in which the creature changes from its current Creature_Form to a weaker Creature_Form because the result of a Deploy crossed one or more Form_Transformation_Thresholds. A Transformation never goes to a stronger form.
- **Defeat**: The creature state entered when the Simulated_Severity_Level of a Deploy result is Minimal.
- **Dormant_State**: The neutral creature state, shown when no Selected_Location exists or the reading has no usable Aqi_Category. The creature is inert and shows no Creature_Form.
- **Creature_Animation_State**: One of dormant, idle, attack, hurt, transformation, or defeat.
- **Creature_State_Machine**: The pure, timer-free reducer in `src/visuals/` that computes the next creature state (form, pending form, Creature_Animation_State, queued phases, phase token) from the current state and an event.
- **Creature_Animation_Hook**: The React hook in `src/hooks/` that owns every timer for the creature (phase-end timers and the periodic attack timer) and dispatches events into the Creature_State_Machine.
- **Hurt_Tier**: One of none, light, medium, or heavy, derived from the score points by which a Deploy lowered the Simulated_Burden_Score.
- **Staged_Selection**: The Toggle state and Intensity of each Intervention as the user has set them, before any Deploy. It has no effect on the Simulation_Result.
- **Deploy**: The explicit user action, performed through the Deploy_Control of one Intervention_Card, that applies one Intervention at its staged Intensity.
- **Deploy_Control**: The button on an Intervention_Card that performs Deploy.
- **Deployed_Intervention**: An Intervention that has been applied through Deploy and not withdrawn. It stores the Intensity at which it was deployed. Under the Arena redesign, "active Intervention" in Requirements 4 to 12 means a Deployed_Intervention, and a merely selected Intervention is not active.
- **Withdraw**: The explicit user action, performed through the Withdraw_Control of one Intervention_Card, that removes one Deployed_Intervention from the Simulation_Engine input.
- **Withdraw_Control**: The button on an Intervention_Card that performs Withdraw.
- **Battle_Over_State**: The state that begins when a Deploy with the Simulated_Severity_Level Minimal is accepted (before the Defeat animation ends) and in which the battle is complete. The entire intervention control area (every Deploy_Control, every Withdraw_Control, every Toggle, and every Intensity_Slider) is non-editable until the Reset_Control is used or the Selected_Location changes.
- **City_Atmosphere_Tier**: A discrete integer from 0 (clear) to 4 (toxic) derived from the Initial_Threat_Level through named threshold constants. It selects the ambient particle cap and ambient effects of the City_Scene and does not change during a battle.
- **Intervention_Response_Effect**: The short, one-shot SVG/CSS effect that is unique to one Intervention and plays when that Intervention is deployed.
- **Creature_Renderer**: A React component that draws one Creature_Form (or the Dormant_State) from the Creature_Renderer_Props contract and has no animation-state logic of its own.
- **Creature_Renderer_Registry**: The module that returns the Creature_Renderer for a form id and a renderer kind (svg now, raster later).
- **Creature_Renderer_Props**: The stable props contract passed to every Creature_Renderer (form id, target form id during a Transformation, Creature_Animation_State, Hurt_Tier, aura numbers, transition duration, reduced-motion flag, and phase token).
- **Battle_Announcement**: A short text message built from plain data by a pure function. It describes a Deploy, Withdraw, hurt, Transformation, Defeat, Reset, or rebase event and always marks the content as simulated or fictional.
- **Battle_Live_Region**: The polite ARIA live region that carries Battle_Announcements.
- **Creature_Text_Alternative**: The dynamic text that describes the creature (form name and number, simulated power, state, and the word "fictional") for assistive technology and for the visible caption.
- **Living_Scene**: The set of decorative presentation effects added by the Living Scene upgrade (Requirements 39 to 45): Emergence, Roaming, Fog_Banks, the Deploy_Reaction, the Transformation_Burst, the Victory_Clearing, and the Victory_Glow. The Living_Scene is drawn with SVG, Framer Motion, and CSS only, uses no prerecorded video, and is derived only from the Creature_Animation_State, the Hurt_Tier, the phase token, the composed City_Visual_State values, and the running Intervention_Response_Effect.
- **Creature_View**: The React component of the Battle_Arena that draws the creature stage, the Creature_Renderer layers, the creature labels, and the Creature_Text_Alternative.
- **Stage**: The clipped hero area of the Battle_Arena that contains the City_Scene and the Creature_View.
- **Art_Box**: The square drawing area of the Creature_View, with a side equal to the Stage height, in which every Creature_Renderer draws in a 200 by 200 viewBox with the ground line at y = 190.
- **Emergence**: The one-shot entrance in which a steady creature layer rises out of a fog bank for EMERGENCE_MS and opens its eyes near the end. Emergence is a presentation effect and not a Creature_Animation_State.
- **Roam_Layer**: The shared wrapper around all creature layers that applies Roaming and is shared by the leaving and entering layers of a Transformation.
- **Roaming**: The slow, deterministic, looping horizontal and vertical movement of the creature inside the Stage while the Creature_Animation_State is idle.
- **Roam_Pose**: The pair of horizontal and vertical offsets, and the facing, that Roaming applies to the Roam_Layer for one phase of the loop.
- **Roam_Clamp**: The pure function that limits the Roam_Pose so that the Art_Box core stays inside the Stage and clear of the label stack in the lower left of the Stage.
- **Fog_Bank**: One of two to four layered SVG shapes with soft gradients that replace the two flat haze rectangles of the City_Scene and that drift with parallax. A Fog_Bank is a layer, not a particle.
- **Deploy_Reaction**: The pair of a Scene_Smoke_Puff at the creature and a Fog_Bank pulse that plays when the creature enters the hurt state after an accepted Deploy.
- **Scene_Smoke_Puff**: A short group of at most three dark smoke elements drawn at the creature anchor.
- **Transformation_Burst**: The dark smoke ring and puffs that hide the form swap of a Transformation.
- **Victory_Clearing**: The sequence after the Defeat animation in which the creature retreats into smoke, the Fog_Banks slide away, and the Victory_Glow rises.
- **Victory_Glow**: The decorative soft warm gradient layer that rises from the bottom of the Stage during the Victory_Clearing.
- **Scene_Epoch**: An integer owned by the Battle_Arena that increases by one on every Reset_Control activation and every change of the Selected_Location, so that the Creature_View mounts a new steady creature layer for each of those events.

## Requirements

### Requirement 1: Enter the Battle Arena

**User Story:** As a visitor, I want to enter a cinematic Battle Arena showing Frank… over a city that reflects real air quality, so that I feel the stakes of air pollution before acting.

#### Acceptance Criteria

1. WHEN the user opens the application, THE Battle_Arena SHALL display Frank…, the City_Scene, the Location_Search, the Air_Quality_Panel, and the Arsenal.
2. THE Battle_Arena SHALL render Frank… as the largest single visual element in the viewport.
3. THE Battle_Arena SHALL display a dark atmospheric background with a pollution haze layer whose density follows the City_Visual_State.
4. WHEN the Battle_Arena first renders, THE Battle_Arena SHALL play an entrance transition for Frank… and the City_Scene.
5. THE Air_Quality_Panel SHALL display the current reading with the provenance fields required by Requirement 19, or the Demo_Banner when the Reading_Status is demo_fallback.
6. THE Battle_Arena SHALL display Frank_Power_Level with a text label that includes the word "Simulated" and a numeric value.
7. IF no real reading can be obtained for the Selected_Location, THEN THE Battle_Arena SHALL enter Demo_Data_Fallback as specified in Requirement 24 and SHALL continue to render Frank…, the City_Scene, and the Arsenal normally.
8. WHEN no Selected_Location exists on first load, THE Battle_Arena SHALL display Frank… and the City_Scene in a neutral state with a prompt to search for a location and SHALL keep the Arsenal operable. (Changed by the Arena redesign: the neutral creature state is the Dormant_State defined in Requirement 29.7.)

### Requirement 2: Arsenal of six interventions

**User Story:** As a user, I want an Arsenal with six interventions, so that I can choose which pollution-control actions to apply against Frank….

#### Acceptance Criteria

1. THE Arsenal SHALL display exactly six Intervention_Cards, one for each of: Traffic reduction and public transport adoption; Construction dust control; Prevention of waste burning; Cleaner energy adoption; Industrial emission control; Urban green spaces.
2. THE Intervention_Card SHALL display the Intervention name, a short description, an icon, the Toggle, the Intensity_Slider, the current Intensity value, the Deploy_Control, the Withdraw_Control, and the deployment status text. (Changed by the Arena redesign: the Deploy_Control, Withdraw_Control, and deployment status are added by Requirement 31.)
3. THE Arsenal SHALL define Interventions in a dedicated data module so that adding an Intervention requires no change to Simulation_Engine logic.
4. WHEN the Battle_Arena first renders, THE Arsenal SHALL show every Intervention with the Toggle off and Intensity set to 0.
5. WHEN the user hovers over or focuses an Intervention_Card, THE Intervention_Card SHALL display an animated highlight.

### Requirement 3: Activate, deactivate, and adjust interventions

**User Story:** As a user, I want to toggle each intervention and tune its intensity, so that I can explore different strategies.

#### Acceptance Criteria

1. WHEN the user turns a Toggle on and its Intensity is 0, THE Intervention_Card SHALL set Intensity to the default of 50.
2. WHEN the user turns a Toggle on and its Intensity is greater than 0, THE Intervention_Card SHALL keep the existing Intensity.
3. WHEN the user turns a Toggle off, THE Intervention_Card SHALL mark the Intervention inactive and remember the last Intensity for the session.
4. WHEN the user moves an Intensity_Slider, THE Intervention_Card SHALL set Intensity to an integer from 0 to 100 inclusive.
5. WHILE a Toggle is off, THE Intervention_Card SHALL render the Intensity_Slider as disabled.
6. THE Toggle and Intensity_Slider SHALL be operable by keyboard, with an accessible name that includes the Intervention name.
7. THE Intensity_Slider SHALL expose its current value, minimum of 0, and maximum of 100 to assistive technology.
8. THE Intervention_Card SHALL present text and control contrast of at least 4.5:1 against its background.
9. WHEN the user changes a Toggle or an Intensity_Slider, THE Intervention_Card SHALL change only the Staged_Selection, as specified in Requirement 31.2. (Added by the Arena redesign. In this Requirement, "active" and "inactive" describe the Toggle state "selected" and "not selected", and no Toggle change applies an Intervention.)

### Requirement 4: Deterministic simulation engine

**User Story:** As a user, I want a consistent illustrative burden score computed from my choices, so that the results are understandable and repeatable.

#### Acceptance Criteria

1. THE Simulation_Engine SHALL compute the Simulation_Result as a pure function of the active Interventions, their Intensities, and the Effectiveness_Weights.
2. FOR ALL identical inputs, THE Simulation_Engine SHALL return identical Simulation_Results.
3. THE Simulation_Engine SHALL compute each active Intervention's Contribution as a monotonically non-decreasing function of its Intensity.
4. WHEN no Intervention is active, THE Simulation_Engine SHALL return a Simulated_Burden_Score equal to the Baseline_Burden_Score and an Improvement_Percentage of 0.
5. THE Simulation_Engine SHALL return a Simulated_Burden_Score from 0 to 100 inclusive for all valid inputs.
6. WHEN an Intervention is inactive, THE Simulation_Engine SHALL assign that Intervention a Contribution of 0.
7. THE Simulation_Engine SHALL compute the Simulated_Burden_Score as the Baseline_Burden_Score minus the sum of all Contributions, limited to a minimum of 0.
8. THE Simulation_Engine SHALL apply a diminishing-returns rule so that the combined Contribution of all Interventions at full Intensity does not exceed the Baseline_Burden_Score.
9. THE Simulation_Engine SHALL read Effectiveness_Weights, the Baseline_Burden_Score, and Simulated_Severity_Level thresholds from named constants in a dedicated configuration module.
10. WHEN the Effectiveness_Weights configuration is changed, THE Simulation_Engine SHALL use the changed values without any other code change.
11. THE Simulation_Engine SHALL import no React, DOM, randomness, clock, network, provider, or measured-AQI APIs or modules.
12. IF an Intensity input is outside 0 to 100 or not a finite number, THEN THE Simulation_Engine SHALL clamp the value to the range 0 to 100, treating non-finite values as 0.
13. IF an Intervention identifier is unknown, THEN THE Simulation_Engine SHALL ignore that input and exclude it from the Simulation_Result.
14. THE Simulation_Engine SHALL derive the Simulated_Severity_Level from the Simulated_Burden_Score.
15. FOR ALL Simulation_Results, activating an additional Intervention with Intensity greater than 0 SHALL produce a Simulated_Burden_Score less than or equal to the previous score.
16. THE Simulation_Engine SHALL accept no Measured_Aqi, Computed_Aqi, pollutant, or Initial_Threat_Level input, so that the same Interventions produce the same Simulation_Result for every Selected_Location.
17. THE Simulation_Engine SHALL keep the inputs, outputs, constants, and math defined in criteria 1 to 16 unchanged by the Arena redesign, and THE Simulation_Engine SHALL import no Deploy, Withdraw, Staged_Selection, Creature_Form, or visual module. (Added by the Arena redesign. The caller passes a Deployed_Intervention as an entry with `active` true and its deployed Intensity, and every other Intervention as `active` false.)

### Requirement 5: Immediate updates without submission

**User Story:** As a user, I want results to update the moment I change anything, so that cause and effect feel immediate.

#### Acceptance Criteria

1. Superseded by the Arena redesign (see Requirement 32.5): WHEN the user changes any Toggle or Intensity_Slider, THE Battle_Arena SHALL recompute the Simulation_Result and update the Results_Dashboard values within 100 milliseconds on a mid-range mobile device.
2. Superseded by the Arena redesign (see Requirement 31): THE Battle_Arena SHALL provide no submit, apply, or calculate button for the simulation.
3. Superseded by the Arena redesign (see Requirement 31.2): WHILE the user drags an Intensity_Slider, THE Battle_Arena SHALL update the Simulation_Result continuously on each value change.
4. WHEN the Simulation_Result changes because of a Deploy, a Withdraw, or the Reset_Control, THE Battle_Arena SHALL announce the updated Simulated_Burden_Score and Improvement_Percentage, each labelled "simulated", through a polite ARIA live region. (Changed by the Arena redesign: the trigger is Deploy, Withdraw, or Reset instead of any Toggle or slider change.)

### Requirement 6: Frank's visual response

**User Story:** As a user, I want Frank… to start at a threat level that matches real air quality and visibly weaken as my strategy improves, so that I see the impact of my choices against a real-world backdrop.

#### Acceptance Criteria

1. THE Visual_State_Composer SHALL derive the Frank_Visual_State and Frank_Power_Level as a pure function of the Initial_Threat_Level and the Improvement_Percentage, defined in a module separate from React components, from the Simulation_Engine, and from every Air_Quality_Provider.
2. FOR a fixed Initial_Threat_Level, WHEN the Improvement_Percentage increases, THE Frank_Visual_State SHALL decrease or keep unchanged each of scale, smoke density, glow intensity, eye intensity, and idle amplitude (monotonically non-increasing). (Changed by the Arena redesign: "threat expression" is removed from this list.)
3. FOR a fixed Improvement_Percentage, WHEN the Initial_Threat_Level increases, THE Frank_Visual_State SHALL increase or keep unchanged each of scale, smoke density, glow intensity, eye intensity, and idle amplitude (monotonically non-decreasing). (Changed by the Arena redesign: "threat expression" is removed from this list.)
4. WHEN the Improvement_Percentage is 0, THE Visual_State_Composer SHALL return the initial Frank_Visual_State defined by the Threat_Mapping for the Initial_Threat_Level.
5. WHEN the Frank_Visual_State changes, THE Battle_Arena SHALL animate Frank… from the previous Frank_Visual_State to the new Frank_Visual_State over a transition duration between 400 and 1200 milliseconds. (Changed by the Arena redesign: the Frank_Visual_State changes only after a Deploy, a Withdraw, the Reset_Control, or a new reading, never while the user changes a Toggle or an Intensity_Slider.)
6. Superseded by the Arena redesign (see Requirements 30 and 33): WHEN the threat expression category changes, THE Battle_Arena SHALL change Frank…'s expression to the one defined for the new category.
7. WHEN the Simulated_Severity_Level reaches Minimal, THE Battle_Arena SHALL display Frank… in the Defeat state and a victory message that states the victory applies to the fictional simulation. (Changed by the Arena redesign: "a visibly weakened state" is replaced by the Defeat state defined in Requirements 30.8 and 33.)
8. WHEN the Frank_Visual_State changes, THE Battle_Arena SHALL update Frank_Power_Level to the value produced by the Visual_State_Composer.
9. WHILE the Reduced_Motion_Preference is active, THE Battle_Arena SHALL apply Frank_Visual_State changes without looping or large-scale motion and replace animated transitions with transitions of 0 to 100 milliseconds.
10. WHILE the Aqi_Category of the current reading is the best category of its AQI_Standard (for example Good), THE Battle_Arena SHALL display Frank… in a calm state with an Initial_Threat_Level at or below the configured calm-threat constant and SHALL display a calm message instead of a maximum-threat presentation. (Changed by the Arena redesign: the calm state is Creature_Form 1 at the lowest City_Atmosphere_Tier.)

### Requirement 7: City restoration

**User Story:** As a user, I want the city to start in a state that matches real air quality and visibly recover as my strategy strengthens, so that I understand what cleaner air could feel like.

#### Acceptance Criteria

1. THE Visual_State_Composer SHALL derive the City_Visual_State as a pure function of the Initial_Threat_Level and the Improvement_Percentage, in a module separate from React components.
2. FOR a fixed Initial_Threat_Level, WHEN the Improvement_Percentage increases, THE City_Scene SHALL increase or keep unchanged lighting and sky clarity and decrease or keep unchanged smog density (each monotonic).
3. WHEN an Intervention has Contribution greater than 0, THE City_Scene SHALL display a distinct environmental element for that Intervention (for example trees for Urban green spaces, or wind turbines for Cleaner energy adoption), added independently of whether other Interventions are active and never merged with or represented by a shared combined element.
4. WHEN an Intervention's Contribution returns to 0, THE City_Scene SHALL remove only the environmental element associated with that Intervention and keep the elements of all other Interventions with Contribution greater than 0.
5. WHEN the City_Visual_State changes, THE City_Scene SHALL animate to the new City_Visual_State over a duration between 400 and 1200 milliseconds.
6. WHILE the Reduced_Motion_Preference is active, THE City_Scene SHALL change state with transitions of 0 to 100 milliseconds and render no continuously looping animation.
7. WHEN the Improvement_Percentage is 0, THE City_Scene SHALL display the initial City_Visual_State defined by the Threat_Mapping for the Initial_Threat_Level.
8. THE City_Scene SHALL show the environmental element of an Intervention only while that Intervention is a Deployed_Intervention with a Contribution greater than 0, and SHALL add the City_Atmosphere_Tier and Intervention_Response_Effects defined in Requirement 34. (Added by the Arena redesign.)

### Requirement 8: Results dashboard

**User Story:** As a user, I want a dashboard summarizing my scenario, so that I can compare my strategy to the baseline.

#### Acceptance Criteria

1. THE Results_Dashboard SHALL display the Baseline_Burden_Score, the Simulated_Burden_Score, the Improvement_Percentage, and the Simulated_Severity_Level.
2. THE Results_Dashboard SHALL list each active Intervention with its Intensity and its Contribution in score points.
3. WHEN no Intervention is active, THE Results_Dashboard SHALL display an empty-state message prompting the user to select an Intervention and press Deploy. (Changed by the Arena redesign: "activate" becomes "select and press Deploy"; "active" means Deployed_Intervention.)
4. THE Results_Dashboard SHALL label every simulation value as "Simulated" or "Illustrative" and SHALL display every real or demo AQI value only inside the Air_Quality_Panel with its Data_Type label.
5. THE Battle_Arena SHALL display the exact Illustrative_Disclaimer text directly under the Arsenal and the Results_Dashboard summary, in every state of the Results_Expander, outside the Results_Details_Region. (Changed by the final arena decisions: the disclaimer is no longer required inside the collapsible region, and it is always visible.)
6. THE Results_Dashboard SHALL display Improvement_Percentage rounded to one decimal place and Simulated_Burden_Score rounded to one decimal place.
7. WHEN the Simulation_Result changes, THE Results_Dashboard SHALL animate changed numeric values.
8. WHILE the Reduced_Motion_Preference is active, THE Results_Dashboard SHALL display changed numeric values without count animation.
9. THE Results_Dashboard SHALL describe simulation output as "simulated burden" and SHALL NOT display the words "improved AQI", "AQI reduced", or an AQI value derived from the Simulation_Result.
10. WHERE the Contribution_Chart and the severity level are placed inside a Results_Details_Region controlled by a Results_Expander, WHILE the Results_Details_Region is collapsed, THE Battle_Arena SHALL keep visible the Simulated_Burden_Score, the Frank_Power_Level meter, the "Simulated" label, the unit "score points", and the Illustrative_Disclaimer.
11. THE Results_Expander SHALL be a button operable with the Enter key and the Space key, SHALL expose `aria-expanded` reflecting the open state and `aria-controls` referencing the Results_Details_Region, SHALL show a visible focus indicator, and SHALL present a touch target of at least 44 by 44 CSS pixels.
12. WHEN the Results_Expander is activated to expand the Results_Details_Region, THE Battle_Arena SHALL expose every Contribution and the severity level to assistive technology, so that a screen reader user can reach the details through the Results_Expander.

### Requirement 9: Contribution chart

**User Story:** As a user, I want a chart of each intervention's contribution, so that I can see which actions matter most.

#### Acceptance Criteria

1. THE Contribution_Chart SHALL render using Recharts.
2. THE Contribution_Chart SHALL show one bar or segment per Intervention, with value equal to that Intervention's Contribution from the Simulation_Result.
3. WHEN the Simulation_Result changes, THE Contribution_Chart SHALL update to reflect the new Contributions.
4. WHEN no Intervention is active, THE Contribution_Chart SHALL display an empty state with a message instead of zero-height data.
5. THE Contribution_Chart SHALL include axis labels or a legend naming each Intervention and a unit label "Simulated score points".
6. THE Contribution_Chart SHALL provide a text alternative (data table or aria-label summary) listing each Intervention and its Contribution.
7. THE Contribution_Chart SHALL fit within the viewport width at 320 pixels without horizontal page scrolling.
8. WHILE the Reduced_Motion_Preference is active, THE Contribution_Chart SHALL disable chart animation.
9. WHILE the Results_Details_Region is collapsed, THE Battle_Arena SHALL keep the text alternative of criterion 6 available to assistive technology through the Results_Expander, and WHILE the Results_Details_Region is expanded, THE Contribution_Chart SHALL expose that text alternative inside the Results_Details_Region.

### Requirement 10: AI explanations of conditions and strategy

**User Story:** As a user, I want one explanation of the real air-quality conditions and a separate explanation of my fictional strategy, so that I understand both without confusing them.

#### Acceptance Criteria

1. THE Conditions_Explainer SHALL accept a verified structured input containing the source name, station name, measurement timestamp, Data_Type, AQI_Standard, AQI value, Aqi_Category, and Pollutant_Readings, and SHALL return explanation text.
2. THE Strategy_Explainer SHALL accept the Simulation_Result and the active Interventions as input and SHALL return explanation text that names the active Interventions, states the Improvement_Percentage supplied by the Simulation_Result, and names the Intervention with the largest Contribution.
3. THE Battle_Arena SHALL display the Conditions_Explainer output and the Strategy_Explainer output in two separate areas, each with its own label stating whether it is "AI-generated" or "Mock explanation" and whether it concerns "Actual air quality" or "Simulated strategy".
4. THE Conditions_Explainer and Strategy_Explainer SHALL NOT calculate, recompute, or alter any number; every number in the output SHALL be copied from the supplied structured input.
5. THE Conditions_Explainer and Strategy_Explainer SHALL NOT state or imply a pollutant value, measurement, source, station, or timestamp that is absent from the supplied structured input.
6. THE Conditions_Explainer and Strategy_Explainer SHALL be implemented in an AI module that imports no Simulation_Engine internals and no Air_Quality_Provider internals.
7. WHERE an AI service is configured on the Air_Quality_Proxy, THE Conditions_Explainer and Strategy_Explainer SHALL request the explanation through the Air_Quality_Proxy.
8. WHILE no AI service is configured or the Air_Quality_Proxy is unreachable, THE Conditions_Explainer and Strategy_Explainer SHALL use the Mock_Provider.
9. IF the AI service call fails or exceeds the configured AI timeout (default 10 seconds), THEN THE Conditions_Explainer and Strategy_Explainer SHALL fall back to the Mock_Provider and display the explanation without an error blocking the interface.
10. IF the AI service returns output that fails schema validation, exceeds the response length limits, names an Intervention identifier outside the allowlist of six Interventions, names a mission target that differs from the target supplied in the structured input, contains a number that does not appear in the supplied structured input, or matches one of a small set of patterns claiming that the simulation changes real AQI, THEN THE Conditions_Explainer, Strategy_Explainer, and Mission_Generator SHALL discard that output and use the Mock_Provider output. Substring matching of station names, source names, timestamps, pollutant names, and units against the structured input is Post-MVP (Deferred, not in this sprint).
11. WHEN the Data_Type of the reading is modelled, THE Conditions_Explainer output SHALL state that the values are modelled estimates for a grid cell and not station measurements.
12. WHEN the Data_Type of the reading is demo, THE Conditions_Explainer output SHALL state that the values are Demo Data and SHALL NOT describe them as real conditions at the Selected_Location.
13. THE Conditions_Explainer and Strategy_Explainer SHALL use fixed server-side prompts and static Mock_Provider templates that exclude medical advice, health forecasts, and statements that real-world AQI will change by a simulated amount. Long forbidden-phrase lists for medical and forecast wording are Post-MVP (Deferred, not in this sprint); the validation in criterion 10 covers the real-AQI-change claim patterns.
14. THE Battle_Arena SHALL obtain general health-category text from the Health_Text_Module for the AQI_Standard in use and SHALL NOT request health-category text from an AI service.
15. WHEN no Intervention is active, THE Strategy_Explainer SHALL return a message encouraging the user to select Interventions.
16. WHEN the user performs the Explicit_Action "Explain my strategy", THE Strategy_Explainer SHALL display the Mock_Provider explanation immediately and, WHERE an AI service is configured, SHALL request one AI explanation.
17. WHEN a reading finishes loading, THE Conditions_Explainer SHALL display the Mock_Provider explanation immediately and, WHERE an AI service is configured, SHALL request at most one AI explanation for that loaded reading.
18. WHILE an AI explanation request is pending, THE Battle_Arena SHALL display a loading indicator in the corresponding explanation area and SHALL keep the displayed Mock_Provider explanation and the Arsenal operable.
19. FOR THE SAME structured input, THE Mock_Provider SHALL return identical text.
20. WHEN the user changes a Toggle or moves an Intensity_Slider, THE Battle_Arena SHALL issue no AI request.
21. WHEN the Intervention selections differ from the selections under which a strategy explanation was generated, THE Battle_Arena SHALL mark that explanation with the Earlier_Selections_Marker and SHALL offer a regenerate control that issues a request only when the user activates it.

### Requirement 11: Real-world sustainability mission

**User Story:** As a user, I want a practical mission linked to my chosen actions, so that I can turn awareness into real-world action.

#### Acceptance Criteria

1. WHEN the user requests a mission by activating the "Generate mission" control, THE Mission_Generator SHALL return one mission based on the active Interventions.
2. WHEN the Mission_Generator returns a mission, THE Mission_Generator SHALL include in that mission a title, a description of 1 to 3 sentences, a concrete action the user can perform within 7 days, and the Intervention the mission relates to.
3. WHEN more than one Intervention is active, THE Mission_Generator SHALL base the mission on the Intervention with the largest Contribution.
4. WHEN no Intervention is active, THE Mission_Generator SHALL disable the "Generate mission" control and display a message that an Intervention must be selected.
5. THE Mission_Generator SHALL define Mock_Provider mission templates in a dedicated data module, with at least two templates per Intervention.
6. WHILE no AI service is configured or the Air_Quality_Proxy is unreachable, THE Mission_Generator SHALL use the Mock_Provider.
7. IF the AI service call fails, exceeds the configured AI timeout (default 10 seconds), or returns output that fails the validation defined in Requirement 10 criterion 10, THEN THE Mission_Generator SHALL fall back to the Mock_Provider.
8. THE Mission_Generator SHALL NOT include any numeric claim about pollution reduction in the mission text.
9. WHEN the user requests another mission for the same selections, THE Mission_Generator SHALL return a different template for that Intervention when more than one template exists.
10. THE Battle_Arena SHALL label the mission as "AI-generated" or "Mock mission" according to the provider used.
11. WHERE an AI service is configured, THE Mission_Generator SHALL request the mission through the Air_Quality_Proxy.

### Requirement 12: Reset

**User Story:** As a user, I want to reset the arena, so that I can start a new strategy from the initial scenario.

#### Acceptance Criteria

1. WHEN the user activates the Reset_Control, THE Battle_Arena SHALL set every Toggle to off, every Intensity to 0, and clear every Deployed_Intervention. (Changed by the Arena redesign: Deployed_Interventions are cleared as well.)
2. WHEN the user activates the Reset_Control, THE Battle_Arena SHALL return the Simulation_Result, Frank_Visual_State, creature (to its Start_Form_Index), City_Visual_State, Results_Dashboard, and Contribution_Chart to the initial scenario defined by the current reading. (Changed by the Arena redesign: the creature is added.)
3. WHEN the user activates the Reset_Control, THE Battle_Arena SHALL clear the displayed strategy explanation and mission.
4. WHEN the user activates the Reset_Control, THE Battle_Arena SHALL animate Frank… and the City_Scene back to the initial state. (Changed by the Arena redesign: the creature returns to its Start_Form_Index through a cross-fade of the transition duration defined in Requirement 33.4, which is the only way the form number increases during a battle, and no hurt, attack, or Transformation animation plays.)
5. THE Reset_Control SHALL be operable by keyboard and have an accessible name.
6. FOR ALL selections, applying the Reset_Control SHALL produce a state equal to the initial state for the current Selected_Location and reading (round-trip property).
7. WHEN the user activates the Reset_Control, THE Battle_Arena SHALL keep the Selected_Location and the current reading unchanged and SHALL NOT issue a new data request.

### Requirement 13: Scientific integrity and labelling

**User Story:** As a user, I want clear separation between real, modelled, demo, computed, and simulated values, so that I am not misled about air quality.

#### Acceptance Criteria

1. THE Battle_Arena SHALL label every displayed AQI value with its Data_Type ("Station-measured", "Modelled", or "Demo") and its AQI_Standard wherever the value appears.
2. THE Battle_Arena SHALL label every Simulated_Burden_Score, Contribution, Improvement_Percentage, and Frank_Power_Level as simulated or illustrative wherever the value appears.
3. THE Battle_Arena SHALL display the Illustrative_Disclaimer under the Arsenal and the Results_Dashboard summary as defined in Requirement 8.5, in every state of the Results_Expander, with the "Simulated" label and the unit "score points" visible while the Results_Details_Region is collapsed.
4. THE Battle_Arena SHALL NOT change the displayed Measured_Aqi, Computed_Aqi, or Pollutant_Readings in response to any Intervention selection.
5. THE Simulated_Burden_Score SHALL be displayed with a different unit label, colour treatment, and visual style than any AQI value.
6. THE source code SHALL use distinct names for measured and simulated values (for example `measuredAqi` and `simulatedBurdenScore`) and keep them in separate modules and data shapes.
7. THE Effectiveness_Weights configuration SHALL be marked in code and in any user-visible description as fictional values.
8. THE Battle_Arena SHALL contain no copy claiming that an Intervention reduces real-world AQI by a specific amount or by any amount.
9. WHEN the Data_Type of a displayed reading is modelled, THE Air_Quality_Panel SHALL display the Modelled_Disclaimer.
10. WHEN the Data_Type of a displayed reading is demo, THE Air_Quality_Panel SHALL display the Demo_Disclaimer.
11. Deferred (not in this sprint): Computed_Aqi and Computed_Disclaimer display. Reason: no AQI is computed from pollutant concentrations in this sprint.
12. WHEN the Reading_Status is stale, THE Air_Quality_Panel SHALL display the Stale_Disclaimer and the measurement timestamp.
13. WHERE the Battle_Arena displays health-category text, THE Battle_Arena SHALL display the Health_Disclaimer next to that text.
14. THE Battle_Arena SHALL contain no copy that forecasts future air quality or claims a health outcome for the user.
15. THE project SHALL define every string in Disclaimer_Strings in one dedicated data module and SHALL reference those strings from UI components and AI validation rather than duplicating the text.

### Requirement 14: Responsive layout

**User Story:** As a user on any device, I want the Battle Arena to work on desktop and mobile, so that I can play anywhere.

#### Acceptance Criteria

1. THE Battle_Arena SHALL render without horizontal page scrolling at viewport widths from 320 pixels to 1920 pixels.
2. WHILE the viewport width is below 768 pixels, THE Battle_Arena SHALL stack Frank…, the Arsenal, the Results_Dashboard, and the Air_Quality_Panel in a single column, in that order. (Changed by the final arena decisions: the Air_Quality_Panel moves below the Arsenal. The header provenance line and the Demo_Banner stay above the stage.)
3. WHILE the viewport width is 768 pixels or above, THE Battle_Arena SHALL present Frank… and the City_Scene alongside the Arsenal and Results_Dashboard.
4. THE Toggle, Intensity_Slider, Deploy_Control, Withdraw_Control, Location_Search, and Reset_Control SHALL present touch targets of at least 44 by 44 CSS pixels. (Changed by the Arena redesign: Deploy_Control and Withdraw_Control added.)
5. WHILE the viewport width is below 768 pixels, THE Battle_Arena SHALL keep Frank… and the Simulated_Burden_Score visible while the user adjusts an Intensity_Slider.
6. THE Battle_Arena SHALL use mobile-first Tailwind CSS utilities for layout.
7. WHILE the Air_Quality_Panel is placed below the Arsenal, THE Battle_Arena SHALL keep a header provenance line and the Demo_Banner above the stage, SHALL display the Data_Type label in the header provenance line within the first viewport without scrolling, and SHALL keep the provenance fields, the Modelled_Disclaimer, the Demo_Disclaimer, the Stale_Disclaimer, and the US EPA note in the Air_Quality_Panel fully displayed and accessible, with a link from the header provenance line to the Air_Quality_Panel.
8. THE Battle_Arena SHALL use 768 pixels and 1024 pixels as the two layout breakpoints, defined as named constants.

### Requirement 15: Visual design and motion

**User Story:** As a hackathon judge, I want a polished, cinematic, horror-inspired experience, so that the app is memorable.

#### Acceptance Criteria

1. THE Battle_Arena SHALL use a dark atmospheric palette with glowing accents, a pollution haze layer, and layered City_Scene depth.
2. THE Battle_Arena SHALL use Framer Motion for entrance, state-change, and Intervention_Card interaction animations.
3. THE Battle_Arena SHALL meet a text contrast ratio of at least 4.5:1 for body text and 3:1 for large text and interface components.
4. WHILE the Reduced_Motion_Preference is active, THE Battle_Arena SHALL disable looping ambient animations (haze drift, smoke, glow pulse) and parallax.
5. WHEN the Reduced_Motion_Preference changes during a session, THE Battle_Arena SHALL apply the new preference without a page reload.
6. THE Battle_Arena SHALL present the visual scene (Frank… and City_Scene) as a prominent area occupying at least 40 percent of the viewport height on first render.
7. THE Battle_Arena SHALL maintain a frame rate suitable for smooth animation by limiting simultaneous animated particle elements to a named constant maximum. (Changed by the Arena redesign: the maximum is the single total cap defined in Requirement 34.4, covering creature smoke, atmosphere particles, and response-effect particles.)

### Requirement 16: Architecture, modularity, and testing

**User Story:** As a developer, I want separated concerns and a testable codebase, so that providers, interpretation, visuals, simulation, and AI evolve independently.

#### Acceptance Criteria

1. THE project SHALL separate the following concerns into distinct modules: data retrieval (Air_Quality_Providers), normalization, AQI interpretation, Threat_Mapping and visual-state derivation, simulation, and AI explanation.
2. THE project SHALL place pure simulation logic in `src/simulation/`, AI services in `src/ai/`, provider and normalization code in `src/providers/`, AQI standards and demo data in `src/data/`, reusable UI in `src/components/`, feature composition in `src/features/`, the Visual_State_Composer in `src/visuals/`, custom hooks in `src/hooks/`, small generic helpers in `src/utils/`, images and fonts in `src/assets/`, and server-side code (Vercel functions) in `api/` at the repository root, with documentation in `docs/` limited to art provenance and provider spike notes and a `scripts/` folder limited to a secret-scan script if needed. THE project SHALL create each folder only when a feature needs it.
3. THE `src/simulation/` module SHALL import from none of `src/components/`, `src/features/`, `src/ai/`, `src/providers/`, or `src/data/`.
4. THE `src/ai/` module SHALL import no Simulation_Engine internals and no Air_Quality_Provider internals and SHALL receive verified structured data as arguments.
5. THE Visual_State_Composer and the AQI category interpretation function SHALL import no `src/providers/` module and no React.
6. THE project SHALL define all tuning values (Effectiveness_Weights, Baseline_Burden_Score, Simulated_Severity_Level thresholds, default Intensity, AI timeout, provider request timeout, Staleness_Threshold, Max_Station_Distance, calm-threat constant, maximum particle count) as named constants.
7. THE project SHALL read optional AI and provider configuration from environment variables and SHALL NOT commit any secret to source control.
8. THE project SHALL provide unit tests for the Simulation_Engine covering determinism, bounds, monotonicity, empty selection, clamping, unknown identifiers, and diminishing returns.
9. THE project SHALL provide unit tests for the Visual_State_Composer covering monotonicity in both Initial_Threat_Level and Improvement_Percentage, boundary values, and the Good-category calm state. (Changed by the Arena redesign: the expression assertions are removed, the calm state means Creature_Form 1 at City_Atmosphere_Tier 0, and the new tests are listed in Requirement 38.3.)
10. THE project SHALL provide unit tests for the Mock_Provider covering identical output for identical input, and number and fact fidelity to the supplied structured input.
11. THE project SHALL provide contract tests that run every Air_Quality_Provider against recorded fixtures and make no live network request in unit tests.
12. THE project SHALL provide normalization tests covering each provider fixture, including preservation of the provider-reported AQI, AQI_Standard, pollutant values, original units, and source metadata.
13. THE project SHALL provide deterministic table-driven and sweep tests (every integer AQI value from 0 to the maximum of the US EPA AQI, every breakpoint boundary and its neighbours, and invalid values) for the AQI category interpretation function covering monotonic categories (a higher AQI value never yields a lower category). Property-testing infrastructure (fast-check) is Deferred (not in this sprint).
14. THE project SHALL provide schema-validation tests covering malformed payloads, missing fields, negative concentrations, and AQI values beyond the AQI_Standard range.
15. THE project SHALL provide a test that fails IF any module under `src/simulation/` imports a provider module, an AQI-standard module, or a measured-AQI module.
16. THE project SHALL provide Air_Quality_Proxy tests covering allowlist rejection, input validation, credential non-disclosure, and normalized error codes.
17. THE project SHALL use Vitest and React Testing Library as the approved test tools, without requiring further approval, and SHALL add no property-testing library (fast-check is Deferred, not in this sprint).
18. THE project SHALL run with `npm install` and `npm run dev` without any secret, using Demo_Data, any keyless provider, and the Mock_Provider, and SHALL enable keyed providers and AI only when the corresponding server-side environment variables are present.
19. THE project SHALL create each React component as one `PascalCase.jsx` file and other modules as `camelCase.js` files.

### Requirement 17: Air-quality provider architecture

**User Story:** As a developer, I want a modular provider interface, so that I can add or change data sources without touching simulation, visual-state, or UI components.

#### Acceptance Criteria

1. THE Air_Quality_Provider interface SHALL define an operation to search locations by text, an operation to fetch the current observation by coordinates or by provider location identifier, and an operation to report capabilities and attribution.
2. THE capabilities report SHALL state the provider's Data_Type, supported pollutants, AQI_Standard of any AQI it reports, whether a secret is required, and the provider's required attribution text.
3. THE Provider_Registry SHALL list Air_Quality_Providers and the Provider_Selection_Policy in configuration.
4. WHEN a provider is added to, removed from, or reordered in the Provider_Registry, THE Battle_Arena SHALL use the changed configuration without any change to the Simulation_Engine, the Visual_State_Composer, or UI components.
5. THE Provider_Selection_Policy SHALL define the provider priority order and the failover order used when a provider fails.
6. THE project SHALL provide a Demo_Data provider that implements the Air_Quality_Provider interface with Data_Type demo and is used only as defined in Requirement 24.
7. THE Air_Quality_Provider operations SHALL return results in the Normalized_Air_Quality_Reading shape or a normalized error and SHALL NOT expose the upstream payload shape to UI components.
8. THE Battle_Arena SHALL use no assumption that AQI values from different providers are equivalent.
9. THE design phase SHALL decide the provider chain after verifying the terms of each candidate provider, and THE requirements in this document SHALL remain provider-agnostic.
10. IF the terms, attribution, caching rules, or public-demo suitability of a station-measured provider cannot be established, THEN THE Battle_Arena SHALL use a permitted alternative (a keyless provider with Data_Type modelled, labelled "Modelled") or Demo_Data labelled "Demo Data", and THE project SHALL NOT block core implementation on that provider.

### Requirement 18: Normalized reading model and data types

**User Story:** As a developer, I want every provider output in one model that keeps source metadata, so that provenance is never lost.

#### Acceptance Criteria

1. THE Normalized_Air_Quality_Reading SHALL contain the provider-reported AQI value (or an explicit absent marker), the AQI_Standard of that value, Pollutant_Readings with original values and original units, the source name, the station or location name when available, the station coordinates when available, the Station_Distance when computable, the measurement timestamp with timezone, the Data_Type, the attribution text, the licence text when available, and the Reading_Status.
2. THE normalization step SHALL assign exactly one Data_Type of station_measured, modelled, or demo to every Normalized_Air_Quality_Reading.
3. THE normalization step SHALL assign Data_Type station_measured to readings from station-based sources and Data_Type modelled to readings from model or forecast sources, according to the capabilities report of the provider.
4. THE normalization step SHALL keep the provider-reported AQI value and the AQI_Standard of that value unchanged.
5. THE normalization step SHALL keep each Pollutant_Reading in its original unit and SHALL NOT convert units.
6. IF a provider supplies no AQI value, THEN THE normalization step SHALL set the AQI value to the explicit absent marker and SHALL NOT invent a value.
7. THE normalization step SHALL NOT merge values from different providers into one Normalized_Air_Quality_Reading.
8. FOR ALL valid provider fixtures, normalizing the fixture then reading the preserved fields SHALL return the values present in the fixture (preservation property).

### Requirement 19: Data provenance display

**User Story:** As a user, I want to see where each reading comes from and how reliable its type is, so that I can judge it.

#### Acceptance Criteria

1. THE Air_Quality_Panel SHALL display for every real reading: the data source name, the station or location name when available, the measurement timestamp with timezone, the Data_Type label, the AQI_Standard name, and the provider's attribution and licence text.
2. THE Air_Quality_Panel SHALL distinguish Station-measured, Modelled, and Demo readings by text label, by an icon or shape, and by colour, so that the distinction does not depend on colour alone.
3. WHEN the Station_Distance is available, THE Air_Quality_Panel SHALL display the station name and the Station_Distance in kilometres.
4. IF a station is farther than the Max_Station_Distance from the Selected_Location, THEN THE Air_Quality_Panel SHALL state that no monitoring station is nearby, SHALL display the name and Station_Distance of the nearest station, and SHALL NOT present that station as local.
5. IF the Air_Quality_Panel displays a reading with a Station_Distance greater than 0, THEN THE Air_Quality_Panel SHALL display the station name and Station_Distance with that reading.
6. WHEN a value is demo-derived (including the initial Frank_Visual_State, the initial City_Visual_State, and the inputs to the Conditions_Explainer), THE Battle_Arena SHALL display a "Demo Data" label at each place where the value or the derived state is shown.
7. THE Air_Quality_Panel SHALL display the attribution text required by the provider for as long as a reading from that provider is displayed.

### Requirement 20: Location search and geolocation

**User Story:** As a user, I want to search for a city and optionally use my device location, so that Frank… reflects the air where I care about.

#### Acceptance Criteria

1. THE Location_Search SHALL be available at all times, including during loading, error, and Demo_Data_Fallback states.
2. THE Location_Search SHALL follow the ARIA combobox pattern and SHALL be operable by keyboard for typing, moving through candidates, selecting, and dismissing.
3. WHEN the user submits search text of at least the configured minimum length, THE Location_Search SHALL request Location_Candidates from the Provider_Selection_Policy order and display them.
4. WHEN the Location_Search returns more than one Location_Candidate with a similar name, THE Location_Search SHALL display a disambiguation list showing the name, region, and country of each Location_Candidate and SHALL wait for the user's selection.
5. IF the Location_Search returns no Location_Candidate, THEN THE Location_Search SHALL display a "no results" message and SHALL keep the previous Selected_Location and reading.
6. IF the search text is empty, longer than the configured maximum length, or contains characters outside the configured allowed set, THEN THE Location_Search SHALL display an invalid-input message and SHALL send no request.
7. WHERE the browser supports geolocation, THE Location_Search SHALL offer a "Use my location" control.
8. WHEN the user activates the "Use my location" control, THE Battle_Arena SHALL request browser geolocation, and the Battle_Arena SHALL request geolocation only after this explicit user action.
9. IF geolocation permission is denied, times out, or is unavailable, THEN THE Battle_Arena SHALL display a non-blocking message and SHALL keep the Location_Search operable.
10. THE Battle_Arena SHALL operate fully without geolocation permission.
11. WHEN the user selects a Location_Candidate, THE Battle_Arena SHALL set the Selected_Location and request the current reading for the Selected_Location.
12. WHEN the Selected_Location changes, THE Battle_Arena SHALL reset the Intervention selections as specified in Requirement 12. (Changed by the Arena redesign: the reset also clears the Deployed_Interventions and returns the creature to its Start_Form_Index, as specified in Requirement 31.10.)
13. THE Battle_Arena SHALL keep the Selected_Location for the session and MAY store the Selected_Location label and coordinates rounded to 2 decimal places in local storage.
14. THE Battle_Arena SHALL store in local storage no Normalized_Air_Quality_Reading, no precise coordinates, and no other personal data.

### Requirement 21: Pollutant information

**User Story:** As a user, I want to see individual pollutant values with units and time, so that I understand what is in the air.

#### Acceptance Criteria

1. WHERE a reading contains PM2.5, PM10, NO2, SO2, CO, or O3 values, THE Air_Quality_Panel SHALL display each available value with its source unit and the reading timestamp.
2. WHEN a pollutant value is absent from the reading, THE Air_Quality_Panel SHALL display "Unavailable" for that pollutant.
3. THE Battle_Arena SHALL NOT invent, interpolate, or estimate a missing Pollutant_Reading.
4. THE Battle_Arena SHALL display no unit conversion unless the conversion is documented in the Normalized_Air_Quality_Reading, and the Air_Quality_Panel SHALL label a converted value as "Converted" with the original value and unit.
5. THE Air_Quality_Panel SHALL keep the source metadata (source name, Data_Type, timestamp) visible with the pollutant list.

### Requirement 22: AQI standards and category interpretation

**User Story:** As a user, I want the AQI standard in use to be named and applied correctly, so that categories are meaningful.

#### Acceptance Criteria

1. THE project SHALL define the US EPA AQI, the only AQI_Standard for this sprint, in a dedicated data module with its name, breakpoints, and category names. India CPCB National AQI and European AQI are future items (Deferred, not in this sprint).
2. THE Air_Quality_Panel SHALL display the name of the AQI_Standard in use wherever an AQI value or Aqi_Category appears.
3. Deferred (not in this sprint): use of India CPCB National AQI as the AQI_Standard. Reason: no selected provider reports it and US EPA AQI is the only displayed standard.
4. WHERE the Selected_Location is in India, THE Air_Quality_Panel SHALL display US EPA AQI categories labelled "US EPA AQI" together with a note that this is not the Indian CPCB National AQI.
5. THE category interpretation function SHALL be a pure function of an AQI value and an AQI_Standard and SHALL be defined separately from provider code.
6. Deferred (not in this sprint): display of a provider-reported AQI under a different AQI_Standard than the display standard. Reason: US EPA AQI is the only displayed standard.
7. Deferred (not in this sprint): Computed_Aqi offering. Reason: no AQI is computed from pollutant concentrations.
8. THE Battle_Arena SHALL NOT relabel an AQI value from one AQI_Standard as an AQI value of another AQI_Standard.
9. IF an AQI value lies outside the range of its AQI_Standard, THEN THE category interpretation function SHALL return an invalid marker and THE Battle_Arena SHALL treat the reading as invalid_response.

### Requirement 23: Real AQI and simulation separation, and initial threat

**User Story:** As a user, I want real air quality to set Frank…'s starting threat while the battle remains a separate fiction, so that I am not misled.

#### Acceptance Criteria

1. THE project SHALL keep Measured_Aqi data (Normalized_Air_Quality_Reading) and Simulation_Result in separate modules, data structures, labels, colours, and names (`measuredAqi` and `simulatedBurdenScore`).
2. THE Simulation_Engine SHALL receive no Measured_Aqi data, and the only path from a real reading to the simulation visuals SHALL be the Initial_Threat (the Initial_Threat_Level and the Start_Form_Index) produced by the Threat_Mapping. (Changed by the Arena redesign: the Start_Form_Index is added to the single path, and it comes from the same Threat_Mapping lookup as the Initial_Threat_Level.)
3. THE Threat_Mapping SHALL map each Aqi_Category of each AQI_Standard to an Initial_Threat_Level, to a Start_Form_Index, and to initial City_Visual_State parameters, in configurable data modules separate from provider code. (Changed by the Arena redesign: the Frank_Visual_State expression parameter is removed and the Start_Form_Index is added.)
4. THE Initial_Threat_Level SHALL be non-decreasing as the Aqi_Category severity increases within an AQI_Standard.
5. THE Visual_State_Composer SHALL compose the visual state from the Initial_Threat_Level (initial threat) and the Improvement_Percentage (battle progress) only. (Unchanged by the Arena redesign. The Creature_Form is not composed by the Visual_State_Composer; it is computed by the pure progression functions defined in Requirement 30.)
6. WHILE the reading has an AQI value, THE Battle_Arena SHALL derive the Initial_Threat_Level from the Aqi_Category of that value under the AQI_Standard in use.
7. WHILE the reading has no provider-reported AQI value and has at least one Pollutant_Reading, THE Battle_Arena SHALL display the Pollutant_Readings without an Aqi_Category, SHALL use the neutral Initial_Threat_Level, and SHALL display the message "No AQI category available from this source". (Changed by the Arena redesign: the creature is also shown in the Dormant_State, as specified in Requirement 29.7.) Only WHEN the reading displayed is a Data_Type modelled reading that supplies a US EPA AQI value, labelled "Modelled", SHALL the Battle_Arena derive the Initial_Threat_Level from that value under criterion 6, and no AQI SHALL be computed from concentrations.
8. WHILE the reading has neither an AQI value nor any Pollutant_Reading, THE Battle_Arena SHALL enter Demo_Data_Fallback as specified in Requirement 24.
9. WHEN the Data_Type of the reading is demo, THE Battle_Arena SHALL derive the Initial_Threat_Level from the demo reading and label the derived state "Demo Data".
10. THE Battle_Arena SHALL display no Simulated_Burden_Score change as a change of the Measured_Aqi, and the Measured_Aqi shown SHALL remain equal to the reading for any Intervention selection.
11. WHEN the Aqi_Category of the reading is the best category of its AQI_Standard, THE Initial_Threat_Level SHALL be at or below the calm-threat constant and THE Battle_Arena SHALL display a calm message.

### Requirement 24: Data states, errors, failover, and demo fallback

**User Story:** As a user, I want clear feedback in every data state and an explicit demo fallback, so that I always know what I am looking at and can still play.

#### Acceptance Criteria

1. THE Air_Quality_Panel SHALL present exactly one Reading_Status at a time.
2. WHEN a reading request starts, THE Air_Quality_Panel SHALL display a loading skeleton within 100 milliseconds.
3. WHEN a reading is received with all of AQI value, Pollutant_Readings, and timestamp present, THE Air_Quality_Panel SHALL set the Reading_Status to success.
4. WHEN a reading is received with some fields absent, THE Air_Quality_Panel SHALL set the Reading_Status to partial and display "Unavailable" for each absent field.
5. WHEN the age of the measurement timestamp exceeds the Staleness_Threshold, THE Air_Quality_Panel SHALL set the Reading_Status to stale and display the Stale_Disclaimer with the timestamp.
6. IF the provider reports no station within the Max_Station_Distance, THEN THE Air_Quality_Panel SHALL set the Reading_Status to no_station.
7. IF the provider responds with HTTP 429, THEN THE Air_Quality_Panel SHALL set the Reading_Status to rate_limited and display a message that includes the retry delay when the provider supplies one.
8. IF a request exceeds the configured provider request timeout (default 8 seconds), THEN THE Battle_Arena SHALL cancel the request and set the Reading_Status to timeout.
9. IF the browser reports no network connection, THEN THE Air_Quality_Panel SHALL set the Reading_Status to offline.
10. IF a provider fails, THEN THE Battle_Arena SHALL try the next provider in the Provider_Selection_Policy failover order and SHALL label the resulting reading with its own source name and Data_Type.
11. THE Battle_Arena SHALL NOT merge values from different providers into one displayed reading without labelling each value with its source.
12. IF all configured real providers fail for the Selected_Location, THEN THE Battle_Arena SHALL set the Reading_Status to demo_fallback and display the Demo_Banner with the reason and a retry action.
13. THE Battle_Arena SHALL attempt every configured real provider before using Demo_Data_Fallback.
14. THE Battle_Arena SHALL NOT use Demo_Data silently; every Demo_Data_Fallback state SHALL display the Demo_Banner.
15. WHEN the user activates the retry action, THE Battle_Arena SHALL repeat the real-provider attempt for the Selected_Location.
16. WHILE the Reading_Status is any value, THE Battle_Arena SHALL keep the Arsenal, Simulation_Engine, and Reset_Control operable.
17. WHEN the Reading_Status changes, THE Battle_Arena SHALL announce the new status through a polite ARIA live region.
18. THE Air_Quality_Panel SHALL present errors as non-blocking messages that do not obscure Frank… or the Arsenal.
19. THE Air_Quality_Panel SHALL present each Reading_Status with a text label and an icon in addition to colour.

### Requirement 25: Payload validation

**User Story:** As a developer, I want upstream payloads validated, so that malformed data never reaches the UI.

#### Acceptance Criteria

1. THE normalization step SHALL validate every upstream payload against a schema before producing a Normalized_Air_Quality_Reading.
2. IF a payload does not match the schema, THEN THE normalization step SHALL return a normalized invalid_response error.
3. IF a Pollutant_Reading is negative or not a finite number, THEN THE normalization step SHALL flag the reading as "invalid reading" and THE Air_Quality_Panel SHALL NOT display the invalid value.
4. IF an AQI value is outside the range of its AQI_Standard, THEN THE normalization step SHALL flag the reading as "invalid reading" and THE Air_Quality_Panel SHALL NOT display the invalid value.
5. IF a measurement timestamp is missing, unparsable, or in the future by more than the configured clock-skew allowance, THEN THE normalization step SHALL flag the timestamp as invalid and THE Air_Quality_Panel SHALL display "Timestamp unavailable".
6. WHEN a reading is flagged "invalid reading", THE Battle_Arena SHALL treat the flagged fields as absent for the Reading_Status and the Initial_Threat_Level.

### Requirement 26: API security and server-side layer

**User Story:** As a maintainer, I want secrets kept server-side behind a hardened proxy, so that credentials never leak and the proxy cannot be abused.

#### Acceptance Criteria

1. THE project SHALL contain no API key, token, or secret in frontend code or in the repository.
2. THE project SHALL NOT place any secret in a variable with the `VITE_` prefix.
3. THE Air_Quality_Proxy SHALL be the only component that calls providers or AI services that require a secret.
4. THE Air_Quality_Proxy SHALL load secrets from server-side environment variables.
5. THE project SHALL provide an `.env.example` file containing placeholders only, and `.gitignore` SHALL exclude `.env` files.
6. THE Air_Quality_Proxy SHALL call only upstream hosts and paths on a configured allowlist.
7. THE Air_Quality_Proxy SHALL accept only allowlisted query parameters and SHALL reject any request that names an upstream host, path, or URL supplied by the client.
8. THE Air_Quality_Proxy SHALL validate input types, ranges, and lengths and enforce a request size limit.
9. THE Air_Quality_Proxy SHALL apply per-client rate limiting and a timeout on every upstream call.
10. THE Air_Quality_Proxy SHALL set CORS to allow only the configured application origin.
11. THE Air_Quality_Proxy SHALL NOT log secrets or exact user coordinates.
12. THE Air_Quality_Proxy SHALL return normalized error codes and SHALL NOT include upstream credentials, upstream headers, or stack traces in any response.
13. THE Air_Quality_Proxy SHALL NOT store coordinates on the server.
14. WHERE a provider requires no secret, THE provider SHALL be called directly from the browser if the provider's CORS behaviour permits it, and otherwise through the Air_Quality_Proxy.
15. THE Battle_Arena SHALL use coordinates only to fetch data for the current request.

### Requirement 27: Caching and provider terms

**User Story:** As a maintainer, I want caching and rate use to comply with the strictest provider terms, so that the app stays within each provider's licence.

#### Acceptance Criteria

1. Deferred (not in this sprint): cache time-to-live constant. Reason: provider data is not cached, and WAQI terms forbid caching or archiving.
2. THE Air_Quality_Proxy SHALL send `Cache-Control: no-store` on WAQI responses, and THE project SHALL NOT cache WAQI data persistently, in shared server memory, or at an edge or CDN layer, and SHALL NOT write any reading to local storage, session storage, files, or a database.
3. THE project SHALL require no caching of provider data and SHALL limit data holding to in-flight request de-duplication and keeping the currently displayed reading in component state. Caching of Open-Meteo data is optional, is permitted only WHERE its terms allow, and is not required in this sprint.
4. WHEN the user changes the Selected_Location or activates the retry action, THE Battle_Arena SHALL request a fresh reading.
5. THE Battle_Arena SHALL display the attribution text and licence text that each registered provider requires.
6. THE Battle_Arena SHALL NOT redistribute, sell, or archive provider data.
7. THE Air_Quality_Proxy SHALL keep its upstream request rate within the documented limit of each provider and SHALL return a rate_limited error to the client when the limit is reached.
8. THE project SHALL record the verified terms of each registered provider (attribution, caching, rate limits, commercial-use limits, and public-demo suitability) in project documentation before the provider is enabled, and SHALL send no notification or request for agreement to any provider in this sprint.

### Requirement 28: Non-functional requirements

**User Story:** As a user, I want a fast, accessible, private experience, so that I can use the app on any device.

#### Acceptance Criteria

1. WHEN the user starts a data request, THE Battle_Arena SHALL display a loading state within 100 milliseconds.
2. THE project SHALL define the provider request timeout as a named configurable constant with a default of 8 seconds.
3. THE Location_Search SHALL be fully operable by keyboard with focus visible on every control.
4. THE Battle_Arena SHALL announce loading, success, and error state changes through ARIA live regions.
5. THE Battle_Arena SHALL meet a contrast ratio of at least 4.5:1 for text and 3:1 for interface components in every Reading_Status.
6. THE Battle_Arena SHALL render without horizontal page scrolling at viewport widths from 320 pixels to 1920 pixels.
7. WHILE the Reduced_Motion_Preference is active, THE Battle_Arena SHALL disable looping animations in loading skeletons and status indicators.
8. THE Battle_Arena SHALL include no analytics, advertising, or third-party tracking script.
9. THE Battle_Arena SHALL send to providers only the search text, coordinates, and location identifier needed for the current request.

### Requirement 29: Creature forms and fixed starting form

**User Story:** As a user, I want Frank… to start as one of five distinct creature forms that matches the air quality of my location, so that the starting threat is visible at a glance and I can tell the forms apart.

#### Acceptance Criteria

1. THE Creature_Form_Config SHALL define exactly five Creature_Forms, numbered 1 (weakest) to 5 (strongest), each with a stable form id, a display name, a silhouette key, and a text description of its silhouette, in the single data module `src/data/creatureForms.js`.
2. THE Creature_Form_Config SHALL define the Start_Form_Mapping from each Aqi_Category of each AQI_Standard to a Start_Form_Index, with the US EPA AQI defaults of Good to 1, Moderate to 2, Unhealthy for Sensitive Groups to 3, Unhealthy to 4, Very Unhealthy to 5, and Hazardous to 5.
3. FOR ALL Aqi_Category values of one AQI_Standard, THE Start_Form_Mapping SHALL be non-decreasing as the Aqi_Category severity increases.
4. WHEN a reading with a valid Aqi_Category becomes the current reading, THE Battle_Arena SHALL set the Start_Form_Index of the creature from the Start_Form_Mapping for that Aqi_Category.
5. THE Battle_Arena SHALL obtain the Start_Form_Index and the Initial_Threat_Level from one Threat_Mapping lookup keyed by the AQI_Standard and Aqi_Category of the current reading, and SHALL use no other field of the reading to choose the Creature_Form.
6. WHEN the Data_Type of the current reading is modelled or demo, THE Battle_Arena SHALL display the label "Modelled" or "Demo Data" next to the creature form label, so that the starting form is never presented as a station measurement.
7. WHILE no Selected_Location exists, or the current reading has no usable Aqi_Category, THE Battle_Arena SHALL display the creature in the Dormant_State and SHALL display text stating that the creature is dormant until a location with an air-quality category is chosen.
8. WHEN a display name in the Creature_Form_Config is edited, THE Battle_Arena SHALL display the edited name in every label, announcement, and text alternative without any other code change, and the form ids SHALL remain unchanged.
9. THE Battle_Arena SHALL draw each Creature_Form with a silhouette that differs from the silhouette of every other Creature_Form, and SHALL display the form name and the form number as text, so that the identity of a form does not depend on colour alone.
10. THE Creature_Form_Config SHALL be marked in code as placeholder content for the form names and silhouette descriptions, and THE Battle_Arena SHALL label every form as "fictional" in the Creature_Text_Alternative.

### Requirement 30: Downward Transformation and Defeat

**User Story:** As a user, I want Frank… to weaken into smaller forms only when my deployed strategy crosses clear milestones, so that progress feels earned and the real data never moves the creature once the battle begins.

#### Acceptance Criteria

1. THE Creature_Form_Config SHALL define the Form_Transformation_Thresholds as named constants against the Improvement_Percentage, with the defaults 20, 40, 60, and 80, strictly increasing, and exactly one fewer in number than the number of Creature_Forms.
2. THE creature progression function SHALL compute the target form number as the greater of the minimum form number 1 and the Start_Form_Index minus the number of Form_Transformation_Thresholds that are less than or equal to the Improvement_Percentage rounded to one decimal place.
3. WHEN a Deploy result is computed, THE Battle_Arena SHALL set the current form number to the lesser of the current form number and the target form number.
4. FOR ALL sequences of Toggle, Intensity_Slider, Deploy, and Withdraw events that contain no Reset_Control activation and no change of the Selected_Location, THE creature form number SHALL be non-increasing.
5. THE creature form number SHALL be at least 1 in every state.
6. WHEN one Deploy result crosses more than one Form_Transformation_Threshold, THE Battle_Arena SHALL perform one Transformation from the current form directly to the target form and SHALL announce it once.
7. WHEN the Improvement_Percentage changes without crossing a Form_Transformation_Threshold, or a Withdraw lowers the Improvement_Percentage, THE Battle_Arena SHALL keep the Creature_Form unchanged.
8. WHEN the Simulated_Severity_Level of a Deploy result is Minimal, THE Battle_Arena SHALL put the creature in the Defeat state and SHALL display the victory message required by Requirement 6.7.
9. WHEN a Deploy whose result has the Simulated_Severity_Level Minimal is accepted, THE Battle_Arena SHALL enter the Battle_Over_State immediately, and WHILE the Battle_Over_State applies, THE Battle_Arena SHALL keep every Deploy_Control, every Withdraw_Control, every Toggle, and every Intensity_Slider non-editable, SHALL accept no further Deploy, SHALL display text stating that the fictional battle is over, and SHALL keep the Reset_Control operable until the Reset_Control is activated or the Selected_Location changes.
10. WHEN the user activates the Reset_Control or the Selected_Location changes, THE Battle_Arena SHALL return the creature to the Start_Form_Index of the current reading, and these two events SHALL be the only events that raise the form number.
11. WHEN the Start_Form_Index changes because a new reading replaced the current reading for the same Selected_Location (for example after a retry), THE Battle_Arena SHALL set the creature form to the target form for the current Improvement_Percentage computed from the new Start_Form_Index without playing a Transformation, SHALL keep the Deployed_Interventions, and SHALL announce the new starting form.
12. THE Form_Transformation_Thresholds SHALL each lie below the Improvement_Percentage at which the Simulated_Severity_Level becomes Minimal, so that Defeat is reached after the last Transformation.
13. THE Battle_Arena SHALL derive every Transformation and Defeat only from the Simulation_Result, and SHALL NOT read the Measured_Aqi, the Aqi_Category, or any Pollutant_Reading after the Start_Form_Index is set.

### Requirement 31: Explicit Deploy interaction

**User Story:** As a user, I want to choose an intervention, set its strength, and then press Deploy, so that I decide when the battle reacts and nothing happens while I am only tuning.

#### Acceptance Criteria

1. THE Intervention_Card SHALL contain a Deploy_Control with an accessible name that includes the Intervention name and the staged Intensity (for example "Deploy Traffic reduction and public transport adoption at 50 percent").
2. WHEN the user changes a Toggle or moves an Intensity_Slider, THE Battle_Arena SHALL change only the Staged_Selection and SHALL NOT change the Simulation_Result, the Results_Dashboard, the Contribution_Chart, the creature, the City_Scene, the Battle_Live_Region, or any battle animation or Intervention_Response_Effect.
3. WHEN the user activates the Deploy_Control of an Intervention that is selected, has a staged Intensity above 0, and is not in the Battle_Over_State, THE Battle_Arena SHALL store the Intervention as a Deployed_Intervention at the staged Intensity, recompute the Simulation_Result from the Deployed_Interventions, and play the Deploy sequence defined in Requirements 33 and 34.
4. WHEN the user activates the Deploy_Control of a Deployed_Intervention whose staged Intensity differs from its deployed Intensity, THE Battle_Arena SHALL replace the deployed Intensity with the staged Intensity and SHALL treat the outcome as a Deploy result.
5. WHEN a Deploy result lowers the Simulated_Burden_Score by 0.05 score points or fewer, or raises the Simulated_Burden_Score, THE Battle_Arena SHALL update the Deployed_Intervention and the Results_Dashboard, SHALL play no hurt, attack, Transformation, or Defeat animation, and SHALL keep the Creature_Form unchanged.
6. IF the user activates a Deploy_Control while the Intervention is not selected, the staged Intensity is 0, the staged Intensity equals the deployed Intensity, or the creature is in the Battle_Over_State, THEN THE Battle_Arena SHALL ignore the activation and leave every state unchanged.
7. WHILE a Deploy_Control is not applicable for any reason in criterion 6, THE Deploy_Control SHALL expose `aria-disabled="true"`, SHALL stay focusable, and SHALL reference visible reason text through `aria-describedby`.
8. WHEN the user activates the Withdraw_Control of a Deployed_Intervention, THE Battle_Arena SHALL remove the Deployed_Intervention, keep its Staged_Selection, recompute the Simulation_Result, remove its city element, play no hurt, attack, Transformation, Defeat, or Intervention_Response_Effect, and keep the Creature_Form unchanged.
9. THE Withdraw_Control SHALL have an accessible name that includes the Intervention name, SHALL expose `aria-disabled="true"` while the Intervention is not deployed or the creature is in the Battle_Over_State, and SHALL stay focusable.
10. WHEN the user activates the Reset_Control or the Selected_Location changes, THE Battle_Arena SHALL clear the Staged_Selection and the Deployed_Interventions, return the creature to its Start_Form_Index, remove every city element and Intervention_Response_Effect, clear the strategy explanation and mission, and announce the reset, and a Reset_Control activation SHALL issue no data request.
11. THE Deploy_Control and Withdraw_Control SHALL be operable by keyboard with the Enter key and the Space key, SHALL show a visible focus indicator, and SHALL keep keyboard focus on the same control after activation, except that after a Withdraw activation THE Battle_Arena SHALL move focus to the Deploy_Control of the same Intervention_Card.
12. WHILE the creature is in the Dormant_State, THE Deploy_Control SHALL remain operable, and a Deploy SHALL update the Simulation_Result and the City_Scene while the creature stays dormant and plays no creature animation.
13. THE Intervention_Card SHALL display a deployment status as text with an icon and a border style, with the values "Not deployed", "Deployed at N percent", and "Deployed at N percent, staged change not applied", where N is the deployed Intensity.
14. WHEN the user deploys several Interventions, THE Battle_Arena SHALL treat each Deploy as independent, in any order, and SHALL NOT merge the effects of two Interventions into one.
15. WHEN the user activates a Deploy_Control or a Withdraw_Control, THE Battle_Arena SHALL issue no data request and no AI request.
16. WHILE the Battle_Over_State applies, THE Battle_Arena SHALL expose `aria-disabled="true"` on every Deploy_Control, Withdraw_Control, Toggle, and Intensity_Slider, SHALL keep them focusable, SHALL ignore their activation and every value change, SHALL leave the Staged_Selection and the Deployed_Interventions unchanged, and SHALL keep the Battle_Over_State until the user activates the Reset_Control or the Selected_Location changes.

### Requirement 32: Results reflect the Deployed_Interventions

**User Story:** As a user, I want the results dashboard to always match what I have deployed, so that the numbers, the creature, and the city tell the same story.

#### Acceptance Criteria

1. THE Battle_Arena SHALL pass to the Simulation_Engine every Deployed_Intervention as an entry with `active` true and its deployed Intensity, and every other Intervention as an entry with `active` false and Intensity 0.
2. THE Battle_Arena SHALL derive the Results_Dashboard, the Contribution_Chart, the Frank_Visual_State, the Frank_Power_Level, the creature progression, and the City_Scene elements from that one Simulation_Result.
3. THE Battle_Arena SHALL compute no second "preview" or "staged" Simulated_Burden_Score.
4. WHILE the Staged_Selection differs from the Deployed_Interventions, THE Arsenal SHALL display the text "Staged changes are not applied until you press Deploy".
5. WHEN a Deploy, a Withdraw, or the Reset_Control changes the Simulation_Result, THE Results_Dashboard SHALL update its values within 100 milliseconds of the activation on a mid-range mobile device.
6. THE Results_Dashboard SHALL keep every label, unit, and disclaimer required by Requirements 8 and 13, SHALL describe values as "simulated burden", and SHALL display no AQI value.
7. WHEN the Strategy_Explainer or the Mission_Generator builds its input, THE Battle_Arena SHALL use the Simulation_Result and the Deployed_Interventions, so that a change of the Staged_Selection alone neither marks an explanation with the Earlier_Selections_Marker nor issues an AI request.

### Requirement 33: Creature animation states and state machine

**User Story:** As a developer, I want the creature animation logic to be a pure, testable state machine with timers kept outside it, so that behaviour is deterministic and the art can change without touching the logic.

#### Acceptance Criteria

1. THE Creature_State_Machine SHALL define the Creature_Animation_States dormant, idle, attack, hurt, transformation, and defeat.
2. THE Creature_State_Machine SHALL be a pure function of the current state and an event, SHALL import no React, DOM, randomness, clock, timer, network, provider, or simulation API, and SHALL read every duration, tier boundary, and interval from named constants in `src/visuals/constants.js`.
3. THE Creature_State_Machine SHALL accept the events rebase (a Start_Form_Index, an Improvement_Percentage, and a defeated flag), deployResolved (an Improvement_Percentage, a score decrease in score points, and a defeated flag), phaseEnded (a phase token), and attackTick.
4. THE module `src/visuals/constants.js` SHALL define the state transition duration (the existing 700 milliseconds, used for the Reset cross-fade and rebase), the Transformation duration between 400 and 1200 milliseconds, one hurt duration per Hurt_Tier, one attack duration, one defeat duration, one attack interval, and one reduced-motion duration of at most 100 milliseconds, all as named constants.
5. WHEN a deployResolved event arrives while the Creature_Animation_State is idle, THE Creature_State_Machine SHALL queue hurt followed by transformation when the target form is lower than the current form, hurt followed by defeat when the defeated flag is set, hurt alone when the Hurt_Tier is not none, and no phase otherwise.
6. WHEN a phaseEnded event carries the current phase token, THE Creature_State_Machine SHALL leave the current phase, commit the pending form when the phase was transformation, and enter the next queued phase or idle, and WHEN the phase token is not the current token, THE Creature_State_Machine SHALL return the state unchanged.
7. WHILE the Creature_Animation_State is defeat, THE Creature_State_Machine SHALL ignore deployResolved, phaseEnded, and attackTick events, and WHILE the Creature_Animation_State is dormant, THE Creature_State_Machine SHALL ignore deployResolved and attackTick events.
8. WHEN a deployResolved event arrives while the Creature_Animation_State is attack, hurt, or transformation, THE Creature_State_Machine SHALL commit any pending form, discard the queued phases, and process the event as if the state were idle.
9. THE Hurt_Tier SHALL be a non-decreasing function of the score decrease in score points, with none for a decrease of 0.05 score points or fewer, and the tier boundaries SHALL be named constants.
10. THE Creature_Animation_Hook SHALL own every timer for the creature, SHALL schedule a phaseEnded event after the duration of each entered phase, SHALL schedule attackTick events only at the periodic attack interval and only while the Creature_Animation_State is idle (the periodic attackTick is the only attack trigger, and a Deploy SHALL cause no attackTick), SHALL cancel every timer when the component unmounts, the Reset_Control is activated, or the Selected_Location changes, and SHALL ignore timers carrying an outdated phase token.
11. THE attack phase SHALL be purely theatrical, SHALL occur only periodically while the creature is idle and SHALL NOT be started by a Deploy, a Withdraw, or any other user action, SHALL change no number, no Simulation_Result, and no city value, and no text or announcement SHALL describe the attack as having any real effect.
12. WHILE the Reduced_Motion_Preference is active, THE Creature_Animation_Hook SHALL dispatch no attackTick event, and SHALL use the reduced-motion duration for hurt, transformation, and defeat so that the state still changes.
13. FOR ALL identical sequences of events, THE Creature_State_Machine SHALL produce identical state sequences.
14. THE Creature_State_Machine SHALL start hurt, transformation, or defeat only from a deployResolved event, and SHALL NOT start them from a Toggle, an Intensity_Slider, a Withdraw, a location change, or a reading change.

### Requirement 34: City atmosphere tiers and Intervention response effects

**User Story:** As a user, I want the city to feel more oppressive when the starting air quality is worse and to react visibly and differently to each action I deploy, so that cause and effect are clear without any flicker or overload.

#### Acceptance Criteria

1. THE Visual_State_Composer SHALL derive the City_Atmosphere_Tier as an integer from 0 to 4 from the Initial_Threat_Level through named threshold constants in `src/visuals/constants.js`, and the City_Atmosphere_Tier SHALL be non-decreasing as the Initial_Threat_Level increases.
2. THE City_Atmosphere_Tier SHALL depend on the Initial_Threat_Level only and SHALL stay the same during a battle, while the continuous City_Visual_State values (smog opacity, light level, sky tint, skyline contrast) SHALL keep following the Improvement_Percentage as specified in Requirement 7.2.
3. THE Visual_State_Composer SHALL derive the atmosphere particle count from the City_Atmosphere_Tier cap and the effective threat, so that the count is non-decreasing in the Initial_Threat_Level, non-increasing in the Improvement_Percentage, and never greater than the cap of its tier.
4. THE project SHALL define named constants for the creature smoke maximum, the atmosphere particle maximum, the response-effect particle maximum, and a single total maximum of simultaneously animated particle elements, and the sum of the three individual maximums SHALL NOT exceed the total maximum.
5. WHERE the City_Atmosphere_Tier is at or above the named lightning tier and the Reduced_Motion_Preference is not active, THE City_Scene SHALL display an occasional lightning glow, with at most one glow per named minimum interval of at least 4000 milliseconds, a glow duration of at least 300 milliseconds, and a peak overlay opacity at or below a named maximum.
6. THE City_Scene SHALL provide exactly one distinct Intervention_Response_Effect for each of the six Interventions, built from SVG and CSS, so that no two Interventions share one effect.
7. WHEN a Deploy of an Intervention is accepted and raises the Contribution of that Intervention, THE City_Scene SHALL play the Intervention_Response_Effect of that Intervention once, and the City_Scene SHALL play no Intervention_Response_Effect for a Toggle, an Intensity_Slider, a Withdraw, a Reset_Control activation, a location change, or a reading change.
8. THE Intervention_Response_Effect SHALL end by itself within a named duration of at most 1200 milliseconds, SHALL NOT loop, and SHALL be hidden from assistive technology.
9. WHILE the Reduced_Motion_Preference is active, THE City_Scene SHALL replace each Intervention_Response_Effect with a static highlight that lasts at most 100 milliseconds, and SHALL render no ambient particle motion.
10. WHEN an Intervention is a Deployed_Intervention with a Contribution greater than 0, THE City_Scene SHALL show the persistent environmental element of that Intervention as specified in Requirement 7.3, and WHEN the Intervention is withdrawn or reset, THE City_Scene SHALL remove only that element.

### Requirement 35: Creature renderer abstraction and prototype art

**User Story:** As a developer, I want the creature drawing hidden behind a replaceable renderer contract, so that the prototype SVG art can later be replaced by illustrated or raster assets without rewriting the animation or state logic.

#### Acceptance Criteria

1. THE Battle_Arena SHALL obtain the drawing of every Creature_Form and of the Dormant_State from the Creature_Renderer_Registry, keyed by form id and renderer kind, and no component outside the registry SHALL import a specific Creature_Renderer.
2. THE Creature_Renderer_Props SHALL contain the form id, the target form id (only during a Transformation), the Creature_Animation_State, the Hurt_Tier, the aura numbers (scale, glow, smoke count, smoke density, eye intensity, and idle amplitude), the transition duration in seconds, a reduced-motion flag, and the phase token, and every Creature_Renderer SHALL accept exactly this contract.
3. THE shared creature motion layer, not the Creature_Renderer, SHALL apply the idle, attack, hurt, transformation, and defeat motion, so that replacing a Creature_Renderer needs no change to the Creature_State_Machine, the Creature_Animation_Hook, or the arena reducer.
4. THE project SHALL ship SVG Creature_Renderers for the five Creature_Forms and the Dormant_State as a functional prototype, and the project SHALL record the prototype status of that art in code and in `docs/art-provenance.md`.
5. WHERE a raster Creature_Renderer is registered for a form id, THE Creature_Renderer_Registry SHALL return the raster renderer, and WHEN the raster assets fail to load within the named art load timeout, THE Creature_Renderer_Registry SHALL return the SVG renderer for that form id.
6. IF no Creature_Renderer exists for a form id, THEN THE Creature_Renderer_Registry SHALL return the Dormant_State SVG renderer and THE Battle_Arena SHALL still render the Creature_Text_Alternative.
7. THE project SHALL store raster Creature_Renderer assets as WebP with PNG fallback, in kebab-case file names under `src/assets/art/`, within the asset budget of the technology steering document, and SHALL record the prompt, tool, date, and licence of every asset in `docs/art-provenance.md`.
8. THE project SHALL use no WebGL, Canvas, or Three.js for the creature, the City_Scene, or any effect.
9. THE Creature_Renderer SHALL be decorative, SHALL expose `aria-hidden` to assistive technology, SHALL contain no text and no interactive element, and SHALL keep all meaning in the Creature_Text_Alternative.

### Requirement 36: Accessibility, reduced motion, and flash safety for the battle

**User Story:** As a user who relies on assistive technology or has motion sensitivity, I want every battle change announced in text and every motion reduced or removed on request, so that I can play safely and understand what happened.

#### Acceptance Criteria

1. THE Battle_Arena SHALL provide a Creature_Text_Alternative that states the form name, the form number out of five, the Frank_Power_Level labelled "Simulated", the creature state (dormant, idle, or defeated), and the word "fictional", and the Creature_Text_Alternative SHALL update when the form or state changes.
2. THE Battle_Arena SHALL display the latest Battle_Announcement as visible caption text, so that the battle outcome does not depend on the Battle_Live_Region alone.
3. WHEN a Deploy, a Withdraw, a hurt phase, a Transformation, a Defeat, a Reset, or a rebase occurs, THE Battle_Live_Region SHALL announce one Battle_Announcement through a polite ARIA live region, and THE Battle_Live_Region SHALL NOT use an assertive live region.
4. THE Battle_Announcement SHALL contain the word "simulated" or "fictional", SHALL name the Intervention or the Creature_Form by its display name, and SHALL contain no AQI value and no claim that real air quality changed.
5. WHEN a Deploy produces a hurt phase followed by a Transformation or Defeat, THE Battle_Live_Region SHALL announce one combined message for that Deploy instead of one message per phase.
6. THE Battle_Live_Region SHALL announce no attack phase.
7. WHILE the Reduced_Motion_Preference is active, THE Battle_Arena SHALL render no looping creature motion, no attack phase, no lightning glow, no particle motion, and no Intervention_Response_Effect motion, SHALL still change the Creature_Form and the Creature_Animation_State, and SHALL replace animated transitions with fades of at most 100 milliseconds.
8. WHEN the Reduced_Motion_Preference changes during a session, THE Battle_Arena SHALL apply the new preference without a page reload.
9. THE Battle_Arena SHALL produce no more than three flashes in any one second, SHALL use no full-screen red flash, and SHALL limit the hurt effect to one non-repeating pulse with a ramp of at least 300 milliseconds.
10. THE Battle_Arena SHALL present the creature labels, deployment status text, and caption with a contrast ratio of at least 4.5:1, and SHALL present the creature stage boundary and form pips with a contrast ratio of at least 3:1.
11. THE Battle_Arena SHALL distinguish the Deployed state, the Staged state, and the Not-deployed state by text, icon, and border style in addition to colour.
12. THE Battle_Arena SHALL show the simulated and fictional labelling of Requirement 13 next to the creature and the Frank_Power_Level in every Creature_Animation_State.

### Requirement 37: Real data starts the creature and the simulation fiction runs the battle

**User Story:** As a user, I want it to stay clear that real air quality only sets the starting creature and that everything after that is a fictional game, so that I am never misled about real air quality.

#### Acceptance Criteria

1. THE Battle_Arena SHALL use the real, modelled, or demo reading only to set the Start_Form_Index, the Initial_Threat_Level, and the City_Atmosphere_Tier, and SHALL use only the Simulation_Result for every later change of the creature.
2. THE Battle_Arena SHALL NOT present a Transformation, a hurt phase, a Defeat, or a change of the Frank_Power_Level as a change of the Measured_Aqi, the modelled AQI value, or any Pollutant_Reading.
3. THE Battle_Arena SHALL label every Battle_Announcement, caption, form label, Frank_Power_Level, and response effect text as "Simulated", "fictional", or "illustrative".
4. THE Battle_Arena SHALL contain no battle copy that includes the phrases "improved AQI", "AQI reduced", "air quality improved", or "cleaner air" as a claim, and SHALL contain no AQI value in the Results_Dashboard or in any Battle_Announcement.
5. THE Battle_Arena SHALL keep the victory message of Requirement 6.7, the Illustrative_Disclaimer of Requirement 8.5, and the labelling of Requirement 13 unchanged in every Creature_Animation_State.
6. THE Battle_Arena SHALL keep the Data_Type label, the provenance fields, the Demo_Banner, the Modelled_Disclaimer, and the Demo_Disclaimer in the Air_Quality_Panel visible and unchanged by any Deploy, Withdraw, Transformation, or Defeat.
7. THE AI facts builder, the Conditions_Explainer, the Strategy_Explainer, and the Mission_Generator SHALL receive no Creature_Form, Transformation, Hurt_Tier, or Creature_Animation_State field in this redesign. (Deferred: any later addition of creature facts to the AI input must take the values from the pure creature progression result, must be added to the validated facts set, and must be checked by the AI output validator like every other fact.)

### Requirement 38: Architecture and tests for the redesign

**User Story:** As a developer, I want the new creature, deploy, and atmosphere logic split into small pure modules with clear dependency rules and tests, so that the redesign stays testable and keeps the existing architecture.

#### Acceptance Criteria

1. THE project SHALL place the Creature_Form_Config in `src/data/creatureForms.js`, the pure creature progression and the Creature_State_Machine in `src/visuals/`, the Creature_Animation_Hook and the arena state hook in `src/hooks/`, and the Creature_Renderers, the Creature_Renderer_Registry, the response effects, and the battle announcement builder in `src/features/arena/`.
2. THE modules in `src/visuals/` SHALL import only files in `src/visuals/`, SHALL receive the Creature_Form_Config values (thresholds and minimum form number) as arguments, and SHALL import no `src/data/`, `src/providers/`, `src/simulation/`, or React module.
3. THE project SHALL provide unit tests for the creature progression (target form at every threshold boundary and neighbour, the minimum form number 1, the multi-threshold jump, and the ratchet), for the Creature_Form_Config (five forms, unique ids and silhouettes, the non-decreasing Start_Form_Mapping, the same Aqi_Category keys as the Threat_Mapping, and the threshold invariants of Requirement 30.1 and 30.12), for the Creature_State_Machine (every phase and event pair, token invalidation, interruption, dormant and defeat terminal rules, and determinism), for the Hurt_Tier, for the City_Atmosphere_Tier and particle caps, for the arena reducer (select, deploy, redeploy, withdraw, reset, and the staged no-op), and for the Battle_Announcement builder (the word "simulated" or "fictional" present, no AQI value, and no banned phrase).
4. THE project SHALL provide React Testing Library tests that verify that a Toggle change or a slider change triggers no Results_Dashboard change and no battle animation, that Deploy and Withdraw are operable by keyboard with the specified accessible names and `aria-disabled` states, that Reset returns the creature to its Start_Form_Index, and that a location change clears the Deployed_Interventions.
5. THE project SHALL extend the import-boundary test to cover the new `src/visuals/` modules and `src/data/creatureForms.js`, and SHALL keep the existing rules unchanged.
6. THE project SHALL keep the existing Simulation_Engine tests unchanged and passing.
7. THE project SHALL add no property-testing library, SHALL use table-driven examples and deterministic sweeps, and SHALL use no live network in these tests.

### Requirement 39: Creature emergence

**User Story:** As a user, I want Frank… to rise out of a fog bank when the creature first appears, so that the arena feels alive from the first moment.

#### Acceptance Criteria

1. WHEN a steady creature layer for a Creature_Form mounts while the Creature_Animation_State is idle and the Reduced_Motion_Preference is not active, THE Creature_View SHALL play the Emergence for EMERGENCE_MS, a named constant with a default of 1200 milliseconds and a value between 1000 and 1400 milliseconds.
2. THE Creature_View SHALL mount a new steady creature layer when the creature changes from the Dormant_State to a Creature_Form (including the first reading after the page loads), when the Scene_Epoch changes (a Reset_Control activation or a change of the Selected_Location), and when a new reading replaces the current reading for the same Selected_Location and changes the form id.
3. WHILE the Emergence plays, THE Creature_View SHALL raise the creature layer from below the ground line to its resting position while the layer opacity rises from 0 to 1 and a fog group at the ground line covers the lower part of the creature, and SHALL remove the fog group by the end of EMERGENCE_MS.
4. WHILE the Emergence plays, THE Creature_View SHALL keep the face part of the creature hidden until at least 70 percent of EMERGENCE_MS has elapsed and SHALL show the face part by the end of EMERGENCE_MS (the eyes open last).
5. THE Creature_View SHALL derive the Emergence only from the mounting of the steady creature layer, SHALL add no Creature_Animation_State, SHALL dispatch no event into the Creature_State_Machine, and SHALL start no timer.
6. WHEN the Creature_Animation_State leaves idle while the Emergence plays (for example hurt after an accepted Deploy), THE Creature_View SHALL end the Emergence at once, SHALL show the creature in the normal state for the new Creature_Animation_State, SHALL queue no further Emergence, and SHALL leave the start time and the duration of the hurt, transformation, and defeat phases unchanged.
7. THE Creature_View SHALL NOT play the Emergence again when a Transformation completes, when a steady layer keeps the same layer key, or when the Reduced_Motion_Preference changes during a session.
8. WHILE the Reduced_Motion_Preference is active, THE Creature_View SHALL show the creature layer immediately with a fade of at most REDUCED_MOTION_TRANSITION_MS and SHALL render no fog group and no Emergence motion.
9. THE Creature_View SHALL keep the Creature_Text_Alternative, the form label, and the "Simulated" power label available from the moment the layer mounts, independent of the Emergence progress.
10. THE Emergence fog group SHALL contain at most 3 elements, SHALL be decorative, SHALL expose `aria-hidden` to assistive technology, SHALL ignore pointer events, and SHALL contain no text.

### Requirement 40: Creature roaming

**User Story:** As a user, I want Frank… to drift slowly around the stage while idle, so that the creature looks alive without ever covering the labels or the controls.

#### Acceptance Criteria

1. WHILE the Creature_Animation_State is idle, the Emergence has ended, no Intervention_Response_Effect is running, a Creature_Form is shown, the Reduced_Motion_Preference is not active, and the Stage is at least ROAM_MIN_STAGE_WIDTH_PX wide, THE Roam_Layer SHALL apply Roaming as a looping Roam_Pose with a loop period between 18000 and 30000 milliseconds, a horizontal amplitude of at most 18 percent of the Stage width, and a vertical amplitude of at most 3 percent of the Stage height, with the limits defined as the named constants ROAM_PERIOD_MIN_MS, ROAM_PERIOD_MAX_MS, ROAM_X_FRACTION_MAX, and ROAM_Y_FRACTION_MAX.
2. THE Roam_Layer SHALL add the Roaming to the existing float and breathing idle motion of the shared creature motion layer without changing the idle motion values.
3. THE Roam_Pose SHALL be a pure function of the roam configuration and the loop phase, SHALL use no randomness and no clock, and SHALL return the centre pose for loop phase 0 and for loop phase 1.
4. THE Creature_Motion_Profiles module SHALL define one roam configuration (loop period, horizontal fraction, vertical fraction) per Creature_Form id, and THE Roam_Layer SHALL read the configuration by form id with no conditional on a form name.
5. THE Roam_Clamp SHALL limit the Roam_Pose so that, for every loop phase and every Stage at least ROAM_MIN_STAGE_WIDTH_PX wide, the core of the Art_Box (the central ROAM_CORE_FRACTION of its width) stays inside the Stage with a margin of ROAM_STAGE_MARGIN_PX, stays right of the label stack reserve of ROAM_LABEL_RESERVE_PX measured from the left edge of the Stage, and leaves room for the idle glide of at most the idle margin fraction of the Stage width.
6. THE Roam_Clamp SHALL limit the vertical offset so that the ground line of the Art_Box stays inside the Stage, and the vertical amplitude fraction SHALL NOT exceed the fraction of the Art_Box between the ground line and the bottom edge.
7. THE Roam_Layer SHALL flip the creature facing with a horizontal scale change that lasts ROAM_TURN_MS (a named constant, default 400 milliseconds) at the fixed loop phases listed in ROAM_TURN_PHASES, and SHALL use no randomness to choose the turn time.
8. WHEN the Creature_Animation_State changes to hurt, transformation, or defeat, or WHEN an Intervention_Response_Effect starts, THE Roam_Layer SHALL move smoothly to the centre pose within ROAM_RECENTRE_MS (a named constant, default 400 milliseconds), SHALL hold the centre pose and the forward facing while that condition applies, and SHALL resume Roaming from the centre pose when the Creature_Animation_State is idle again and no Intervention_Response_Effect runs.
9. WHILE the Creature_Animation_State is attack, THE Roam_Layer SHALL hold the current Roam_Pose and the current loop phase without moving to the centre pose, and SHALL resume the loop from the held phase when the Creature_Animation_State is idle again.
10. THE Roam_Layer SHALL wrap every creature layer of the Creature_View, so that the leaving layer and the entering layer of a Transformation share one Roam_Pose and stay aligned.
11. WHILE the Reduced_Motion_Preference is active, THE Roam_Layer SHALL apply no Roaming and SHALL keep the creature at the centre pose.
12. WHILE the victory message is displayed, THE Roam_Layer SHALL keep the creature at the centre pose, so that the creature never overlaps the victory message, the Battle_Hud, the creature labels, or any control.
13. THE Roam_Layer SHALL start no timer, SHALL dispatch no event into the Creature_State_Machine, and SHALL change neither the attack interval nor the attack phase.

### Requirement 41: City fog capture

**User Story:** As a user, I want the city to disappear into layered, drifting fog when the starting air is bad and to clear as my strategy improves, so that the scene shows the stakes of the fiction at a glance.

#### Acceptance Criteria

1. THE City_Scene SHALL replace the two flat haze rectangles with between 2 and FOG_BANK_COUNT_MAX (a named constant with a default of 4) Fog_Banks, each drawn as an SVG shape with a soft gradient fill and with no animated blur filter.
2. THE City_Scene SHALL compute the opacity and the vertical coverage of each Fog_Bank as a pure function of the composed smog opacity and the City_Atmosphere_Tier only, so that the opacity of every Fog_Bank is non-decreasing in the smog opacity, the number of visible Fog_Banks is non-decreasing in the City_Atmosphere_Tier, and no Fog_Bank opacity exceeds 1.
3. WHEN the Improvement_Percentage rises and the composed smog opacity falls, THE City_Scene SHALL lower the opacity and the coverage of the Fog_Banks, so that a high Initial_Threat_Level shows heavy fog and a strong improvement shows thin fog.
4. THE City_Scene SHALL NOT read the Measured_Aqi, the Modelled_Aqi, the Aqi_Category, any Pollutant_Reading, or any provider value to draw the Fog_Banks.
5. WHILE the Reduced_Motion_Preference is not active, THE City_Scene SHALL drift the Fog_Banks horizontally with parallax, with at least 2 different drift directions, at least 3 different loop periods, drift distances of at most FOG_DRIFT_PX_MAX, and loop periods of at least FOG_PERIOD_MIN_S seconds, all as named constants.
6. WHILE the Reduced_Motion_Preference is active, THE City_Scene SHALL render the Fog_Banks without drift, with the same opacity and coverage values, and with fades of at most REDUCED_MOTION_TRANSITION_MS.
7. THE City_Scene SHALL count the Fog_Banks as layers, SHALL NOT count them against TOTAL_PARTICLE_MAX, and SHALL keep the number of simultaneously mounted Living_Scene layers (the Fog_Banks, the Fog_Bank pulse veil, the Emergence fog group, and the Victory_Glow) at or below LIVING_SCENE_LAYER_MAX, a named constant with a default of 8.
8. THE City_Scene SHALL draw the Fog_Banks above the skyline and the persistent intervention elements and below the creature, SHALL hide the Fog_Banks from assistive technology, and SHALL ignore pointer events on the Fog_Banks.
9. THE City_Scene SHALL keep the continuous City_Visual_State values of Requirement 7.2 and the City_Atmosphere_Tier of Requirement 34.2 unchanged.

### Requirement 42: Deploy reaction in the scene

**User Story:** As a user, I want the scene to recoil with a puff of dark smoke and a pulse of fog when my Deploy hits Frank…, so that each accepted Deploy feels like an impact.

#### Acceptance Criteria

1. WHEN the Creature_Animation_State enters hurt with a Hurt_Tier other than none after an accepted Deploy, THE Creature_View SHALL play one Scene_Smoke_Puff at the creature anchor with at most DEPLOY_PUFF_ELEMENT_COUNT elements (a named constant with a default of 3), a duration of at most DEPLOY_PUFF_MS (a named constant with a default of 600 milliseconds), and an opacity ramp of at least 300 milliseconds.
2. WHEN the Creature_Animation_State enters hurt with a Hurt_Tier other than none after an accepted Deploy, THE City_Scene SHALL pulse the Fog_Banks once by raising their opacity by at most DEPLOY_FOG_PULSE_DELTA (a named constant with a default of 0.12) and returning to the composed value within DEPLOY_FOG_PULSE_MS (a named constant with a default of 700 milliseconds).
3. THE Living_Scene SHALL start the Scene_Smoke_Puff and the Fog_Bank pulse at the entry of the hurt state, which the existing impact delay of Requirement 33 and the Battle sequence already sets, and SHALL add no phase, no event, no delay, and no timer other than the existing timers owned by the Creature_Animation_Hook.
4. THE Battle_Arena SHALL play the Deploy_Reaction only for a hurt state that follows an accepted Deploy, and SHALL play no Deploy_Reaction for a Toggle, an Intensity_Slider, a Withdraw, a Reset_Control activation, a location change, a reading change, an ignored Deploy, or a Deploy whose Hurt_Tier is none.
5. WHEN a new hurt state is entered while a Deploy_Reaction plays, THE Creature_View SHALL replace the running Scene_Smoke_Puff, so that at most one Scene_Smoke_Puff exists at a time.
6. WHEN the Creature_Animation_State changes to transformation or defeat, THE Creature_View SHALL remove a running Scene_Smoke_Puff without waiting for DEPLOY_PUFF_MS.
7. THE Deploy_Reaction SHALL cause no attackTick, no attack phase, and no counter-attack, and SHALL change no number, no Simulation_Result, and no announcement.
8. WHILE the Reduced_Motion_Preference is active, THE Living_Scene SHALL render no Scene_Smoke_Puff and no Fog_Bank pulse, and the existing static hurt state SHALL remain the only reaction.

### Requirement 43: Transformation smoke burst

**User Story:** As a user, I want a Transformation to hide behind a burst of dark smoke, so that the form swap looks like a transformation and not like a cut.

#### Acceptance Criteria

1. WHEN the Creature_Animation_State enters transformation and the Reduced_Motion_Preference is not active, THE Creature_View SHALL play one Transformation_Burst at the creature anchor inside PHASE_DURATIONS_MS.transformation, consisting of one smoke ring and at most BURST_PUFF_COUNT dark puffs (a named constant with a default of 5).
2. THE Transformation_Burst SHALL use dark smoke colours only, SHALL use no bright or white element, SHALL stay at or below BURST_MAX_OPACITY (a named constant with a default of 0.85), and SHALL cause no brightness flash.
3. THE Transformation_Burst SHALL reach an opacity of at least BURST_COVER_OPACITY_MIN (a named constant with a default of 0.6) no later than the TRANSFORM_LEAVE_FRACTION point of the transformation duration, so that the burst covers the form swap.
4. WHILE the leaving layer of a Transformation plays, THE Creature_View SHALL dissolve the leaving form into the smoke before the TRANSFORM_LEAVE_FRACTION point, and WHEN the TRANSFORM_LEAVE_FRACTION point is reached, THE Creature_View SHALL emerge the entering form out of the smoke and SHALL show the entering form at full opacity by the end of the transformation duration.
5. THE Creature_View SHALL draw the Transformation_Burst inside the Roam_Layer, so that the burst, the leaving layer, and the entering layer share one position.
6. WHEN a multi-threshold jump causes one Transformation (Requirement 30.6), THE Creature_View SHALL play exactly one Transformation_Burst.
7. THE Transformation_Burst SHALL end by itself at the end of the transformation duration, SHALL NOT loop, and WHEN a deployResolved event interrupts the transformation (Requirement 33.8), THE Creature_View SHALL remove the Transformation_Burst at once.
8. THE Transformation_Burst SHALL NOT change the transformation duration, the TRANSFORM_LEAVE_FRACTION value, the worst-case sequence length, or BATTLE_SEQUENCE_MAX_MS.
9. WHILE the Reduced_Motion_Preference is active, THE Creature_View SHALL render no Transformation_Burst and no static puff, and SHALL change the form with a fade of at most REDUCED_MOTION_TRANSITION_MS (Requirement 36.7).
10. THE Transformation_Burst elements (the ring and the puffs) SHALL count against CREATURE_SMOKE_MAX and SHALL NOT raise the total number of simultaneously animated particle elements above TOTAL_PARTICLE_MAX.

### Requirement 44: Victory clearing

**User Story:** As a user, I want the scene to show the creature retreating into smoke and the fog and gloom lifting when I win, so that the victory feels earned and calm.

#### Acceptance Criteria

1. WHEN the Creature_Animation_State is defeat and the Reduced_Motion_Preference is not active, THE Creature_View SHALL play the existing defeat animation for PHASE_DURATIONS_MS.defeat and SHALL then retreat the creature, by sinking by at most RETREAT_SINK_FRACTION of the Art_Box height, shrinking to RETREAT_SCALE_END, and fading into a shrinking Scene_Smoke_Puff of at most RETREAT_PUFF_COUNT elements, over RETREAT_MS (a named constant with a default of 1200 milliseconds).
2. THE Creature_View SHALL keep the rest-pose data attributes and the creature test ids of Requirements 35 and 36 present for the whole time the Creature_Animation_State is defeat, including after the retreat ends, so that the Creature_Text_Alternative and the defeated state stay unchanged.
3. WHEN the Creature_Animation_State enters defeat and the Reduced_Motion_Preference is not active, THE City_Scene SHALL slide the Fog_Banks away in their drift direction over FOG_CLEAR_MS (a named constant with a default of 1500 milliseconds) while their opacity falls to the cleared value, and SHALL keep the Fog_Banks cleared until the Reset_Control is activated or the Selected_Location changes.
4. THE City_Scene SHALL raise the city lights through the existing composed lightLevel value, and SHALL NOT add a separate lighting value for the Victory_Clearing.
5. WHEN the Creature_Animation_State enters defeat and the Reduced_Motion_Preference is not active, THE City_Scene SHALL raise the Victory_Glow gradually, as a warm amber and gold gradient from the bottom of the Stage upward, with a ramp of at least 1500 milliseconds (VICTORY_GLOW_RAMP_MS, default 2000 milliseconds), a peak opacity of at most 0.2 (VICTORY_GLOW_PEAK_OPACITY, default 0.18), no flash, and no loop.
6. THE Battle_Arena SHALL keep the victory message, the Battle_Over_State lock that starts when the defeating Deploy is accepted, and the Reset_Control behaviour of Requirements 6.7, 30.8, and 30.9 unchanged by the Victory_Clearing.
7. WHILE the Reduced_Motion_Preference is active and the Creature_Animation_State is defeat, THE Living_Scene SHALL show a static end state consisting of the creature in its dimmed rest pose at RETREAT_REDUCED_OPACITY, cleared Fog_Banks, and a steady warm tint of at most 0.2 opacity, with fades of at most REDUCED_MOTION_TRANSITION_MS.
8. WHEN the Reset_Control is activated or the Selected_Location changes, THE Living_Scene SHALL remove the Victory_Glow within STATE_TRANSITION_MS, SHALL restore the Fog_Banks to the composed values of the new initial state, and SHALL play the Emergence of Requirement 39.
9. THE retreat smoke puff, the Fog_Bank slide, and the Victory_Glow SHALL be decorative, SHALL expose `aria-hidden` to assistive technology, SHALL ignore pointer events, and SHALL contain no text.

### Requirement 45: Living scene safety and accessibility

**User Story:** As a user who relies on assistive technology or has motion sensitivity, I want the new scene effects to be silent, decorative, flash-safe, and switchable by my motion preference, so that the richer scene never harms my experience or hides a control.

#### Acceptance Criteria

1. THE Living_Scene SHALL render every new visual element as decorative, SHALL expose `aria-hidden` to assistive technology on each, SHALL ignore pointer events on each, SHALL give each no text and no focusable or interactive element, and SHALL NOT change the keyboard focus order or move keyboard focus.
2. THE Living_Scene SHALL add no live region, no `role="status"`, and no `aria-live` attribute, and SHALL leave the Battle_Live_Region, the caption, and the Battle_Announcement of Requirement 36 unchanged.
3. WHILE the Reduced_Motion_Preference is active, THE Living_Scene SHALL render no Emergence motion, no Roaming, no Fog_Bank drift, no Deploy_Reaction, no Transformation_Burst, no retreat motion, and no Victory_Glow ramp, SHALL still change the Creature_Form, the Creature_Animation_State, and the static end states of Requirements 41.6 and 44.7, and SHALL use fades of at most REDUCED_MOTION_TRANSITION_MS.
4. WHEN the Reduced_Motion_Preference changes during a session, THE Living_Scene SHALL apply the new preference without a page reload (Requirement 36.8).
5. THE Living_Scene SHALL use dark smoke only for the Scene_Smoke_Puff, the Transformation_Burst, and the retreat puff, SHALL use no full-screen red flash, SHALL give every glow (the Victory_Glow and the Emergence fog highlight) an opacity ramp of at least 300 milliseconds, and SHALL give the Victory_Glow an opacity ramp of at least 1500 milliseconds and a peak opacity of at most 0.2.
6. FOR ALL Deploy sequences with the worst-case timing of Requirement 36.9 (the minimum gap between response effects, the minimum dispatch gap, and the lightning spacing), THE Battle_Arena SHALL keep the number of flash-capable onsets (the hurt pulse together with the Scene_Smoke_Puff and the Fog_Bank pulse as one onset, each Intervention_Response_Effect, each lightning glow, and each Transformation_Burst) at or below three in any window of one second.
7. THE Living_Scene SHALL keep the number of creature smoke elements (aura smoke, Scene_Smoke_Puff, Transformation_Burst, and retreat puff together) at or below CREATURE_SMOKE_MAX and SHALL keep the sum of the creature smoke, atmosphere, and response-effect elements at or below TOTAL_PARTICLE_MAX, as required by Requirement 34.4.
8. THE Living_Scene SHALL use no randomness and no clock reads in any render or pure function, so that the same inputs always give the same output.
9. THE Living_Scene SHALL derive its visuals only from the Creature_Animation_State, the Hurt_Tier, the phase token, the Scene_Epoch, the defeated flag, the composed smog opacity, light level, and City_Atmosphere_Tier, the running Intervention_Response_Effect, and the Reduced_Motion_Preference, and SHALL read no Measured_Aqi, Modelled_Aqi, Aqi_Category, Pollutant_Reading, provider, or AI value.
10. THE Living_Scene SHALL leave unchanged the Simulation_Engine and its math, the provider architecture, the impact delay of 450 milliseconds, the hurt, transformation, and defeat durations, BATTLE_SEQUENCE_MAX_MS, the Deploy rules of Requirement 31, the semantics of the Creature_State_Machine, the Battle_Over_State lock, the data separation of Requirement 37, the Creature_Renderer_Registry, the Battle_Hud, and the ability tray, and SHALL make no AI request.
11. THE project SHALL verify the Living_Scene on desktop Stage sizes of 1440 by 900, 1280 by 800, and 1024 by 768 pixels, SHALL define Roaming as off below ROAM_MIN_STAGE_WIDTH_PX, and SHALL add no mobile-specific implementation or mobile test for the Living_Scene.
12. THE project SHALL use no prerecorded video or WebM asset, no WebGL, no Canvas, and no Three.js for the Living_Scene, and SHALL draw every Living_Scene element with SVG, Framer Motion, and CSS.
13. THE project SHALL provide Vitest and React Testing Library tests for the pure Living_Scene functions (the Roam_Pose, the Roam_Clamp, the Fog_Bank states, and the smoke budget clamp), for each effect with fake timers where a duration applies, for the reduced-motion behaviour of each effect, for the decorative rules of criterion 1 and the live-region rule of criterion 2, and for the import boundary of the new modules, and SHALL use no live network and no property-testing library.

## Arena Redesign: Supersession and Traceability

This section is the source of truth for what the Arena redesign changed. Requirement numbers 1 to 28 are not renumbered. Every changed or superseded criterion keeps its number and carries a marker in its text.

| Existing requirement | Status | Replaced or extended by |
|---|---|---|
| 1.8 | Changed (neutral state is the Dormant_State) | 29.7 |
| 2.2 | Changed (Deploy_Control, Withdraw_Control, deployment status added) | 31.1, 31.9, 31.13 |
| 3.1 to 3.8 | Unchanged in behaviour, now apply to the Staged_Selection only; criterion 3.9 added | 31.2 |
| 4.1 to 4.16 | Unchanged; criterion 4.17 added | 32.1 |
| 5.1 | Superseded | 32.5 |
| 5.2 | Superseded (a Deploy_Control now exists) | 31.1 to 31.3 |
| 5.3 | Superseded (no continuous update while dragging) | 31.2 |
| 5.4 | Changed (trigger is Deploy, Withdraw, or Reset) | 36.3 |
| 6.2, 6.3 | Changed ("threat expression" removed from the lists) | 29, 30, 33 |
| 6.5 | Changed (changes only after Deploy, Withdraw, Reset, or a new reading) | 31.2 |
| 6.6 | Superseded (expression change replaced by Transformation) | 30.2, 30.3, 30.6 |
| 6.7 | Changed (Defeat state replaces "visibly weakened") | 30.8 |
| 6.10 | Changed (calm means form 1 at atmosphere tier 0) | 29.2, 34.1 |
| 7.3, 7.4, 7.7 | Unchanged; criterion 7.8 added (elements follow Deployed_Interventions) | 34.10 |
| 8.3 | Changed (empty-state copy) | 32.6 |
| 8.1, 8.2, 8.4 to 8.9, 9.x | Unchanged; "active" means Deployed_Intervention | 32.1, 32.2 |
| 10.2, 10.15, 10.20, 10.21, 11.1, 11.3, 11.4 | Unchanged text; "active" and "selections" mean Deployed_Interventions | 32.7 |
| 12.1, 12.2, 12.4 | Changed (Deployed_Interventions cleared, creature returns to start form) | 31.10, 30.10 |
| 12.3, 12.5, 12.6, 12.7 | Unchanged | 31.10 |
| 14.4 | Changed (Deploy_Control and Withdraw_Control added) | 31.11 |
| 15.7 | Changed (single total particle cap) | 34.4 |
| 16.9 | Changed (expression tests removed) | 38.3 |
| 20.12 | Changed (reset includes Deployed_Interventions and creature) | 31.10 |
| 23.2, 23.3, 23.7 | Changed (Initial_Threat includes the Start_Form_Index; expression removed; Dormant_State) | 29.5, 29.7 |
| 23.5 | Unchanged (composer inputs); the form is computed by the progression function | 30.2 |
| Glossary: Frank, Intervention_Card, Toggle, Threat_Mapping, Frank_Visual_State, City_Visual_State, Frank_Power_Level, Reset_Control, Simulation_Result, Earlier_Selections_Marker | Changed | Glossary |
| New | Requirements 29 to 38 | Not applicable |
| New (Living Scene upgrade) | Requirements 39 to 45 | Not applicable |

Existing tests and code that the redesign affects are listed in the design document, section "Arena redesign: impact and migration".

## Living Scene Upgrade: Refinement and Traceability

Requirements 39 to 45 add a decorative presentation layer on top of Requirements 29 to 38. The text of every existing criterion is unchanged. The table lists which existing requirements the new requirements refine or must keep intact. A "Refines" entry means the new criterion adds detail inside the existing rule. A "Keeps" entry means the new criterion must not change the existing rule.

| Existing requirement | Relation | New requirements |
|---|---|---|
| 29.1, 29.9 (creature forms and silhouettes), 35.1 to 35.3, 35.9 (renderer abstraction and shared motion layer) | Refines: the Creature_View adds Emergence, Roaming, the burst, and the retreat around the unchanged renderers, outside any Creature_Renderer | 39, 40, 43, 44 |
| 30.6 (one Transformation for a multi-threshold jump) | Refines: one Transformation_Burst per Transformation, inside the unchanged transformation duration | 43.6, 43.8 |
| 30.8, 30.9 (Defeat, Battle_Over_State lock) | Keeps: the lock and the victory message stay immediate and unchanged | 44.6 |
| 33.1 to 33.14 (Creature_State_Machine, hook-owned timers, attack rules) | Keeps: no new state, event, or timer, and no attack caused by a Deploy | 39.5, 40.13, 42.3, 42.7, 45.10 |
| 34.4 (particle budgets) | Refines: transient smoke counts against CREATURE_SMOKE_MAX, Fog_Banks are layers with their own budget | 41.7, 43.10, 45.7 |
| 34.5 (lightning) | Keeps: lightning rules and its suppression during battle activity | 45.6 |
| 34.9 (reduced-motion highlight, no ambient particle motion) | Refines: the same rule extended to the Living_Scene | 45.3 |
| 36.7, 36.8 (reduced motion, preference change) | Refines: per-effect reduced-motion behaviour | 39.8, 40.11, 41.6, 42.8, 43.9, 44.7, 45.3, 45.4 |
| 36.9 (flash safety, three flashes per second) | Refines: the combined worst case includes the new effects | 45.5, 45.6 |
| 7.2, 34.2 (continuous city values, stable atmosphere tier) | Keeps: the Fog_Banks follow the composed values and add no value | 41.2, 41.9, 44.4 |
| 37.1 to 37.7 (real data starts the creature only, no AI creature facts) | Keeps: the Living_Scene reads no AQI, pollutant, provider, or AI value | 41.4, 45.9, 45.10 |
| 35.8 (no WebGL, Canvas, Three.js) | Extended: also no prerecorded video | 45.12 |

Conflicts: the Living Scene upgrade needs no change to the wording of any existing criterion. Two interpretation notes are recorded in the design document ("Living Scene (cinematic creature and city)", section "Interpretation notes"): the animated Fog_Banks are defined as layers and not as particles for Requirement 34.4, and the retreat after the Defeat animation continues after the rest pose that the Battle sequence beat 5b describes at the end of the defeat phase.

## Out of Scope for This Sprint

The following items are deferred, not deleted. Each stays documented for later work.

- Computed AQI and the Computed_Disclaimer.
- Additional AQI standards (India CPCB National AQI, European AQI). US EPA AQI is the only displayed standard.
- CPCB / data.gov.in provider.
- OpenAQ provider, unless explicitly approved later.
- Persistent, shared, or edge caching of provider data.
- fast-check and other property-testing infrastructure.
- WebGL, Canvas, and Three.js.
- Prerecorded video and WebM backgrounds or creature clips (Living Scene upgrade). The final submission video is a screen recording of the running app.
- Mobile-specific implementation and mobile testing of the Living Scene upgrade (desktop and web only).

## Candidate Data Sources (Unverified)

The items below are research findings used as assumptions. Every item marked "TO VERIFY" must be confirmed before implementation. None of these findings is certain.

- **CPCB via data.gov.in (OGD India)**: Out of scope for this sprint. Data_Type station_measured. National government source for Indian monitoring stations ("Real time Air Quality Index from various locations" resource). Reports station observations with per-pollutant minimum, maximum, and average values and India National AQI context. Requires a free data.gov.in API key (registration), which stays server-side. TO VERIFY: update cadence, rate limits, browser CORS behaviour, licence terms (GODL-India attribution).
- **OpenAQ (v3 API)**: Data_Type station_measured. Non-profit aggregator of government and other station data, including Indian stations. Requires an API key in a request header (HTTP 401 without it); the key stays server-side. Reported free-tier limits: 60 requests per minute and 2,000 per hour. Requires attribution of the source and adherence to the OpenAQ Terms of Use; per-location licence information is available via the API. Returns raw pollutant measurements by sensor, not a single unified AQI, so any AQI must be a Computed_Aqi under a named AQI_Standard. Availability and latency vary by station. TO VERIFY: current limits, per-location licences, India station coverage and freshness. Out of scope for this sprint unless explicitly approved later. A feasibility spike is limited to 30 to 45 minutes and is skipped if OpenAQ cannot provide a suitable data path without Computed_Aqi. It must not block the Battle_Arena or core implementation.
- **WAQI / aqicn.org**: Data_Type station_measured. Requires a free token (server-side). Offers city or station feed, latitude/longitude query, and search. Reports an AQI value (US EPA-based scale) plus individual pollutant sub-indices, not raw concentrations in all cases. Terms reportedly require attribution to the World Air Quality Index Project and the originating agency, and reportedly prohibit sale, use in paid apps or services, and redistribution of cached or archived data. Reported default quota: 1,000 requests per minute with bursts up to 60. Because of these terms, WAQI data is not cached (Requirement 27). WAQI is a conditional candidate, not an assumed primary: its terms, attribution, caching rules, and public-demo suitability must be verified before the project relies on it, and no email to WAQI is sent this sprint. TO VERIFY: exact terms, quota, station coverage, and public-demo suitability.
- **Open-Meteo Air Quality API**: Data_Type modelled. No API key for non-commercial use. Model and forecast data from Copernicus CAMS, with a reported resolution of about 11 km over Europe and about 45 km (0.4 degrees) globally, so coarse over India. Provides US AQI and European AQI plus PM10, PM2.5, CO, NO2, SO2, and O3 in micrograms per cubic metre. It provides no India CPCB National AQI. Requires attribution to CAMS ENSEMBLE/Copernicus and a reference to Open-Meteo; commercial use needs a paid plan. It is the keyless Modelled alternative if WAQI is not usable. Caching is not required this sprint and is permitted only if its terms allow. TO VERIFY: browser CORS behaviour, current attribution wording, non-commercial terms for this project.

## Assumptions and Open Questions

The following decisions are deferred to design time and need the user's input.

1. **Primary provider**: WAQI is a conditional candidate, to be relied on only after its terms, attribution, caching, and public-demo suitability are verified. If that cannot be established, the app uses Open-Meteo labelled Modelled or Demo_Data labelled "Demo Data". CPCB and OpenAQ are out of scope this sprint. Implementation is not blocked on WAQI.
2. **Server-side platform**: Vercel serverless functions in `api/` at the repository root for the Air_Quality_Proxy.
3. **AI mode**: Whether the AI uses an LLM through the Air_Quality_Proxy or remains Mock_Provider-only initially.
4. **Default AQI_Standard for India**: US EPA AQI, labelled as such with a note that it is not the India CPCB National AQI (Requirement 22). India CPCB National AQI is a future item.
5. **Staleness_Threshold**: Default value to be chosen (for example 3 hours) and set as a named constant.
6. **Max_Station_Distance**: Default value to be chosen (for example 25 km) and set as a named constant.
7. **Baseline reconciliation**: This document keeps the Baseline_Burden_Score as a fixed constant of 100. The Initial_Threat_Level comes from the real Aqi_Category. The Simulated_Burden_Score describes only the fictional relative reduction from baseline. Confirm this approach or choose an alternative at design time.
8. **Cache time-to-live**: Not applicable this sprint. Provider data is not cached (Requirement 27).
9. **Test framework**: Vitest and React Testing Library are approved. fast-check is deferred (Requirement 16 criteria 13 and 17).
10. **Existing design document**: The design document predates this revision and must be regenerated.
11. **Arena redesign, creature names and thresholds (final, editable)**: The five placeholder names (Wisp, Haze, Wraith, Banshee, Leviathan), the US EPA Start_Form_Mapping, and the Form_Transformation_Thresholds (20, 40, 60, 80) are final defaults for this redesign and stay editable in the Creature_Form_Config (Requirements 29 and 30).
12. **Arena redesign, results behaviour (final)**: The Results_Dashboard reflects only Deployed_Interventions (Requirement 32). No staged preview score exists.
13. **Arena redesign, art (final)**: The SVG creature art is a functional prototype behind the Creature_Renderer_Registry. Replacing it with illustrated or raster art is a later, separate step and is not part of this redesign (Requirement 35).
14. **Arena redesign, AI (final)**: No creature data reaches the AI layer in this redesign (Requirement 37.7).
15. **Arena redesign, no counter-attack (final)**: No attack is triggered by Deploy. The only attack is the periodic attack of Requirements 33.10 and 33.11. (Resolves the earlier open question about a post-Deploy menace beat.)
16. **Arena redesign, results expander (final)**: The Contribution_Chart and severity level may sit behind a Results_Expander. The Illustrative_Disclaimer stays visible outside it (Requirements 8.5, 8.10 to 8.12, 9.9, 13.3).
17. **Arena redesign, provenance placement (final)**: The Air_Quality_Panel may sit below the Arsenal, with the header provenance line and the Demo_Banner kept above the stage (Requirement 14.2 and 14.7).
18. **Arena redesign, defeat lock-out (final)**: Controls lock once a defeating Deploy is accepted, until Reset or a new location (Requirements 30.9, 31.6, 31.16).
19. **Arena redesign, breakpoints (final)**: 768 pixels and 1024 pixels (Requirement 14.8).
20. **Living Scene upgrade, no video (final)**: The cinematic upgrade uses no prerecorded video or WebM. It uses the existing SVG, Framer Motion, and CSS architecture (Requirements 39 to 45). The final submission video is a screen recording of the running app.
21. **Living Scene upgrade, scope (final)**: Desktop and web only, verified at 1440 by 900, 1280 by 800, and 1024 by 768 pixels. No mobile implementation and no mobile testing for the Living Scene. Roaming is off below the named minimum Stage width (Requirement 40.1).
22. **Living Scene upgrade, unchanged systems (final)**: The simulation engine, the provider architecture, the battle timing (impact delay 450 milliseconds, the hurt, transformation, and defeat durations, BATTLE_SEQUENCE_MAX_MS), the Deploy rules, the Creature_State_Machine semantics, the defeat lock, the data separation, the Creature_Renderer_Registry, the Battle_Hud, and the ability tray do not change (Requirement 45.10). No randomness, no new live region, no AI, no counter-attack, and no menace beat. The attack stays the periodic idle-only attack.
23. **Living Scene upgrade, real data (final)**: The real, modelled, or demo reading still sets only the starting form. Fog density, lighting, and every other Living_Scene value follow the composed fictional visual values and never a raw AQI or pollutant value (Requirements 41.4 and 45.9).
24. **Living Scene upgrade, attack and roaming (final)**: The attack plays at the current Roam_Pose, and Roaming holds its pose during the attack without recentring (Requirement 40.9).
25. **Living Scene upgrade, reduced motion for the burst (final)**: Under reduced motion the Transformation_Burst is not rendered at all (no static puff), and the form changes with a fade of at most REDUCED_MOTION_TRANSITION_MS (Requirement 43.9).
