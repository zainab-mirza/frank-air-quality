import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  DEV_MOTION_STORAGE_KEY,
  applyDevMotionStylesheetOverride,
  getDevMotionForce,
  syncDevMotionOverride,
} from './devMotionOverride.js'

function memoryStorage(initial = {}) {
  const data = { ...initial }
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = String(v)
    },
    removeItem: (k) => {
      delete data[k]
    },
  }
}

afterEach(() => vi.unstubAllEnvs())

describe('getDevMotionForce', () => {
  it('follows the system by default', () => {
    expect(getDevMotionForce({ search: '', storage: memoryStorage() })).toBe(false)
  })

  it('forces motion only for the explicit value', () => {
    expect(getDevMotionForce({ search: '?devMotion=force', storage: memoryStorage() })).toBe(true)
    for (const search of ['?devMotion=1', '?devMotion=true', '?devMotion=', '?devMotion=FORCE', '?other=force']) {
      expect(getDevMotionForce({ search, storage: memoryStorage() })).toBe(false)
    }
  })

  it('keeps a stored force for the tab, and system wins over storage', () => {
    const storage = memoryStorage({ [DEV_MOTION_STORAGE_KEY]: 'force' })
    expect(getDevMotionForce({ search: '', storage })).toBe(true)
    expect(getDevMotionForce({ search: '?devMotion=system', storage })).toBe(false)
  })

  it('is ignored in production even with the parameter and a stored value', () => {
    vi.stubEnv('DEV', false)
    const storage = memoryStorage({ [DEV_MOTION_STORAGE_KEY]: 'force' })
    expect(getDevMotionForce({ search: '?devMotion=force', storage })).toBe(false)
    syncDevMotionOverride({ search: '?devMotion=system', storage })
    expect(storage.getItem(DEV_MOTION_STORAGE_KEY)).toBe('force') // untouched
  })
})

describe('syncDevMotionOverride', () => {
  it('persists force, clears on system, and ignores other values', () => {
    const storage = memoryStorage()
    syncDevMotionOverride({ search: '?devMotion=force', storage })
    expect(storage.getItem(DEV_MOTION_STORAGE_KEY)).toBe('force')
    syncDevMotionOverride({ search: '', storage })
    expect(storage.getItem(DEV_MOTION_STORAGE_KEY)).toBe('force')
    syncDevMotionOverride({ search: '?devMotion=maybe', storage })
    expect(storage.getItem(DEV_MOTION_STORAGE_KEY)).toBe('force')
    syncDevMotionOverride({ search: '?devMotion=system', storage })
    expect(storage.getItem(DEV_MOTION_STORAGE_KEY)).toBeNull()
  })
})

describe('applyDevMotionStylesheetOverride', () => {
  const makeSheet = () => {
    const reduce = { media: { mediaText: '(prefers-reduced-motion: reduce)' }, cssRules: [] }
    const safe = { media: { mediaText: '(prefers-reduced-motion: no-preference)' } }
    const other = { media: { mediaText: '(min-width: 640px)' } }
    const rules = [other, reduce, safe]
    return {
      reduce,
      safe,
      other,
      sheet: { cssRules: rules, deleteRule: (i) => rules.splice(i, 1) },
    }
  }

  it('removes reduce rules and unconditions no-preference rules, in DEV only', () => {
    const { sheet, reduce, safe, other } = makeSheet()
    applyDevMotionStylesheetOverride({ styleSheets: [sheet] })
    expect(sheet.cssRules).toEqual([other, safe])
    expect(safe.media.mediaText).toBe('all')
    expect(other.media.mediaText).toBe('(min-width: 640px)')
    expect(sheet.cssRules).not.toContain(reduce)
  })

  it('does nothing in production', () => {
    vi.stubEnv('DEV', false)
    const { sheet } = makeSheet()
    applyDevMotionStylesheetOverride({ styleSheets: [sheet] })
    expect(sheet.cssRules).toHaveLength(3)
  })
})
