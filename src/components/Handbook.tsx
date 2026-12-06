import { LeanCode, Rich } from './lean'

const ENTRIES: { title: string; code: string; note: string }[] = [
  { title: 'Definitions', code: 'def answer : Nat := 42\ndef name : String := "Graves"', note: 'Give a name to a value. The type goes after the colon.' },
  { title: 'Evaluating', code: '#eval answer + 1   -- 43', note: 'Run an expression and print its result.' },
  { title: 'Inductive types', code: 'inductive Color where\n  | red | green | blue', note: 'A type with a fixed list of constructors.' },
  { title: 'Pattern matching', code: 'def warm : Color → Bool\n  | .red => true\n  | _    => false', note: 'One arm per case. `_` matches everything else.' },
  { title: 'Theorems', code: 'theorem t : 2 + 2 = 4 := by\n  rfl', note: '`by` starts tactic mode. `rfl` closes `a = a`.' },
  { title: 'Implication →', code: 'example (h : A → B) (a : A) : B :=\n  h a', note: 'A proof of A → B is a function.' },
  { title: 'And ∧', code: 'example (a : A) (b : B) : A ∧ B :=\n  ⟨a, b⟩\n-- use: h.1  h.2', note: 'Build with ⟨_, _⟩ or `constructor`.' },
  { title: 'Or ∨', code: 'cases h with\n| inl a => …\n| inr b => …', note: 'Handle both possibilities.' },
  { title: 'Not ¬', code: 'example (p : P) (np : ¬P) : False :=\n  np p', note: '¬P is just P → False. Also: `contradiction`.' },
  { title: 'Exists ∃', code: 'example : ∃ n : Nat, n > 3 :=\n  ⟨4, by decide⟩', note: 'Give a witness and a proof.' },
  { title: 'Lists', code: 'def sum : List Nat → Nat\n  | []      => 0\n  | x :: xs => x + sum xs', note: 'Empty list, or head :: tail.' },
  { title: 'Automation', code: 'by decide   -- finite, computable facts\nby omega    -- linear arithmetic\nby simp     -- simplify', note: 'Let Lean do the legwork.' },
  { title: 'Induction', code: 'induction n with\n| zero => …\n| succ k ih => …', note: 'Base case, then step using ih.' },
]

const SYMBOLS: [string, string][] = [
  ['\\to', '→'], ['\\and', '∧'], ['\\or', '∨'], ['\\not', '¬'], ['\\iff', '↔'], ['\\forall', '∀'],
  ['\\exists', '∃'], ['\\<', '⟨'], ['\\>', '⟩'], ['\\ne', '≠'], ['\\le', '≤'], ['\\ge', '≥'], ['\\l', '←'], ['\\.', '·'], ['\\N', 'ℕ'],
]

export function Handbook({ onClose }: { onClose: () => void }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal handbook" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close">
          ✕
        </button>
        <h1>The Detective's Handbook</h1>
        <p className="section-sub">A pocket reference to Lean 4, as used in your notebook.</p>
        <div className="symbols">
          {SYMBOLS.map(([k, v]) => (
            <span key={k}>
              <kbd>{k}</kbd> {v}
            </span>
          ))}
        </div>
        <div className="handbook-grid">
          {ENTRIES.map((e) => (
            <div key={e.title} className="hb-entry">
              <h3>{e.title}</h3>
              <pre className="code-sample small">
                <LeanCode code={e.code} />
              </pre>
              <p><Rich text={e.note} /></p>
            </div>
          ))}
        </div>
        <p className="hb-foot">
          This notebook checks your reasoning the way a careful inspector would, but it is not the real Lean compiler. To run Lean
          for real, try the online playground at <em>live.lean-lang.org</em>.
        </p>
      </div>
    </div>
  )
}
