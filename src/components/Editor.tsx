import { useLayoutEffect, useRef, type KeyboardEvent } from 'react'
import { ABBREVIATIONS, LeanCode } from './lean'

interface Props {
  value: string
  onChange: (v: string) => void
  onSubmit: () => void
}

export function Editor({ value, onChange, onSubmit }: Props) {
  const ta = useRef<HTMLTextAreaElement>(null)
  const pre = useRef<HTMLPreElement>(null)
  const gutter = useRef<HTMLDivElement>(null)
  const pendingCaret = useRef<number | null>(null)

  useLayoutEffect(() => {
    if (pendingCaret.current !== null && ta.current) {
      ta.current.selectionStart = ta.current.selectionEnd = pendingCaret.current
      pendingCaret.current = null
    }
  })

  const syncScroll = () => {
    if (!ta.current) return
    if (pre.current) {
      pre.current.scrollTop = ta.current.scrollTop
      pre.current.scrollLeft = ta.current.scrollLeft
    }
    if (gutter.current) gutter.current.scrollTop = ta.current.scrollTop
  }

  const replaceRange = (start: number, end: number, text: string, caret?: number) => {
    const next = value.slice(0, start) + text + value.slice(end)
    pendingCaret.current = caret ?? start + text.length
    onChange(next)
  }

  /** Try to expand a `\abbrev` that ends at the caret. Returns true if expanded. */
  const expandAbbrev = (suffix: string): boolean => {
    const el = ta.current!
    const pos = el.selectionStart
    if (pos !== el.selectionEnd) return false
    const before = value.slice(0, pos)
    const m = before.match(/\\([A-Za-z]+|<->|->|<-|[<>.])$/)
    if (!m) return false
    const sym = ABBREVIATIONS[m[1]]
    if (!sym) return false
    replaceRange(pos - m[0].length, pos, sym + suffix)
    return true
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      onSubmit()
      return
    }
    if (e.key === ' ' && expandAbbrev('')) {
      e.preventDefault()
      return
    }
    if (e.key === 'Tab') {
      e.preventDefault()
      if (expandAbbrev('')) return
      replaceRange(el.selectionStart, el.selectionEnd, '  ')
      return
    }
    if (e.key === 'Enter') {
      if (expandAbbrev('\n')) {
        e.preventDefault()
        return
      }
      // keep indentation of the current line
      const pos = el.selectionStart
      const lineStart = value.lastIndexOf('\n', pos - 1) + 1
      const indent = value.slice(lineStart).match(/^ */)![0]
      const extra = /(:= by|by|where|with|=>)\s*$/.test(value.slice(lineStart, pos)) ? '  ' : ''
      e.preventDefault()
      replaceRange(pos, el.selectionEnd, '\n' + indent + extra)
    }
  }

  const lines = value.split('\n').length

  return (
    <div className="editor">
      <div className="editor-gutter" ref={gutter} aria-hidden>
        {Array.from({ length: lines }, (_, i) => (
          <div key={i}>{i + 1}</div>
        ))}
      </div>
      <div className="editor-body">
        <pre className="editor-highlight" ref={pre} aria-hidden>
          <LeanCode code={value + '\n'} />
        </pre>
        <textarea
          ref={ta}
          className="editor-input"
          value={value}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          onScroll={syncScroll}
        />
      </div>
    </div>
  )
}
