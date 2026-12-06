import type { Case, Check } from './types'
import {
  defBody,
  findDecl,
  proofMatches,
  readMatchFn,
  splitTheorem,
  statementIs,
} from './checker'

/* ------------------------------------------------------------------ */
/*  helpers                                                            */
/* ------------------------------------------------------------------ */

const has = (re: RegExp, error: string): Check => ({ test: (n) => re.test(n), error })

function inductiveCtors(norm: string, name: string): string[] | undefined {
  const d = findDecl(norm, 'inductive', name)
  if (!d) return undefined
  const body = d.replace(/\bderiving\b.*$/, '')
  return body
    .split('|')
    .slice(1)
    .map((c) => c.trim().split(/[\s:]/)[0])
    .filter(Boolean)
}

function culpritIs(defName: string, expected: string, wrong: (got: string) => string): Check[] {
  const got = (n: string) => (defBody(n, defName) ?? '').replace(/^\./, '')
  return [
    {
      test: (n) => !!defBody(n, defName),
      error: `unknown identifier '${defName}' — write  def ${defName} : Suspect := .someone`,
    },
    {
      test: (n) => /^\.[a-z]\w*$/.test(defBody(n, defName) ?? ''),
      error: `'${defName}' should be a single suspect, written like  .butler  or  Suspect.butler`,
    },
    { test: (n) => got(n) === expected, error: (n) => wrong(got(n)) },
  ]
}

/* ------------------------------------------------------------------ */
/*  CASE I — The Stopped Clock of Ashcombe Hall                        */
/* ------------------------------------------------------------------ */

const ashcombeCtx = `inductive Suspect where
  | butler
  | maid
  | gardener
  | nephew
  deriving Repr, DecidableEq`

const caseOne: Case = {
  id: 'ashcombe',
  number: 1,
  title: 'The Stopped Clock of Ashcombe Hall',
  subtitle: 'definitions · inductive types · pattern matching · rfl',
  setting: 'Ashcombe Hall, Surrey — a wet November night',
  briefing:
    'Lord Ashcombe has been found dead in his library, a cold cup of tea at his elbow and the mantel clock stopped dead at eleven. Scotland Yard is baffled. You have been summoned — and you have brought your notebook, which, peculiarly, only accepts entries written in Lean 4.',
  epilogue:
    'The nephew, Cecil, broke down in the drawing room. He had stopped the clock himself to fake the hour — never imagining that a detective would write the timeline down as a definition, and then prove it. Lean does not accept bluffs. Neither do you.',
  puzzles: [
    {
      id: 'c1p1',
      title: 'The Notebook Opens',
      narrative:
        'The library smells of pipe smoke and lamp oil. Inspector Graves hands you the facts so far.\n\n"Victim\'s Lord Ashcombe, sir. The clock on the mantel stopped at eleven — twenty-three hundred hours, if you like. Doctor reckons that\'s the time of death."\n\nYou open your notebook. Before a single deduction can be made, the facts must be written down properly.',
      lesson: {
        title: 'def — naming a fact',
        body: 'In Lean, `def` gives a name to a value. Every value has a type, written after a colon. `Nat` is the natural numbers (0, 1, 2, …) and `String` is text in double quotes.',
        example: 'def detective : String := "you"\ndef cupsOfTea : Nat := 3\n\n#eval cupsOfTea + 1   -- 4',
      },
      task: 'Record two facts: `victim` is the String "Lord Ashcombe", and `timeOfDeath` is the Nat 23.',
      starter: '-- Case notes, Ashcombe Hall\n\ndef victim : String := sorry\n\ndef timeOfDeath : Nat := sorry\n',
      goal: 'victim : String\ntimeOfDeath : Nat\n⊢ record the facts of the case',
      checks: [
        has(/\bdef victim:String:=/, "expected  def victim : String := ...  (check the name and the type)"),
        has(/\bdef victim:String:="Lord Ashcombe"/, 'type mismatch or wrong value for victim — it must be the String "Lord Ashcombe" (in double quotes).'),
        has(/\bdef timeOfDeath:Nat:=/, 'expected  def timeOfDeath : Nat := ...'),
        has(/\bdef timeOfDeath:Nat:=23(?!\d)/, 'timeOfDeath is wrong — the clock stopped at eleven at night. In 24-hour time, that is…?'),
      ],
      hints: [
        'Strings go in double quotes: "Lord Ashcombe".',
        'Eleven at night is hour 23 on a 24-hour clock. Just write the number, no quotes.',
      ],
      solution: 'def victim : String := "Lord Ashcombe"\n\ndef timeOfDeath : Nat := 23\n',
      evidence: { id: 'e-clock', icon: '🕰', title: 'The Stopped Clock', text: 'Hands frozen at 11 o\'clock. timeOfDeath := 23.' },
      deduction: '"Facts first, Graves. Theories later." The notebook accepts your entries with a satisfied click.',
    },
    {
      id: 'c1p2',
      title: 'The Household',
      narrative:
        'Four people were in the Hall that night: Mr. Pell the butler, Agnes the maid, old Hobb the gardener, and the victim\'s nephew, Cecil — up from London and short of money.\n\nThere are exactly four suspects. No more, no fewer. Your notebook needs a type that captures precisely that.',
      lesson: {
        title: 'inductive — a closed list of possibilities',
        body: 'An `inductive` type lists every way to build a value of that type. Each line beginning with `|` is a constructor. Nothing else can ever be a value of the type, so Lean knows the list is complete. `deriving Repr, DecidableEq` lets Lean print values and compare them.',
        example: 'inductive Weapon where\n  | candlestick\n  | rope\n  | poison\n  deriving Repr, DecidableEq\n\n#eval Weapon.rope',
      },
      task: 'Define `inductive Suspect` with four constructors: `butler`, `maid`, `gardener`, `nephew`.',
      starter: 'inductive Suspect where\n  | butler\n  -- add the other three suspects\n  deriving Repr, DecidableEq\n',
      goal: '⊢ Type  -- a type with exactly four inhabitants',
      checks: [
        has(/\binductive Suspect\b/, "expected  inductive Suspect where ..."),
        {
          test: (n) => {
            const c = inductiveCtors(n, 'Suspect') ?? []
            return ['butler', 'maid', 'gardener', 'nephew'].every((x) => c.includes(x))
          },
          error: 'Suspect is missing someone. Each suspect needs its own line:  | butler  | maid  | gardener  | nephew',
        },
        {
          test: (n) => (inductiveCtors(n, 'Suspect') ?? []).length === 4,
          error: 'Too many constructors — only four people were in the house. Remove the extras (no inventing suspects!).',
        },
      ],
      hints: ['Copy the `| butler` line three times and change the names.', 'Constructor names start with a lowercase letter here, and each is on its own line beginning with `|`.'],
      solution: ashcombeCtx + '\n',
      evidence: { id: 'e-house', icon: '🏚', title: 'The Household', text: 'Suspect := butler | maid | gardener | nephew. Four, and only four.' },
      deduction: '"Four souls under one roof, Graves — and Lean guarantees there is no fifth hiding in the cellar."',
    },
    {
      id: 'c1p3',
      title: 'Alibis',
      narrative:
        'You take statements one by one.\n\nThe butler and the maid were polishing silver together in the pantry from ten until past midnight. The cook saw them the whole time.\n\nOld Hobb the gardener says he was asleep in his shed. Nobody can confirm it.\n\nCecil, the nephew, says he "went for a walk to clear his head". In the rain. Alone.\n\nWrite down who has an alibi someone can confirm.',
      lesson: {
        title: 'Functions and pattern matching',
        body: 'A function from `Suspect` to `Bool` gives a `true` or `false` answer for each suspect. You can define it by **pattern matching**: one `|` line for each constructor, then `=>` and the result. Write constructors with a leading dot, like `.butler` (short for `Suspect.butler`). A `_` pattern matches anything not already covered.',
        example: 'def isStaff : Suspect → Bool\n  | .butler => true\n  | .maid   => true\n  | _       => false',
      },
      task: 'Complete `hasAlibi`: `true` for suspects with a confirmed alibi, `false` for the rest.',
      context: ashcombeCtx,
      starter: 'def hasAlibi : Suspect → Bool\n  | .butler   => sorry\n  | .maid     => sorry\n  | .gardener => sorry\n  | .nephew   => sorry\n',
      goal: 'hasAlibi : Suspect → Bool\n⊢ one answer for each suspect',
      checks: [
        has(/\bdef hasAlibi\b/, 'unknown identifier hasAlibi — keep the line  def hasAlibi : Suspect → Bool'),
        {
          test: (n) => (readMatchFn(n, 'hasAlibi')?.bare.length ?? 1) === 0,
          error: "invalid pattern: write constructors with a leading dot (.butler) or in full (Suspect.butler). A bare lowercase name like 'butler' is a fresh variable that matches EVERYONE.",
        },
        {
          test: (n) => {
            const f = readMatchFn(n, 'hasAlibi')
            return !!f && ['butler', 'maid', 'gardener', 'nephew'].every((s) => ['true', 'false'].includes(f.lookup(s) ?? ''))
          },
          error: 'missing cases: every suspect needs an answer, and each answer must be true or false.',
        },
        {
          test: (n) => {
            const f = readMatchFn(n, 'hasAlibi')!
            return f.lookup('butler') === 'true' && f.lookup('maid') === 'true'
          },
          error: 'Inspector Graves frowns: "But the cook saw the butler AND the maid in the pantry all night, sir." Somebody with a confirmed alibi is marked false.',
        },
        {
          test: (n) => {
            const f = readMatchFn(n, 'hasAlibi')!
            return f.lookup('gardener') === 'false' && f.lookup('nephew') === 'false'
          },
          error: '"Asleep in a shed" and "a walk in the rain" — did anyone confirm those stories? An alibi needs a witness.',
        },
      ],
      hints: ['The butler and maid were watched by the cook. The others were alone.', 'butler → true, maid → true. The other two have nobody to vouch for them.'],
      solution: 'def hasAlibi : Suspect → Bool\n  | .butler   => true\n  | .maid     => true\n  | .gardener => false\n  | .nephew   => false\n',
      evidence: { id: 'e-alibi', icon: '📜', title: 'Statements', text: 'Butler & maid: pantry, witnessed by the cook. Gardener & nephew: alone, no witness.' },
      deduction: 'Two names remain in the shadows: Hobb the gardener and Cecil the nephew.',
    },
    {
      id: 'c1p4',
      title: 'Clearing the Butler',
      narrative:
        'Mr. Pell is trembling. "I have served this family for thirty years, sir. I would never…"\n\nIt is not enough to *believe* him. You must *prove* he is cleared — so that no jury could ever doubt it.',
      lesson: {
        title: 'theorem and rfl',
        body: 'A `theorem` states something and then proves it. After `:=` comes the proof. `by` starts **tactic mode**, where you give the steps. The tactic `rfl` ("reflexivity") proves an equation when both sides compute to the same thing: here Lean runs `hasAlibi .butler`, gets `true`, and sees `true = true`. `decide` also works for simple checkable facts.',
        example: 'theorem maid_cleared : hasAlibi .maid = true := by\n  rfl',
      },
      task: 'Prove `butler_cleared`. Do not change the statement.',
      context:
        ashcombeCtx +
        '\n\ndef hasAlibi : Suspect → Bool\n  | .butler   => true\n  | .maid     => true\n  | .gardener => false\n  | .nephew   => false',
      starter: 'theorem butler_cleared : hasAlibi .butler = true := by\n  sorry\n',
      goal: '⊢ hasAlibi Suspect.butler = true',
      checks: [
        statementIs('butler_cleared', ': hasAlibi .butler = true'),
        proofMatches(
          'butler_cleared',
          [/^(by )?rfl$/, /^by (decide|native_decide|simp( only)?( \[[^\]]*\])?|exact rfl|trivial|unfold hasAlibi rfl|rw \[hasAlibi\])$/, /^Eq\.refl/],
          'unsolved goals: ⊢ hasAlibi Suspect.butler = true\nTry a tactic that checks both sides compute to the same value.',
        ),
      ],
      hints: ['Both sides compute to `true`. Which tactic proves `a = a`?', 'Replace `sorry` with `rfl`.'],
      solution: 'theorem butler_cleared : hasAlibi .butler = true := by\n  rfl\n',
      evidence: { id: 'e-butler', icon: '🫖', title: 'Butler Cleared', text: 'theorem butler_cleared — proven. Mr. Pell is free to go.' },
      deduction: 'Mr. Pell exhales for the first time in an hour. A proof is a kinder thing than a suspicion.',
    },
    {
      id: 'c1p5',
      title: 'The Accusation',
      narrative:
        'You gather everyone in the drawing room. Rain hammers on the windows.\n\n"Two people had no alibi," you say. "But a murderer needs more than opportunity. They need a *reason*."\n\nGraves has checked the will: everything goes to the nephew. And the gardener? Lord Ashcombe had just given Hobb a pension for life. Killing him would have ended it.\n\nThe notebook already holds the motive table. It is time to name the killer — and prove it.',
      lesson: {
        title: 'And (∧) and decide',
        body: '`A ∧ B` means "A and B are both true". Because `Suspect` is finite and these are simple Bool checks, `decide` can work out the whole statement by itself. You could also give the two halves directly: `⟨rfl, rfl⟩`. (Type `\\and` then space for ∧, `\\<` for ⟨ and `\\>` for ⟩.)',
        example: 'theorem maid_innocent :\n    hasAlibi .maid = true ∧ hadMotive .maid = false := by\n  decide',
      },
      task: 'Define `culprit` as the guilty suspect, then prove `case_closed`.',
      context:
        ashcombeCtx +
        '\n\ndef hasAlibi : Suspect → Bool\n  | .butler   => true\n  | .maid     => true\n  | .gardener => false\n  | .nephew   => false\n\ndef hadMotive : Suspect → Bool\n  | .nephew => true    -- inherits everything\n  | _       => false   -- the gardener loses his pension',
      starter: 'def culprit : Suspect := sorry\n\ntheorem case_closed :\n    hasAlibi culprit = false ∧ hadMotive culprit = true := by\n  sorry\n',
      goal: '⊢ hasAlibi culprit = false ∧ hadMotive culprit = true',
      checks: [
        ...culpritIs('culprit', 'nephew', (got) =>
          got === 'gardener'
            ? 'type mismatch: hadMotive .gardener evaluates to false.\nThe gardener had opportunity — but killing his patron would end his pension. No motive.'
            : `type mismatch: hasAlibi .${got} evaluates to true.\nThe cook will swear .${got} was in the pantry all night.`,
        ),
        statementIs('case_closed', ': hasAlibi culprit = false ∧ hadMotive culprit = true'),
        proofMatches(
          'case_closed',
          [
            /^(by )?(exact )?⟨rfl,rfl⟩$/,
            /^(by exact )?And\.intro rfl rfl$/,
            /^by (decide|native_decide|simp( only)?( \[[^\]]*\])?)$/,
            /^by constructor(<;>| )(rfl|decide)( · ?rfl · ?rfl| (rfl|decide))?$/,
            /^by constructor · ?(rfl|decide) · ?(rfl|decide)$/,
            /^by refine ⟨\?_,\?_⟩(<;>rfl| rfl rfl)$/,
          ],
          "unsolved goals: ⊢ hasAlibi culprit = false ∧ hadMotive culprit = true\nAn ∧ has two parts. Try 'decide', or the anonymous constructor ⟨rfl, rfl⟩.",
        ),
      ],
      hints: [
        'Who had NO alibi AND a motive? Read the two function definitions above.',
        'The will names the nephew. Write  def culprit : Suspect := .nephew',
        'For the proof, `by decide` evaluates everything for you.',
      ],
      solution:
        'def culprit : Suspect := .nephew\n\ntheorem case_closed :\n    hasAlibi culprit = false ∧ hadMotive culprit = true := by\n  decide\n',
      evidence: { id: 'e-will', icon: '🖋', title: 'The Will', text: 'Everything to Cecil. culprit := .nephew — no alibi, and a fortune to gain.' },
      deduction: '"It was you, Cecil. You stopped the clock — but you could not stop the proof."',
    },
  ],
}

/* ------------------------------------------------------------------ */
/*  CASE II — The Locked Study at Wrexley Gardens                      */
/* ------------------------------------------------------------------ */

const wrexleyCtx = `inductive Suspect where
  | cook | chauffeur | secretary | colonel
  deriving Repr, DecidableEq

def wasInStudy : Suspect → Bool
  | .secretary => true
  | .colonel   => true
  | _          => false

def ownsKey : Suspect → Bool
  | .cook      => true
  | .secretary => true
  | _          => false`

const caseTwo: Case = {
  id: 'wrexley',
  number: 2,
  title: 'The Locked Study at Wrexley Gardens',
  subtitle: 'propositions · → · ∧ · ∨ · ¬ · ∃',
  setting: 'No. 9 Wrexley Gardens, Kensington — fog so thick you can taste it',
  briefing:
    'The diamond known as the Grey Widow has vanished from a study locked from the inside. The window is latched, the chimney is narrow, and every member of the household swears they never touched it. This time the facts are not numbers but statements — Propositions — and you will need pure logic to join them.',
  epilogue:
    'Miss Thorne, the secretary, had a key all along — the copy she made when the Colonel sent her to the locksmith. The "impossible" locked room was only impossible for someone who did not write the logic down. The Grey Widow is back in its velvet case before midnight.',
  puzzles: [
    {
      id: 'c2p1',
      title: 'The Bolted Door',
      narrative:
        'The study door was bolted from the inside. Constable Fry has examined it closely.\n\n"If it was bolted from inside, sir, then the thief can\'t have left by the door. Stands to reason."\n\nYou have the fact (`hl : Locked`) and the rule (`h : Locked → NoExit`). Combine them.',
      lesson: {
        title: 'Implication (→) is a function',
        body: 'In Lean, a proof of `A → B` is like a function: give it a proof of `A`, and it gives you back a proof of `B`. So if `h : A → B` and `ha : A`, then `h ha : B`. In tactic mode, write `exact h ha`, or `apply h` and then prove `A`. (Type `\\to` then space for →.)',
        example: 'example (Rain Wet : Prop) (r : Rain) (h : Rain → Wet) : Wet := by\n  exact h r',
      },
      task: 'Prove `not_through_door`.',
      starter:
        'theorem not_through_door (Locked NoExit : Prop)\n    (hl : Locked) (h : Locked → NoExit) : NoExit := by\n  sorry\n',
      goal: 'Locked NoExit : Prop\nhl : Locked\nh : Locked → NoExit\n⊢ NoExit',
      checks: [
        statementIs('not_through_door', '(Locked NoExit : Prop) (hl : Locked) (h : Locked → NoExit) : NoExit'),
        proofMatches(
          'not_through_door',
          [/^(by (exact )?)?\(?h \(?hl\)?\)?$/, /^by apply h( \(hl\)| hl)$/, /^by apply h (exact hl|assumption)$/, /^by (simp_all|exact h ‹Locked›|solve_by_elim)$/],
          'unsolved goals: ⊢ NoExit\nYou have h : Locked → NoExit. Feed it the proof hl.',
        ),
      ],
      hints: ['`h` turns a proof of `Locked` into a proof of `NoExit`.', 'Replace sorry with `exact h hl`.'],
      solution: 'theorem not_through_door (Locked NoExit : Prop)\n    (hl : Locked) (h : Locked → NoExit) : NoExit := by\n  exact h hl\n',
      evidence: { id: 'e-door', icon: '🚪', title: 'Bolted Door', text: 'Bolted from inside ⇒ nobody left by the door.' },
      deduction: '"Then the door is out, Fry. Our thief used another way — or never left the house at all."',
    },
    {
      id: 'c2p2',
      title: 'Two Marks on the Sill',
      narrative:
        'At the window you find two things: a smear of garden mud on the sill (`hm : Mud`) and a hairline crack in the pane (`hb : Broken`).\n\nEach clue alone could be an accident. Together, they tell a story. Record them as one fact.',
      lesson: {
        title: 'Building an And (∧)',
        body: 'To prove `A ∧ B` you need a proof of `A` and a proof of `B`. In term mode, write `⟨ha, hb⟩` (the anonymous constructor) or `And.intro ha hb`. In tactic mode, `constructor` splits the goal into two, and you solve each one.',
        example: 'example (P Q : Prop) (p : P) (q : Q) : P ∧ Q := by\n  constructor\n  · exact p\n  · exact q',
      },
      task: 'Prove `window_clues`.',
      starter: 'theorem window_clues (Mud Broken : Prop)\n    (hm : Mud) (hb : Broken) : Mud ∧ Broken := by\n  sorry\n',
      goal: 'Mud Broken : Prop\nhm : Mud\nhb : Broken\n⊢ Mud ∧ Broken',
      checks: [
        statementIs('window_clues', '(Mud Broken : Prop) (hm : Mud) (hb : Broken) : Mud ∧ Broken'),
        proofMatches(
          'window_clues',
          [
            /^(by (exact )?)?⟨hm,hb⟩$/,
            /^(by (exact )?)?And\.intro hm hb$/,
            /^by constructor( · ?)?(exact hm|assumption)( · ?)?(exact hb|assumption)$/,
            /^by (exact )?(simp_all|constructor<;>assumption|trivial|exact ⟨‹Mud›,‹Broken›⟩)$/,
            /^by refine ⟨hm,\?_⟩ (exact hb|assumption)$/,
          ],
          'unsolved goals: ⊢ Mud ∧ Broken\nAn ∧ needs both halves: ⟨hm, hb⟩.',
        ),
      ],
      hints: ['You already have both halves: `hm` and `hb`.', 'Try `exact ⟨hm, hb⟩` — type ⟨ with \\< and ⟩ with \\>.'],
      solution: 'theorem window_clues (Mud Broken : Prop)\n    (hm : Mud) (hb : Broken) : Mud ∧ Broken := by\n  exact ⟨hm, hb⟩\n',
      evidence: { id: 'e-sill', icon: '🪟', title: 'Window Sill', text: 'Garden mud ∧ a cracked pane. Someone came near the window.' },
      deduction: 'Mud from outside — but the latch is fastened from within. Curious.',
    },
    {
      id: 'c2p3',
      title: 'Two Ways Out',
      narrative:
        'With the door ruled out, the thief left either by the window or up the chimney (`h : Window ∨ Chimney`).\n\nBut Fry has found something useful. Below the window, footprints lead to the back stairs (`hw : Window → Stairs`). And the chimney flue comes out right beside those same back stairs (`hc : Chimney → Stairs`).\n\nWhichever way the thief went, you can prove they ended up on the back stairs, inside the house.',
      lesson: {
        title: 'Using an Or (∨): proof by cases',
        body: 'With `h : A ∨ B` you do not know which side is true, so you handle **both** cases. In tactic mode use `cases h with` and give one branch for `inl` (the left side) and one for `inr` (the right side). As a term, `Or.elim h f g` does the same thing, or `h.elim f g` for short.',
        example: 'example (A B C : Prop) (h : A ∨ B) (f : A → C) (g : B → C) : C := by\n  cases h with\n  | inl a => exact f a\n  | inr b => exact g b',
      },
      task: 'Prove `escape_route`.',
      starter:
        'theorem escape_route (Window Chimney Stairs : Prop)\n    (h : Window ∨ Chimney)\n    (hw : Window → Stairs) (hc : Chimney → Stairs) : Stairs := by\n  sorry\n',
      goal: 'h : Window ∨ Chimney\nhw : Window → Stairs\nhc : Chimney → Stairs\n⊢ Stairs',
      checks: [
        statementIs('escape_route', '(Window Chimney Stairs : Prop) (h : Window ∨ Chimney) (hw : Window → Stairs) (hc : Chimney → Stairs) : Stairs'),
        {
          test: (n) => {
            const p = splitTheorem(n, 'escape_route')?.proof ?? ''
            if (/^(by (exact )?)?(Or\.elim h|h\.elim) hw hc$/.test(p)) return true
            const splits = /\b(cases h|rcases h|obtain|match h|cases' h|induction h)\b/.test(p)
            return splits && /\bhw\b/.test(p) && /\bhc\b/.test(p)
          },
          error: 'unsolved goals: ⊢ Stairs\nSplit h into its two cases (cases h with | inl w => … | inr c => …) and use hw in one and hc in the other.',
        },
      ],
      hints: ['You must handle both: the window case and the chimney case.', 'cases h with\n  | inl w => exact hw w\n  | inr c => exact hc c'],
      solution:
        'theorem escape_route (Window Chimney Stairs : Prop)\n    (h : Window ∨ Chimney)\n    (hw : Window → Stairs) (hc : Chimney → Stairs) : Stairs := by\n  cases h with\n  | inl w => exact hw w\n  | inr c => exact hc c\n',
      evidence: { id: 'e-stairs', icon: '🪜', title: 'Back Stairs', text: 'Window ∨ Chimney — either way, the thief came down the back stairs. Into the house.' },
      deduction: '"Both roads lead to the same place, Fry: back inside. Our thief is one of the household."',
    },
    {
      id: 'c2p4',
      title: 'The Colonel\'s Lie',
      narrative:
        'Colonel Drummond waves his cane. "Nobody opened that window all evening! I was sitting right beside it!" (`claim : ¬Opened`)\n\nBut the mud on the inner sill could only get there if the window was opened (`hmud : Opened`).\n\nBoth cannot be true. Show it.',
      lesson: {
        title: 'Negation (¬) and False',
        body: '`¬P` means `P → False`: if you had a proof of P, you could prove something impossible. So if `claim : ¬P` and `hp : P`, then `claim hp : False`. The tactic `contradiction` also finds this kind of clash among your hypotheses. (Type `\\not` for ¬.)',
        example: 'example (P : Prop) (hp : P) (hn : ¬P) : False := by\n  exact hn hp',
      },
      task: 'Prove `colonel_lied`.',
      starter: 'theorem colonel_lied (Opened : Prop)\n    (hmud : Opened) (claim : ¬Opened) : False := by\n  sorry\n',
      goal: 'hmud : Opened\nclaim : ¬Opened\n⊢ False',
      checks: [
        statementIs('colonel_lied', '(Opened : Prop) (hmud : Opened) (claim : ¬Opened) : False'),
        proofMatches(
          'colonel_lied',
          [/^(by (exact )?)?\(?claim \(?hmud\)?\)?$/, /^by (contradiction|simp_all|exact absurd hmud claim)$/, /^(by exact )?absurd hmud claim$/, /^by apply claim (exact hmud|assumption)$/, /^by apply claim hmud$/],
          'unsolved goals: ⊢ False\n¬Opened is a function Opened → False. Feed it hmud.',
        ),
      ],
      hints: ['`claim` is a function that takes a proof of `Opened`.', '`exact claim hmud` — or just `contradiction`.'],
      solution: 'theorem colonel_lied (Opened : Prop)\n    (hmud : Opened) (claim : ¬Opened) : False := by\n  exact claim hmud\n',
      evidence: { id: 'e-colonel', icon: '🎖', title: 'The Colonel\'s Lie', text: 'He swore the window stayed shut. The mud says otherwise.' },
      deduction: 'The Colonel goes red. "Very well — I opened it for my cigar. But I did not take the diamond!" A liar, but perhaps not a thief.',
    },
    {
      id: 'c2p5',
      title: 'Somebody Had the Key',
      narrative:
        'The thief came back in by the stairs and locked the study behind them. That means two things were true of the thief: they **were in the study** that evening, and they **owned a key**.\n\nYour notebook has both lists (see the definitions above). There must be someone who fits both. Find them, and present them as the witness for an existential proof.',
      lesson: {
        title: 'Exists (∃): show me the one',
        body: 'To prove `∃ x, P x` you give a specific **witness** `x` together with a proof that `P x` holds. The anonymous constructor works again: `⟨witness, proof⟩`. When `P` is itself an `∧`, Lean lets you flatten it: `⟨w, proof1, proof2⟩`. (Type `\\exists` for ∃.)',
        example: 'example : ∃ n : Nat, n + 2 = 5 := ⟨3, rfl⟩',
      },
      task: 'Prove `thief_exists` by giving the correct suspect as the witness.',
      context: wrexleyCtx,
      starter: 'theorem thief_exists :\n    ∃ s : Suspect, wasInStudy s = true ∧ ownsKey s = true :=\n  sorry\n',
      goal: '⊢ ∃ s, wasInStudy s = true ∧ ownsKey s = true',
      checks: [
        statementIs('thief_exists', ': ∃ s : Suspect, wasInStudy s = true ∧ ownsKey s = true'),
        {
          test: (n) => !!witness(n),
          error: "unsolved goals: ⊢ ∃ s, …\nGive a witness: ⟨.someone, rfl, rfl⟩",
        },
        {
          test: (n) => witness(n) === 'secretary',
          error: (n) => witnessError(witness(n) ?? ''),
        },
        {
          test: (n) => {
            const p = splitTheorem(n, 'thief_exists')?.proof ?? ''
            return /⟨\.secretary,(rfl,rfl|⟨rfl,rfl⟩|by decide|by simp|by constructor<;>rfl|by exact ⟨rfl,rfl⟩)⟩$/.test(p) ||
              /^by (exists|exact ⟨)/.test(p) && /rfl|exists \.secretary$/.test(p) ||
              /^(by exact )?Exists\.intro \.secretary ?(\(?⟨rfl,rfl⟩\)?|\(by decide\))$/.test(p) ||
              /^by refine ⟨\.secretary,\?_,\?_⟩(<;>rfl| rfl rfl)$/.test(p)
          },
          error: 'unsolved goals: ⊢ wasInStudy .secretary = true ∧ ownsKey .secretary = true\nThe witness is right — now prove both halves, e.g. ⟨.secretary, rfl, rfl⟩.',
        },
      ],
      hints: [
        'Read wasInStudy and ownsKey. Which suspect gets `true` from both?',
        'The secretary was in the study AND owns a key.',
        'Replace sorry with  ⟨.secretary, rfl, rfl⟩',
      ],
      solution: 'theorem thief_exists :\n    ∃ s : Suspect, wasInStudy s = true ∧ ownsKey s = true :=\n  ⟨.secretary, rfl, rfl⟩\n',
      evidence: { id: 'e-key', icon: '🗝', title: 'The Copied Key', text: '∃ s, inStudy ∧ hasKey — the witness is Miss Thorne, the secretary.' },
      deduction: '"You had a copy made, Miss Thorne. The locksmith on Gloucester Road remembers you well."',
    },
  ],
}

const wrexleyTable: Record<string, [boolean, boolean]> = {
  cook: [false, true],
  chauffeur: [false, false],
  secretary: [true, true],
  colonel: [true, false],
}
function witness(norm: string): string | undefined {
  const p = splitTheorem(norm, 'thief_exists')?.proof ?? ''
  const m = p.match(/⟨\.([a-z]\w*)/) ?? p.match(/exists \.([a-z]\w*)/) ?? p.match(/Exists\.intro \.([a-z]\w*)/)
  return m?.[1]
}
function witnessError(w: string): string {
  const row = wrexleyTable[w]
  if (!row) return `unknown constant 'Suspect.${w}'`
  if (!row[0])
    return `type mismatch: wasInStudy .${w} evaluates to false, so  rfl : wasInStudy .${w} = true  fails.
The ${w} was never in the study.`
  return `type mismatch: ownsKey .${w} evaluates to false.
The ${w} was in the study — but had no key to lock it again.`
}

/* ------------------------------------------------------------------ */
/*  CASE III — The Clockmaker's Ledger                                 */
/* ------------------------------------------------------------------ */

const ledgerCtx = `inductive Suspect where
  | clerk | courier | widow | captain
  deriving Repr, DecidableEq

def shoeSize : Suspect → Nat
  | .clerk   => 9
  | .courier => 11
  | .widow   => 6
  | .captain => 11

-- hour each suspect arrived at the shop (24h clock)
def arrival : Suspect → Nat
  | .clerk   => 20
  | .courier => 21
  | .widow   => 19
  | .captain => 23`

const caseThree: Case = {
  id: 'ledger',
  number: 3,
  title: 'The Clockmaker\'s Ledger',
  subtitle: 'lists · recursion · filter · omega · induction',
  setting: 'Quill & Sons, Clockmakers — Clerkenwell, the hour before dawn',
  briefing:
    'Elias Quill, clockmaker, was found slumped over his workbench, and his ledger of debts is missing. The shop floor is covered in sawdust, and the sawdust is covered in footprints. This is a case of numbers: counting, filtering, timing. And numbers, as you know, do not lie.',
  epilogue:
    'The courier, Jem Rook, had come at nine, size-eleven boots and all, to collect a debt the clockmaker refused to pay. The captain\'s boots were the same size, but he arrived two hours too late. Arithmetic cleared one man and condemned the other. You close your notebook. The fog is lifting over Clerkenwell.',
  puzzles: [
    {
      id: 'c3p1',
      title: 'Counting the Prints',
      narrative:
        'Constable Fry has measured the footprints in the sawdust, in sets: `[3, 7, 12, 5]`.\n\nBefore you can count them all, you need a way to add up a list of any length — your notebook has no `sum` yet. You will have to write one yourself.',
      lesson: {
        title: 'Lists and recursion',
        body: 'A `List Nat` is either empty `[]` or a head and a tail joined with `x :: xs`. A recursive function handles both shapes: the empty case is the **base case**, and the `x :: xs` case calls the function again on the shorter tail `xs`. Lean checks that the recursion always ends.',
        example: 'def count : List Nat → Nat\n  | []      => 0\n  | _ :: xs => 1 + count xs\n\n#eval count [3, 7, 12]   -- 3',
      },
      task: 'Complete `total` so that it adds up every number in the list.',
      starter: 'def total : List Nat → Nat\n  | []      => sorry\n  | x :: xs => sorry\n\n#eval total [3, 7, 12, 5]   -- should be 27\n',
      goal: 'total : List Nat → Nat\n⊢ total [3, 7, 12, 5] = 27',
      checks: [
        has(/\bdef total:List Nat→Nat\b/, 'expected  def total : List Nat → Nat'),
        has(/\|\[\]=>0\b/, 'wrong base case: the total of an empty list should be 0.'),
        {
          test: (n) => {
            const d = findDecl(n, 'def', 'total') ?? ''
            const m = d.match(/\|(\w+)::(\w+)=>(.*)$/)
            if (!m) return false
            const [, x, xs, body] = m
            const b = body.trim()
            return [`${x}+total ${xs}`, `total ${xs}+${x}`, `${x}+(total ${xs})`, `(total ${xs})+${x}`].includes(b)
          },
          error: "the recursive case is wrong: for x :: xs, add the head x to the total of the tail xs.\nexpected something like  x + total xs",
        },
      ],
      hints: ['An empty list sums to 0.', 'For `x :: xs`, the answer is `x` plus the total of the rest: `x + total xs`.'],
      solution: 'def total : List Nat → Nat\n  | []      => 0\n  | x :: xs => x + total xs\n\n#eval total [3, 7, 12, 5]   -- 27\n',
      evidence: { id: 'e-prints', icon: '👣', title: '27 Footprints', text: 'total [3, 7, 12, 5] = 27. Busy night at the shop.' },
      deduction: '"Twenty-seven prints, Fry. Far too many for one customer. Now we look for the ones that matter."',
    },
    {
      id: 'c3p2',
      title: 'The Heavy Tread',
      narrative:
        'Most of the prints are shallow. Only a heavy man pressing hard would leave a print deeper than 40 (on Fry\'s homemade scale). Fry\'s depth readings are already in the notebook as `depths`.\n\nKeep only the deep ones.',
      lesson: {
        title: 'filter and anonymous functions',
        body: '`xs.filter p` keeps the elements of `xs` for which `p` returns `true`. You can write `p` on the spot as an anonymous function: `fun n => n > 40`. A shorter way is `(· > 40)`, where `·` stands for "the argument". (Type `\\.` for ·, or just write `fun`.)',
        example: 'def evens := [1, 2, 3, 4].filter (fun n => n % 2 == 0)\n#eval evens   -- [2, 4]',
      },
      task: 'Define `deepPrints` as the readings in `depths` that are greater than 40.',
      context: 'def depths : List Nat := [12, 44, 8, 51, 39, 47]',
      starter: 'def deepPrints : List Nat := sorry\n\n#eval deepPrints   -- [44, 51, 47]\n',
      goal: '⊢ deepPrints = [44, 51, 47]',
      checks: [
        has(/\bdef deepPrints(:List Nat)?:=/, 'expected  def deepPrints : List Nat := ...'),
        {
          test: (n) => {
            const b = defBody(n, 'deepPrints') ?? ''
            return /^(depths\.filter|List\.filter)/.test(b) && /depths/.test(b)
          },
          error: "deepPrints should be built from depths using filter, e.g.  depths.filter (…)",
        },
        {
          test: (n) => {
            const b = defBody(n, 'deepPrints') ?? ''
            return (
              /\(fun (\w+)=>(decide\()?\(?\1>40\)?\)?\)/.test(b) ||
              /\(fun (\w+)=>(decide\()?\(?40<\1\)?\)?\)/.test(b) ||
              /\(fun (\w+)=>\1>=41\)/.test(b) ||
              /\(fun (\w+)=>\1≥41\)/.test(b) ||
              /\(·>40\)|\(40<·\)|\(·≥41\)/.test(b)
            )
          },
          error: '#eval deepPrints gives the wrong list. The test must keep readings strictly greater than 40: (fun n => n > 40)',
        },
      ],
      hints: ['Start with `depths.filter`.', '`depths.filter (fun n => n > 40)`'],
      solution: 'def deepPrints : List Nat := depths.filter (fun n => n > 40)\n\n#eval deepPrints   -- [44, 51, 47]\n',
      evidence: { id: 'e-deep', icon: '🥾', title: 'Heavy Tread', text: 'Three deep prints: 44, 51, 47. A heavy man in heavy boots.' },
      deduction: 'Deep, broad prints, about a size eleven. Not the widow and not the slight young clerk.',
    },
    {
      id: 'c3p3',
      title: 'The Hour of the Crime',
      narrative:
        'Mrs. Pratt next door heard the shop bell ring *after* nine o\'clock — later than 21:00 (`h1 : t > 21`). The watchman found the door wide open *before* eleven — earlier than 23:00 (`h2 : t < 23`).\n\nThe hour is a whole number. There is only one possibility.',
      lesson: {
        title: 'omega: an arithmetic detective',
        body: '`omega` is a tactic that solves goals about natural numbers and integers that use `+`, `-`, `<`, `≤`, `=` and multiplication by fixed numbers. It reads your hypotheses and works out the answer for you. It is a great helper when a proof is "just arithmetic".',
        example: 'example (x : Nat) (h : x + 3 = 10) : x = 7 := by\n  omega',
      },
      task: 'Prove `the_hour`.',
      starter: 'theorem the_hour (t : Nat) (h1 : t > 21) (h2 : t < 23) : t = 22 := by\n  sorry\n',
      goal: 't : Nat\nh1 : t > 21\nh2 : t < 23\n⊢ t = 22',
      checks: [
        statementIs('the_hour', '(t : Nat) (h1 : t > 21) (h2 : t < 23) : t = 22'),
        proofMatches('the_hour', [/^by (intros? )?omega$/], 'unsolved goals: ⊢ t = 22\nThis is pure arithmetic over Nat. There is a tactic made for exactly this.'),
      ],
      hints: ['Every hypothesis is a linear inequality over Nat.', 'Replace sorry with `omega`.'],
      solution: 'theorem the_hour (t : Nat) (h1 : t > 21) (h2 : t < 23) : t = 22 := by\n  omega\n',
      evidence: { id: 'e-hour', icon: '🔔', title: 'The Shop Bell', text: 't > 21 ∧ t < 23 ⇒ t = 22. The crime happened at ten o\'clock.' },
      deduction: '"Ten o\'clock, Fry. Whoever wore those boots was in this shop at ten."',
    },
    {
      id: 'c3p4',
      title: 'The Clockmaker\'s Cipher',
      narrative:
        'Behind a loose panel you find Quill\'s private notes, with a strange line scratched at the top:\n\n*"Nothing added to a sum leaves it unchanged — prove it for EVERY count, or trust none of my books."*\n\nIt is a lock-puzzle. Quill\'s strongbox will only open for someone who proves `0 + n = n` for every natural number `n`, **by induction**. (In Lean, `0 + n = n` does not follow by `rfl` alone, because addition works by looking at the right-hand number.)',
      lesson: {
        title: 'Induction',
        body: 'To prove something for every `n : Nat`, prove it for `zero` (the **base case**), then prove it for `k + 1` assuming it already holds for `k` (the **inductive hypothesis** `ih`). `induction n with` sets up both cases. `rw [h]` rewrites the goal using an equation `h`.',
        example: 'theorem t (n : Nat) : P n := by\n  induction n with\n  | zero => -- prove P 0\n  | succ k ih => -- ih : P k ⊢ P (k + 1)',
      },
      task: 'Prove `nothing_added` by induction on `n`.',
      starter:
        "theorem nothing_added (n : Nat) : 0 + n = n := by\n  induction n with\n  | zero => sorry\n  | succ k ih => sorry\n",
      goal: 'n : Nat\n⊢ 0 + n = n',
      checks: [
        statementIs('nothing_added', '(n : Nat) : 0 + n = n'),
        has(/\binduction n\b/, "Quill's lock demands induction — use  induction n with  …"),
        {
          test: (n) => {
            const p = splitTheorem(n, 'nothing_added')?.proof ?? ''
            return /\|zero=>(rfl|simp|decide|omega|trivial)\b/.test(p) || /induction n · ?(rfl|simp)/.test(p) || /case zero=>(rfl|simp)/.test(p)
          },
          error: 'unsolved goals (case zero): ⊢ 0 + 0 = 0\nThe base case is pure computation.',
        },
        {
          test: (n) => {
            const p = splitTheorem(n, 'nothing_added')?.proof ?? ''
            const succ = p.split(/succ/)[1] ?? ''
            return (
              /rw ?\[←Nat\.add_assoc,ih\]/.test(succ) ||
              /rw ?\[Nat\.add_succ,ih\]/.test(succ) ||
              /exact congrArg ?\(·\+1\)ih/.test(succ) ||
              /exact congrArg Nat\.succ ih/.test(succ) ||
              /(simp|omega|simp_all|simp ?\[ih\]|rw ?\[←Nat\.add_assoc\] ?rw ?\[ih\]|show 0\+k\+1=k\+1 rw ?\[ih\])\s*$/.test(succ)
            )
          },
          error: 'unsolved goals (case succ):\nih : 0 + k = k\n⊢ 0 + (k + 1) = k + 1\nRegroup the left side with ← Nat.add_assoc, then rewrite with ih.',
        },
      ],
      hints: [
        'The zero case: `0 + 0 = 0` is true by `rfl`.',
        'In the succ case, `0 + (k + 1)` can be regrouped to `0 + k + 1` using `← Nat.add_assoc`, and then `ih` turns `0 + k` into `k`.',
        '| succ k ih => rw [← Nat.add_assoc, ih]',
      ],
      solution:
        'theorem nothing_added (n : Nat) : 0 + n = n := by\n  induction n with\n  | zero => rfl\n  | succ k ih => rw [← Nat.add_assoc, ih]\n',
      evidence: { id: 'e-box', icon: '🧰', title: 'The Strongbox', text: 'Opened by induction. Inside: the ledger, with a debt to one "J. Rook, courier".' },
      deduction: 'The strongbox clicks open. Inside, the ledger shows a large debt owed to J. Rook, courier.',
    },
    {
      id: 'c3p5',
      title: 'Closing the Ledger',
      narrative:
        'Everything is now in your notebook: everyone\'s shoe size, and the hour each suspect came to the shop.\n\nThe killer wore size **11** boots, and was already at the shop **before** 22:00, when the bell rang.\n\nTwo men wear size eleven. Only one of them was there in time.',
      lesson: {
        title: 'Putting it together',
        body: 'Combine `∧` with comparisons on `Nat`. Since every value here can be computed, `decide` can check the whole statement. `⟨rfl, by decide⟩` also works: `rfl` for the equation, and `decide` for the `<`.',
        example: 'example : shoeSize .clerk = 9 ∧ arrival .clerk < 22 := by\n  decide',
      },
      task: 'Define `culprit`, then prove `ledger_closed`.',
      context: ledgerCtx,
      starter: 'def culprit : Suspect := sorry\n\ntheorem ledger_closed :\n    shoeSize culprit = 11 ∧ arrival culprit < 22 := by\n  sorry\n',
      goal: '⊢ shoeSize culprit = 11 ∧ arrival culprit < 22',
      checks: [
        ...culpritIs('culprit', 'courier', (got) =>
          got === 'captain'
            ? 'decide failed: arrival .captain = 23, and 23 < 22 is false.\nThe captain\'s boots fit, but he arrived an hour after the bell.'
            : `decide failed: shoeSize .${got} = ${({ clerk: 9, widow: 6 } as Record<string, number>)[got] ?? '?'}, not 11.\nThose boots would never leave a size-eleven print.`,
        ),
        statementIs('ledger_closed', ': shoeSize culprit = 11 ∧ arrival culprit < 22'),
        proofMatches(
          'ledger_closed',
          [
            /^by (decide|native_decide|simp( only)?( \[[^\]]*\])?|omega)$/,
            /^(by (exact )?)?⟨rfl,(by decide|by omega|by simp|Nat\.lt_of_sub_eq_succ rfl)⟩$/,
            /^by constructor(<;>| )(decide|simp|omega)( (rfl|decide|simp|omega)( (decide|simp|omega))?)?$/,
            /^by constructor · ?(rfl|decide) · ?(decide|omega|simp)$/,
          ],
          'unsolved goals: ⊢ shoeSize culprit = 11 ∧ arrival culprit < 22\nEverything is computable. Try decide.',
        ),
      ],
      hints: [
        'Who has shoeSize 11? Of those, whose arrival is less than 22?',
        'The courier arrived at 21; the captain at 23.',
        'def culprit : Suspect := .courier   and prove with  by decide',
      ],
      solution:
        'def culprit : Suspect := .courier\n\ntheorem ledger_closed :\n    shoeSize culprit = 11 ∧ arrival culprit < 22 := by\n  decide\n',
      evidence: { id: 'e-ledger', icon: '📒', title: 'The Ledger', text: 'Size 11, arrived 21:00. culprit := .courier — Jem Rook.' },
      deduction: '"Jem Rook. You came for your money at nine, and you left Elias Quill dead by ten."',
    },
  ],
}

export const CASES: Case[] = [caseOne, caseTwo, caseThree]
