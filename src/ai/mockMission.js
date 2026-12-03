// Deterministic mock mission. Pure: the target comes from the mission facts (largest deployed contributor,
// chosen by buildMissionFacts with the canonical tie-break) and the text from data/missionTemplates.js.
// Template text has no digits and no pollution-reduction claim.
import { getMissionTemplates } from '../data/missionTemplates.js'

function normaliseIndex(value, length) {
  const n = Number.isInteger(value) ? value : 0
  return ((n % length) + length) % length
}

/**
 * @param {object|null} facts  mission facts, or null when nothing is deployed (returns null)
 * @param {number} [templateIndex]  rotation index. Default: the number of deployed interventions in the facts,
 *   so the same facts always give the same template. A different index gives a different template when the
 *   intervention has more than one.
 * @returns {{title:string, description:string, action:string, interventionId:string}|null}
 */
export function mockMission(facts, templateIndex) {
  if (!facts || facts.kind !== 'mission' || typeof facts.targetInterventionId !== 'string') return null
  const templates = getMissionTemplates(facts.targetInterventionId)
  if (templates.length === 0) return null
  const index = normaliseIndex(templateIndex === undefined ? facts.deployedCount : templateIndex, templates.length)
  const { title, description, action } = templates[index]
  return { title, description, action, interventionId: facts.targetInterventionId }
}
