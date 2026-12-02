// @vitest-environment node
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { REDACTED, collectSecretValues, main, runScan, scanDirectory, scanEnvFileNames, scanText } from './checkBundleSecrets.js'

// Obviously fake values assembled at runtime so this file itself holds no secret-looking literal.
const fakeToken = 'tok_' + 'x'.repeat(24)
const fakeGoogleKey = 'AI' + 'za' + 'A'.repeat(35)
const secretValues = [{ name: 'WAQI_TOKEN', value: fakeToken }]

let tmp
beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'secretscan-'))
})
afterEach(() => {
  fs.rmSync(tmp, { recursive: true, force: true })
})

function write(rel, content) {
  const file = path.join(tmp, rel)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, content)
}

describe('scanText', () => {
  it('detects a planted secret value and never includes it in the finding', () => {
    const findings = scanText(`const a = 1;\nfetch("x?t=${fakeToken}")`, 'dist/a.js', secretValues)
    expect(findings).toHaveLength(1)
    expect(findings[0]).toMatchObject({ file: 'dist/a.js', line: 2, rule: 'secret-value', snippet: 'WAQI_TOKEN value found' })
    expect(JSON.stringify(findings)).not.toContain(fakeToken)
  })

  it('detects a Google-style key and redacts it', () => {
    const findings = scanText(`var k="${fakeGoogleKey}"`, 'dist/b.js')
    expect(findings.some((f) => f.rule === 'google-api-key')).toBe(true)
    expect(JSON.stringify(findings)).not.toContain(fakeGoogleKey)
    expect(findings[0].snippet.endsWith(REDACTED)).toBe(true)
  })

  it('detects a long literal assigned to a token keyword', () => {
    const findings = scanText(`const config = { apiKey: "${'k'.repeat(24)}" }`, 'dist/c.js')
    expect(findings.map((f) => f.rule)).toContain('assigned-secret')
    expect(JSON.stringify(findings)).not.toContain('k'.repeat(24))
  })

  it('ignores clean source and short values', () => {
    const clean = 'export const OPEN_METEO_AQ_URL = "https://air-quality-api.open-meteo.com"\nconst token = "short"'
    expect(scanText(clean, 'src/x.js', secretValues, { srcRules: true })).toEqual([])
    expect(scanText('abc', 'x.js', [{ name: 'WAQI_TOKEN', value: 'abc' }])).toEqual([])
  })

  it('flags process.env and secret names in src but not VITE_ public variables', () => {
    const findings = scanText('const a = process.env.X\nconst b = import.meta.env.VITE_PUBLIC_FLAG', 'src/y.js', [], { srcRules: true })
    expect(findings.map((f) => f.rule)).toEqual(['src-process-env'])
    expect(scanText('read(WAQI_TOKEN)', 'src/z.js', [], { srcRules: true })[0].rule).toBe('src-secret-name')
  })

  it('flags VITE_ names that look secret', () => {
    const findings = scanText('import.meta.env.VITE_GEMINI_KEY', 'src/k.js', [], { srcRules: true })
    expect(findings.map((f) => f.rule)).toContain('vite-secret-name')
    expect(scanEnvFileNames('VITE_API_TOKEN=abc\nVITE_THEME=dark', '.env.local')).toHaveLength(1)
    expect(JSON.stringify(scanEnvFileNames('VITE_API_TOKEN=supersecretvalue', '.env'))).not.toContain('supersecretvalue')
  })
})

describe('collectSecretValues', () => {
  it('reads values from .env.local text and process env, skipping non-secret and short ones', () => {
    const values = collectSecretValues({
      exampleText: 'WAQI_TOKEN=placeholder\nLLM_MODEL=m\nVITE_X=1',
      localText: `WAQI_TOKEN=${fakeToken}\nLLM_MODEL=gemini-long-model-name`,
      processEnv: { GEMINI_API_KEY: 'g'.repeat(20), AI_ENABLED: 'true' },
    })
    expect(values.map((v) => v.name).sort()).toEqual(['GEMINI_API_KEY', 'WAQI_TOKEN'])
  })
})

describe('scanDirectory and runScan', () => {
  it('finds a planted token in dist, counts files, skips binaries', () => {
    write('dist/assets/app.js', `x("${fakeToken}")`)
    write('dist/logo.png', Buffer.from([0, 1, 2]))
    const { findings, filesScanned } = scanDirectory(path.join(tmp, 'dist'), { root: tmp, secretValues })
    expect(filesScanned).toBe(1)
    expect(findings).toHaveLength(1)
    expect(findings[0].file).toBe('dist/assets/app.js')
  })

  it('flags env files inside dist or src', () => {
    write('src/.env.local', 'A=1')
    const { findings } = scanDirectory(path.join(tmp, 'src'), { root: tmp, srcRules: true })
    expect(findings[0].rule).toBe('env-file-in-tree')
  })

  it('does not apply pattern rules to test files but still catches real values', () => {
    write('src/a.test.js', `const k = "${'z'.repeat(30)}"; process.env.A; const t = "${fakeToken}"`)
    const { findings } = scanDirectory(path.join(tmp, 'src'), { root: tmp, secretValues, srcRules: true })
    expect(findings.map((f) => f.rule)).toEqual(['secret-value'])
  })

  it('passes on a clean project without .env.local', () => {
    write('.env.example', 'WAQI_TOKEN=your-token-here')
    write('dist/index.html', '<html></html>')
    write('src/App.jsx', 'export default function App() { return null }')
    const result = runScan(tmp, {})
    expect(result.findings).toEqual([])
    expect(result.distMissing).toBe(false)
  })

  it('fails when .env.local value is present in dist, without printing it', () => {
    write('.env.local', `WAQI_TOKEN=${fakeToken}`)
    write('dist/a.js', `fetch("${fakeToken}")`)
    const result = runScan(tmp, {})
    expect(result.findings).toHaveLength(1)
    expect(JSON.stringify(result)).not.toContain(fakeToken)
  })

  it('reports a missing dist and returns exit code 2', () => {
    write('src/App.jsx', 'export default 1')
    expect(runScan(tmp, {}).distMissing).toBe(true)
    expect(main(tmp)).toBe(2)
  })
})
