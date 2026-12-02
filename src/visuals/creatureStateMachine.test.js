import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { createCreatureState, creatureReducer, hurtTierFor, CREATURE_ANIMATION_STATES } from './creatureStateMachine.js'
import {
  HURT_NONE_MAX_DELTA,
  HURT_TIER_MEDIUM_MIN,
  HURT_TIER_HEAVY_MIN,
} from './constants.js'

const MIN = 1
const S = (over = {}) => ({ ...createCreatureState(5, MIN), ...over })
const deploy = (targetFormNumber, scoreDecrease, defeated = false) => ({
  type: 'deployResolved', targetFormNumber, scoreDecrease, defeated,
})
const ended = (phaseToken) => ({ type: 'phaseEnded', phaseToken })
const run = (state, events) => events.reduce(creatureReducer, state)
const deepFreeze = (o) => {
  Object.values(o).forEach((v) => typeof v === 'object' && v !== null && deepFreeze(v))
  return Object.freeze(o)
}

// One representative state per phase. Token 7, pending form 3.
const PHASES = {
  dormant: createCreatureState(null, MIN),
  idle: S({ phaseToken: 7 }),
  attack: S({ animationState: 'attack', phaseToken: 7 }),
  hurt: S({ animationState: 'hurt', pendingFormNumber: 3, queue: ['transformation'], hurtTier: 'medium', phaseToken: 7 }),
  transformation: S({ animationState: 'transformation', pendingFormNumber: 3, queue: [], hurtTier: 'medium', phaseToken: 7 }),
  defeat: S({ animationState: 'defeat', formNumber: 5, pendingFormNumber: 1, queue: [], hurtTier: 'heavy', phaseToken: 7 }),
}

describe('hurtTierFor', () => {
  it('has the documented boundaries', () => {
    const rows = [
      [-3, 'none'], [0, 'none'], [HURT_NONE_MAX_DELTA, 'none'], [0.0500001, 'light'], [1, 'light'],
      [HURT_TIER_MEDIUM_MIN - 0.001, 'light'], [HURT_TIER_MEDIUM_MIN, 'medium'], [10, 'medium'],
      [HURT_TIER_HEAVY_MIN - 0.001, 'medium'], [HURT_TIER_HEAVY_MIN, 'heavy'], [100, 'heavy'],
      [NaN, 'none'], [undefined, 'none'], [Infinity, 'none'],
    ]
    for (const [d, tier] of rows) expect(hurtTierFor(d), String(d)).toBe(tier)
  })

  it('Property 34: is a non-decreasing step function', () => {
    const order = ['none', 'light', 'medium', 'heavy']
    let last = 0
    for (let d = 0; d <= 30; d += 0.05) {
      const idx = order.indexOf(hurtTierFor(d))
      expect(idx).toBeGreaterThanOrEqual(last)
      last = idx
    }
  })
})

describe('createCreatureState', () => {
  it('starts idle at the exact start form', () => {
    expect(createCreatureState(4, MIN)).toEqual({
      animationState: 'idle', formNumber: 4, pendingFormNumber: null, queue: [], hurtTier: 'none', phaseToken: 0,
    })
  })
  it('null or undefined start gives dormant at the minimum form', () => {
    for (const v of [null, undefined]) {
      const s = createCreatureState(v, MIN)
      expect(s.animationState).toBe('dormant')
      expect(s.formNumber).toBe(MIN)
    }
  })
})

describe('creatureReducer: every phase x every event', () => {
  // [phase, event label, event, expected animationState, expected extra fields (subset)]
  const rows = [
    // deployResolved with a hurt-and-transform result (target 3, decrease 10)
    ['dormant', 'deploy hurt+transform', deploy(3, 10), 'dormant', { formNumber: 1 }],
    ['idle', 'deploy hurt+transform', deploy(3, 10), 'hurt', { formNumber: 5, pendingFormNumber: 3, queue: ['transformation'], hurtTier: 'medium', phaseToken: 8 }],
    ['attack', 'deploy hurt+transform', deploy(3, 10), 'hurt', { formNumber: 5, pendingFormNumber: 3, queue: ['transformation'], phaseToken: 8 }],
    ['hurt', 'deploy hurt+transform', deploy(2, 20), 'hurt', { formNumber: 3, pendingFormNumber: 2, queue: ['transformation'], hurtTier: 'heavy', phaseToken: 8 }],
    ['transformation', 'deploy hurt+transform', deploy(2, 1), 'hurt', { formNumber: 3, pendingFormNumber: 2, queue: ['transformation'], hurtTier: 'light', phaseToken: 8 }],
    ['defeat', 'deploy hurt+transform', deploy(2, 20), 'defeat', { formNumber: 5, phaseToken: 7 }],
    // deployResolved with nothing visible (no tier, no transform)
    ['dormant', 'deploy nothing', deploy(5, 0), 'dormant', {}],
    ['idle', 'deploy nothing', deploy(5, 0), 'idle', { queue: [], pendingFormNumber: null, phaseToken: 7 }],
    ['attack', 'deploy nothing', deploy(5, 0), 'idle', { queue: [], pendingFormNumber: null, hurtTier: 'none' }],
    ['hurt', 'deploy nothing', deploy(3, 0), 'idle', { formNumber: 3, queue: [], pendingFormNumber: null }],
    ['transformation', 'deploy nothing', deploy(3, 0), 'idle', { formNumber: 3, queue: [] }],
    ['defeat', 'deploy nothing', deploy(5, 0), 'defeat', {}],
    // phaseEnded with the matching token
    ['dormant', 'phaseEnded ok', ended(7), 'dormant', {}],
    ['idle', 'phaseEnded ok', ended(7), 'idle', {}],
    ['attack', 'phaseEnded ok', ended(7), 'idle', { formNumber: 5, queue: [] }],
    ['hurt', 'phaseEnded ok', ended(7), 'transformation', { formNumber: 5, pendingFormNumber: 3, queue: [] }],
    ['transformation', 'phaseEnded ok', ended(7), 'idle', { formNumber: 3, pendingFormNumber: null, hurtTier: 'none' }],
    ['defeat', 'phaseEnded ok', ended(7), 'defeat', { formNumber: 5, pendingFormNumber: 1 }],
    // phaseEnded with a stale token
    ...Object.keys(PHASES).map((p) => [p, 'phaseEnded stale', ended(6), p, {}]),
    // attackTick
    ['dormant', 'attackTick', { type: 'attackTick' }, 'dormant', {}],
    ['idle', 'attackTick', { type: 'attackTick' }, 'attack', { phaseToken: 8, formNumber: 5, queue: [] }],
    ['attack', 'attackTick', { type: 'attackTick' }, 'attack', { phaseToken: 7 }],
    ['hurt', 'attackTick', { type: 'attackTick' }, 'hurt', { phaseToken: 7 }],
    ['transformation', 'attackTick', { type: 'attackTick' }, 'transformation', { phaseToken: 7 }],
    ['defeat', 'attackTick', { type: 'attackTick' }, 'defeat', { phaseToken: 7 }],
    // rebase
    ...Object.keys(PHASES).map((p) => [p, 'rebase 2', { type: 'rebase', startFormIndex: 2, minFormNumber: MIN }, 'idle',
      { formNumber: 2, pendingFormNumber: null, queue: [], hurtTier: 'none', phaseToken: 0 }]),
    ...Object.keys(PHASES).map((p) => [p, 'rebase null', { type: 'rebase', startFormIndex: null, minFormNumber: MIN }, 'dormant',
      { formNumber: MIN, pendingFormNumber: null, queue: [], phaseToken: 0 }]),
    // unknown event
    ...Object.keys(PHASES).map((p) => [p, 'unknown', { type: 'nope' }, p, {}]),
  ]

  it.each(rows)('%s + %s', (phase, _label, event, expectedState, extra) => {
    const before = PHASES[phase]
    const after = creatureReducer(before, event)
    expect(after.animationState).toBe(expectedState)
    for (const [k, v] of Object.entries(extra)) expect(after[k], k).toEqual(v)
    expect(CREATURE_ANIMATION_STATES).toContain(after.animationState)
  })

  it('covers every phase with every event type', () => {
    for (const phase of Object.keys(PHASES)) {
      for (const label of ['deploy hurt+transform', 'deploy nothing', 'phaseEnded ok', 'phaseEnded stale', 'attackTick', 'rebase 2', 'rebase null', 'unknown']) {
        expect(rows.some((r) => r[0] === phase && r[1] === label), `${phase} ${label}`).toBe(true)
      }
    }
  })
})

describe('queue results for each tier and flag combination (from idle)', () => {
  const rows = [
    // [decrease, target, defeated, expected first state, expected remaining queue]
    [0, 5, false, 'idle', []],
    [0.05, 5, false, 'idle', []],
    [0.06, 5, false, 'hurt', []],
    [5, 5, false, 'hurt', []],
    [15, 5, false, 'hurt', []],
    [0, 4, false, 'transformation', []],
    [0.05, 4, false, 'transformation', []],
    [1, 4, false, 'hurt', ['transformation']],
    [8, 2, false, 'hurt', ['transformation']],
    [20, 1, false, 'hurt', ['transformation']],
    [0, 5, true, 'defeat', []],
    [1, 5, true, 'hurt', ['defeat']],
    [20, 1, true, 'hurt', ['defeat']],
    [0, 1, true, 'defeat', []],
  ]
  it.each(rows)('decrease %s target %s defeated %s', (dec, target, defeated, first, rest) => {
    const after = creatureReducer(PHASES.idle, deploy(target, dec, defeated))
    expect(after.animationState).toBe(first)
    if (first !== 'idle') expect(after.queue).toEqual(rest)
    expect(after.queue).not.toContain('attack')
    expect(after.animationState).not.toBe('attack')
    expect(after.hurtTier).toBe(first === 'idle' ? 'none' : hurtTierFor(dec))
  })

  it('a hurt tier of none with no transform queues nothing and leaves state identical', () => {
    expect(creatureReducer(PHASES.idle, deploy(5, 0.05))).toBe(PHASES.idle)
  })
})

describe('Property 29: multi-threshold jump is one transformation', () => {
  it('queues exactly one transformation with the full target form', () => {
    for (const start of [3, 4, 5]) {
      for (let target = 1; target < start; target += 1) {
        const first = creatureReducer(createCreatureState(start, MIN), deploy(target, 0))
        expect(first.animationState).toBe('transformation')
        expect(first.pendingFormNumber).toBe(target)
        expect(first.queue).toEqual([])
        const done = creatureReducer(first, ended(first.phaseToken))
        expect(done.formNumber).toBe(target)
        expect(done.animationState).toBe('idle')
      }
    }
  })
})

describe('Property 30: defeat is reached and terminal', () => {
  it('queue ends in defeat whenever defeated is true', () => {
    for (const dec of [0, 1, 6, 20]) {
      for (const target of [5, 3, 1]) {
        const s = creatureReducer(PHASES.idle, deploy(target, dec, true))
        expect([s.animationState, ...s.queue].at(-1)).toBe('defeat')
        expect(s.queue.includes('transformation') || s.animationState === 'transformation').toBe(false)
      }
    }
  })
  it('ignores deployResolved, phaseEnded and attackTick (same reference)', () => {
    const d = PHASES.defeat
    for (const e of [deploy(1, 30, true), deploy(5, 0), ended(7), ended(0), { type: 'attackTick' }]) {
      expect(creatureReducer(d, e)).toBe(d)
    }
  })
  it('hurt then defeat plays in order and ends in a terminal defeat', () => {
    let s = creatureReducer(PHASES.idle, deploy(1, 20, true))
    expect(s.animationState).toBe('hurt')
    s = creatureReducer(s, ended(s.phaseToken))
    expect(s.animationState).toBe('defeat')
    const settled = creatureReducer(s, ended(s.phaseToken))
    expect(settled).toBe(s)
  })
  it('only rebase leaves defeat', () => {
    const s = creatureReducer(PHASES.defeat, { type: 'rebase', startFormIndex: 3, minFormNumber: MIN })
    expect(s).toEqual(createCreatureState(3, MIN))
  })
})

describe('Property 31: only rebase raises the form', () => {
  it('rebase sets the exact start form and discards pending phase and queue', () => {
    for (const phase of Object.keys(PHASES)) {
      for (const start of [1, 2, 3, 4, 5]) {
        expect(creatureReducer(PHASES[phase], { type: 'rebase', startFormIndex: start, minFormNumber: MIN })).toEqual(createCreatureState(start, MIN))
      }
    }
  })
  it('a target above the current form never raises it', () => {
    let s = S({ formNumber: 2 })
    s = creatureReducer(s, deploy(5, 0))
    expect(s.formNumber).toBe(2)
    s = creatureReducer(s, deploy(5, 10))
    expect(s.formNumber).toBe(2)
    expect(s.pendingFormNumber).toBe(2)
    expect(s.queue).toEqual([])
  })
  it('seeded sweep: formNumber never rises between rebases (resolved or interrupted)', () => {
    let seed = 12345
    const rand = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296 }
    for (let run_ = 0; run_ < 60; run_ += 1) {
      const start = 1 + Math.floor(rand() * 5)
      let s = createCreatureState(start, MIN)
      let ceiling = s.formNumber
      for (let i = 0; i < 40; i += 1) {
        const r = rand()
        let e
        if (r < 0.45) e = deploy(MIN + Math.floor(rand() * 5), rand() < 0.3 ? 0 : rand() * 25, rand() < 0.05)
        else if (r < 0.7) e = ended(rand() < 0.8 ? s.phaseToken : s.phaseToken + 1)
        else if (r < 0.9) e = { type: 'attackTick' }
        else { e = { type: 'rebase', startFormIndex: 1 + Math.floor(rand() * 5), minFormNumber: MIN }; }
        s = creatureReducer(s, e)
        if (e.type === 'rebase') ceiling = s.formNumber
        expect(s.formNumber).toBeLessThanOrEqual(ceiling)
        ceiling = Math.min(ceiling, s.formNumber)
        if (s.pendingFormNumber !== null) expect(s.pendingFormNumber).toBeLessThanOrEqual(s.formNumber)
      }
    }
  })
  it('formNumber is non-increasing across deployResolved sequences without rebase', () => {
    const targets = [5, 4, 4, 3, 5, 2, 1, 4, 1]
    let s = createCreatureState(5, MIN)
    let prev = s.formNumber
    for (const t of targets) {
      s = creatureReducer(s, deploy(t, 2))
      s = creatureReducer(s, ended(s.phaseToken))
      expect(s.formNumber).toBeLessThanOrEqual(prev)
      prev = s.formNumber
    }
  })
})

describe('Property 32: deterministic and token-gated', () => {
  const script = [deploy(3, 10), ended(1), { type: 'attackTick' }, ended(1), deploy(1, 1, true), ended(2), ended(3), { type: 'attackTick' }]
  it('identical sequences give identical states and never mutate input', () => {
    const start = deepFreeze(createCreatureState(5, MIN))
    const a = []
    const b = []
    script.reduce((s, e) => { const n = creatureReducer(s, e); a.push(n); return n }, start)
    script.reduce((s, e) => { const n = creatureReducer(s, e); b.push(n); return n }, start)
    expect(a).toEqual(b)
    for (const phase of Object.values(PHASES)) {
      const frozen = deepFreeze(structuredClone(phase))
      for (const e of [deploy(2, 9, true), ended(7), { type: 'attackTick' }, { type: 'rebase', startFormIndex: 2, minFormNumber: MIN }]) {
        expect(() => creatureReducer(frozen, e)).not.toThrow()
      }
    }
  })
  it('a mismatched token returns the very same state', () => {
    for (const phase of Object.values(PHASES)) {
      for (const token of [0, 6, 8, -1, 99]) {
        expect(creatureReducer(phase, ended(token))).toBe(phase)
      }
    }
  })
  it('a phaseEnded without a token never matches a numbered state', () => {
    expect(creatureReducer(PHASES.hurt, { type: 'phaseEnded' })).toBe(PHASES.hurt)
  })
})

describe('Property 33: interruption commits the pending form and discards the queue', () => {
  it('from transformation: commits pending form, then processes as idle', () => {
    const s = creatureReducer(PHASES.transformation, deploy(3, 0))
    expect(s.formNumber).toBe(3)
    expect(s.queue).toEqual([])
    expect(s.animationState).toBe('idle')
  })
  it('from transformation: new transform starts from the committed form', () => {
    const s = creatureReducer(PHASES.transformation, deploy(2, 0))
    expect(s.formNumber).toBe(3)
    expect(s.animationState).toBe('transformation')
    expect(s.pendingFormNumber).toBe(2)
    expect(s.queue).toEqual([])
  })
  it('from hurt: the old queued transformation is discarded and its form committed', () => {
    const s = creatureReducer(PHASES.hurt, deploy(3, 1))
    expect(s.formNumber).toBe(3)
    expect(s.animationState).toBe('hurt')
    expect(s.queue).toEqual([])
    expect(s.pendingFormNumber).toBe(3)
  })
  it('from attack: form is unchanged, hurt starts at once, the attack is dropped', () => {
    const s = creatureReducer(PHASES.attack, deploy(5, 6))
    expect(s.animationState).toBe('hurt')
    expect(s.formNumber).toBe(5)
    expect(s.queue).toEqual([])
  })
  it('the interrupted phase timer is invalidated by the new token', () => {
    const s = creatureReducer(PHASES.hurt, deploy(2, 6))
    expect(s.phaseToken).toBe(PHASES.hurt.phaseToken + 1)
    expect(creatureReducer(s, ended(PHASES.hurt.phaseToken))).toBe(s)
  })
  it('interrupted into a defeat ends in defeat', () => {
    const s = creatureReducer(PHASES.transformation, deploy(1, 0, true))
    expect(s.formNumber).toBe(3)
    expect(s.animationState).toBe('defeat')
  })
})

describe('dormant and attack rules', () => {
  it('dormant ignores deployResolved and attackTick and phaseEnded (same reference)', () => {
    const d = PHASES.dormant
    for (const e of [deploy(1, 30, true), deploy(1, 30), ended(0), { type: 'attackTick' }]) {
      expect(creatureReducer(d, e)).toBe(d)
    }
  })
  it('dormant rebases to idle when a start form arrives', () => {
    const s = creatureReducer(PHASES.dormant, { type: 'rebase', startFormIndex: 4, minFormNumber: MIN })
    expect(s.animationState).toBe('idle')
    expect(s.formNumber).toBe(4)
  })
  it('attackTick only from idle, returns to idle with no number change', () => {
    const a = creatureReducer(PHASES.idle, { type: 'attackTick' })
    expect(a.animationState).toBe('attack')
    const b = creatureReducer(a, ended(a.phaseToken))
    expect(b).toEqual({ ...PHASES.idle, phaseToken: a.phaseToken })
  })
  it('no sequence of Deploys ever produces an attack state or queue entry', () => {
    let seed = 99
    const rand = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296 }
    for (const start of PHASES.idle.formNumber ? [1, 2, 3, 4, 5, null] : []) {
      let s = createCreatureState(start, MIN)
      for (let i = 0; i < 50; i += 1) {
        const e = rand() < 0.6 ? deploy(1 + Math.floor(rand() * 5), rand() * 20, rand() < 0.05) : ended(s.phaseToken)
        const before = s.animationState
        s = creatureReducer(s, e)
        if (e.type === 'deployResolved') {
          expect(s.animationState).not.toBe('attack')
          expect(s.queue).not.toContain('attack')
        }
        if (before !== 'attack') expect(s.animationState).not.toBe('attack')
      }
    }
  })
})

describe('module boundary (Requirement 38.2)', () => {
  it('imports only src/visuals files and uses no timers, Date or random', () => {
    const file = path.resolve(__dirname, 'creatureStateMachine.js')
    const text = fs.readFileSync(file, 'utf8')
    const specs = [...text.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)].map((m) => m[1])
    expect(specs.length).toBeGreaterThan(0)
    for (const spec of specs) {
      expect(spec.startsWith('./') && !spec.includes('..')).toBe(true)
    }
    expect(text).not.toMatch(/\b(setTimeout|setInterval|Date\.|Math\.random|fetch\()/)
  })
})
