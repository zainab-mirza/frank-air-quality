import { describe, it, expect } from 'vitest'
import {
  buildBattleAnnouncement,
  buildCreatureTextAlternative,
  buildDormantCaption,
  buildDormantTextAlternative,
  DORMANT_CAPTION_TEXT,
  ANNOUNCEMENT_EVENT_KINDS,
} from './buildBattleAnnouncement.js'
import { CREATURE_FORMS } from '../../data/creatureForms.js'
import { INTERVENTIONS } from '../../data/interventions.js'

// Test-local copy of real-AQI-claim patterns (Requirement 37.4 phrases plus common claim shapes).
const REAL_AQI_CLAIM_PATTERNS = [
  /improved aqi/i,
  /aqi reduced/i,
  /air quality improved/i,
  /cleaner air/i,
  /\b(reduced|lowered|improved|changed|cut)\b[^.]*\b(aqi|air quality)\b/i,
  /\b(aqi|air quality)\b[^.]*\b(fell|dropped|improved|reduced|changed)\b/i,
]

const names = {
  traffic: INTERVENTIONS[0]?.name ?? 'Traffic reduction',
  from: CREATURE_FORMS[2].name,
  to: CREATURE_FORMS[1].name,
}

const EVENTS = [
  ['deploy', { kind: 'deploy', interventionName: names.traffic, intensity: 60 }, [names.traffic, '60 percent']],
  ['withdraw', { kind: 'withdraw', interventionName: names.traffic }, [names.traffic]],
  ['hurt', { kind: 'hurt', formName: names.from }, [names.from]],
  ['transformation', { kind: 'transformation', fromFormName: names.from, toFormName: names.to }, [names.from, names.to]],
  ['defeat', { kind: 'defeat', formName: names.from }, [names.from]],
  ['reset', { kind: 'reset', formName: names.from }, [names.from]],
  ['rebase', { kind: 'rebase', formName: names.to }, [names.to]],
  [
    'combined deploy + hurt + transformation',
    { kind: 'deploy', interventionName: names.traffic, intensity: 80, formName: names.from, hurt: true, toFormName: names.to },
    [names.traffic, names.from, names.to],
  ],
  [
    'combined deploy + hurt + defeat',
    { kind: 'deploy', interventionName: names.traffic, intensity: 100, formName: names.from, hurt: true, defeated: true },
    [names.traffic, names.from, 'defeated'],
  ],
]

describe('buildBattleAnnouncement (Property 38)', () => {
  it.each(EVENTS)('%s: labelled, names present, no AQI value, no real-AQI claim', (_label, event, expected) => {
    const text = buildBattleAnnouncement(event)
    expect(text).not.toBe('')
    expect(text).toMatch(/simulated|fictional/i)
    for (const part of expected) expect(text).toContain(part)
    // Only digits allowed: the deployed intensity written "N percent".
    const withoutPercent = text.replace(/\d+ percent/g, '')
    expect(withoutPercent).not.toMatch(/\d/)
    expect(text).not.toMatch(/\baqi\b/i)
    for (const re of REAL_AQI_CLAIM_PATTERNS) expect(text).not.toMatch(re)
  })

  it('covers every event kind', () => {
    const covered = new Set(EVENTS.map(([, e]) => e.kind))
    for (const kind of ANNOUNCEMENT_EVENT_KINDS) expect(covered.has(kind)).toBe(true)
  })

  it('a multi-phase Deploy yields one combined message with a single deploy sentence', () => {
    const text = buildBattleAnnouncement(EVENTS[7][1])
    expect(text.match(/Deployed/g)).toHaveLength(1)
    expect(text).toContain('hurt')
    expect(text).toContain(`transformed into ${names.to}`)
  })

  it('edited form and intervention names flow into the text', () => {
    expect(buildBattleAnnouncement({ kind: 'hurt', formName: 'Edited Form X' })).toContain('Edited Form X')
    expect(buildBattleAnnouncement({ kind: 'withdraw', interventionName: 'Edited Ability Y' })).toContain('Edited Ability Y')
    expect(buildBattleAnnouncement({ kind: 'transformation', fromFormName: 'AA', toFormName: 'BB' })).toMatch(/AA.*BB/)
  })

  it.each([[{ kind: 'attack' }], [{ kind: 'attackTick' }], [{ kind: 'unknown' }], [{}], [null], [undefined], ['deploy']])(
    'returns empty text for non-announced event %j',
    (event) => {
      expect(buildBattleAnnouncement(event)).toBe('')
    },
  )

  it('is deterministic', () => {
    for (const [, event] of EVENTS) {
      expect(buildBattleAnnouncement(event)).toBe(buildBattleAnnouncement({ ...event }))
    }
  })
})

describe('buildCreatureTextAlternative', () => {
  it.each(['dormant', 'idle', 'defeated'])('states form name, number of five, Simulated power, %s and fictional', (state) => {
    const text = buildCreatureTextAlternative({ formName: names.from, formNumber: 3, power: 54, state })
    expect(text).toContain(names.from)
    expect(text).toContain('3 of 5')
    expect(text).toContain('Simulated power 54')
    expect(text).toContain(state)
    expect(text).toMatch(/fictional/i)
  })

  it('handles missing power and uses the passed form name and total', () => {
    const text = buildCreatureTextAlternative({ formName: 'Edited', formNumber: 2, totalForms: 5, power: null, state: 'idle' })
    expect(text).toContain('Edited')
    expect(text).toContain('Simulated power unavailable')
  })

  it('dormant caption is labelled and deterministic', () => {
    expect(buildDormantCaption()).toBe(DORMANT_CAPTION_TEXT)
    expect(DORMANT_CAPTION_TEXT).toMatch(/dormant/)
    expect(DORMANT_CAPTION_TEXT).toMatch(/fictional|simulated/i)
    for (const re of REAL_AQI_CLAIM_PATTERNS) expect(DORMANT_CAPTION_TEXT).not.toMatch(re)
  })
})


describe('buildDormantTextAlternative', () => {
  it('states dormant, Simulated power and fictional, with no form name or number', () => {
    const text = buildDormantTextAlternative({ power: 50 })
    expect(text).toMatch(/Fictional creature: dormant/)
    expect(text).toContain('Simulated power 50')
    expect(text).toContain('State: dormant')
    expect(text).not.toMatch(/form \d/)
    expect(buildDormantTextAlternative()).toContain('Simulated power unavailable')
  })
})
