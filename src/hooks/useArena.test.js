import { describe, it, expect } from 'vitest'
import { arenaReducer, createInitialArenaState, ARENA_ACTIONS } from './useArena.js'
import { INTERVENTIONS } from '../data/interventions.js'

const ID = INTERVENTIONS[0].id
const run = (state, ...actions) => actions.reduce(arenaReducer, state)
const toggle = { type: ARENA_ACTIONS.TOGGLE, id: ID }
const set = (value) => ({ type: ARENA_ACTIONS.SET_INTENSITY, id: ID, value })

describe('arenaReducer', () => {
  it('starts with six interventions off at intensity 0', () => {
    const { selections } = createInitialArenaState()
    expect(Object.keys(selections)).toHaveLength(6)
    for (const s of Object.values(selections)) expect(s).toMatchObject({ active: false, intensity: 0 })
  })

  it('toggle on from 0 sets intensity 50', () => {
    expect(run(createInitialArenaState(), toggle).selections[ID]).toMatchObject({ active: true, intensity: 50 })
  })

  it('toggle off then on keeps the remembered intensity', () => {
    const s = run(createInitialArenaState(), toggle, set(80), toggle)
    expect(s.selections[ID]).toMatchObject({ active: false, intensity: 80, lastIntensity: 80 })
    expect(run(s, toggle).selections[ID]).toMatchObject({ active: true, intensity: 80 })
  })

  it('clamps and rounds slider values to integers 0..100', () => {
    const on = run(createInitialArenaState(), toggle)
    expect(run(on, set(250)).selections[ID].intensity).toBe(100)
    expect(run(on, set(-5)).selections[ID].intensity).toBe(0)
    expect(run(on, set(33.6)).selections[ID].intensity).toBe(34)
  })

  it('ignores slider changes while off and resets to initial', () => {
    const initial = createInitialArenaState()
    expect(run(initial, set(70)).selections[ID].intensity).toBe(0)
    expect(run(initial, toggle, set(70), { type: ARENA_ACTIONS.RESET })).toEqual(initial)
  })
})
