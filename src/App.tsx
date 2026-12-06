import { useState } from 'react'
import { CASES } from './game/cases'
import { useProgress } from './game/progress'
import { PuzzleView, roman } from './components/PuzzleView'
import { Handbook } from './components/Handbook'
import { Paragraphs } from './components/lean'
import type { Case } from './game/types'

type Screen =
  | { name: 'title' }
  | { name: 'cases' }
  | { name: 'briefing'; caseId: string }
  | { name: 'puzzle'; caseId: string; index: number }
  | { name: 'closed'; caseId: string }

export default function App() {
  const { progress, setProgress, reset } = useProgress()
  const [screen, setScreen] = useState<Screen>({ name: 'title' })
  const [handbook, setHandbook] = useState(false)

  const kase = 'caseId' in screen ? CASES.find((c) => c.id === screen.caseId)! : undefined
  const isUnlocked = (i: number) => i === 0 || progress.closedCases.includes(CASES[i - 1].id)

  const openCase = (c: Case) => {
    const firstOpen = c.puzzles.findIndex((p) => !progress.solved.includes(p.id))
    if (firstOpen === -1) setScreen({ name: 'closed', caseId: c.id })
    else if (firstOpen === 0) setScreen({ name: 'briefing', caseId: c.id })
    else setScreen({ name: 'puzzle', caseId: c.id, index: firstOpen })
  }

  return (
    <div className="app">
      <div className="fog fog-1" />
      <div className="fog fog-2" />

      {screen.name !== 'title' && (
        <header className="topbar">
          <button className="brand" onClick={() => setScreen({ name: 'cases' })}>
            <span className="brand-glass">🔍</span> Fog over Lambda Lane
          </button>
          {kase && screen.name === 'puzzle' && (
            <div className="trail">
              {kase.puzzles.map((p, i) => {
                const done = progress.solved.includes(p.id)
                const reachable = done || i === 0 || progress.solved.includes(kase.puzzles[i - 1].id)
                return (
                  <button
                    key={p.id}
                    className={`trail-dot ${done ? 'done' : ''} ${i === screen.index ? 'current' : ''}`}
                    disabled={!reachable}
                    title={p.title}
                    onClick={() => setScreen({ name: 'puzzle', caseId: kase.id, index: i })}
                  >
                    {done ? p.evidence.icon : i + 1}
                  </button>
                )
              })}
            </div>
          )}
          <div className="topbar-right">
            <button className="btn btn-ghost" onClick={() => setHandbook(true)}>
              📘 Handbook
            </button>
            <button className="btn btn-ghost" onClick={() => setScreen({ name: 'cases' })}>
              🗂 Case Files
            </button>
          </div>
        </header>
      )}

      <main className="stage">
        {screen.name === 'title' && <TitleScreen onStart={() => setScreen({ name: 'cases' })} />}

        {screen.name === 'cases' && (
          <div className="cases">
            <h1 className="section-title">Case Files</h1>
            <p className="section-sub">Each case teaches you a new part of Lean 4. Solve them in order — Scotland Yard does not hand out the hard ones to beginners.</p>
            <div className="folders">
              {CASES.map((c, i) => {
                const unlocked = isUnlocked(i)
                const closed = progress.closedCases.includes(c.id)
                const solvedCount = c.puzzles.filter((p) => progress.solved.includes(p.id)).length
                return (
                  <button key={c.id} className={`folder ${unlocked ? '' : 'locked'}`} disabled={!unlocked} onClick={() => openCase(c)}>
                    <div className="folder-tab">No. {String(c.number).padStart(3, '0')}</div>
                    <div className="folder-body">
                      <div className="folder-case">Case {roman(c.number)}</div>
                      <h2>{c.title}</h2>
                      <div className="folder-setting">{c.setting}</div>
                      <div className="folder-topics">{c.subtitle}</div>
                      <div className="folder-progress">
                        {c.puzzles.map((p) => (
                          <span key={p.id} className={progress.solved.includes(p.id) ? 'on' : ''} />
                        ))}
                        <em>
                          {solvedCount}/{c.puzzles.length} clues
                        </em>
                      </div>
                    </div>
                    {closed && <div className="stamp">CASE CLOSED</div>}
                    {!unlocked && <div className="stamp sealed">SEALED</div>}
                  </button>
                )
              })}
            </div>
            <button
              className="btn btn-ghost reset"
              onClick={() => {
                if (confirm('Burn every notebook and start over? All progress will be lost.')) reset()
              }}
            >
              Burn the notebooks (reset progress)
            </button>
          </div>
        )}

        {screen.name === 'briefing' && kase && (
          <div className="letter">
            <div className="letter-head">
              <span>TELEGRAM</span>
              <span>{kase.setting}</span>
            </div>
            <h1>{kase.title}</h1>
            <div className="letter-topics">You will learn: {kase.subtitle}</div>
            <Paragraphs text={kase.briefing} />
            <div className="letter-sign">— come at once. G.</div>
            <button className="btn btn-primary" onClick={() => setScreen({ name: 'puzzle', caseId: kase.id, index: 0 })}>
              Take the Case ➜
            </button>
          </div>
        )}

        {screen.name === 'puzzle' && kase && (
          <PuzzleView
            key={kase.puzzles[screen.index].id}
            kase={kase}
            index={screen.index}
            puzzle={kase.puzzles[screen.index]}
            draft={progress.drafts[kase.puzzles[screen.index].id]}
            hintsUsed={progress.hints[kase.puzzles[screen.index].id] ?? 0}
            alreadySolved={progress.solved.includes(kase.puzzles[screen.index].id)}
            onDraft={(code) =>
              setProgress((p) => ({ ...p, drafts: { ...p.drafts, [kase.puzzles[screen.index].id]: code } }))
            }
            onHint={() => {
              const id = kase.puzzles[screen.index].id
              setProgress((p) => ({ ...p, hints: { ...p.hints, [id]: (p.hints[id] ?? 0) + 1 } }))
            }}
            onSolved={() => {
              const id = kase.puzzles[screen.index].id
              setProgress((p) => {
                const solved = p.solved.includes(id) ? p.solved : [...p.solved, id]
                const closed = kase.puzzles.every((q) => solved.includes(q.id))
                return {
                  ...p,
                  solved,
                  closedCases: closed && !p.closedCases.includes(kase.id) ? [...p.closedCases, kase.id] : p.closedCases,
                }
              })
            }}
            onNext={() => {
              if (screen.index + 1 < kase.puzzles.length) setScreen({ name: 'puzzle', caseId: kase.id, index: screen.index + 1 })
              else setScreen({ name: 'closed', caseId: kase.id })
            }}
          />
        )}

        {screen.name === 'closed' && kase && (
          <div className="closed">
            <div className="closed-stamp">CASE CLOSED</div>
            <h1>{kase.title}</h1>
            <div className="paper">
              <Paragraphs text={kase.epilogue} />
            </div>
            <h2 className="board-title">The Evidence Board</h2>
            <div className="board">
              <svg className="strings" preserveAspectRatio="none" viewBox="0 0 100 100">
                <polyline points="10,30 30,70 50,25 70,72 90,30" />
              </svg>
              {kase.puzzles.map((p, i) => (
                <div key={p.id} className="evidence-card" style={{ ['--tilt' as string]: `${((i * 37) % 9) - 4}deg` }}>
                  <div className="pin" />
                  <div className="ev-icon">{p.evidence.icon}</div>
                  <div className="ev-title">{p.evidence.title}</div>
                  <div className="ev-text">{p.evidence.text}</div>
                </div>
              ))}
            </div>
            <div className="closed-actions">
              <button className="btn" onClick={() => setScreen({ name: 'puzzle', caseId: kase.id, index: 0 })}>
                Review the clues
              </button>
              <button className="btn btn-primary" onClick={() => setScreen({ name: 'cases' })}>
                {CASES.every((c) => progress.closedCases.includes(c.id)) ? 'All cases closed — return to the files' : 'Next Case ➜'}
              </button>
            </div>
          </div>
        )}
      </main>

      {handbook && <Handbook onClose={() => setHandbook(false)} />}
    </div>
  )
}

function TitleScreen({ onStart }: { onStart: () => void }) {
  return (
    <div className="title-screen">
      <div className="lamp" />
      <div className="title-kicker">A Lean 4 Mystery in Three Cases</div>
      <h1 className="title-main">
        Fog over
        <br />
        <span>Lambda Lane</span>
      </h1>
      <p className="title-quote">
        “When you have eliminated the impossible, whatever remains — however improbable — must be <em>proven</em>.”
      </p>
      <button className="btn btn-primary btn-big" onClick={onStart}>
        Begin the Investigation
      </button>
      <p className="title-foot">London, 1891. Gaslight, hansom cabs, and a notebook that only accepts Lean 4.</p>
    </div>
  )
}
