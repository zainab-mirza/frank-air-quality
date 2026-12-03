# Deployment (Vercel)

No secrets belong in this file, in the repo or in the client bundle.

## Vercel project settings

| Setting | Value |
|---|---|
| Framework preset | Vite (also set in `vercel.json`) |
| Root directory | repository root (`./`) |
| Install command | `npm install` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Node.js version | 22.x (Vite 8 needs Node 20.19+ or 22.12+) |

`api/waqi.js`, `api/ai.js` and `api/health.js` deploy automatically as serverless functions. Files under `api/_lib/` are not routes.

## Environment variables (Vercel dashboard, Settings, Environment Variables)

All are server-side only. Never create a `VITE_` variable for a secret (VITE_ variables are public and end up in the bundle).

| Name | Production | Notes |
|---|---|---|
| none required | | The public app needs no variable. Chain: Open-Meteo (Modelled), then Demo Data. |
| `WAQI_TOKEN` | **Do not set** | WAQI is not cleared for the public build (`docs/provider-spike.md`). Local development only (`.env.local`). |
| `ALLOWED_ORIGIN` | Optional | CORS origin for `/api`. The public app is same-origin and does not need it. |
| `GEMINI_API_KEY`, `LLM_MODEL`, `AI_ENABLED` | Optional | Read only by `/api/ai`, server side. AI is off unless `AI_ENABLED=true` and both the key and the model name are set. The app works without them (mock mode). Set a vendor-side budget cap. Check the model name and limits in the Gemini docs when enabling. |
| `AI_TIMEOUT_MS`, `AI_DAILY_CAP` | Optional | Upstream timeout (default 10000 ms) and best-effort per-instance daily request cap (default 300). |

## Security headers (`vercel.json`)

Applied to all routes: Content-Security-Policy, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`, `Strict-Transport-Security`. `/api/*` also gets `Cache-Control: no-store`. `/assets/*` (content-hashed by Vite) gets `public, max-age=31536000, immutable`.

Permissions-Policy denies camera, microphone and other sensors, and allows `geolocation=(self)` because "Use my location" calls the browser geolocation API only after the user presses it.

### CSP rationale

```
default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:;
font-src 'self'; connect-src 'self' https://air-quality-api.open-meteo.com https://geocoding-api.open-meteo.com;
object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
```

- `script-src 'self'`: the build has one external module script and no inline script or eval.
- `style-src ... 'unsafe-inline'`: React and Framer Motion write inline `style` attributes (about 80 on first render). Scripts stay strict.
- `connect-src`: the browser calls exactly two third-party origins, both in `src/providers/constants.js`: the Open-Meteo air-quality API and the Open-Meteo geocoding API. No wildcards. WAQI (`api.waqi.info`) is reached only from the server proxy, so it is not listed.
- `img-src 'self' data:`, `font-src 'self'`: the app loads no external images or fonts. Add origins only if raster art or web fonts are later hosted elsewhere.
- Update `connect-src` if `PROVIDER_CHAIN` or the provider URLs change.

## Pre-deploy checklist

1. `npm run build`
2. `npm run test -- --run`
3. `npm run check:secrets` (scans `dist/`, `src/`, `index.html`, `vercel.json`; exit 0 clean, 1 findings, 2 error or `dist/` missing). `npm run predeploy:check` runs steps 1 and 3.
4. `npm audit`, review the findings.
5. Confirm `.env.local` is not tracked (`.gitignore` ignores `.env` and `.env.*` except `.env.example`).

## Local parity

`npm run dev` runs the same `api/_lib` handlers through a Vite plugin with secrets from `.env.local`. Run `vercel dev` or a preview deploy once to check headers and functions. Vite preview ignores `vercel.json` headers.

## Behaviour without keys

- No `WAQI_TOKEN`: the client never calls `/api/waqi` (`PROVIDER_CHAIN.primary` is `null`). If called directly, the proxy returns a normalized `config_missing` error (HTTP 500, no detail, `Cache-Control: no-store`) and makes no upstream call.
- No AI key: mock explanations and missions are used. The AI panel still shows the mock text, labelled "Mock explanation" or "Mock mission", with the note "AI unavailable, showing mock text." (the client posts to same-origin `/api/ai`, which `connect-src 'self'` allows; at most 20 requests per page session).
- Open-Meteo unreachable: the app shows the Demo Banner with a reason and Retry.

## Post-deploy smoke checks

1. Open the deployed URL. The arena renders and Frank… shows a neutral state.
2. Search for a city (for example Pune), pick a result. The panel shows Modelled data from Open-Meteo with provenance and attribution.
3. DevTools Console: no Content-Security-Policy errors. Network: only the app origin, `air-quality-api.open-meteo.com` and `geocoding-api.open-meteo.com`.
4. Response headers on `/` include the CSP, `X-Frame-Options` and `Permissions-Policy`. `/api/health` has `Cache-Control: no-store`.
5. `/api/waqi?lat=18.52&lon=73.86` returns a JSON error, not data.
6. Go offline (DevTools) and select another city: the Demo Banner appears with a reason and Retry.
7. "Use my location" shows the browser permission prompt only after pressing it.
8. Deploy a Preview first if possible and run the same checks before promoting.
