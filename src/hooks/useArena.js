import { useReducer } from 'react'
import {
  INTERVENTIONS,
  DEFAULT_INTENSITY,
  MIN_INTENSITY,
  MAX_INTENSITY,
} from '../data/interventions.js'

export const ARENA_ACTIONS = {
  TOGGLE: 'toggle',
  SET_INTENSITY: 'setIntensity',
  RESET: 'reset',
}

export function createInitialArenaState() {
  const selections = {}
  for (const { id } of INTERVENTIONS) {
    selections[id] = { active: false, intensity: 0, lastIntensity: 0 }
  }
  return { selections }
}

function normalizeIntensity(value) {
  const n = Math.round(Number(value))
  if (!Number.isFinite(n)) return MIN_INTENSITY
  return Math.min(MAX_INTENSITY, Math.max(MIN_INTENSITY, n))
}

export function arenaReducer(state, action) {
  switch (action.type) {
    case ARENA_ACTIONS.TOGGLE: {
      const current = state.selections[action.id]
      if (!current) return state
      let next
      if (current.active) {
        // Off: keep the last intensity for the session.
        next = { ...current, active: false, lastIntensity: current.intensity }
      } else {
        const intensity = current.intensity > 0 ? current.intensity : DEFAULT_INTENSITY
        next = { ...current, active: true, intensity, lastIntensity: intensity }
      }
      return { ...state, selections: { ...state.selections, [action.id]: next } }
    }
    case ARENA_ACTIONS.SET_INTENSITY: {
      const current = state.selections[action.id]
      // The slider is disabled while off, so ignore changes to inactive interventions.
      if (!current || !current.active) return state
      const intensity = normalizeIntensity(action.value)
      return {
        ...state,
        selections: {
          ...state.selections,
          [action.id]: { ...current, intensity, lastIntensity: intensity },
        },
      }
    }
    case ARENA_ACTIONS.RESET:
      return createInitialArenaState()
    default:
      return state
  }
}

export function useArena() {
  const [state, dispatch] = useReducer(arenaReducer, undefined, createInitialArenaState)
  return {
    selections: state.selections,
    toggle: (id) => dispatch({ type: ARENA_ACTIONS.TOGGLE, id }),
    setIntensity: (id, value) => dispatch({ type: ARENA_ACTIONS.SET_INTENSITY, id, value }),
    reset: () => dispatch({ type: ARENA_ACTIONS.RESET }),
  }
}
