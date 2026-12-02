# Provider spike (task 3.1)

Script: `scripts/providerSpike.js` (throwaway, not shipped). Reads `WAQI_TOKEN` from `.env.local`; the token is never printed.

## Outcome

**WAQI: not cleared (pending token).** No `WAQI_TOKEN` was present in `.env.local`, so the token-dependent checks were not run and no results were invented. Until the spike is re-run and passes, the chain is Open-Meteo (Modelled), then Demo Data.

To finish: add `WAQI_TOKEN=<your token>` to `.env.local` (gitignored via `.env.*`), then run `node scripts/providerSpike.js` (optionally `--delay-min=30` to space the two freshness samples) and update this note.

## Checks

| # | Check | Result |
|---|---|---|
| 1 | WAQI token and one `feed/geo:` call | Not run - token required |
| 2 | Coverage (>= 5 of 8 cities within 25 km) | Not run - token required |
| 3 | Freshness (< 3 h in >= 4 of 5, sampled twice) | Not run - token required |
| 4 | Payload shape (`aqi` may be `"-"`? missing `iaqi` keys?) | Not run - token required |
| 5 | Pollutant semantics (`iaqi` <= 500, sub-indices) | Not run - token required. Treat as sub-indices, never Âµg/mÂ³, until proven otherwise |
| 6 | CORS from browser to `api.waqi.info` | Not run - token required (informational; proxy is used regardless) |
| 7 | Open-Meteo AQ and geocoding | Pass. Air-quality `current=us_aqi,...` returned a numeric `us_aqi` for Delhi; geocoding search for Pune returned results. Both responses carry `Access-Control-Allow-Origin: *` (checked from Node via response header; not a real browser run) |
| 8 | WAQI terms | Recorded below (read live from https://aqicn.org/api/tos/) |
| 9 | Public-demo suitability | Not established (see below) |

## Check 8: WAQI terms (live page)

- Attribution to the World Air Quality Index Project and the originating EPA is mandatory.
- Data cannot be sold or included in sold packages, and cannot be used in paid applications or services.
- Data cannot be redistributed as cached or archived data (so no persistent caching).
- Public usage by for-profit corporations requires explicit agreement with the WAQI team.
- Public usage by non-profit organisations requires prior notification by email.
- Default quota: 1000 requests/minute, burst up to 60. A valid key is required.
- WAQI may change the terms at any time without notice. Re-read before submission.
- No email is sent to WAQI this sprint.

## Check 9: Public-demo suitability

Not established. The terms require notification (non-profit) or agreement (for-profit) for public usage, and the "operator" of the public hackathon demo has not been identified. Per the design gate, WAQI is therefore not cleared for the public build. It may be used for local development only; the public build uses Open-Meteo (Modelled) or clearly labelled Demo Data.

## OpenAQ (task 3.2)

Optional and skipped. No suitable path without computed AQI is being pursued; CPCB is not built.
