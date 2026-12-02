# Tech Stack

Do not implement beyond what is requested. Design decisions are in `.kiro/specs/frank-battle-arena/design.md`.

Environment: Windows, PowerShell. Use PowerShell-compatible commands.

## Stack
- React (function components and hooks)
- Vite (build tool and dev server)
- JavaScript (ES modules, no TypeScript unless requested)
- Tailwind CSS (styling)
- Framer Motion (animation and transitions)
- Recharts (charts)
- Vitest and React Testing Library (approved). fast-check is deferred.

Dependency policy: add other libraries only when clearly needed. Handwritten validators, no zod. No Redux or Zustand (use `useReducer` and Context). Commit the lockfile.

## Deployment and Server
- Vercel: static Vite build plus serverless functions in `api/` (the Air_Quality_Proxy and the AI endpoint `/api/ai`).
- Local development uses a Vite dev proxy (a small Vite plugin) that runs the same `api/_lib` handlers, with secrets from `.env.local`. Run `vercel dev` or a preview deploy once for parity.
- Secrets are server-side only. See `security.md`.

## Data Providers and AI
- Provider chain: WAQI (station-measured) -> Open-Meteo (modelled, also used when WAQI has no station, is stale or fails) -> Demo Data (explicit, labelled, with reason and retry).
- WAQI is primary, conditional on the time-boxed Day-1 spike (3 hours) and terms check. WAQI data is never cached.
- OpenAQ is built only if the WAQI spike fails, time-boxed to 1.5 days with a hard cut-off. If neither is viable, ship Open-Meteo plus Demo and say so in the UI. CPCB is not built.
- Open-Meteo is also the keyless geocoder.
- Gemini is the AI vendor, behind a thin replaceable adapter (`api/_lib/llmAdapter.js`). The key and model name (`LLM_MODEL`) are server-side env vars. Model names, limits and pricing are verified at integration time.
- The app works with no AI key using mock mode. Mock mode is built and complete before any Gemini work.

## AI Request Policy
- Mocks are deterministic and shown immediately.
- `conditions`: one request per loaded reading, deduplicated, aborted on location change.
- `strategy` and `mission`: only on the explicit "Explain my strategy" and "Generate mission" actions. Never on slider or toggle changes. Explanations made under earlier selections are marked "Based on earlier selections".
- Use an `AbortController` per request and a per-session request budget constant.
- Validation is deliberately small: schema, length limits, intervention-id allowlist, mission target match, number tokens present in the facts, and a few real-AQI-claim patterns. Any failure, error, timeout or abort keeps the mock.

## Common Commands
- Install: `npm install`
- Dev server: `npm run dev` (run manually, not from automation)
- Build: `npm run build`
- Preview build: `npm run preview`
- Test, single run: `npm run test -- --run` (or `npx vitest --run`). No watch mode in automation.

## Testing and Delivery Priority
- Playable end-to-end first. Advanced tests and polish must not block it.
- Essential tests are blocking before deploy: simulation invariants, AQI interpretation basics, provider validation and normalization against fixtures, AI validator, import boundaries, key interactions (toggle, slider, reset, Demo Banner retry), proxy allowlist, and the secret scan of `dist/` and `src/`.
- Full sweeps, extra proxy and component tests, advanced accessibility refinements and bundle tuning are non-blocking.
- Without fast-check, use table-driven examples and deterministic or seeded sweeps.
- Essential hooks: test-on-save for core folders, a secret-file write guard, and a pre-deploy secret scan. Others are optional.

## Architecture Rules
- **Simulation is separate from UI.** Simulation logic lives in pure, deterministic JS functions with no React, DOM, randomness, time, network, provider or measured-AQI dependence. Same inputs give the same outputs. Unit-test these.
- **AI is separate from math.** AI receives verified structured facts and produces explanations and missions only. It never calculates or modifies results. Wrap AI calls in a service module with a mock fallback.
- **Providers are separate from simulation.** Provider code normalizes and validates data and imports no simulation code. Provider output is normalized into one reading shape.
- **Real data first, Demo Data as explicit labelled fallback.** Demo data lives in a dedicated data module behind the same provider interface as real sources.
- **Secrets stay server-side.** Only `api/` reads secrets. Never use a `VITE_` variable for a secret. Never commit secrets. See `security.md` and `data-integrity.md`.

## Art
- Frank… and the city use AI-generated original raster art (WebP with PNG fallback). The six intervention visuals are SVG/CSS.
- No WebGL, Canvas or Three.js.
- Keep a bounded asset budget (design target: 600 KB total WebP). Preload only the sky and Frank body images.
- Keep an SVG placeholder Frank… as a fallback. If raster art is not accepted by the art cut-off, ship the placeholder.
- Record the prompt, tool, date and licence for each asset in `docs/art-provenance.md`.

## Code Style
- Small, reusable, single-purpose components. Props over globals.
- Named constants for tuning values (intervention weights, AQI thresholds). No magic numbers inline.
- Responsive by default (mobile first Tailwind utilities).
- Respect `prefers-reduced-motion` in animations. Use accessible labels and contrast.
- Keep names explicit about origin, for example `measuredAqi` vs `simulatedBurdenScore`.
