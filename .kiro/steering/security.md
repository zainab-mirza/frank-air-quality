# Security

Secure by default. Match the rigor to what is exposed. When in doubt, do less and ask.

## Secrets
- No secrets in frontend code, the repo, logs or the client bundle.
- `VITE_`-prefixed variables are public. They never hold secrets.
- Secrets live only in server-side environment variables: the WAQI token, the Gemini API key, and the model name (`LLM_MODEL`).
- Only code under `api/` (Vercel serverless functions) reads secrets. Nothing in `src/` holds a key.
- `.env.example` lists variable names with placeholders only. Real `.env` and `.env.*` files are gitignored (except `.env.example`).
- Never paste real keys into chat, specs, commits, issues or screenshots.

## Proxy rules (`api/`)
- Upstream host and path are fixed in code (allowlist). The client supplies only allowlisted query params (for WAQI: `lat`, `lon`).
- Reject client-supplied URLs, hosts, paths and tokens.
- Validate type, range, length and body size on every endpoint.
- Set a timeout on every upstream call.
- Return normalized error codes, not raw upstream errors.
- Send `Cache-Control: no-store` on WAQI responses.
- Never log secrets, coordinates or request bodies. Log only code and status.
- Limit CORS to the app origin. Never echo credentials in a response.
- Local development uses a Vite dev proxy that runs the same handlers. Secrets still come from server-side env vars (`.env.local`, gitignored).

## AI endpoint
- Strict input schema. Allowlisted ids and enums, finite numbers in fixed ranges, unknown keys rejected.
- Fixed server-side prompt templates. No user free text reaches a prompt. Facts go in a JSON block.
- Bounded strings and bodies. Set a max-token limit and a timeout.
- Kill switch env var (`AI_ENABLED`).
- Rate limiting on serverless is best-effort only. Also set a vendor-side budget cap.
- Validate AI output before use (see `data-integrity.md`). On any failure, fall back to the mock.
- The app works without an AI key.

## Dependencies
- Add libraries only when clearly needed.
- Commit the lockfile so versions are pinned.
- Run `npm audit` before submission and review the findings.

## Privacy
- If a location is stored, round coordinates to 2 decimals and store nothing else about the reading.
- No analytics or tracking.
- Request browser geolocation only after the user presses "Use my location".

## Pre-submission checklist
- Grep the build output (`dist/`) and `src/` for secret patterns and token values. Nothing may match.
- Confirm `.env` files are not tracked by git.
- Rotate any key that leaked, update the server env var, redeploy and check git history.
- Run `npm audit`.
