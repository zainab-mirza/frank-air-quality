// Pre-deploy secret scan. Run with `npm run check:secrets` (after `npm run build`).
//
// Scans dist/ and src/ (plus index.html and vercel.json) for secret values and secret-looking
// patterns. Exit codes: 0 clean, 1 findings, 2 script error (including a missing dist/ folder:
// the bundle cannot be certified clean if it was not built, so the script fails and says to build).
//
// Findings contain only file path, line number, rule id and a redacted snippet. A matched secret
// is never printed or returned.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const REDACTED = '[REDACTED]'
export const MIN_SECRET_VALUE_LENGTH = 8
export const MAX_SNIPPET_CONTEXT = 30

// Variable names that are never secrets (settings, flags, public origins).
export const NON_SECRET_ENV_NAMES = Object.freeze(['LLM_MODEL', 'AI_ENABLED', 'ALLOWED_ORIGIN'])
// Always checked even if .env.example changes.
export const KNOWN_SECRET_ENV_NAMES = Object.freeze(['WAQI_TOKEN', 'GEMINI_API_KEY'])

const TEXT_EXTENSIONS = new Set(['.js', '.mjs', '.cjs', '.jsx', '.css', '.html', '.json', '.map', '.svg', '.txt', '.md', '.webmanifest'])
const SKIP_DIRS = new Set(['node_modules', '.git'])
const TEST_FILE = /\.test\.[cm]?[jt]sx?$/

/** Pattern rules, applied to dist/ and src/ (not to test files). */
export const PATTERN_RULES = Object.freeze([
  { id: 'google-api-key', regex: /AIza[0-9A-Za-z_-]{35}/g },
  { id: 'private-key-block', regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
  { id: 'aws-access-key', regex: /\bAKIA[0-9A-Z]{16}\b/g },
  { id: 'bearer-token', regex: /\bBearer\s+[A-Za-z0-9._~+/-]{20,}=*/g },
  { id: 'hex40-token', regex: /(?:token|key|secret)["']?\s*[:=]\s*["'][0-9a-fA-F]{40}["']/gi },
  { id: 'assigned-secret', regex: /(?:api[_-]?key|token|secret|password)["']?\s*[:=]\s*["'][A-Za-z0-9_\-+/=.]{16,}["']/gi },
])

/** Rules that only apply to src/ non-test files: src must not read secrets. */
export const SRC_ONLY_RULES = Object.freeze([
  { id: 'src-process-env', regex: /\bprocess\.env\b/g },
  { id: 'src-non-public-import-meta-env', regex: /import\.meta\.env\.(?!VITE_|MODE\b|DEV\b|PROD\b|BASE_URL\b|SSR\b)[A-Za-z_]+/g },
])

const VITE_SECRET_NAME = /VITE_[A-Z0-9_]*(?:KEY|TOKEN|SECRET|PASSWORD)[A-Z0-9_]*/g

function lineStarts(text) {
  const starts = [0]
  for (let i = 0; i < text.length; i += 1) if (text[i] === '\n') starts.push(i + 1)
  return starts
}

function lineOf(starts, index) {
  let lo = 0
  let hi = starts.length - 1
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (starts[mid] <= index) lo = mid
    else hi = mid - 1
  }
  return lo + 1
}

function redactAll(text, secretValues) {
  let out = text
  for (const { value } of secretValues) out = out.split(value).join(REDACTED)
  return out
}

function snippetBefore(text, index, secretValues) {
  const from = Math.max(0, index - MAX_SNIPPET_CONTEXT)
  const context = text.slice(from, index).replace(/\s+/g, ' ')
  return `${from > 0 ? '…' : ''}${redactAll(context, secretValues)}${REDACTED}`
}

/**
 * Pure scan of one text.
 * @param {string} text
 * @param {string} fileLabel path shown in findings
 * @param {{ name:string, value:string }[]} secretValues real secret values to search for (never printed)
 * @param {{ srcRules?:boolean, patterns?:boolean }} options
 * @returns {{ file:string, line:number, rule:string, snippet:string }[]}
 */
export function scanText(text, fileLabel, secretValues = [], options = {}) {
  const { srcRules = false, patterns = true } = options
  const findings = []
  const starts = lineStarts(text)
  const usable = secretValues.filter((s) => typeof s.value === 'string' && s.value.length >= MIN_SECRET_VALUE_LENGTH)

  for (const { name, value } of usable) {
    let from = 0
    for (;;) {
      const index = text.indexOf(value, from)
      if (index === -1) break
      findings.push({ file: fileLabel, line: lineOf(starts, index), rule: 'secret-value', snippet: `${name} value found` })
      from = index + value.length
    }
  }

  const rules = [...(patterns ? PATTERN_RULES : []), ...(srcRules ? SRC_ONLY_RULES : [])]
  for (const { id, regex } of rules) {
    for (const match of text.matchAll(new RegExp(regex.source, regex.flags))) {
      findings.push({ file: fileLabel, line: lineOf(starts, match.index), rule: id, snippet: snippetBefore(text, match.index, usable) })
    }
  }

  if (srcRules) {
    for (const name of [...KNOWN_SECRET_ENV_NAMES, ...usable.map((s) => s.name)].filter((n, i, a) => a.indexOf(n) === i)) {
      for (const match of text.matchAll(new RegExp(`\\b${name}\\b`, 'g'))) {
        findings.push({ file: fileLabel, line: lineOf(starts, match.index), rule: 'src-secret-name', snippet: `reference to ${name}` })
      }
    }
    for (const match of text.matchAll(new RegExp(VITE_SECRET_NAME.source, 'g'))) {
      findings.push({ file: fileLabel, line: lineOf(starts, match.index), rule: 'vite-secret-name', snippet: `public variable name looks secret: ${match[0]}` })
    }
  }
  return findings
}

/** Names-only check of an env file's text. Values are never read into a finding. */
export function scanEnvFileNames(text, fileLabel) {
  const findings = []
  text.split(/\r?\n/).forEach((lineText, i) => {
    const m = /^\s*(?:export\s+)?(VITE_[A-Za-z0-9_]*)\s*=/.exec(lineText)
    if (m && /(KEY|TOKEN|SECRET|PASSWORD)/i.test(m[1])) {
      findings.push({ file: fileLabel, line: i + 1, rule: 'vite-secret-name', snippet: `public variable name looks secret: ${m[1]}` })
    }
  })
  return findings
}

function parseEnvText(text) {
  const out = {}
  for (const lineText of text.split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(lineText)
    if (!m || lineText.trimStart().startsWith('#')) continue
    out[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2')
  }
  return out
}

/**
 * Collects secret names (from .env.example plus the known list) and their current values
 * (from .env.local text and the process environment). Returns [{ name, value }].
 */
export function collectSecretValues({ exampleText = '', localText = '', processEnv = {} } = {}) {
  const names = new Set(KNOWN_SECRET_ENV_NAMES)
  for (const name of Object.keys(parseEnvText(exampleText))) {
    if (!name.startsWith('VITE_') && !NON_SECRET_ENV_NAMES.includes(name)) names.add(name)
  }
  const local = parseEnvText(localText)
  const values = []
  const seen = new Set()
  for (const name of names) {
    for (const value of [local[name], processEnv[name]]) {
      if (typeof value === 'string' && value.length >= MIN_SECRET_VALUE_LENGTH && !seen.has(value)) {
        seen.add(value)
        values.push({ name, value })
      }
    }
  }
  return values
}

function isTextFile(file) {
  return TEXT_EXTENSIONS.has(path.extname(file).toLowerCase())
}

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full, files)
    else files.push(full)
  }
  return files
}

/**
 * Scans a directory tree. Returns { findings, filesScanned }.
 * Flags .env* files (other than .env.example) found inside the tree.
 */
export function scanDirectory(dir, { root = dir, secretValues = [], srcRules = false } = {}) {
  const findings = []
  let filesScanned = 0
  for (const file of walk(dir)) {
    const label = path.relative(root, file).split(path.sep).join('/')
    const base = path.basename(file)
    if (/^\.env(\..*)?$/.test(base) && base !== '.env.example') {
      findings.push({ file: label, line: 1, rule: 'env-file-in-tree', snippet: 'environment file must not be in this folder' })
      continue
    }
    if (!isTextFile(file)) continue
    const buffer = fs.readFileSync(file)
    if (buffer.includes(0)) continue
    const isTest = TEST_FILE.test(base)
    filesScanned += 1
    findings.push(
      ...scanText(buffer.toString('utf8'), label, secretValues, { srcRules: srcRules && !isTest, patterns: !isTest }),
    )
  }
  return { findings, filesScanned }
}

function readIfExists(file) {
  try {
    return fs.readFileSync(file, 'utf8')
  } catch {
    return ''
  }
}

/** Runs the full scan for a project root. Returns { findings, filesScanned, distMissing }. */
export function runScan(root, processEnv = process.env) {
  const secretValues = collectSecretValues({
    exampleText: readIfExists(path.join(root, '.env.example')),
    localText: readIfExists(path.join(root, '.env.local')),
    processEnv,
  })
  const findings = []
  let filesScanned = 0

  const distDir = path.join(root, 'dist')
  const distMissing = !fs.existsSync(distDir)
  if (!distMissing) {
    const dist = scanDirectory(distDir, { root, secretValues })
    findings.push(...dist.findings)
    filesScanned += dist.filesScanned
  }

  const srcDir = path.join(root, 'src')
  if (fs.existsSync(srcDir)) {
    const src = scanDirectory(srcDir, { root, secretValues, srcRules: true })
    findings.push(...src.findings)
    filesScanned += src.filesScanned
  }

  for (const name of ['index.html', 'vercel.json']) {
    const file = path.join(root, name)
    if (!fs.existsSync(file)) continue
    filesScanned += 1
    findings.push(...scanText(fs.readFileSync(file, 'utf8'), name, secretValues, { srcRules: true }))
  }

  // Env files: names only (a public VITE_ variable must not look like a secret).
  for (const name of fs.readdirSync(root).filter((n) => /^\.env(\..*)?$/.test(n))) {
    findings.push(...scanEnvFileNames(readIfExists(path.join(root, name)), name))
  }

  return { findings, filesScanned, distMissing, secretNamesChecked: [...new Set(secretValues.map((s) => s.name))] }
}

export function formatFinding(f) {
  return `${f.file}:${f.line}  [${f.rule}]  ${f.snippet}`
}

export function main(root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')) {
  try {
    const result = runScan(root)
    if (result.distMissing) {
      console.error('check:secrets: dist/ not found. Run `npm run build` first, then `npm run check:secrets`.')
      return 2
    }
    for (const finding of result.findings) console.error(formatFinding(finding))
    if (result.findings.length > 0) {
      console.error(`check:secrets: FAILED with ${result.findings.length} finding(s) in ${result.filesScanned} files scanned.`)
      return 1
    }
    console.log(`check:secrets: OK. ${result.filesScanned} files scanned (dist/, src/, index.html, vercel.json), no findings.`)
    return 0
  } catch (error) {
    console.error(`check:secrets: script error (${error?.code ?? error?.name ?? 'unknown'}).`)
    return 2
  }
}

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (invokedDirectly) process.exitCode = main()
