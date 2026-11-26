# The full Generic CS track, with a kit upgrade for algorithms (design)

Date: 2026-11-26 · Status: draft, awaiting approval · Builds on the isometric-kit and
reader-layout/System Design designs (2026-11-24).

## Intent

The owner studies data structures and algorithms with this site. 59 of the 60 Generic CS lessons
are empty stubs (only Big-O is written). They want the track written the same way the System
Design track was: animated isometric steps in the three-column reader.

**Why:** the animation is what makes an algorithm click; a sort or a tree rotation has to be
*seen* moving.

## Decisions already made by the owner

- Write **all 59** remaining Generic CS lessons, module by module, the same process as System
  Design (writer per lesson → fact/arithmetic review per module → Chrome check → commit).
- **Upgrade the kit first**, before any lesson is written.
- Colours stay as they are (existing tokens, the Generic CS track accent).

## A. Kit upgrade

### A1. Tiles keep their identity (`keys`)

`Tiles` gains an optional `keys: (string | number)[]`, the same length as `values`. A tile is
identified by its key, not its index:

- the same key at a new index **slides** to the new slot (a swap is two tiles trading places, a
  shift is a row sliding);
- a new key drops in; a missing key lifts away (as today);
- `highlight` and `pointers` still use **indexes** (positions), so "compare positions 2 and 3"
  reads naturally.

Without `keys`, tiles are keyed by index exactly as today (Big-O keeps working unchanged).
When `keys` has a different length from `values` or repeats a key, the row falls back to index
keys and warns once in the console: `Tiles "<id>": keys must be unique and match values (got <k>
keys for <n> values)`. (Props are expressions the content index doesn't evaluate, so this is a
render-time check; the per-module Chrome walk fails on any console warning.)

Replay and the reduced-motion rule apply as for every other move (Replay snaps tiles back to the
previous scene's slots and slides again; reduced motion jumps).

### A2. Lines without arrowheads (`arrow={false}`)

`Link` gains `arrow` (default `true`). `arrow={false}` draws the same line with no arrowhead, for
undirected edges (trees, undirected graphs, MSTs, union-find). Everything else (labels for edge
weights, `packets`, `kind`, `status`) works the same. Packets on an undirected line still flow
`from` → `to`.

### A3. Two more block states, from existing tokens

`Block.status` gains `active` (the current node; `--diagram-active`) and `done` (visited / in the
MST / settled; `--diagram-done`), next to `normal`, `hot` and `down`. These are existing tokens
already used for link dots, so no colour changes. Together with `Tag` tones this covers current,
frontier, visited, found and failed.

### Not added

- No new 2D table piece: DP and edit-distance tables are stacked `Tiles` rows (one per table row,
  `y` one apart), with a `Tag` or `Note` for row/column headings.
- No tree or graph layout engine: authors place nodes (small `Block`s, `w=d=1`) by hand. Edges
  join nodes (Blocks), never individual tiles; a DP cell's dependencies are shown by `highlight`
  on the cells it reads plus a `Tag`/`Note`, not by arrows between cells.
- Heaps are drawn as a tree of Blocks, with the backing array as keyed `Tiles` when the lesson
  needs both (the writer's call per lesson).
- No new colours.

Docs: `docs/authoring.md` gains `keys` and `arrow`, plus a short "Algorithm scenes" recipe
section (array row with keys, linked list, tree, graph with weights, DP table, stack/queue).

## B. The Generic CS track

All 59 stubs in `content/generic-cs/` reach `status: ready`, in the module order of
`_track.yaml`: Foundations (3 remaining: memory-and-pointers, recursion, divide-and-conquer),
Arrays & Strings (6), Linked Lists (5), Stacks & Queues (4), Hashing (3), Trees (5), Heaps (3),
Graphs (7), Sorting & Searching (6), Greedy (3), Backtracking (3), Dynamic Programming (5), Bit
Manipulation (3), Hard Problems (3).

Each lesson follows the System Design lesson checklist in `docs/authoring.md` (7–10 steps, a
`StepMeta` per step, a `learn` list of 4–6 items, a scene per step with stable ids, original
wording, `status: ready`), plus for this track:

- **Steps stay 7–10** (a checklist rule, not a build check). A long run is condensed: one step may
  show several real moves at once (e.g. "after the first pass"), never an invented state.
- **Run the algorithm on a small, concrete input** (about 5–8 elements, a tree of ≤ 7 nodes, a
  graph of ≤ 7 nodes) and show its state at each step; every intermediate state shown must be the
  real state for that input.
- **Cost is stated and justified**: time and space complexity, with the reason (not just the
  answer), in the recap at the latest.
- **Code is short and optional**: at most one short code block per lesson (≤ 15 lines,
  TypeScript, the same language across the track), used only where it clarifies. The pictures carry
  the lesson.
- Stats show counters that matter to the algorithm (comparisons, swaps, visited, size, …).
- Hard Problems lessons use small concrete instances (a 4–5 city tour, a tiny SAT/subset-sum) and
  stay accurate about what is and isn't known (P vs NP is open); the module reviewer checks these
  claims like any other.

The writer brief starts from the "Lesson checklist" in `docs/authoring.md` (which carries the
System Design lessons learned) plus the rules above.

## Non-goals

- No Frontend or Backend track content.
- No practice problems, quizzes, code runner or step-through debugger.
- No changes to the reader layout.

## Anti-goals

- Copying wording, examples, step lists or pictures from the reference site (Algo Lab /
  byte-sized-algorithms). Only topic titles (already in the stubs) follow its outline.
- An intermediate state that is wrong for the input (a "sorted" array that isn't, a heap that
  violates the heap property, a wrong DP cell).

## Approaches

| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | Upgrade the kit first (keyed tiles, undirected lines), then write | One small tested kit task before writing; sorting, two pointers, heaps and trees get their main motion |
| B | Write with the kit as is | Starts sooner; swaps show as numbers changing in place and every edge has an arrowhead |

## How the work runs

1. Plan; kit task (tests first, reviewed); Chrome check of a sample scene using both features.
2. Lessons module by module: writers (up to 3 in parallel, one file each, as in System Design),
   one reviewer per module checking correctness of every shown state, complexity claims and
   arithmetic; fixes; `npm run build && npm test`; Chrome walk of every step (no console errors,
   no page horizontal scroll); commit per module.
3. Final whole-branch review, then the finishing menu.

## Testing

- Kit: tiles with `keys` keep the same DOM tile for the same key and place it at the new slot
  after a reorder; a new key enters, a missing key exits; no `keys` = index behaviour; the
  keys-length/duplicate warning and index fallback; `arrow={false}` renders no marker, default
  still does; `Block` `active`/`done` render their `data-status`.
- Content: build + tests per module, Chrome walk per module.

## Left to the builder

Slide timing and whether swapped tiles arc slightly; the exact recipe examples in the docs; each
lesson's step breakdown, inputs and scenes; the writer brief's wording (reusing the System Design
"lessons learned").
