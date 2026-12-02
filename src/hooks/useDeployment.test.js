import { describe, it, expect } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import {
  DEPLOY_ACTIONS,
  KNOWN_INTERVENTION_IDS,
  buildSimulationInput,
  createInitialDeploymentState,
  deploymentReducer,
  getDeploymentStatusText,
  useDeployment,
} from './useDeployment.js'
import { createInitialArenaState, arenaReducer, ARENA_ACTIONS } from './useArena.js'

const deployAction = (id, intensity, extra = {}) => ({
  type: DEPLOY_ACTIONS.DEPLOY, id, intensity, selected: true, defeated: false, ...extra,
})
const run = (actions, start = createInitialDeploymentState()) => actions.reduce(deploymentReducer, start)

describe('deploymentReducer', () => {
  it('starts empty and not battle over', () => {
    expect(createInitialDeploymentState()).toEqual({ deployed: {}, battleOver: false })
  })

  it('selecting (staging) does not deploy anything', () => {
    let arena = createInitialArenaState()
    arena = arenaReducer(arena, { type: ARENA_ACTIONS.TOGGLE, id: 'trafficReduction' })
    arena = arenaReducer(arena, { type: ARENA_ACTIONS.SET_INTENSITY, id: 'trafficReduction', value: 80 })
    const state = createInitialDeploymentState()
    expect(deploymentReducer(state, { type: 'toggle', id: 'trafficReduction' })).toBe(state)
    expect(state.deployed).toEqual({})
  })

  it('deploys at the staged intensity', () => {
    expect(run([deployAction('trafficReduction', 50)]).deployed).toEqual({ trafficReduction: { intensity: 50 } })
  })

  it('redeploy at a new intensity replaces it', () => {
    const s = run([deployAction('greenSpaces', 40), deployAction('greenSpaces', 70)])
    expect(s.deployed).toEqual({ greenSpaces: { intensity: 70 } })
  })

  it.each([
    ['not selected', deployAction('greenSpaces', 40, { selected: false })],
    ['intensity 0', deployAction('greenSpaces', 0)],
    ['negative intensity', deployAction('greenSpaces', -5)],
    ['NaN intensity', deployAction('greenSpaces', NaN)],
    ['unknown id', deployAction('nope', 40)],
  ])('ignores Deploy when %s', (_name, action) => {
    const state = createInitialDeploymentState()
    expect(deploymentReducer(state, action)).toBe(state)
  })

  it('same-intensity Deploy is a no-op (same state reference)', () => {
    const s = run([deployAction('greenSpaces', 40)])
    expect(deploymentReducer(s, deployAction('greenSpaces', 40))).toBe(s)
  })

  it('withdraw removes exactly one entry', () => {
    const s = run([deployAction('greenSpaces', 40), deployAction('trafficReduction', 60), { type: DEPLOY_ACTIONS.WITHDRAW, id: 'greenSpaces' }])
    expect(s.deployed).toEqual({ trafficReduction: { intensity: 60 } })
  })

  it('withdraw of a non-deployed id is a no-op', () => {
    const s = run([deployAction('greenSpaces', 40)])
    expect(deploymentReducer(s, { type: DEPLOY_ACTIONS.WITHDRAW, id: 'trafficReduction' })).toBe(s)
  })

  it('reset clears deployed and the latch', () => {
    const s = run([deployAction('greenSpaces', 40, { defeated: true }), { type: DEPLOY_ACTIONS.RESET }])
    expect(s).toEqual({ deployed: {}, battleOver: false })
  })

  it('a defeating Deploy sets the latch at once and locks Deploy and Withdraw', () => {
    const s = run([deployAction('greenSpaces', 40), deployAction('trafficReduction', 90, { defeated: true })])
    expect(s.battleOver).toBe(true)
    expect(s.deployed).toEqual({ greenSpaces: { intensity: 40 }, trafficReduction: { intensity: 90 } })
    expect(deploymentReducer(s, deployAction('wasteBurning', 30))).toBe(s)
    expect(deploymentReducer(s, deployAction('greenSpaces', 99))).toBe(s)
    expect(deploymentReducer(s, { type: DEPLOY_ACTIONS.WITHDRAW, id: 'greenSpaces' })).toBe(s)
    expect(run([{ type: DEPLOY_ACTIONS.RESET }], s)).toEqual(createInitialDeploymentState())
  })

  it('an ignored Deploy never sets the latch', () => {
    const s = run([deployAction('greenSpaces', 0, { defeated: true }), deployAction('greenSpaces', 40, { selected: false, defeated: true })])
    expect(s.battleOver).toBe(false)
  })

  it('independent Deploys in any order give the same final map', () => {
    const set = [['trafficReduction', 30], ['greenSpaces', 60], ['industrialControls', 90]]
    const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]
    const finals = perms.map((p) => run(p.map((i) => deployAction(...set[i]))).deployed)
    for (const f of finals) expect(f).toEqual(finals[0])
    expect(finals[0]).toEqual({
      trafficReduction: { intensity: 30 }, greenSpaces: { intensity: 60 }, industrialControls: { intensity: 90 },
    })
  })

  it('Property 37 (reducer): staged-only changes never touch deployed; Deploy/Withdraw change exactly one entry', () => {
    const base = run([deployAction('greenSpaces', 40), deployAction('trafficReduction', 60)])
    // Arena actions are not deployment actions.
    for (const type of ['toggle', 'setIntensity', 'unknown']) {
      expect(deploymentReducer(base, { type, id: 'greenSpaces', value: 10 })).toBe(base)
    }
    // Deploy changes only the targeted entry.
    const after = deploymentReducer(base, deployAction('wasteBurning', 25))
    expect(after.deployed).toEqual({ ...base.deployed, wasteBurning: { intensity: 25 } })
    const updated = deploymentReducer(base, deployAction('greenSpaces', 55))
    expect(updated.deployed).toEqual({ ...base.deployed, greenSpaces: { intensity: 55 } })
    // Withdraw removes only the targeted entry.
    const withdrawn = deploymentReducer(base, { type: DEPLOY_ACTIONS.WITHDRAW, id: 'trafficReduction' })
    expect(withdrawn.deployed).toEqual({ greenSpaces: { intensity: 40 } })
  })

  it('does not mutate the previous state', () => {
    const s = run([deployAction('greenSpaces', 40)])
    const snapshot = JSON.parse(JSON.stringify(s))
    deploymentReducer(s, deployAction('trafficReduction', 20))
    deploymentReducer(s, { type: DEPLOY_ACTIONS.WITHDRAW, id: 'greenSpaces' })
    expect(s).toEqual(snapshot)
  })
})

describe('buildSimulationInput', () => {
  it('lists every known id once, inactive at 0 when not deployed', () => {
    const input = buildSimulationInput({})
    expect(input.map((i) => i.id)).toEqual(KNOWN_INTERVENTION_IDS)
    expect(input.every((i) => i.active === false && i.intensity === 0)).toBe(true)
  })

  it('marks deployed entries active at their intensity and ignores unknown ids', () => {
    const input = buildSimulationInput({ greenSpaces: { intensity: 40 }, bogus: { intensity: 90 } })
    expect(input).toHaveLength(KNOWN_INTERVENTION_IDS.length)
    expect(input.find((i) => i.id === 'greenSpaces')).toEqual({ id: 'greenSpaces', active: true, intensity: 40 })
    expect(input.some((i) => i.id === 'bogus')).toBe(false)
    expect(input.filter((i) => i.active)).toHaveLength(1)
  })
})

describe('getDeploymentStatusText', () => {
  it.each([
    ['not deployed, nothing staged', undefined, { active: false, intensity: 0 }, 'Not deployed'],
    ['not deployed, staged', undefined, { active: true, intensity: 50 }, 'Not deployed'],
    ['deployed, staged equal', { intensity: 50 }, { active: true, intensity: 50 }, 'Deployed at 50 percent'],
    ['deployed, staged off', { intensity: 50 }, { active: false, intensity: 50 }, 'Deployed at 50 percent'],
    ['deployed, no staged info', { intensity: 30 }, undefined, 'Deployed at 30 percent'],
    ['deployed, staged differs', { intensity: 50 }, { active: true, intensity: 70 }, 'Deployed at 50 percent, staged change not applied'],
  ])('%s', (_n, entry, staged, expected) => {
    expect(getDeploymentStatusText(entry, staged)).toBe(expected)
  })
})

describe('useDeployment hook', () => {
  it('deploys, withdraws and resets through the hook', () => {
    const { result } = renderHook(() => useDeployment())
    expect(result.current.deployed).toEqual({})
    act(() => result.current.deploy('greenSpaces', 40, { selected: true }))
    expect(result.current.deployed).toEqual({ greenSpaces: { intensity: 40 } })
    act(() => result.current.withdraw('greenSpaces'))
    expect(result.current.deployed).toEqual({})
    act(() => result.current.deploy('greenSpaces', 40))
    expect(result.current.deployed).toEqual({})
  })

  it('latches battleOver on a defeating Deploy and clears it on reset', () => {
    const { result } = renderHook(() => useDeployment())
    act(() => result.current.deploy('greenSpaces', 100, { selected: true, defeated: true }))
    expect(result.current.battleOver).toBe(true)
    act(() => result.current.withdraw('greenSpaces'))
    expect(result.current.deployed).toEqual({ greenSpaces: { intensity: 100 } })
    act(() => result.current.resetDeployment())
    expect(result.current.battleOver).toBe(false)
    expect(result.current.deployed).toEqual({})
  })
})
