export interface Check {
  /** Returns true when the player's (normalized) code passes this check. */
  test: (norm: string, raw: string) => boolean
  /** Message shown in the infoview when the check fails, styled like a Lean error. */
  error: string | ((norm: string) => string)
}

export interface Evidence {
  id: string
  title: string
  text: string
  icon: string
}

export interface Puzzle {
  id: string
  title: string
  /** Story text. Paragraphs separated by blank lines. */
  narrative: string
  /** The Lean concept being taught, short markdown-ish text. */
  lesson: { title: string; body: string; example: string }
  /** What the player must do, in one or two sentences. */
  task: string
  /** Read-only context shown above the editor (already "in the file"). */
  context?: string
  starter: string
  /** Goal shown in the infoview before solving. */
  goal: string
  checks: Check[]
  hints: string[]
  solution: string
  /** Evidence card gained on success. */
  evidence: Evidence
  /** Short line from the detective after the deduction. */
  deduction: string
}

export interface Case {
  id: string
  number: number
  title: string
  subtitle: string
  setting: string
  briefing: string
  puzzles: Puzzle[]
  epilogue: string
}
