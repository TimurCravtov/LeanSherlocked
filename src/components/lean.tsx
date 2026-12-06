import { Fragment, type ReactNode } from 'react'

const KEYWORDS = new Set([
  'def', 'theorem', 'lemma', 'example', 'inductive', 'structure', 'where', 'deriving', 'match', 'with',
  'fun', 'by', 'at', 'have', 'show', 'from', 'let', 'in', 'if', 'then', 'else', 'open', 'namespace',
  'end', 'instance', 'class', 'do', 'return', 'case', 'λ',
])
const TACTICS = new Set([
  'exact', 'apply', 'intro', 'intros', 'rfl', 'decide', 'native_decide', 'simp', 'simp_all', 'omega',
  'cases', 'rcases', 'obtain', 'induction', 'constructor', 'rw', 'contradiction', 'assumption', 'exists',
  'refine', 'trivial', 'absurd', 'unfold', 'calc', 'left', 'right', 'use', 'only', 'exfalso',
])
const TYPES = new Set(['Nat', 'String', 'Bool', 'Prop', 'Type', 'List', 'Int', 'True', 'False', 'Suspect', 'ℕ', 'Repr', 'DecidableEq'])
const CONSTS = new Set(['true', 'false'])

type Tok = { cls: string; text: string }

const TOKEN_RE =
  /(\/-[\s\S]*?(?:-\/|$))|(--[^\n]*)|("(?:[^"\\\n]|\\.)*"?)|(#\w+)|(\bsorry\b|\badmit\b)|(\.[a-z_][\w']*)|([A-Za-zα-ωℕ_][\w'.]*)|(\d+)|(:=|=>|→|←|↔|∧|∨|¬|∀|∃|⟨|⟩|·|<;>|\||×|≤|≥|≠|->|<-)|(\s+)|(.)/gu

export function tokenize(src: string): Tok[] {
  const out: Tok[] = []
  for (const m of src.matchAll(TOKEN_RE)) {
    const [text, blockC, lineC, str, hash, sorry, dotCtor, ident, num, sym] = m
    let cls = ''
    if (blockC || lineC) cls = 'tk-comment'
    else if (str) cls = 'tk-string'
    else if (hash) cls = 'tk-hash'
    else if (sorry) cls = 'tk-sorry'
    else if (dotCtor) cls = 'tk-ctor'
    else if (ident) {
      const base = ident.split('.')[0]
      if (KEYWORDS.has(ident)) cls = 'tk-kw'
      else if (TACTICS.has(ident)) cls = 'tk-tactic'
      else if (TYPES.has(base)) cls = 'tk-type'
      else if (CONSTS.has(ident)) cls = 'tk-const'
      else cls = 'tk-ident'
    } else if (num) cls = 'tk-num'
    else if (sym) cls = 'tk-sym'
    out.push({ cls, text })
  }
  return out
}

export function LeanCode({ code }: { code: string }) {
  return (
    <>
      {tokenize(code).map((t, i) =>
        t.cls ? (
          <span key={i} className={t.cls}>
            {t.text}
          </span>
        ) : (
          <Fragment key={i}>{t.text}</Fragment>
        ),
      )}
    </>
  )
}

/** Lean's editor-style unicode abbreviations: type `\to` then space. */
export const ABBREVIATIONS: Record<string, string> = {
  to: '→', r: '→', '->': '→', l: '←', '<-': '←', gets: '←',
  and: '∧', or: '∨', not: '¬', neg: '¬', iff: '↔', '<->': '↔',
  forall: '∀', all: '∀', exists: '∃', ex: '∃',
  '<': '⟨', '>': '⟩', langle: '⟨', rangle: '⟩',
  ne: '≠', le: '≤', ge: '≥', '.': '·', cdot: '·',
  lam: 'λ', fun: 'λ', N: 'ℕ', nat: 'ℕ', times: '×',
  alpha: 'α', beta: 'β',
}

/** Render light inline markup: `code`, **bold**, *italic*. */
export function Rich({ text }: { text: string }) {
  const parts: ReactNode[] = []
  const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*]+\*)/g
  let last = 0
  let k = 0
  for (const m of text.matchAll(re)) {
    if (m.index! > last) parts.push(text.slice(last, m.index))
    const s = m[0]
    if (m[1]) parts.push(<code key={k++} className="inline-code"><LeanCode code={s.slice(1, -1)} /></code>)
    else if (m[2]) parts.push(<strong key={k++}>{s.slice(2, -2)}</strong>)
    else parts.push(<em key={k++}>{s.slice(1, -1)}</em>)
    last = m.index! + s.length
  }
  if (last < text.length) parts.push(text.slice(last))
  return <>{parts}</>
}

export function Paragraphs({ text }: { text: string }) {
  return (
    <>
      {text.split(/\n\n+/).map((p, i) => (
        <p key={i}>
          <Rich text={p} />
        </p>
      ))}
    </>
  )
}
