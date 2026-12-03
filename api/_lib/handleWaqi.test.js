// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { handleHealth } from './handleHealth.js'
import { handleWaqi } from './handleWaqi.js'
import { validateWaqiQuery } from './validateWaqiQuery.js'

const TOKEN = 'SECRET-TOKEN-abc123'
const ORIGIN = 'https://frank.example.app'
const env = { WAQI_TOKEN: TOKEN, ALLOWED_ORIGIN: ORIGIN }
const okFetch = () =>
  vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ status: 'ok', data: { aqi: 42 } }) }))
const serialize = (r) => JSON.stringify({ h: r.headers, b: r.body })

describe('validateWaqiQuery', () => {
  it.each([
    [{ lat: '28.61', lon: '77.2' }],
    [{ lat: '-90', lon: '180' }],
    [{ lat: '90', lon: '-180' }],
    [{ lon: '0', lat: '0' }],
  ])('accepts %j', (query) => {
    expect(validateWaqiQuery(query).ok).toBe(true)
  })

  it.each([
    [{ lat: '90.1', lon: '0' }],
    [{ lat: '-91', lon: '0' }],
    [{ lat: '0', lon: '180.5' }],
    [{ lat: '0', lon: '-181' }],
    [{ lat: 'abc', lon: '0' }],
    [{ lat: '1e2', lon: '0' }],
    [{ lat: 'NaN', lon: '0' }],
    [{ lat: 'Infinity', lon: '0' }],
    [{ lat: '', lon: '0' }],
    [{ lat: '0;1', lon: '0' }],
    [{ lat: '0' }],
    [{ lon: '0' }],
    [{}],
    [{ lat: '0', lon: '0', url: 'http://evil.test' }],
    [{ lat: '0', lon: '0', host: 'evil.test' }],
    [{ lat: '0', lon: '0', path: '/x' }],
    [{ lat: '0', lon: '0', token: 'abc' }],
    [{ lat: '0', lon: '0', extra: '1' }],
    [{ lat: ['1', '2'], lon: '0' }],
    [{ url: 'x', host: 'y' }],
    [null],
    [undefined],
    [[]],
  ])('rejects %j', (query) => {
    expect(validateWaqiQuery(query).ok).toBe(false)
  })
})

describe('handleWaqi', () => {
  it('forwards an allowed request to the fixed upstream and returns data only', async () => {
    const fetch = okFetch()
    const res = await handleWaqi({ method: 'GET', query: { lat: '28.61', lon: '77.2' } }, { env, fetch })
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ ok: true, data: { aqi: 42 } })
    const url = new URL(fetch.mock.calls[0][0])
    expect(url.origin).toBe('https://api.waqi.info')
    expect(url.pathname).toBe('/feed/geo:28.61;77.2/')
    expect(url.searchParams.get('token')).toBe(TOKEN)
  })

  it.each([
    [{ lat: '999', lon: '0' }],
    [{ lat: 'x', lon: '0' }],
    [{ lat: '0', lon: '0', url: 'https://evil.test' }],
    [{ lat: '0', lon: '0', host: 'evil.test' }],
    [{ lat: '0', lon: '0', path: '/admin' }],
    [{ lat: '0', lon: '0', token: 'client' }],
    [{ lat: '0', lon: '0', other: 'x' }],
  ])('rejects %j without calling upstream', async (query) => {
    const fetch = okFetch()
    const res = await handleWaqi({ method: 'GET', query }, { env, fetch })
    expect(res.status).toBe(400)
    expect(res.body).toEqual({ ok: false, code: 'invalid_request' })
    expect(fetch).not.toHaveBeenCalled()
    expect(serialize(res)).not.toContain(TOKEN)
  })

  it('rejects non-GET methods', async () => {
    const fetch = okFetch()
    const res = await handleWaqi({ method: 'POST', query: { lat: '0', lon: '0' } }, { env, fetch })
    expect(res.status).toBe(400)
    expect(fetch).not.toHaveBeenCalled()
  })

  it.each([[{}], [{ WAQI_TOKEN: '   ' }], [{ ALLOWED_ORIGIN: ORIGIN }]])(
    'returns config_missing when the token is absent (%j)',
    async (badEnv) => {
      const fetch = okFetch()
      const res = await handleWaqi({ method: 'GET', query: { lat: '0', lon: '0' } }, { env: badEnv, fetch })
      expect(res.body).toEqual({ ok: false, code: 'config_missing' })
      expect(fetch).not.toHaveBeenCalled()
    },
  )

  it('sets no-store and CORS limited to ALLOWED_ORIGIN on success and errors', async () => {
    const good = await handleWaqi({ method: 'GET', query: { lat: '0', lon: '0' } }, { env, fetch: okFetch() })
    const bad = await handleWaqi({ method: 'GET', query: {} }, { env, fetch: okFetch() })
    for (const res of [good, bad]) {
      expect(res.headers['Cache-Control']).toBe('no-store')
      expect(res.headers['Access-Control-Allow-Origin']).toBe(ORIGIN)
    }
  })

  it('omits CORS headers when ALLOWED_ORIGIN is unset', async () => {
    const res = await handleWaqi(
      { method: 'GET', query: { lat: '0', lon: '0' } },
      { env: { WAQI_TOKEN: TOKEN }, fetch: okFetch() },
    )
    expect(res.headers['Access-Control-Allow-Origin']).toBeUndefined()
  })

  it('answers OPTIONS preflight without calling upstream', async () => {
    const fetch = okFetch()
    const res = await handleWaqi({ method: 'OPTIONS', query: {} }, { env, fetch })
    expect(res.status).toBe(204)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('maps a timeout to the timeout code', async () => {
    const fetch = vi.fn(
      (_url, { signal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })))
        }),
    )
    const res = await handleWaqi(
      { method: 'GET', query: { lat: '0', lon: '0' } },
      { env, fetch, timeoutMs: 10 },
    )
    expect(res.status).toBe(504)
    expect(res.body).toEqual({ ok: false, code: 'timeout' })
  })

  it('normalizes upstream failures without leaking raw errors or the token', async () => {
    const cases = [
      vi.fn(async () => ({ ok: false, status: 500, json: async () => ({ error: `boom ${TOKEN}` }) })),
      vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ status: 'error', data: `bad ${TOKEN}` }) })),
      vi.fn(async () => ({ ok: false, status: 429, json: async () => ({}) })),
      vi.fn(async () => {
        throw new Error(`network ${TOKEN}`)
      }),
    ]
    const codes = []
    for (const fetch of cases) {
      const res = await handleWaqi({ method: 'GET', query: { lat: '1', lon: '2' } }, { env, fetch })
      codes.push(res.body.code)
      expect(Object.keys(res.body).sort()).toEqual(['code', 'ok'])
      expect(serialize(res)).not.toContain(TOKEN)
    }
    expect(codes).toEqual(['upstream_error', 'upstream_error', 'rate_limited', 'unavailable'])
  })

  it('logs only code and status, never coordinates or the token', async () => {
    const log = vi.fn()
    await handleWaqi(
      { method: 'GET', query: { lat: '12.34', lon: '56.78' } },
      { env, fetch: vi.fn(async () => ({ ok: false, status: 500 })), log },
    )
    expect(log).toHaveBeenCalledWith('waqi proxy code=upstream_error status=502')
    const logged = JSON.stringify(log.mock.calls)
    expect(logged).not.toContain(TOKEN)
    expect(logged).not.toContain('12.34')
    expect(logged).not.toContain('56.78')
  })

  it('never returns the token in any response, including a success whose data echoes nothing secret', async () => {
    const res = await handleWaqi({ method: 'GET', query: { lat: '0', lon: '0' } }, { env, fetch: okFetch() })
    expect(serialize(res)).not.toContain(TOKEN)
  })
})

describe('handleHealth', () => {
  it('reports flags only and no secrets', () => {
    const res = handleHealth(
      { method: 'GET' },
      { env: { ...env, AI_ENABLED: 'true', GEMINI_API_KEY: 'k-health-test', LLM_MODEL: 'some-model' } },
    )
    expect(res.body).toEqual({ ok: true, waqiConfigured: true, aiEnabled: true })
    expect(serialize(res)).not.toContain(TOKEN)
    expect(res.headers['Cache-Control']).toBe('no-store')
    expect(handleHealth({}, { env: {} }).body).toEqual({ ok: true, waqiConfigured: false, aiEnabled: false })
  })
})
