import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(__dirname, '..')
const SRC = path.join(ROOT, 'src')
const API = path.join(ROOT, 'api')
const CODE_FILE = /\.(js|jsx)$/
const TEST_FILE = /\.test\.(js|jsx)$/
const IMPORT_PATTERNS = [
  /\bimport\s+(?:[^'"()]*?\s+from\s+)?['"]([^'"]+)['"]/g,
  /\bexport\s+[^'"()]*?\s+from\s+['"]([^'"]+)['"]/g,
  /\bimport\(\s*['"]([^'"]+)['"]\s*\)/g,
  /\brequire\(\s*['"]([^'"]+)['"]\s*\)/g,
]

function listFiles(dir) {
  if (!fs.existsSync(dir)) return []
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name)
    if (e.isDirectory()) return e.name === '__fixtures__' || e.name === 'node_modules' ? [] : listFiles(full)
    return CODE_FILE.test(e.name) && !TEST_FILE.test(e.name) ? [full] : []
  })
}

/** Returns [{ file, spec, target }] where target is an absolute path for relative imports, else null. */
function importsOf(file) {
  const text = fs.readFileSync(file, 'utf8')
  const out = []
  for (const re of IMPORT_PATTERNS) {
    for (const m of text.matchAll(re)) {
      const spec = m[1]
      const target = spec.startsWith('.') ? path.resolve(path.dirname(file), spec) : null
      out.push({ file, spec, target })
    }
  }
  return out
}

const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/')
const inside = (target, dir) => target === dir || target.startsWith(dir + path.sep)
const isReact = (spec) => /^(react|react-dom|framer-motion|recharts)(\/|$)/.test(spec)

function violations(dir, allowed) {
  const bad = []
  for (const file of listFiles(dir)) {
    for (const imp of importsOf(file)) {
      if (!allowed(imp, file)) bad.push(`${rel(file)} -> ${imp.spec}`)
    }
  }
  return bad
}

describe('import boundaries (structure.md)', () => {
  it('src/simulation imports nothing outside itself', () => {
    const dir = path.join(SRC, 'simulation')
    expect(listFiles(dir).length).toBeGreaterThan(0)
    expect(violations(dir, (i) => i.target !== null && inside(i.target, dir))).toEqual([])
  })

  it('src/visuals imports only its own files, with no React or providers', () => {
    const dir = path.join(SRC, 'visuals')
    expect(violations(dir, (i) => i.target !== null && inside(i.target, dir))).toEqual([])
  })

  it('AQI interpretation modules in src/data import no providers or React', () => {
    const data = path.join(SRC, 'data')
    const bad = violations(data, (i) => {
      if (isReact(i.spec)) return false
      return !(i.target && inside(i.target, path.join(SRC, 'providers')))
    })
    expect(bad).toEqual([])
  })

  it('src/providers imports only src/data and its own files, never simulation or React', () => {
    const dir = path.join(SRC, 'providers')
    const data = path.join(SRC, 'data')
    expect(violations(dir, (i) => i.target !== null && (inside(i.target, dir) || inside(i.target, data)))).toEqual([])
  })

  it('src/ai exists and imports only its own files, ../data/disclaimers.js and ../data/missionTemplates.js', () => {
    const dir = path.join(SRC, 'ai')
    for (const name of ['buildFacts', 'mockExplain', 'mockMission', 'validateAiOutput']) {
      expect(fs.existsSync(path.join(dir, name + '.js')), name).toBe(true)
    }
    const okData = ['disclaimers', 'missionTemplates'].map((n) => path.join(SRC, 'data', n + '.js'))
    const bad = []
    for (const file of listFiles(dir)) {
      for (const imp of importsOf(file)) {
        // Bare specifiers (React, providers by alias, packages) are never allowed in src/ai.
        if (imp.target === null) bad.push(`${rel(file)} -> ${imp.spec}`)
        else if (inside(imp.target, dir)) continue
        else if (!okData.includes(imp.target)) bad.push(`${rel(file)} -> ${imp.spec}`)
      }
    }
    expect(bad).toEqual([])
  })

  it('the AI client lives in src/ai, imports only validateAiOutput, and is the only network code there', () => {
    const dir = path.join(SRC, 'ai')
    const client = path.join(dir, 'aiClient.js')
    expect(fs.existsSync(client)).toBe(true)
    expect(importsOf(client).map((i) => i.spec)).toEqual(['./validateAiOutput.js'])
    for (const file of listFiles(dir)) {
      if (file !== client) expect(fs.readFileSync(file, 'utf8'), rel(file)).not.toMatch(/\bfetch\b/)
    }
  })

  it('the AI hooks and panel import no providers or simulation code, and the panel no hooks', () => {
    const forbidden = ['providers', 'simulation'].map((n) => path.join(SRC, n))
    const files = [
      path.join(SRC, 'hooks', 'useExplanations.js'),
      path.join(SRC, 'hooks', 'aiInputs.js'),
      path.join(SRC, 'features', 'ai-panel', 'AiPanel.jsx'),
    ]
    const bad = files.flatMap((file) => {
      expect(fs.existsSync(file), rel(file)).toBe(true)
      return importsOf(file)
        .filter((i) => i.target !== null && forbidden.some((f) => inside(i.target, f)))
        .map((i) => `${rel(file)} -> ${i.spec}`)
    })
    expect(bad).toEqual([])
  })

  it('src/ai/validateAiOutput.js is pure ESM usable from Node: no env, DOM or Vite-only features', () => {
    const text = fs.readFileSync(path.join(SRC, 'ai', 'validateAiOutput.js'), 'utf8')
    expect(text).not.toMatch(/import\.meta|process\.|\bwindow\b|\bdocument\b|\bfetch\(/)
  })

  it('creature modules exist, import only src/visuals (visuals) or nothing outside src/data (data), and no React', () => {
    const visuals = path.join(SRC, 'visuals')
    const data = path.join(SRC, 'data')
    const visualFiles = ['creatureStateMachine', 'creatureProgression', 'creatureMotionProfiles'].map((n) => path.join(visuals, n + '.js'))
    const dataFiles = ['creatureForms', 'abilityFlavour'].map((n) => path.join(data, n + '.js'))
    const bad = []
    for (const file of [...visualFiles, ...dataFiles]) {
      expect(fs.existsSync(file), rel(file)).toBe(true)
      const dir = visualFiles.includes(file) ? visuals : data
      for (const imp of importsOf(file)) {
        if (isReact(imp.spec) || imp.target === null || !inside(imp.target, dir)) bad.push(`${rel(file)} -> ${imp.spec}`)
      }
    }
    expect(bad).toEqual([])
  })

  it('src/ai imports no creature module and mentions no creature field (trivially passes until src/ai exists)', () => {
    const dir = path.join(SRC, 'ai')
    const creatureModule = /creature|abilityFlavour/i
    const bad = []
    for (const file of listFiles(dir)) {
      for (const imp of importsOf(file)) if (creatureModule.test(imp.spec)) bad.push(`${rel(file)} -> ${imp.spec}`)
      if (/\b(creatureState|formNumber|creatureForm|animationState|pendingFormNumber)\b/.test(fs.readFileSync(file, 'utf8'))) {
        bad.push(`${rel(file)}: creature field`)
      }
    }
    expect(bad).toEqual([])
  })

  it('api/ imports only api/_lib, its own handlers and src/ai/validateAiOutput.js', () => {
    const okValidator = path.join(SRC, 'ai', 'validateAiOutput')
    const bad = violations(API, (i) => {
      if (i.target === null) return !isReact(i.spec)
      if (inside(i.target, API)) return true
      return i.target === okValidator || i.target === okValidator + '.js'
    })
    expect(bad).toEqual([])
  })

  it('the only src file api/ imports is src/ai/validateAiOutput.js, and its transitive imports stay pure inside src/ai', () => {
    const fromApi = new Set()
    for (const file of listFiles(API)) {
      for (const imp of importsOf(file)) {
        if (imp.target !== null && !inside(imp.target, API)) fromApi.add(rel(imp.target.endsWith('.js') ? imp.target : imp.target + '.js'))
      }
    }
    expect([...fromApi]).toEqual(['src/ai/validateAiOutput.js'])

    // Follow validateAiOutput's relative imports: every reachable file must be in src/ai, import only
    // relative files and use no environment, DOM or network API.
    const aiDir = path.join(SRC, 'ai')
    const queue = [path.join(aiDir, 'validateAiOutput.js')]
    const seen = new Set()
    const bad = []
    while (queue.length > 0) {
      const file = queue.pop()
      if (seen.has(file)) continue
      seen.add(file)
      if (!inside(file, aiDir)) {
        bad.push(`${rel(file)}: outside src/ai`)
        continue
      }
      const text = fs.readFileSync(file, 'utf8')
      if (/import\.meta|process\.|\bwindow\b|\bdocument\b|\bfetch\(|localStorage/.test(text)) bad.push(`${rel(file)}: impure API`)
      for (const imp of importsOf(file)) {
        if (imp.target === null) bad.push(`${rel(file)} -> ${imp.spec}`)
        else queue.push(imp.target.endsWith('.js') ? imp.target : imp.target + '.js')
      }
    }
    expect(bad).toEqual([])
    expect([...seen].map(rel).sort()).toEqual(['src/ai/buildFacts.js', 'src/ai/validateAiOutput.js'])
  })

  it('src/ never imports api/', () => {
    const bad = violations(SRC, (i) => i.target === null || !inside(i.target, API))
    expect(bad).toEqual([])
  })

  it('api/ reads GEMINI_API_KEY and LLM_MODEL only in api/_lib/env.js', () => {
    const bad = []
    for (const file of listFiles(API)) {
      const text = fs.readFileSync(file, 'utf8')
      if (/GEMINI_API_KEY|LLM_MODEL/.test(text) && rel(file) !== 'api/_lib/env.js') bad.push(rel(file))
    }
    expect(bad).toEqual([])
  })

  it('the response-effect layer and its hook import no providers, simulation or ai', () => {
    const forbidden = ['providers', 'simulation', 'ai'].map((n) => path.join(SRC, n))
    const dir = path.join(SRC, 'features', 'arena', 'interventionResponseEffects')
    const hook = path.join(SRC, 'hooks', 'useResponseEffect.js')
    expect(listFiles(dir).length).toBeGreaterThan(0)
    const files = [...listFiles(dir), hook]
    const bad = files.flatMap((file) =>
      importsOf(file)
        .filter((i) => i.target !== null && forbidden.some((f) => inside(i.target, f)))
        .map((i) => `${rel(file)} -> ${i.spec}`),
    )
    expect(bad).toEqual([])
  })

  it('the Living_Scene visuals modules exist and import only src/visuals (no React, providers, simulation or ai)', () => {
    const visuals = path.join(SRC, 'visuals')
    const files = ['livingScene', 'livingSceneConstants'].map((n) => path.join(visuals, n + '.js'))
    const bad = []
    for (const file of files) {
      expect(fs.existsSync(file), rel(file)).toBe(true)
      for (const imp of importsOf(file)) {
        if (isReact(imp.spec) || imp.target === null || !inside(imp.target, visuals)) bad.push(`${rel(file)} -> ${imp.spec}`)
      }
    }
    expect(bad).toEqual([])
  })

  it('the Living_Scene components and hook import no provider, simulation or ai module', () => {
    const forbidden = ['providers', 'simulation', 'ai'].map((n) => path.join(SRC, n))
    const arena = path.join(SRC, 'features', 'arena')
    const files = [
      'CreatureRoamLayer.jsx',
      'CreatureEmergenceFog.jsx',
      'SceneSmokePuff.jsx',
      'TransformBurst.jsx',
      'CityFogBanks.jsx',
      'VictoryGlow.jsx',
      'CreatureView.jsx',
      'CityScene.jsx',
      'BattleArena.jsx',
    ].map((n) => path.join(arena, n))
    files.push(path.join(SRC, 'hooks', 'useDeployReaction.js'))
    const bad = files.flatMap((file) => {
      expect(fs.existsSync(file), rel(file)).toBe(true)
      return importsOf(file)
        .filter((i) => i.target !== null && forbidden.some((f) => inside(i.target, f)))
        .map((i) => `${rel(file)} -> ${i.spec}`)
    })
    expect(bad).toEqual([])
  })

  it('useDeployReaction imports nothing but React', () => {
    const file = path.join(SRC, 'hooks', 'useDeployReaction.js')
    expect(importsOf(file).filter((i) => i.target !== null).map((i) => i.spec)).toEqual([])
  })

  it('src/ holds no secrets: no process.env and no secret-like VITE_ variables', () => {
    const bad = []
    for (const file of listFiles(SRC)) {
      const text = fs.readFileSync(file, 'utf8')
      if (/process\.env/.test(text)) bad.push(`${rel(file)}: process.env`)
      if (/VITE_[A-Z0-9_]*(KEY|TOKEN|SECRET|PASSWORD)/.test(text)) bad.push(`${rel(file)}: VITE_ secret`)
      if (/\b(WAQI_TOKEN|GEMINI_API_KEY|LLM_MODEL)\b/.test(text)) bad.push(`${rel(file)}: server env name`)
    }
    expect(bad).toEqual([])
  })
})
