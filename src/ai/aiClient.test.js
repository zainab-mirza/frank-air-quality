import { afterEach, describe, expect, it, vi } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { AI_ENDPOINT, AI_SESSION_REQUEST_BUDGET, createRequestBudget, requestAiOutput } from './aiClient.js'
import { conditionsFacts, missionFactsFor, strategyFacts } from './testFacts.js'

const jsonResponse = (body) => ({ json: async () => body })
const okFetch = (output, kind = 'strategy') => vi.fn(async () => jsonResponse({ ok: true, kind, provider: 'ai', output }))
const hangingFetch = () =>
  vi.fn(
    (_url, init) =>
      new Promise((_resolve, reject) => {
        init.signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })))
      }),
  )

afterEach(() => vi.useRealTimers())

describe('requestAiOutput', () => {
  it('posts only kind and facts to /api/ai and returns the validated output', async () => {
    const facts = strategyFacts()
    const fetchImpl = okFetch({ text: 'You deployed several fictional interventions.' })
    const result = await requestAiOutput({ kind: 'strategy', facts, fetchImpl })
    expect(result).toEqual({ ok: true, output: { text: 'You deployed several fictional interventions.' } })
    const [url, init] = fetchImpl.mock.calls[0]
    expect(url).toBe(AI_ENDPOINT)
    expect(init.method).toBe('POST')
    expect(Object.keys(JSON.parse(init.body)).sort()).toEqual(['facts', 'kind'])
    expect(init.credentials).toBeUndefined()
    expect(init.headers).toEqual({ 'Content-Type': 'application/json' })
  })

  it.each(['ai_disabled', 'config_missing', 'invalid_request', 'rate_limited', 'timeout', 'upstream_error', 'invalid_output', 'unavailable'])(
    'passes the server code %s through',
    async (code) => {
      const fetchImpl = vi.fn(async () => jsonResponse({ ok: false, code }))
      expect(await requestAiOutput({ kind: 'strategy', facts: strategyFacts(), fetchImpl })).toEqual({ ok: false, code })
    },
  )

  it('maps a network error, a non-JSON body and a wrong kind to failure codes', async () => {
    const facts = strategyFacts()
    expect(await requestAiOutput({ kind: 'strategy', facts, fetchImpl: vi.fn(async () => { throw new TypeError('x') }) })).toEqual({ ok: false, code: 'network' })
    expect(await requestAiOutput({ kind: 'strategy', facts, fetchImpl: vi.fn(async () => ({ json: async () => { throw new Error('x') } })) })).toEqual({ ok: false, code: 'bad_response' })
    expect(await requestAiOutput({ kind: 'strategy', facts, fetchImpl: okFetch({ text: 'fine' }, 'mission') })).toEqual({ ok: false, code: 'bad_response' })
  })

  it('re-validates the output on the client: an unsupplied number is rejected', async () => {
    const facts = strategyFacts()
    const result = await requestAiOutput({ kind: 'strategy', facts, fetchImpl: okFetch({ text: 'The score fell by 97.3 points.' }) })
    expect(result).toEqual({ ok: false, code: 'invalid_output' })
  })

  it('validates a conditions output and a mission output against their facts', async () => {
    const cf = conditionsFacts()
    expect((await requestAiOutput({ kind: 'conditions', facts: cf, fetchImpl: okFetch({ text: 'A reading with no invented numbers.' }, 'conditions') })).ok).toBe(true)
    const mf = missionFactsFor(strategyFacts({ n: 2, largest: 'greenSpaces' }))
    const mission = { title: 'Plant a tree', description: 'Plant one tree near home.', action: 'Ask a local group about a planting day.' }
    expect((await requestAiOutput({ kind: 'mission', facts: mf, fetchImpl: okFetch(mission, 'mission') })).ok).toBe(true)
    expect((await requestAiOutput({ kind: 'mission', facts: mf, fetchImpl: okFetch({ ...mission, title: 'Plant 3 trees' }, 'mission') })).code).toBe('invalid_output')
  })

  it('times out and aborts the fetch', async () => {
    vi.useFakeTimers()
    const fetchImpl = hangingFetch()
    const pending = requestAiOutput({ kind: 'strategy', facts: strategyFacts(), fetchImpl, timeoutMs: 500 })
    await vi.advanceTimersByTimeAsync(501)
    expect(await pending).toEqual({ ok: false, code: 'timeout' })
  })

  it('reports an abort by the caller as aborted, also before the call', async () => {
    const controller = new AbortController()
    const fetchImpl = hangingFetch()
    const pending = requestAiOutput({ kind: 'strategy', facts: strategyFacts(), fetchImpl, signal: controller.signal })
    controller.abort()
    expect(await pending).toEqual({ ok: false, code: 'aborted' })
    const again = vi.fn()
    expect(await requestAiOutput({ kind: 'strategy', facts: strategyFacts(), fetchImpl: again, signal: controller.signal })).toEqual({ ok: false, code: 'aborted' })
    expect(again).not.toHaveBeenCalled()
  })

  it('ignores a response that arrives after the caller aborted', async () => {
    const controller = new AbortController()
    const fetchImpl = vi.fn(async () => {
      controller.abort()
      return jsonResponse({ ok: true, kind: 'strategy', provider: 'ai', output: { text: 'late' } })
    })
    expect(await requestAiOutput({ kind: 'strategy', facts: strategyFacts(), fetchImpl, signal: controller.signal })).toEqual({ ok: false, code: 'aborted' })
  })

  it('returns unavailable when there is no fetch, without throwing', async () => {
    vi.stubGlobal('fetch', undefined)
    try {
      expect(await requestAiOutput({ kind: 'strategy', facts: strategyFacts() })).toEqual({ ok: false, code: 'unavailable' })
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe('createRequestBudget', () => {
  it('defaults to 20 and stops at the limit', () => {
    expect(AI_SESSION_REQUEST_BUDGET).toBe(20)
    const budget = createRequestBudget(2)
    expect([budget.take(), budget.take(), budget.take()]).toEqual([true, true, false])
    expect(budget.exhausted).toBe(true)
    expect(budget.used).toBe(2)
  })
})

describe('aiClient source', () => {
  it('holds no key, token or secret-like names', () => {
    const text = fs.readFileSync(path.resolve(__dirname, 'aiClient.js'), 'utf8')
    expect(text).not.toMatch(/process\.env|import\.meta|VITE_|api[_-]?key|token|Authorization|GEMINI|LLM_MODEL/i)
  })
})
