# Generic CS Track Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade the isometric kit for algorithms (keyed tiles that slide, lines without arrowheads, `active`/`done` block states), then write all 59 remaining Generic CS lessons module by module.

**Architecture:** `Tiles` keys each tile by `keys[i]` (fallback: index) and draws each tile at the origin with an animated x/y offset for its slot, so React keeps the same element per key and Motion slides it. `Link` gets `arrow` to drop the marker. `Block` statuses map to existing tokens via CSS. Lessons are MDX files written by one writer agent each, reviewed per module, checked in Chrome.

**Tech Stack:** React 18.3, TypeScript strict, MDX 3, Motion 14, Vitest 5 + RTL.

**Spec:** `docs/superpowers/specs/2026-11-26-generic-cs-track-design.md` (also `2026-11-24-isometric-diagram-kit-design.md`, `2026-11-24-reader-layout-and-system-design-track-design.md`)

## Global Constraints

- No colour changes: existing tokens only (`src/styles/tokens.css`); `active` = `--diagram-active`, `done` = `--diagram-done`.
- Without `keys`, `Tiles` behaves exactly as today (Big-O unchanged); `Link` default `arrow` = `true`.
- Keys warning text: `Tiles "<id>": keys must be unique and match values (got <k> keys for <n> values)`; on that warning the row falls back to index keys.
- Each lesson: 7–10 steps, a `StepMeta` per step, `learn` 4–6 items, own `Scene` per step, `status: ready`, the "Lesson checklist" in `docs/authoring.md`.
- Each lesson runs the algorithm on a small concrete input (≈5–8 elements; trees/graphs ≤ 7 nodes); every state shown is the real state for that input; time and space cost stated with the reason.
- At most one code block per lesson, ≤ 15 lines, TypeScript.
- Original wording, examples, step lists and pictures; only stub titles follow the reference outline.
- Commits end with the Co-Authored-By trailer from the committer's own system reminder.

## Review Focus

1. Replay on a step whose tiles were reordered: tiles must snap back to the previous scene's slots, then slide (not jump or duplicate).
2. A key that moves *and* changes value or highlight in the same step: one tile, at the new slot, showing the new value.
3. Bad `keys` (wrong length, duplicates): one warning, index behaviour, no crash, no React duplicate-key warning.
4. Reduced motion with keyed tiles: final positions immediately, no slide.
5. An intermediate state in a lesson that is not the real state for its input (unsorted "sorted" prefix, broken heap property, wrong DP cell, wrong Dijkstra distance).

---

### Task 1: Kit upgrade for algorithm scenes

**Files:** Modify `src/diagram/iso/Tiles.tsx`, `Link.tsx`, `Block.tsx`, `iso.module.css`, `docs/authoring.md`. Test: `src/diagram/iso/algo-kit.test.tsx` (new).

**Interfaces — Produces:**
- `TilesProps.keys?: (string | number)[]` — tile element has `data-key` (= key, or index when no keys) and `data-tile` (= current slot index).
- `LinkProps.arrow?: boolean` (default `true`); `arrow={false}` renders no `<marker>` and no `marker-end`.
- `BlockStatus` adds `'active' | 'done'`.

- [ ] **Step 1: Failing tests** (`MotionGlobalConfig.skipAnimations` as in other kit tests):
  - `keys` reorder keeps identity: render `values=[3,1,2] keys={['a','b','c']}`, grab the element with `data-key="a"`, rerender with `values=[1,3,2] keys={['b','a','c']}` → the same DOM node now has `data-tile="1"`.
  - new key enters / missing key leaves (count of `[data-key]` after rerender with keys `['a','d']` = 2 once exits finish).
  - no `keys` → `data-key` equals index, Big-O-like rerender keeps nodes by index.
  - bad keys (`['a','a','b']`, and 2 keys for 3 values) → `console.warn` called once with the exact text from Global Constraints, tiles render with index keys.
  - `highlight=[1]` with keys marks the tile in slot 1 (`data-on`), whichever key it is.
  - `Link arrow={false}` → no `marker` element, path has no `marker-end`; default still has both.
  - `Block status="active"` / `"done"` → `data-status` set.
- [ ] **Step 2:** `npx vitest run src/diagram/iso/algo-kit.test.tsx` — Expected: FAIL.
- [ ] **Step 3: Implement.** Tile geometry drawn at slot 0; the slot offset is animated (`x`,`y` from `project(i,0,0)`), so a moved key slides with `MOVE`; Replay (snapping) and reduced motion must jump like other pieces do (follow how `Pin` and `Block` handle `scene.snapping` / `reduced`). CSS for `active`/`done` mirrors the `hot` rules with the two tokens. Docs: `keys`, `arrow`, statuses in the components table, plus an "Algorithm scenes" recipe section (keyed array swap, linked list, tree with `arrow={false}`, weighted graph, DP table as stacked `Tiles`, stack/queue).
- [ ] **Step 4:** `npm test && npx tsc -b && npx eslint src && npm run build` — Expected: PASS (Big-O unchanged).
- [ ] **Step 5: Commit** `feat(iso): keyed tiles, undirected links, active/done block states`
- [ ] **Step 6 (controller):** Chrome check of a throwaway scene (swap, tree, weighted graph) and Big-O; Replay and Pause; light/dark.

### Tasks 2–15: Generic CS lessons, one module per task

Each lesson is written by its own writer agent (up to 3 in parallel, one file each, never amending), replacing the stub in place (keep `title`, `order`; write `summary`, `minutes`, `level`, `learn`, `status: ready`). Then one reviewer checks every lesson in the module: every shown state real for its input, complexity claims and reasons, arithmetic, ids, scenes, original wording. Fixes go back to the writer; `npm run build && npm test` pass; the controller walks every step in Chrome (no console errors or warnings, no page horizontal scroll); commit `content: Generic CS — <module>`.

| Task | Module | Lessons (files in `content/generic-cs/<module>/`) |
|---|---|---|
| 2 | foundations | memory-and-pointers, recursion, divide-and-conquer |
| 3 | arrays-strings | arrays, dynamic-arrays, two-pointers, sliding-window, prefix-sums, string-matching |
| 4 | linked-lists | singly-linked-lists, doubly-linked-lists, reversing-a-list, fast-slow-pointers, lru-cache |
| 5 | stacks-queues | stacks, queues, deques, monotonic-stack |
| 6 | hashing | hash-tables, collision-handling, counting-with-hashes |
| 7 | trees | binary-trees, tree-traversals, binary-search-trees, balanced-trees, tries |
| 8 | heaps | binary-heaps, priority-queues, top-k |
| 9 | graphs | graph-representations, bfs, dfs, topological-sort, dijkstra, union-find, minimum-spanning-tree |
| 10 | sorting-searching | elementary-sorts, merge-sort, quick-sort, heap-sort, counting-sort, binary-search |
| 11 | greedy | greedy-choice, interval-scheduling, huffman-coding |
| 12 | backtracking | backtracking-basics, permutations-subsets, n-queens |
| 13 | dynamic-programming | memoization-tabulation, coin-change, knapsack, longest-common-subsequence, edit-distance |
| 14 | bit-manipulation | binary-representation, bitwise-operators, bitmask-tricks |
| 15 | hard-problems | p-vs-np, np-complete, approximation-algorithms |

(Lesson order inside a module follows each file's `order`.)

- [ ] Each task: lessons written → reviewed → `npm run build && npm test` PASS → Chrome walk → commit.

### Task 16: Final

- [ ] Whole-branch review (most capable model) of Task 1 code and a sampled content review across modules; one fix wave; Chrome spot-check; finishing menu.
