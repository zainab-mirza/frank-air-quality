import { useCallback, useReducer } from 'react'
import { INTERVENTIONS } from '../data/interventions.js'

// Deployed_Interventions: what has actually been applied. The staged selection stays in useArena.
// state: { deployed: { [id]: { intensity } }, battleOver: boolean }
export const DEPLOY_ACTIONS = {
  DEPLOY: 'deploy',
  WITHDRAW: 'withdraw',
  RESET: 'reset',
}

export const KNOWN_INTERVENTION_IDS = INTERVENTIONS.map((i) => i.id)

export const DEPLOYMENT_STATUS_TEXT = {
  notDeployed: 'Not deployed',
  deployed: (n) => `Deployed at ${n} percent`,
  deployedStagedChange: (n) => `Deployed at ${n} percent, staged change not applied`,
}

export function createInitialDeploymentState() {
  return { deployed: {}, battleOver: false }
}

function isKnownId(id) {
  return KNOWN_INTERVENTION_IDS.includes(id)
}

/**
 * Action shapes:
 *  deploy:   { type, id, intensity, selected, defeated }
 *            `selected` is the staged active flag, `intensity` the staged intensity.
 *            `defeated` is true when the caller's deterministic result for the deployed map
 *            including this Deploy is Minimal. The reducer never computes it.
 *  withdraw: { type, id }
 *  reset:    { type }  (also used on a new location)
 */
export function deploymentReducer(state, action) {
  switch (action.type) {
    case DEPLOY_ACTIONS.DEPLOY: {
      const { id, intensity, selected, defeated } = action
      if (state.battleOver) return state
      if (!isKnownId(id) || selected !== true) return state
      if (typeof intensity !== 'number' || !Number.isFinite(intensity) || intensity <= 0) return state
      if (state.deployed[id]?.intensity === intensity) return state
      return {
        deployed: { ...state.deployed, [id]: { intensity } },
        battleOver: defeated === true,
      }
    }
    case DEPLOY_ACTIONS.WITHDRAW: {
      if (state.battleOver) return state
      if (!Object.prototype.hasOwnProperty.call(state.deployed, action.id)) return state
      const deployed = { ...state.deployed }
      delete deployed[action.id]
      return { ...state, deployed }
    }
    case DEPLOY_ACTIONS.RESET:
      return createInitialDeploymentState()
    default:
      return state
  }
}

/** Status text for one intervention. `staged` is `{ active, intensity }` from the staged selection. */
export function getDeploymentStatusText(deployedEntry, staged) {
  if (!deployedEntry) return DEPLOYMENT_STATUS_TEXT.notDeployed
  const n = deployedEntry.intensity
  if (staged && staged.active && staged.intensity !== n) {
    return DEPLOYMENT_STATUS_TEXT.deployedStagedChange(n)
  }
  return DEPLOYMENT_STATUS_TEXT.deployed(n)
}

/** Simulation input from the deployed map only. Unknown ids are ignored. */
export function buildSimulationInput(deployed) {
  const map = deployed ?? {}
  return KNOWN_INTERVENTION_IDS.map((id) => {
    const entry = Object.prototype.hasOwnProperty.call(map, id) ? map[id] : undefined
    return entry
      ? { id, active: true, intensity: entry.intensity }
      : { id, active: false, intensity: 0 }
  })
}

export function useDeployment() {
  const [state, dispatch] = useReducer(deploymentReducer, undefined, createInitialDeploymentState)
  const deploy = useCallback(
    (id, intensity, { selected = false, defeated = false } = {}) =>
      dispatch({ type: DEPLOY_ACTIONS.DEPLOY, id, intensity, selected, defeated }),
    [],
  )
  const withdraw = useCallback((id) => dispatch({ type: DEPLOY_ACTIONS.WITHDRAW, id }), [])
  const resetDeployment = useCallback(() => dispatch({ type: DEPLOY_ACTIONS.RESET }), [])
  return { deployed: state.deployed, battleOver: state.battleOver, deploy, withdraw, resetDeployment }
}
