import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AI_SESSION_REQUEST_BUDGET, CLIENT_CODES, createRequestBudget, requestAiOutput } from '../ai/aiClient.js'
import { mockExplainConditions, mockExplainStrategy } from '../ai/mockExplain.js'
import { mockMission } from '../ai/mockMission.js'
import {
  buildConditionsFactsFromView,
  buildMissionFacts,
  buildStrategyFactsFromDeployed,
  deployedKeyOf,
  readingKeyOf,
} from './aiInputs.js'

const IDLE_CONDITIONS = { key: null, status: 'idle', text: null, code: null }

/**
 * Explanations and mission, with the AI request policy (design "Request policy"):
 *  - conditions: the mock is computed at once for a loaded reading. One automatic AI request per loaded reading
 *    (key: provider id, station, measuredAt, place), aborted when the reading changes or starts loading.
 *  - strategy and mission: mock first, AI only from `explainStrategy` / `generateMission`. Never from slider,
 *    toggle, Deploy, Withdraw or Reset.
 *  - the "Based on earlier selections" flag compares the key stored with the text to the CURRENT DEPLOYED set.
 *    The staged selection never reaches this hook.
 *  - any failure, timeout, abort, budget stop or invalid output keeps the mock. Late responses are ignored.
 *
 * @param {{view:object, location:object|null, simulation:object, deployed:object,
 *   fetchImpl?:Function, enabled?:boolean, budgetLimit?:number, timeoutMs?:number}} input
 */
export function useExplanations({ view, location, simulation, deployed, fetchImpl, enabled = true, budgetLimit = AI_SESSION_REQUEST_BUDGET, timeoutMs }) {
  const budgetRef = useRef(null)
  if (budgetRef.current === null) budgetRef.current = createRequestBudget(budgetLimit)
  const budget = budgetRef.current
  const optionsRef = useRef({})
  optionsRef.current = { fetchImpl, timeoutMs, enabled }

  // Conditions: facts and mock are pure functions of the loaded reading.
  const readingKey = readingKeyOf(view, location)
  const conditionsFacts = useMemo(() => buildConditionsFactsFromView(view), [view])
  const factsRef = useRef(null)
  factsRef.current = conditionsFacts
  const conditionsMock = useMemo(() => (conditionsFacts ? mockExplainConditions(conditionsFacts) : null), [conditionsFacts])
  const [conditionsAi, setConditionsAi] = useState(IDLE_CONDITIONS)
  const requestedKeyRef = useRef(null)

  useEffect(() => {
    const facts = factsRef.current
    // No loaded reading: nothing to ask. A finished result is kept per key, so the same reading coming back
    // (for example after a retry) shows its AI text again without a second request.
    if (!readingKey || !facts) return undefined
    if (requestedKeyRef.current === readingKey) return undefined // already asked for this reading: deduplicated
    requestedKeyRef.current = readingKey
    if (!optionsRef.current.enabled) {
      setConditionsAi({ key: readingKey, status: 'fallback', text: null, code: CLIENT_CODES.NO_FETCH })
      return undefined
    }
    if (!budget.take()) {
      setConditionsAi({ key: readingKey, status: 'fallback', text: null, code: CLIENT_CODES.BUDGET })
      return undefined
    }
    const controller = new AbortController()
    let finished = false
    setConditionsAi({ key: readingKey, status: 'loading', text: null, code: null })
    requestAiOutput({
      kind: 'conditions',
      facts,
      signal: controller.signal,
      fetchImpl: optionsRef.current.fetchImpl,
      timeoutMs: optionsRef.current.timeoutMs,
    }).then((result) => {
      if (controller.signal.aborted) return
      finished = true
      setConditionsAi(
        result.ok
          ? { key: readingKey, status: 'ai', text: result.output.text, code: null }
          : { key: readingKey, status: 'fallback', text: null, code: result.code },
      )
    })
    return () => {
      controller.abort() // the reading changed, started loading again, or the app unmounted
      if (!finished) requestedKeyRef.current = null
    }
  }, [readingKey, budget])

  const conditions = useMemo(() => {
    if (!conditionsFacts || !readingKey) return { available: false }
    const current = conditionsAi.key === readingKey ? conditionsAi : IDLE_CONDITIONS
    const useAi = current.status === 'ai' && typeof current.text === 'string'
    return {
      available: true,
      source: useAi ? 'ai' : 'mock',
      text: useAi ? current.text : conditionsMock,
      loading: current.status === 'loading',
      failureCode: current.status === 'fallback' ? current.code : null,
    }
  }, [conditionsFacts, readingKey, conditionsAi, conditionsMock])

  // Strategy and mission. Each keeps the deployed-set key it was made for.
  const deployedKey = deployedKeyOf(deployed)
  const latestDeployedKeyRef = useRef(deployedKey)
  latestDeployedKeyRef.current = deployedKey
  const [strategy, setStrategy] = useState(null)
  const [mission, setMission] = useState(null)
  const strategyRun = useRef({ id: 0, controller: null })
  const missionRun = useRef({ id: 0, controller: null })
  const missionRotation = useRef({ key: null, count: 0 })

  const startRun = (runRef) => {
    runRef.current.controller?.abort()
    runRef.current.id += 1
    const controller = new AbortController()
    runRef.current.controller = controller
    return { id: runRef.current.id, controller }
  }
  const isCurrent = (runRef, run) => runRef.current.id === run.id && !run.controller.signal.aborted

  const explainStrategy = () => {
    const facts = buildStrategyFactsFromDeployed(simulation, deployed)
    if (!facts) return
    const key = deployedKey
    const run = startRun(strategyRun)
    const base = { key, facts, mockText: mockExplainStrategy(facts), aiText: null, status: 'mock', code: null }
    if (facts.interventions.length === 0) {
      setStrategy(base) // the encouragement text: nothing to ask the AI about
      return
    }
    if (!optionsRef.current.enabled) {
      setStrategy({ ...base, status: 'fallback', code: CLIENT_CODES.NO_FETCH })
      return
    }
    if (!budget.take()) {
      setStrategy({ ...base, status: 'fallback', code: CLIENT_CODES.BUDGET })
      return
    }
    setStrategy({ ...base, status: 'loading' })
    requestAiOutput({
      kind: 'strategy',
      facts,
      signal: run.controller.signal,
      fetchImpl: optionsRef.current.fetchImpl,
      timeoutMs: optionsRef.current.timeoutMs,
    }).then((result) => {
      if (!isCurrent(strategyRun, run)) return
      if (key !== latestDeployedKeyRef.current) {
        setStrategy({ ...base, status: 'mock' }) // arrived for an old deployed set: ignored
        return
      }
      setStrategy(
        result.ok
          ? { ...base, status: 'ai', aiText: result.output.text }
          : { ...base, status: 'fallback', code: result.code },
      )
    })
  }

  const generateMission = () => {
    const strategyFacts = buildStrategyFactsFromDeployed(simulation, deployed)
    const facts = strategyFacts ? buildMissionFacts(strategyFacts) : null
    if (!facts) return // nothing deployed: the control is disabled
    const key = deployedKey
    if (missionRotation.current.key !== key) missionRotation.current = { key, count: 0 }
    const templateIndex = facts.deployedCount + missionRotation.current.count
    missionRotation.current.count += 1
    const mock = mockMission(facts, templateIndex)
    if (!mock) return
    const run = startRun(missionRun)
    const base = { key, facts, mock, ai: null, status: 'mock', code: null }
    if (!optionsRef.current.enabled) {
      setMission({ ...base, status: 'fallback', code: CLIENT_CODES.NO_FETCH })
      return
    }
    if (!budget.take()) {
      setMission({ ...base, status: 'fallback', code: CLIENT_CODES.BUDGET })
      return
    }
    setMission({ ...base, status: 'loading' })
    requestAiOutput({
      kind: 'mission',
      facts,
      signal: run.controller.signal,
      fetchImpl: optionsRef.current.fetchImpl,
      timeoutMs: optionsRef.current.timeoutMs,
    }).then((result) => {
      if (!isCurrent(missionRun, run)) return
      if (key !== latestDeployedKeyRef.current) {
        setMission({ ...base, status: 'mock' })
        return
      }
      setMission(
        result.ok
          ? { ...base, status: 'ai', ai: { ...result.output, interventionId: facts.targetInterventionId } }
          : { ...base, status: 'fallback', code: result.code },
      )
    })
  }

  // Reset and a location change: abort pending strategy and mission requests and clear both texts.
  // (Pending conditions requests follow the reading key instead, so a plain Reset does not cancel them.)
  const resetExplanations = useCallback(() => {
    for (const runRef of [strategyRun, missionRun]) {
      runRef.current.controller?.abort()
      runRef.current.id += 1
      runRef.current.controller = null
    }
    missionRotation.current = { key: null, count: 0 }
    setStrategy(null)
    setMission(null)
  }, [])

  useEffect(
    () => () => {
      strategyRun.current.controller?.abort()
      missionRun.current.controller?.abort()
    },
    [],
  )

  const present = (item) => {
    if (!item) return null
    const useAi = item.status === 'ai'
    return {
      source: useAi ? 'ai' : 'mock',
      loading: item.status === 'loading',
      failureCode: item.status === 'fallback' ? item.code : null,
      isEarlier: item.key !== deployedKey,
    }
  }

  const strategyView = strategy
    ? { ...present(strategy), text: strategy.status === 'ai' ? strategy.aiText : strategy.mockText, hasInterventions: strategy.facts.interventions.length > 0 }
    : null
  const missionView = mission
    ? { ...present(mission), mission: mission.status === 'ai' ? mission.ai : mission.mock }
    : null

  return {
    conditions,
    strategy: strategyView,
    mission: missionView,
    canGenerateMission: Object.keys(deployed ?? {}).length > 0,
    budgetExhausted: budget.exhausted,
    explainStrategy,
    generateMission,
    resetExplanations,
  }
}
