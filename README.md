# 🔍 Fog over Lambda Lane

**A Lean 4 mystery in three cases.** London, 1891: gaslight, fog, hansom cabs, and a detective's notebook that only accepts entries written in [Lean 4](https://lean-lang.org). Solve each case by writing real Lean syntax: definitions, inductive types, pattern matching, and proofs.

**▶ Play it here: https://timurcravtov.github.io/LeanSherlocked/**

![Title screen](docs/screenshots/title.png)

## How it plays

Each case is a short story told in five clues. Every clue teaches one Lean idea from the *Detective's Handbook*, then asks you to write it in your notebook. When your Lean code is right, you win a piece of evidence for the board. When it's wrong, the infoview answers like Lean would, in the voice of the case: accuse the wrong suspect and the notebook tells you exactly which fact rules them out.

![A clue with a wrong answer](docs/screenshots/puzzle-error.png)

![The clue solved, with its evidence card](docs/screenshots/puzzle-solved.png)

## The cases

| # | Case | What you learn |
|---|------|----------------|
| I | **The Stopped Clock of Ashcombe Hall** | `def`, `inductive` types, pattern matching, `theorem`, `rfl`, `decide`, `∧` |
| II | **The Locked Study at Wrexley Gardens** | propositions, `→` as functions, `∧` / `∨` / `¬`, `cases`, `contradiction`, `∃` witnesses |
| III | **The Clockmaker's Ledger** | lists, recursion, `filter` and `fun`, `omega`, `induction` |

Cases unlock in order. Your progress and your notebook drafts are saved in the browser.

![Case files](docs/screenshots/case-files.png)

![Case closed: the evidence board](docs/screenshots/case-closed.png)

## Features

- **A notebook-style editor** with Lean syntax colouring and line numbers.
- **Lean's own Unicode shortcuts:** type `\to`, `\and`, `\or`, `\not`, `\exists`, `\<`, `\>` and then space or tab to get `→ ∧ ∨ ¬ ∃ ⟨ ⟩`.
- **An infoview panel** that shows the current goal, plus error messages written for each case.
- **Hints one at a time.** You can see the solution after you've used every hint or tried four times.
- **The Detective's Handbook:** a pocket Lean 4 reference you can open at any time.

![The Detective's Handbook](docs/screenshots/handbook.png)

> **Note:** the notebook does not run the real Lean compiler. It checks each answer against a set of patterns written for that clue. It accepts the usual ways of writing a proof (`exact h hl`, `apply h` then `exact hl`, or the term `h hl`; also `⟨rfl, rfl⟩` or `by decide`), but it may reject an unusual proof that is still correct. To run your proofs in real Lean, paste them into the [Lean 4 playground](https://live.lean-lang.org).

## Running locally

Requires Node 18+.

```bash
npm install
npm run dev      # start the dev server
npm run build    # type-check and build into dist/
```

Every push to `main` builds the site and deploys it to GitHub Pages through [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml).

## Project layout

```
src/
  game/
    cases.ts      # the three cases: story, lessons, starter code, checks, hints, solutions
    checker.ts    # normalizes Lean source and runs each clue's checks
    types.ts      # Case / Puzzle / Check types
    progress.ts   # saves progress in localStorage
  components/
    PuzzleView.tsx  # the clue screen: story, lesson, editor, infoview
    Editor.tsx      # textarea with highlighting and Unicode shortcuts
    lean.tsx        # Lean tokenizer and highlighter, inline markup
    Handbook.tsx    # the pocket reference
  App.tsx         # title, case files, briefing, case-closed screens
```

### Adding a case

Add a `Case` to `CASES` in `src/game/cases.ts`. Each `Puzzle` has a story, a lesson, starter code, the goal shown in the infoview, a list of `checks`, hints, a solution, and an evidence card. Checks run on *normalized* source: comments are removed, ASCII forms like `->` and `/\` become `→` and `∧`, `Suspect.x` becomes `.x`, and spacing is made uniform. The helpers in `checker.ts` (`statementIs`, `proofMatches`, `readMatchFn`, `defBody`) cover most needs.
