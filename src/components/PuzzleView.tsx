import { useEffect, useState } from 'react'
import type { Case, Puzzle } from '../game/types'
import { runChecks } from '../game/checker'
import { Editor } from './Editor'
import { LeanCode, Paragraphs, Rich } from './lean'

interface Props {
  kase: Case
  puzzle: Puzzle
  index: number
  draft: string | undefined
  hintsUsed: number
  alreadySolved: boolean
  onDraft: (code: string) => void
  onHint: () => void
  onSolved: () => void
  onNext: () => void
}

type Status = { kind: 'idle' } | { kind: 'error'; messages: string[] } | { kind: 'solved' }

export function PuzzleView({ kase, puzzle, index, draft, hintsUsed, alreadySolved, onDraft, onHint, onSolved, onNext }: Props) {
  const [code, setCode] = useState(draft ?? puzzle.starter)
  const [status, setStatus] = useState<Status>(alreadySolved ? { kind: 'solved' } : { kind: 'idle' })
  const [showSolution, setShowSolution] = useState(false)
  const [showContext, setShowContext] = useState(true)
  const [attempts, setAttempts] = useState(0)

  useEffect(() => {
    setCode(draft ?? puzzle.starter)
    setStatus(alreadySolved ? { kind: 'solved' } : { kind: 'idle' })
    setShowSolution(false)
    setAttempts(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puzzle.id])

  const change = (v: string) => {
    setCode(v)
    onDraft(v)
    if (status.kind === 'error') setStatus({ kind: 'idle' })
  }

  const submit = () => {
    const r = runChecks(puzzle, code)
    setAttempts((a) => a + 1)
    if (r.ok) {
      setStatus({ kind: 'solved' })
      onSolved()
    } else {
      setStatus({ kind: 'error', messages: r.errors })
    }
  }

  const solved = status.kind === 'solved'
  const isLast = index === kase.puzzles.length - 1

  return (
    <div className="puzzle">
      <section className="puzzle-left">
        <div className="paper narrative">
          <div className="chapter-mark">
            Case {roman(kase.number)} · Clue {index + 1} of {kase.puzzles.length}
          </div>
          <h2>{puzzle.title}</h2>
          <Paragraphs text={puzzle.narrative} />
        </div>

        <div className="handbook-card">
          <div className="handbook-label">From the Detective's Handbook</div>
          <h3>{puzzle.lesson.title}</h3>
          <p>
            <Rich text={puzzle.lesson.body} />
          </p>
          <pre className="code-sample">
            <LeanCode code={puzzle.lesson.example} />
          </pre>
        </div>

        <div className="task">
          <span className="task-label">Your task</span>
          <Rich text={puzzle.task} />
        </div>
      </section>

      <section className="puzzle-right">
        {puzzle.context && (
          <div className="context">
            <button className="context-toggle" onClick={() => setShowContext((s) => !s)}>
              {showContext ? '▾' : '▸'} Already in your notebook (read-only)
            </button>
            {showContext && (
              <pre className="context-code">
                <LeanCode code={puzzle.context} />
              </pre>
            )}
          </div>
        )}

        <div className="editor-frame">
          <div className="editor-tab">
            <span className="dot" /> Notebook.lean
            <span className="editor-tip">type <kbd>\to</kbd>, <kbd>\and</kbd>, <kbd>\&lt;</kbd> + space for symbols</span>
          </div>
          <Editor value={code} onChange={change} onSubmit={submit} />
        </div>

        <div className="actions">
          <button className="btn btn-primary" onClick={submit} title="Ctrl + Enter">
            🔍 Present the Evidence
          </button>
          <button className="btn" onClick={onHint} disabled={hintsUsed >= puzzle.hints.length}>
            💡 Hint {hintsUsed}/{puzzle.hints.length}
          </button>
          <button
            className="btn btn-ghost"
            onClick={() => {
              if (confirm('Tear out this page and start the clue again?')) change(puzzle.starter)
            }}
          >
            ↺ Reset
          </button>
          {(hintsUsed >= puzzle.hints.length || attempts >= 4) && !solved && (
            <button className="btn btn-ghost" onClick={() => setShowSolution((s) => !s)}>
              📖 {showSolution ? 'Hide' : 'Consult'} the solution
            </button>
          )}
        </div>

        {hintsUsed > 0 && (
          <ul className="hints">
            {puzzle.hints.slice(0, hintsUsed).map((h, i) => (
              <li key={i}>
                <span className="hint-n">Hint {i + 1}.</span>{' '}
                {h.includes('\n') ? (
                  <pre className="code-sample small">
                    <LeanCode code={h} />
                  </pre>
                ) : (
                  <Rich text={h} />
                )}
              </li>
            ))}
          </ul>
        )}

        {showSolution && !solved && (
          <div className="solution">
            <pre className="code-sample">
              <LeanCode code={puzzle.solution} />
            </pre>
            <button className="btn btn-small" onClick={() => change(puzzle.solution)}>
              Copy into notebook
            </button>
          </div>
        )}

        <div className={`infoview ${status.kind}`}>
          <div className="infoview-head">
            <span>Lean Infoview</span>
            <span className="infoview-file">Notebook.lean</span>
          </div>
          {status.kind === 'idle' && (
            <>
              <div className="infoview-sub">Tactic state</div>
              <pre className="goal">
                <LeanCode code={puzzle.goal} />
              </pre>
            </>
          )}
          {status.kind === 'error' &&
            status.messages.map((m, i) => (
              <div key={i} className="msg msg-error">
                <span className="msg-tag">error</span>
                <pre>{m}</pre>
              </div>
            ))}
          {status.kind === 'solved' && (
            <div className="msg msg-ok">
              <span className="msg-tag">✓</span>
              <pre>No goals. The notebook accepts your reasoning.</pre>
            </div>
          )}
        </div>

        {solved && (
          <div className="deduction">
            <div className={`evidence-card stamp-in`}>
              <div className="pin" />
              <div className="ev-icon">{puzzle.evidence.icon}</div>
              <div className="ev-title">{puzzle.evidence.title}</div>
              <div className="ev-text">{puzzle.evidence.text}</div>
            </div>
            <div className="deduction-text">
              <p>
                <Rich text={puzzle.deduction} />
              </p>
              <button className="btn btn-primary" onClick={onNext}>
                {isLast ? 'Close the Case ➜' : 'Next Clue ➜'}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

export function roman(n: number) {
  return ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n] ?? String(n)
}
