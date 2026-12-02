# Project Structure

Status: planned layout. Only `.kiro/` exists today. Create folders as features need them, not all upfront.

```
.kiro/steering/        Steering docs
.kiro/specs/           Specs
api/                   Vercel serverless functions at the repo root: the Air_Quality_Proxy (WAQI) and the AI
                       endpoint. The only place secrets are used. Allowlist, validation, rate limiting.
                       Logic lives in api/_lib so handlers are unit-testable.
src/
  components/          Reusable UI (Frank… avatar, intervention cards, charts, AQI badge, provenance labels)
  features/            Feature-level UI composition (e.g. arena/, arsenal/, results/, location/, air-quality/, ai-panel/)
  simulation/          Pure deterministic logic: interventions, scoring, thresholds. No React.
  visuals/             Pure visual-state composer (initial threat + improvement -> Frank…/city state). No React, no providers.
  providers/           Air_Quality_Provider interface, registry and selection policy, one folder/file per
                       provider (waqi, openMeteo, demo), normalization, response schema validation. No React, no simulation.
  ai/                  AI client, prompt-facing facts builder, output validation, mock fallback. No math.
  data/                Demo data (implements the provider interface, data type demo), AQI standard
                       breakpoints and categories, pure AQI category interpretation, threat mapping config,
                       disclaimer strings, mission templates, intervention definitions
  hooks/               Custom React hooks (e.g. useAirQuality, useArena)
  utils/               Small generic helpers
  assets/              Images, SVGs, fonts. Art lives in assets/art/
  App.jsx, main.jsx    Entry points
public/                Static files
docs/                  Art provenance and provider spike notes only
scripts/               Secret-scan script only, if needed (plus a throwaway spike script, not shipped)
.env.example           Placeholders only. Real .env files are gitignored
```

## Placement Decisions
- AQI standard definitions and the pure AQI category interpretation function both live in `src/data/` (e.g. `aqiStandards.js`, `aqiCategory.js`). Interpretation is separate from provider code and imports no React or providers.
- The visual-state composer lives in `src/visuals/`. Requirements only demand that it be pure and separate from React components, simulation and providers.
- The server folder is `api/` at the repo root (Vercel). There is no `server/` folder.
- No `src/aqi/` folder.

## Conventions
- Components: `PascalCase.jsx`, one component per file. Other modules: `camelCase.js`.
- Asset exception: art files are kebab-case in `src/assets/art/` (WebP with PNG fallback, 600 KB total WebP budget). This is the only exception to the naming rule.
- Dependency direction:
  - `simulation` imports from none of `components`, `features`, `ai`, `providers`, `data`, `visuals`.
  - `visuals` imports only its own constants. It takes plain numbers as arguments, and imports no `providers` and no React.
  - The AQI interpretation module (`src/data/`) imports no `providers` and no React.
  - `providers` may import `data/` (standards for range validation) only. Never `simulation`.
  - `ai` imports only `data/disclaimers.js` and `data/missionTemplates.js`. It imports no simulation or provider internals and receives verified structured facts as arguments.
  - `api/` imports only `api/_lib` and the pure `src/ai/validateAiOutput.js`.
  - Only `api/` reads secrets. Nothing in `src/` holds a key, and no secret uses a `VITE_` prefix.
  - `components`/`features`/`hooks` compose everything and pass results in as arguments.
- Keep measured, modelled and demo air-quality data and simulated results in separate modules and types. Naming examples: `measuredAqi`, `modelledAqi`, `demoAqi`, `simulatedBurdenScore`, `dataType`.
- Tuning values (weights, thresholds, timeouts, TTLs, distances) are named constants in config modules.
- Tests sit next to the code as `*.test.js` (`*.test.jsx` for components), with recorded fixtures in `__fixtures__/` next to provider code. No live network in unit tests. Order: simulation first, then AQI interpretation, then provider normalization/validation, then AI validator, then proxy tests.
- Vitest and React Testing Library are approved. fast-check is deferred.
