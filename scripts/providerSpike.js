// Throwaway provider spike (NOT shipped). Run: node scripts/providerSpike.js [--delay-min=N]
// Reads WAQI_TOKEN from .env.local. The token is never printed or logged.
import { readFileSync, existsSync } from 'node:fs';

const MAX_STATION_DISTANCE_KM = 25;
const STALENESS_THRESHOLD_HOURS = 3;
const TIMEOUT_MS = 10000;
const CITIES = [
  ['Delhi', 28.6139, 77.209], ['Mumbai', 19.076, 72.8777], ['Bengaluru', 12.9716, 77.5946],
  ['Kolkata', 22.5726, 88.3639], ['Chennai', 13.0827, 80.2707], ['Hyderabad', 17.385, 78.4867],
  ['Pune', 18.5204, 73.8567], ['Lucknow', 26.8467, 80.9462],
];

function readToken() {
  if (!existsSync('.env.local')) return null;
  const line = readFileSync('.env.local', 'utf8').split(/\r?\n/).find((l) => /^\s*WAQI_TOKEN\s*=/.test(l));
  if (!line) return null;
  const v = line.split('=').slice(1).join('=').trim().replace(/^["']|["']$/g, '');
  return v || null;
}
const token = readToken();
const delayMin = Number((process.argv.find((a) => a.startsWith('--delay-min=')) || '').split('=')[1] || 0);

async function getJson(url) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: ctl.signal, headers: { Origin: 'http://localhost:5173' } });
    return { ok: res.ok, status: res.status, cors: res.headers.get('access-control-allow-origin'), body: await res.json().catch(() => null) };
  } catch (e) {
    return { ok: false, status: 0, cors: null, body: null, error: e.name };
  } finally { clearTimeout(t); }
}

function km(lat1, lon1, lat2, lon2) {
  const r = (d) => (d * Math.PI) / 180;
  const a = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lon2 - lon1) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}

const results = {};

async function waqiSample() {
  const rows = [];
  for (const [name, lat, lon] of CITIES) {
    // token is only placed in the URL; URL is never printed
    const r = await getJson(`https://api.waqi.info/feed/geo:${lat};${lon}/?token=${encodeURIComponent(token)}`);
    const d = r.body && r.body.status === 'ok' ? r.body.data : null;
    const geo = d?.city?.geo;
    const dist = Array.isArray(geo) ? km(lat, lon, geo[0], geo[1]) : null;
    const iso = d?.time?.iso;
    const ageH = iso ? (Date.now() - new Date(iso).getTime()) / 36e5 : null;
    rows.push({
      name, httpStatus: r.status, apiStatus: r.body?.status ?? null, cors: r.cors,
      distKm: dist === null ? null : Math.round(dist * 10) / 10,
      ageH: ageH === null ? null : Math.round(ageH * 10) / 10,
      aqiType: d ? (typeof d.aqi === 'number' ? 'number' : JSON.stringify(d.aqi)) : null,
      hasShape: d ? { aqi: 'aqi' in d, geo: Array.isArray(geo), name: !!d.city?.name, iso: !!iso, iaqi: !!d.iaqi } : null,
      iaqiKeys: d?.iaqi ? Object.keys(d.iaqi) : [],
      iaqiMax: d?.iaqi ? Math.max(0, ...Object.values(d.iaqi).map((x) => x?.v).filter((v) => typeof v === 'number')) : null,
      pm25: d?.iaqi?.pm25?.v ?? null,
    });
  }
  return rows;
}

async function main() {
  console.log('Token present:', token ? 'yes' : 'no (token-dependent checks will not run)');
  if (token) {
    const s1 = await waqiSample();
    if (delayMin > 0) { console.log(`Waiting ${delayMin} min for second sample...`); await new Promise((r) => setTimeout(r, delayMin * 60000)); }
    const s2 = await waqiSample();
    const covered = (s) => s.filter((r) => r.distKm !== null && r.distKm <= MAX_STATION_DISTANCE_KM).length;
    const fresh = (s) => s.filter((r) => r.ageH !== null && r.ageH < STALENESS_THRESHOLD_HOURS);
    const freshOfCovered = (s) => s.filter((r) => r.ageH !== null && r.ageH < STALENESS_THRESHOLD_HOURS && r.distKm <= MAX_STATION_DISTANCE_KM).length;
    const all = [...s1, ...s2];
    results.check1 = s1.some((r) => r.apiStatus === 'ok');
    results.check2 = Math.max(covered(s1), covered(s2)) >= 5 && Math.min(covered(s1), covered(s2)) >= 5;
    results.check3 = freshOfCovered(s1) >= 4 && freshOfCovered(s2) >= 4;
    results.check4 = all.filter((r) => r.hasShape).every((r) => Object.values(r.hasShape).every(Boolean));
    results.check5 = all.every((r) => r.iaqiMax === null || r.iaqiMax <= 500);
    results.cors = [...new Set(all.map((r) => r.cors))];
    console.table(s1.map(({ hasShape, iaqiKeys, ...r }) => r));
    console.table(s2.map(({ hasShape, iaqiKeys, ...r }) => r));
    console.log('aqi types seen:', [...new Set(all.map((r) => r.aqiType))]);
    console.log('iaqi keys seen:', [...new Set(all.flatMap((r) => r.iaqiKeys))]);
    console.log('fresh counts:', fresh(s1).length, fresh(s2).length);
  }
  // Check 7: Open-Meteo (no token)
  const om = await getJson('https://air-quality-api.open-meteo.com/v1/air-quality?latitude=28.6139&longitude=77.209&current=us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide');
  const geo = await getJson('https://geocoding-api.open-meteo.com/v1/search?name=Pune&count=3');
  results.check7 = {
    airQuality: om.ok && typeof om.body?.current?.us_aqi === 'number', airQualityCors: om.cors,
    geocoding: geo.ok && Array.isArray(geo.body?.results) && geo.body.results.length > 0, geocodingCors: geo.cors,
  };
  console.log('Open-Meteo:', JSON.stringify(results.check7));
  console.log('Results:', JSON.stringify(results));
}
main();
