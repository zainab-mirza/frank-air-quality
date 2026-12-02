import { describe, it, expect } from 'vitest'
import { getAnchorShiftX, getVisibleSceneWindow } from './sceneWindow.js'
import { RESPONSE_EFFECT_CONFIG, RESPONSE_EFFECT_IDS } from './responseEffectConfig.js'

describe('visible scene window for the sliced city svg', () => {
  it('shows the whole scene on a wide stage and a centred slice on a narrow one', () => {
    expect(getVisibleSceneWindow(1440, 448)).toEqual({ x0: 0, x1: 800 })
    const w390 = getVisibleSceneWindow(390, 420)
    expect(w390.x0).toBeCloseTo(261, 0)
    expect(w390.x1).toBeCloseTo(539, 0)
    expect(getVisibleSceneWindow(0, 0)).toEqual({ x0: 0, x1: 800 })
  })

  it('does not shift any anchor on a wide stage', () => {
    const win = getVisibleSceneWindow(1440, 448)
    for (const id of RESPONSE_EFFECT_IDS) expect(getAnchorShiftX(RESPONSE_EFFECT_CONFIG[id].anchor, win)).toBe(0)
  })

  it.each([
    [390, 420],
    [320, 420],
  ])('moves every anchor into the visible window on a %ipx stage', (w, h) => {
    const win = getVisibleSceneWindow(w, h)
    for (const id of RESPONSE_EFFECT_IDS) {
      const { anchor } = RESPONSE_EFFECT_CONFIG[id]
      const dx = getAnchorShiftX(anchor, win)
      const left = anchor.x + dx
      const right = left + anchor.width
      if (anchor.width >= win.x1 - win.x0) {
        expect((left + right) / 2).toBeCloseTo((win.x0 + win.x1) / 2, 5)
      } else {
        expect(left).toBeGreaterThanOrEqual(win.x0 - 1e-9)
        expect(right).toBeLessThanOrEqual(win.x1 + 1e-9)
      }
    }
  })
})
