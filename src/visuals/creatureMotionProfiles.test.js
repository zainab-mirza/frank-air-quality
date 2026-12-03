import { describe, it, expect } from 'vitest'
import {
  CREATURE_MOTION_PROFILES,
  MOTION_SHAKE_PX_CAP,
  MOTION_GLIDE_FRACTION_CAP,
  MOTION_SCALE_DELTA_CAP,
  MOTION_BOB_PX_CAP,
  MOTION_JITTER_HZ_CAP,
} from './creatureMotionProfiles.js'
import { CREATURE_FORMS } from '../data/creatureForms.js'
import * as C from './constants.js'
import * as L from './livingSceneConstants.js'

describe('creature motion profiles', () => {
  const ids = CREATURE_FORMS.map((f) => f.id)

  it('has exactly one profile per form id', () => {
    expect(Object.keys(CREATURE_MOTION_PROFILES).sort()).toEqual([...ids].sort())
  })

  it('is complete: idleLoop, hurtRecoil, transformOut, defeat, restPose; transformIn for forms 1 to 4 only', () => {
    for (const form of CREATURE_FORMS) {
      const p = CREATURE_MOTION_PROFILES[form.id]
      for (const key of ['idleLoop', 'hurtRecoil', 'transformOut', 'defeat', 'restPose']) {
        expect(p[key], `${form.id}.${key}`).toBeTruthy()
        expect(typeof p[key].style).toBe('string')
      }
      if (form.formNumber < CREATURE_FORMS.length) expect(p.transformIn, `${form.id}.transformIn`).toBeTruthy()
      else expect(p.transformIn).toBeUndefined()
    }
  })

  it('has pairwise distinct idleLoop and defeat styles', () => {
    for (const key of ['idleLoop', 'defeat']) {
      const styles = ids.map((id) => CREATURE_MOTION_PROFILES[id][key].style)
      expect(new Set(styles).size).toBe(ids.length)
    }
  })

  it('idle style matches the form motionSignature', () => {
    for (const f of CREATURE_FORMS) {
      expect(CREATURE_MOTION_PROFILES[f.id].idleLoop.style).toBe(f.identity.motionSignature)
    }
  })

  it('keeps amplitudes within the named caps', () => {
    const { wisp, wraith, banshee, leviathan, haze } = CREATURE_MOTION_PROFILES
    expect(banshee.idleLoop.shakePx).toBeLessThanOrEqual(MOTION_SHAKE_PX_CAP)
    expect(leviathan.idleLoop.quakePx).toBeLessThanOrEqual(MOTION_SHAKE_PX_CAP)
    expect(banshee.idleLoop.jitterHz).toBeLessThanOrEqual(MOTION_JITTER_HZ_CAP)
    expect(wraith.idleLoop.glideFraction).toBeLessThanOrEqual(MOTION_GLIDE_FRACTION_CAP)
    expect(wisp.idleLoop.bobPx).toBeLessThanOrEqual(MOTION_BOB_PX_CAP)
    for (const p of [wisp, haze, leviathan]) {
      expect(p.idleLoop.scaleMax - 1).toBeLessThanOrEqual(MOTION_SCALE_DELTA_CAP)
      expect(1 - p.idleLoop.scaleMin).toBeLessThanOrEqual(MOTION_SCALE_DELTA_CAP)
    }
  })

  it('has a roam entry per form within the Living_Scene caps', () => {
    for (const id of ids) {
      const { roam } = CREATURE_MOTION_PROFILES[id]
      expect(roam, id).toBeTruthy()
      expect(roam.periodMs).toBeGreaterThanOrEqual(L.ROAM_PERIOD_MIN_MS)
      expect(roam.periodMs).toBeLessThanOrEqual(L.ROAM_PERIOD_MAX_MS)
      expect(roam.xFraction).toBeGreaterThan(0)
      expect(roam.xFraction).toBeLessThanOrEqual(L.ROAM_X_FRACTION_MAX)
      expect(roam.yFraction).toBeGreaterThan(0)
      expect(roam.yFraction).toBeLessThanOrEqual(L.ROAM_Y_FRACTION_MAX)
    }
  })

  it('shake amplitudes equal the constants.js shake constants', () => {
    expect(CREATURE_MOTION_PROFILES.banshee.idleLoop.shakePx).toBe(C.BANSHEE_SHAKE_PX)
    expect(CREATURE_MOTION_PROFILES.leviathan.idleLoop.quakePx).toBe(C.LEVIATHAN_SHAKE_PX)
  })
})
