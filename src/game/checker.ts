import type { Check, Puzzle } from './types'

/** Types whose constructors may be written `Suspect.butler` or `.butler` — we unify to `.butler`. */
const GAME_TYPES = ['Suspect']

const TOP_LEVEL = /(?=\b(?:theorem|def|example|lemma|inductive|structure|open|namespace)\b|#eval\b|#check\b)/

export function stripComments(src: string): string {
  return src.replace(/\/-[\s\S]*?-\//g, ' ').replace(/--[^\n]*/g, ' ')
}

/**
 * Turn source into a canonical, whitespace-insensitive form so that checks
 * can be written once and accept the many ways people format Lean.
 */
export function normalize(src: string): string {
  let s = stripComments(src)
  s = s
    .replace(/<->/g, '↔')
    .replace(/->/g, '→')
    .replace(/\/\\/g, '∧')
    .replace(/\\\//g, '∨')
    .replace(/↦/g, '=>')
    .replace(/λ/g, 'fun ')
    .replace(/ℕ/g, 'Nat')
    .replace(/\bNot\s+/g, '¬')
  for (const t of GAME_TYPES) {
    s = s.replace(new RegExp(`\\b${t}\\.([a-z_]\\w*)`, 'g'), '.$1')
  }
  s = s.replace(/\s+/g, ' ')
  // remove spaces around punctuation so `( h : A )` == `(h:A)`
  s = s.replace(/\s*([()[\]⟨⟩{},:;|=→∧∨↔¬+<>*≤≥≠←])\s*/g, '$1')
  // …but keep exactly one space between a word and an opening bracket: `exact ⟨`, `rw [`, `h (hl)`
  s = s.replace(/([\w'.])([([⟨])/g, '$1 $2')
  return s.trim()
}

/** Split normalized code into top-level declarations. */
export function declarations(norm: string): string[] {
  return norm.split(TOP_LEVEL).map((d) => d.trim()).filter(Boolean)
}

export function findDecl(norm: string, keyword: string, name: string): string | undefined {
  const re = new RegExp(`^${keyword} ${escapeRe(name)}(?![\\w'])`)
  return declarations(norm).find((d) => re.test(d))
}

/** For `theorem name <stmt> := <proof>` returns { stmt, proof } (both normalized). */
export function splitTheorem(norm: string, name: string): { stmt: string; proof: string } | undefined {
  const d = findDecl(norm, '(?:theorem|lemma)', name)
  if (!d) return undefined
  const idx = d.indexOf(':=')
  if (idx < 0) return { stmt: d.replace(/^(theorem|lemma) \S+/, ''), proof: '' }
  const head = d.slice(0, idx)
  const stmt = head.replace(/^(theorem|lemma) [^\s(:]+/, '')
  return { stmt: stmt.trim(), proof: d.slice(idx + 2).trim() }
}

/** For `def name : T := body` returns the body. */
export function defBody(norm: string, name: string): string | undefined {
  const d = findDecl(norm, 'def', name)
  if (!d) return undefined
  const idx = d.indexOf(':=')
  return idx < 0 ? undefined : d.slice(idx + 2).trim()
}

/**
 * Read a Bool/Nat-valued function defined by pattern-matching arms, e.g.
 *   def hasAlibi : Suspect → Bool | .butler => true | _ => false
 * Returns a lookup function, or undefined if no arms are found.
 */
export function readMatchFn(
  norm: string,
  name: string,
): { lookup: (ctor: string) => string | undefined; bare: string[] } | undefined {
  const d = findDecl(norm, 'def', name)
  if (!d) return undefined
  const parts = d.split('|').slice(1)
  if (parts.length === 0) return undefined
  const table = new Map<string, string>()
  const bare: string[] = []
  let pending: string[] = []
  for (const part of parts) {
    if (part.includes('=>')) {
      const [pat, rest] = part.split(/=>(.*)/s)
      pending.push(pat)
      const val = rest.trim().split(/[\s)]/)[0]
      for (const p of pending) {
        const key = p.trim()
        if (/^[a-z]\w*$/.test(key)) bare.push(key)
        if (!table.has(key)) table.set(key, val)
      }
      pending = []
    } else {
      pending.push(part)
    }
  }
  return {
    lookup: (ctor) => table.get('.' + ctor) ?? table.get('_'),
    bare,
  }
}

export function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/* ---------- reusable checks ---------- */

export const noSorry: Check = {
  test: (n) => !/\b(sorry|admit)\b/.test(n),
  error: "declaration uses 'sorry' — a detective cannot rest a case on 'sorry'. Replace it with real reasoning.",
}

export const balanced: Check = {
  test: (_n, raw) => {
    const s = stripComments(raw).replace(/"(?:[^"\\]|\\.)*"/g, '""')
    const pairs: Record<string, string> = { ')': '(', ']': '[', '}': '{', '⟩': '⟨' }
    const stack: string[] = []
    for (const ch of s) {
      if ('([{⟨'.includes(ch)) stack.push(ch)
      else if (ch in pairs) {
        if (stack.pop() !== pairs[ch]) return false
      }
    }
    return stack.length === 0
  },
  error: "unexpected token; brackets are unbalanced — count your '(' ')' '[' ']' '⟨' '⟩'.",
}

export function statementIs(name: string, expected: string): Check {
  return {
    test: (n) => {
      const t = splitTheorem(n, name)
      return !!t && t.stmt === normalize(expected)
    },
    error: `the statement of '${name}' has been altered (or the theorem is missing). A good detective never tampers with the evidence — prove it exactly as written:\n  theorem ${name} ${expected.trim()}`,
  }
}

export function proofMatches(name: string, tests: RegExp[], error: string): Check {
  return {
    test: (n) => {
      const t = splitTheorem(n, name)
      if (!t || !t.proof) return false
      return tests.some((re) => re.test(t.proof))
    },
    error,
  }
}

export interface CheckResult {
  ok: boolean
  errors: string[]
}

export function runChecks(puzzle: Puzzle, raw: string): CheckResult {
  const norm = normalize(raw)
  const all = [balanced, noSorry, ...puzzle.checks]
  for (const c of all) {
    let pass = false
    try {
      pass = c.test(norm, raw)
    } catch {
      pass = false
    }
    if (!pass) return { ok: false, errors: [typeof c.error === 'function' ? c.error(norm) : c.error] }
  }
  return { ok: true, errors: [] }
}
