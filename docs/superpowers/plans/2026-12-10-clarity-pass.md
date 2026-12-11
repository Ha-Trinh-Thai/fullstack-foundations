# Clarity Pass Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rewrite the prose of all 301 lessons so a reader who does not know the topic can follow every step. Each step
opens with the problem, defines its terms, explains why before how, and works through an example with real values,
usually with a short code sample. To make room for that code, the code-block limit changes from "3 per lesson (1 in
Generic CS / System Design)" to "2 per step, 25 lines each, in every track".

**Out of scope:** new lessons, new steps, or splitting and merging steps. Renaming titles, slugs, `##` headings,
`StepMeta`, `summary`, `order`, `group` or `level`. Redrawing Flows or Scenes, or converting Generic CS (and the other
Scene/Diagram/Demo-stage lessons) to `<Flow>`: they stay as they are. Changes to components, the reader or the
in-text demo limit. Track order (the uncommitted `_track.yaml`/`README.md`/`CLAUDE.md` track-order change in the
working tree is left alone, and it is not part of any task).

**Tech stack:** MDX lessons, `src/content-index/lesson-limits.ts` + `content-lint.test.ts`, `scripts/check-flows.mjs`,
`remark-gfm` (tables work in lessons), Shiki-highlighted fences.

## Evaluation (input from the orchestrator)

Average prose words per step (excluding code and Flows) and code blocks per lesson:

| Track | Lessons | Words/step | Blocks/lesson | Lessons without code |
|---|---|---|---|---|
| generic-cs | 60 | 131 | 0.5 | 28 |
| system-design | 55 | 109 | 0.3 | 40 |
| testing | 25 | 96 | 1.2 | 10 |
| typescript | 30 | 101 | 2.6 | - |
| frameworks | 47 | 136 | 2.8 | - |
| frontend | 44 | 162 | 2.5 | - |
| backend | 40 | 179 | 3.0 (at the cap) | - |

The steps are terse and assume the reader already knows the topic. For example, `big-o` says "a loop inside a loop"
without showing one, and `utility-types` lists `Partial`/`Required`/`Readonly` with no worked example. The thinnest
lessons are `system-design/foundations/napkin-math`, `testing/automation-testing/bdd-gherkin`,
`typescript/types-in-practice/utility-types` and `generic-cs/foundations/big-o`. The order of the work follows the
need: generic-cs → system-design → testing → typescript → frameworks → frontend → backend.

## Decisions

- **Code limit: at most 2 fenced blocks per step (the intro counts as one segment), each at most 25 lines, in every
  track.** A worked step needs at most a "before/after" or "code + what it prints" pair. 25 lines fit beside the stage
  on a laptop without scrolling the step card, and they hold a complete small function plus its call. A per-step rule
  stops the code from piling up in one step, which a per-lesson cap of about 20 would allow. No existing fence is
  longer than 25 lines (checked with a multiline search over `content/`), so nothing breaks on length.
- **Drop the per-track split (`CODE_TRACKS`, `FENCE_LIMITS`).** Generic CS and System Design need code most (68 lessons
  have none). One rule is easier to remember and to test.
- **In-text `<Demo>` limit unchanged (2 per lesson, 20 lines per prop, 3 knobs).** Demos are iframes with a fixed
  height. The new fences carry the examples, and the request asks for code, not more live frames.
- **Steps 7-10 and learn 4-6 unchanged.** Step count, titles and `step:` numbers stay fixed, so links and learn
  pointers cannot break.
- **Stage elements are kept as they are.** The prose is changed to match the stage, never the other way round. A writer
  may change a stage element only to fix a factual error, must report it, and then re-runs `check-flows`.
- **`minutes` is updated** to the new reading time: about 200 prose words a minute, plus half a minute per code block,
  rounded. Lessons get longer, and a stale estimate would mislead.
- **Examples use the values on the stage first, then the shop.** The shop values are products Mug (id 1, 800 cents),
  Cap (id 2, 1200) and Tote (id 3, 2000), money in integer cents, orders `pending → paid → shipped → delivered`, and the
  Express + `pg` API. Prose that contradicts the picture is worse than terse prose.
- **Code languages per track** are listed in the style guide. Generic CS uses `ts`: plain functions with no libraries,
  so readers can run them.
- **Self-contained `ts`/`tsx` examples are compiled and, where the prose says what they print, run** in
  `node_modules/.cache/cp-<task>/`, never in `src/` or `content/`. Snippets that need a framework runtime (Angular, Vue
  SFC, Express with a live database) are checked only by the reviewer's reading.
- **Batches of 3 lessons per `lesson-writer`, in reading order.** A track's leftover lessons go in batches of 2. Each
  file belongs to exactly one task. Waves have at most 5 agents.
- **Two pilots first (Tasks 3 and 23).** `big-o` (a Scene track with no code today) and `napkin-math` (a Flow track,
  the thinnest lesson). Their reviewed rewrites become the templates for every later writer.
- **Writers fix plain factual errors they find and list them in their report.** Silent changes to facts are not
  allowed. A doubtful claim is reported, not changed.

## Open questions

1. **`CLAUDE.md` line 33 and `.claude/agents/lesson-writer.md` line 18** still state the old limit ("3 code blocks of
   15 lines"). Task 1 updates `CLAUDE.md` and Task 2 updates the agent file, **but only after the user confirms**: both
   are project configuration, and `CLAUDE.md` also holds the uncommitted track-order edit. If the user says no, skip
   those two files. The writer prompt below states the new limit explicitly, so the lessons are unaffected either way.

## Style guide (summary; the full text goes into `docs/authoring.md` in Task 2)

For every step:

1. **Open with the question.** Start with the problem the step solves, in plain words.
2. **Define every new term at first use**, in the same sentence or the next. A term from an earlier lesson gets a
   link or a half-sentence reminder.
3. **Why before how.** Say what goes wrong without the idea, then show the mechanics.
4. **A worked example with real values** (from the stage, else the shop), showing the intermediate values, not only
   the result.
5. **Code where it helps**, in the track's language, followed by a sentence that walks through it: what runs, what it
   prints or returns, and which line matters.
6. **Optional:** an "In plain words:" line, or a `<Callout kind="watch-out">` with the common mistake.

Write short sentences (about 20 words on average) in the active voice. Point at what the stage shows. Do not pad.
Keep the facts, the step count, titles, headings, links and stage elements. Reword a learn item only if needed.

## Tasks

Agents never run `npm run build`. Scratch work goes in `node_modules/.cache/cp-<task>/`.

### Task 1: New code-block limit (`implementer`, test-first; first, alone)

**Files:** `src/content-index/lesson-limits.ts`, `src/content-index/content-lint.test.ts`, `docs/authoring.md` (the
"Code blocks" limits paragraph and the checklist line only), `CLAUDE.md` line 33 (only if Open question 1 is
confirmed; touch nothing else in that file).

- [ ] **Failing tests first** (`content-lint.test.ts`, describe `lessonLimitProblems`). Replace the five per-track
  fence tests ("allows up to 3 fences…", "flags a 4th fence…", "allows only 1 fence in other tracks", and the
  Frameworks/Testing/TypeScript/Backend ones) with:
  - For each of `generic-cs/x/y.mdx`, `system-design/data/x.mdx`, `frontend/css/x.mdx`, `typescript/advanced-types/x.mdx`:
    two fences of 25 lines in one step → `[]`.
  - A lesson with 9 steps and 2 fences in each (18 fences) → `[]`.
  - 3 fences in one step → matches `/step 1 "Step" has 3 code blocks \(max 2\)/`.
  - A 26-line fence → matches `/26 lines \(max 25\)/`.
  - A `## Not a step` line inside a fence does not start a new step: 2 fences after it, in the same step, plus that
    fence = 3 → flagged as step 1.
  - The intro counts as a segment: 3 fences before the first `##` → matches `/intro has 3 code blocks/`.
  - Adjust "counts export and import lines inside a fence as code lines": the first fence becomes 24 `export` lines
    + `import` + `}` = 26 lines, matching `/26 lines/`. The `two` case keeps `/3 code blocks/`.
  - Keep the existing tests unchanged: comments/exports, Demo backticks, demos, knobs, Flow-on-every-step, demo
    lines.
- [ ] **Then make them pass** (`lesson-limits.ts`):
  - Replace `FENCE_LIMITS` and `CODE_TRACKS` with `export const MAX_FENCES_PER_STEP = 2;` and
    `export const MAX_FENCE_LINES = 25;`. Update the file's top doc comment. `CODE_TRACKS` is used nowhere else
    (checked by grep).
  - In `lessonLimitProblems`, after the demos are removed from `rest`: mask each fence with a placeholder (as
    `lessonBody` does), split on `/^## /m`, and count the placeholders per segment. Segment 0 is `intro`; segment i
    is `step i "<first line of the segment>"`. Messages:
    `${name}: step ${i} "${title}" has ${n} code blocks (max 2)` / `${name}: intro has ${n} code blocks (max 2)` and
    `${name}: a code block is ${lines} lines (max 25)`.
- [ ] **Corpus:** the test "every lesson keeps within its track limits" must stay green. If an existing lesson has 3
  fences in one step, merge two adjacent fences of the same language in that step (only if the result is ≤ 25 lines),
  and name the file in the report.
- [ ] **Docs:** in `docs/authoring.md`, replace lines 508-509 with: "Limits (a test checks them): **every track: at
  most 2 code blocks per step (the intro counts as a step), each at most 25 lines.** Code inside `<Demo>` props does
  not count." Change checklist line 549 to "Code blocks and demos stay within the limits above (2 code blocks per step
  of at most 25 lines; 2 in-text demos per lesson). A test checks this." In `CLAUDE.md` line 33 (if confirmed), replace
  "Frontend/Backend/Frameworks/Testing/TypeScript at most 3 code blocks of 15 lines and 2 in-text demos" with "every
  track at most 2 code blocks per step (25 lines each) and 2 in-text demos per lesson".
- [ ] **Test:** `npx vitest run src/content-index`; `npx tsc -b --noEmit`; `npm run lint`.

### Task 2: "Explaining clearly" section (orchestrator pastes it, or an `implementer`; depends on Task 1, same file)

**Files:** `docs/authoring.md` (insert the section below as a new `## Explaining clearly`, right before
`## MDX gotchas`; add the two gotcha bullets to `## MDX gotchas`; add the checklist line), and
`.claude/agents/lesson-writer.md` (only if Open question 1 is confirmed: line 18 becomes "at most 2 code blocks of 25
lines per step"; line 13 adds "and follow "Explaining clearly" in docs/authoring.md").

- [ ] Paste the section (between the `~~~` markers):

~~~markdown
## Explaining clearly

A reader should be able to follow every step without knowing the topic. Length is free; padding is not.

### Each step, in this order

1. **The question.** Open with the problem the step solves, in plain words, often as the question the reader would
   ask: "Why does a second loop make it so much slower?"
2. **New words.** Define every new term where it first appears, in the same sentence or the next: "*amortised* means
   averaged over many calls". Never lean on a term that a later step explains. A term from an earlier lesson gets a
   link or a half-sentence reminder.
3. **Why, then how.** Say what goes wrong without the idea before you show how it works.
4. **A worked example with real values.** Walk through one case with numbers, showing each intermediate value, not
   only the result. Use the values on the stage. When the stage has none, use the shop: Mug (id 1, 800 cents), Cap
   (id 2, 1200), Tote (id 3, 2000), carts, orders `pending → paid → shipped → delivered`, and the Express + `pg` API.
5. **Code, where it helps.** Give a short example in the track's language (table below). Follow it with one or two
   sentences that walk through it: what runs first, what it prints or returns, and which line is the point.
6. **Optional:** an "In plain words:" line that restates a hard idea simply, or a `<Callout kind="watch-out">` with
   the usual mistake and its fix.

| Track | Code languages |
|---|---|
| Generic CS | `ts`: plain functions over arrays, maps and numbers, no libraries |
| System Design | `ts`, `sql`, `json`, `yaml`, `http`, `bash`: whichever the step is about (a request, a schema, a config, a command) |
| Testing | `ts` (Vitest, Playwright), `js` (k6), `yaml` (CI), `gherkin` (renders as plain text) |
| TypeScript | `ts`, `tsx`, `json`, `bash` |
| Frontend | `html`, `css`, `js`, `ts`, `tsx` |
| Backend | the language the lesson already uses for Express and `pg` (`js` or `ts`), plus `sql`, `http`, `bash` |
| Frameworks | `tsx` (React), `vue`, `angular-ts`, `angular-html`, `ts` |

### Code

- At most 2 blocks per step, 25 lines each (a test checks). Aim for 5-15 lines, with lines of 72 characters or fewer:
  wider lines scroll sideways on a phone.
- One idea per block. Leave out imports and setup that teach nothing, and say in the prose what is assumed ("`pool`
  is a `pg` Pool").
- Make it runnable as written where you can. Generic CS and TypeScript samples type-check under `strict` and run with
  `node --experimental-strip-types`. Mark deliberate errors with `// error: <short reason>`.
- Show what it prints in a trailing comment (`// 9`) or in the sentence after the block.
- Use names from the shop or the stage (`prices`, `cart`, `orderId`), never `foo` or `bar`.
- The code agrees with the stage: the same values, the same names, the same order of events.
- Don't repeat a whole block in a later step. Show the changed lines and say what changed.

### Sentences

- Keep them short, about 20 words on average, with one idea each. Use the active voice: "the checker rejects it",
  not "it is rejected".
- Be concrete: "3 items need 9 checks, 6 items need 36" beats "it grows quadratically".
- Point at the stage: "the O(n²) pile now has 16 cubes", "the third hop, `INSERT`". The prose and the stage must agree.
- No padding: no "In this step we will…", no repeating the title or the previous step, no "simply", "just" or
  "obviously".
- Write in the second person and the present tense.

### What stays

Keep the facts, the number and order of steps, the titles, `##` headings, `StepMeta`, slugs, links, and the stage
elements (`Flow`, `Scene`, `Diagram`, stage `Demo`). Keep the learn list too: reword an item only when its step's
wording changed, and never change a `step:` number. Set `minutes` to the new reading time: about 200 words a minute,
plus half a minute per code block.

### Before and after

Before: "A loop inside a loop is O(n²): double the input and the work goes up four times."

After:

> What happens when one loop runs inside another? Say a gift card is worth 2000 cents, and you want every pair of
> products that uses it up exactly. The outer loop picks one product. For each pick, the inner loop walks the whole
> list again.
>
> ```ts
> const prices = [800, 1200, 2000]; // Mug, Cap, Tote
> let checks = 0;
> for (const a of prices) {
>   for (const b of prices) {
>     checks++;
>     if (a !== b && a + b === 2000) console.log(a, b);
>   }
> }
> console.log(checks);
> ```
>
> It prints `800 1200` and `1200 800` (the same pair, found from both sides), then `9`: 3 products give 3 × 3 = 9
> checks. 6 products give 36, and 1,000 products give a million. Doubling n multiplies the work by four, and that is
> what O(n²), *quadratic* time, means. In the stage, the O(n²) pile towers over the others.
>
> In plain words: if every item has to meet every other item, the work grows with the square of the count.
~~~

- [ ] Add to `## MDX gotchas` (both are checked on **raw** file lines, fences included):
  - "Inside a code fence, never start a line with `## `: the step-count test counts it as a step. Write `# ` or put
    text before it."
  - "Inside a code fence, never put a `//` comment line directly above a line that starts with `export ` at column 0.
    The comment test flags it. Put a blank line between them, or move the comment to the end of a line."
- [ ] Add a checklist line: "Each step follows "Explaining clearly": question, terms defined, why before how, a worked
  example, code walked through."
- [ ] **Test:** `npx vitest run src/content-index` (no content change, still green).

### Writer prompt (for every lesson task, Tasks 3-105)

> Rewrite the prose of these lessons for clarity: `<files>`. Read `CLAUDE.md` and `docs/authoring.md` first, above all
> "Explaining clearly", "Code blocks" and "MDX gotchas". Then read the template:
> `content/generic-cs/foundations/big-o.mdx` for Scene/Diagram/Demo-stage lessons, or
> `content/system-design/foundations/napkin-math.mdx` for Flow lessons. Skip the template in the pilots (Tasks 3 and 23).
> Before each lesson, skim the `##` headings of the lesson before it in the module, so you know what the reader
> already knows. **New limit: at most 2 code blocks per step, each at most 25 lines, in every track** (this overrides
> any older "3 per lesson" rule you have seen). Keep the facts, step count and order, titles, `##` headings,
> `StepMeta`, frontmatter (except `minutes` and the learn wording), links, and every stage element (`Flow`, `Scene`,
> `Diagram`, stage `Demo`) and export helper. Make the prose match what the stage shows. Fix plain factual errors
> and list them in your report; report doubtful claims without changing them. Edit only your files. Never run
> `npm run build`, never commit.
> Verify, all in `node_modules/.cache/cp-<task>/`:
> 1. `npx vitest run src/content-index`
> 2. `node scripts/check-flows.mjs <files>` (no ERROR)
> 3. Copy each self-contained `ts`/`tsx` fence to its own file with `export {};` appended, and run
>    `npx tsc --noEmit --strict --target es2022 --module esnext --moduleResolution bundler --lib es2022,dom --jsx react-jsx --skipLibCheck <scratch files>`
>    (lines marked `// error:` are the only errors allowed). For each sample whose output the prose states, run
>    `node --experimental-strip-types <file>` and compare.
> 4. `git diff -U0 -- <files> | grep -E '^[-+](## |title:|order:|group:|level:|status:|summary:|    step:|<StepMeta)'`
>    prints nothing.
> 5. In each file, the count of `<Flow`, `<Scene`, `<Diagram` and `<Demo stage` equals the count in `git show HEAD:<file>`.
>
> Report in under 200 words: files, code blocks added per lesson, facts fixed or doubted, verification results.

### Lesson tasks (`lesson-writer`, all depend on Task 2; independent of each other, no shared files)

Paths are `content/<track>/<module>/<slug>.mdx`. Tick a box when its verification passes.

#### Track 1: Generic CS (Tasks 3-22, 60 lessons; template `big-o` after the pilot)

- [ ] **Task 3 (pilot):** `foundations/big-o`, `foundations/memory-and-pointers`, `foundations/recursion`
- [ ] **Task 4:** `foundations/divide-and-conquer`, `arrays-strings/arrays`, `arrays-strings/dynamic-arrays`
- [ ] **Task 5:** `arrays-strings/two-pointers`, `arrays-strings/sliding-window`, `arrays-strings/prefix-sums`
- [ ] **Task 6:** `arrays-strings/string-matching`, `linked-lists/singly-linked-lists`, `linked-lists/doubly-linked-lists`
- [ ] **Task 7:** `linked-lists/fast-slow-pointers`, `linked-lists/reversing-a-list`, `linked-lists/lru-cache`
- [ ] **Task 8:** `stacks-queues/stacks`, `stacks-queues/queues`, `stacks-queues/deques`
- [ ] **Task 9:** `stacks-queues/monotonic-stack`, `hashing/hash-tables`, `hashing/collision-handling`
- [ ] **Task 10:** `hashing/counting-with-hashes`, `trees/binary-trees`, `trees/tree-traversals`
- [ ] **Task 11:** `trees/binary-search-trees`, `trees/balanced-trees`, `trees/tries`
- [ ] **Task 12:** `heaps/binary-heaps`, `heaps/priority-queues`, `heaps/top-k`
- [ ] **Task 13:** `graphs/graph-representations`, `graphs/bfs`, `graphs/dfs`
- [ ] **Task 14:** `graphs/topological-sort`, `graphs/dijkstra`, `graphs/union-find`
- [ ] **Task 15:** `graphs/minimum-spanning-tree`, `sorting-searching/binary-search`, `sorting-searching/elementary-sorts`
- [ ] **Task 16:** `sorting-searching/merge-sort`, `sorting-searching/quick-sort`, `sorting-searching/heap-sort`
- [ ] **Task 17:** `sorting-searching/counting-sort`, `greedy/greedy-choice`, `greedy/interval-scheduling`
- [ ] **Task 18:** `greedy/huffman-coding`, `backtracking/backtracking-basics`, `backtracking/permutations-subsets`
- [ ] **Task 19:** `backtracking/n-queens`, `dynamic-programming/memoization-tabulation`, `dynamic-programming/knapsack`
- [ ] **Task 20:** `dynamic-programming/longest-common-subsequence`, `dynamic-programming/edit-distance`, `dynamic-programming/coin-change`
- [ ] **Task 21:** `bit-manipulation/binary-representation`, `bit-manipulation/bitwise-operators`, `bit-manipulation/bitmask-tricks`
- [ ] **Task 22:** `hard-problems/p-vs-np`, `hard-problems/np-complete`, `hard-problems/approximation-algorithms`

#### Track 2: System Design (Tasks 23-41, 55 lessons; template `napkin-math` after the pilot)

- [ ] **Task 23 (pilot):** `foundations/request-lifecycle`, `foundations/latency-throughput`, `foundations/napkin-math`
- [ ] **Task 24:** `scaling/vertical-horizontal`, `scaling/load-balancing`, `scaling/stateless`
- [ ] **Task 25:** `scaling/caching`, `scaling/cdn`, `data/sql-nosql`
- [ ] **Task 26:** `data/indexes`, `data/storage-engines`, `data/replication`
- [ ] **Task 27:** `data/sharding`, `data/consistent-hashing`, `data/unique-ids`
- [ ] **Task 28:** `data/cap`, `data/consensus`, `data/transactions`
- [ ] **Task 29:** `data/files`, `communication/apis`, `communication/queues`
- [ ] **Task 30:** `communication/pubsub`, `communication/realtime`, `reliability/redundancy`
- [ ] **Task 31:** `reliability/rate-limiting`, `reliability/timeouts-retries`, `reliability/observability`
- [ ] **Task 32:** `architecture/microservices`, `architecture/service-discovery`, `architecture/sagas`
- [ ] **Task 33:** `architecture/batch-stream`, `security/authentication`, `security/authorization`
- [ ] **Task 34:** `security/encryption`, `shipping/testing`, `shipping/cicd`
- [ ] **Task 35:** `whole-systems/hld-lld`, `whole-systems/design-url-shortener`, `whole-systems/design-news-feed`
- [ ] **Task 36:** `whole-systems/design-chat`, `whole-systems/design-notification-system`, `whole-systems/design-ecommerce`
- [ ] **Task 37:** `whole-systems/design-file-upload`, `whole-systems/design-analytics-dashboard`, `whole-systems/design-logging-platform`
- [ ] **Task 38:** `whole-systems/db-transactions-in-practice`, `whole-systems/redis-cache-and-locks`, `whole-systems/idempotency-end-to-end`
- [ ] **Task 39:** `whole-systems/queue-order-processing`, `whole-systems/rabbitmq-background-jobs`, `whole-systems/sqs-async-processing`
- [ ] **Task 40:** `whole-systems/kafka-event-streaming`, `whole-systems/outbox-in-practice`
- [ ] **Task 41:** `whole-systems/saga-in-practice`, `whole-systems/circuit-breaker-in-practice`

#### Track 3: Testing (Tasks 42-50, 25 lessons; template `napkin-math`)

- [ ] **Task 42:** `manual-testing/why-test`, `manual-testing/testing-lifecycle`, `manual-testing/test-levels-types`
- [ ] **Task 43:** `manual-testing/equivalence-boundaries`, `manual-testing/decision-tables-state`, `manual-testing/combinations-experience`
- [ ] **Task 44:** `manual-testing/test-cases-plans`, `manual-testing/exploratory-testing`, `manual-testing/bug-reports`
- [ ] **Task 45:** `manual-testing/risk-regression`, `manual-testing/usability-accessibility`, `manual-testing/uat-signoff`
- [ ] **Task 46:** `automation-testing/what-to-automate`, `automation-testing/unit-tests`, `automation-testing/test-doubles`
- [ ] **Task 47:** `automation-testing/api-testing`, `automation-testing/contract-testing`, `automation-testing/e2e-playwright`
- [ ] **Task 48:** `automation-testing/locators-flakiness`, `automation-testing/page-objects-data`, `automation-testing/visual-a11y-testing`
- [ ] **Task 49:** `automation-testing/load-testing-k6`, `automation-testing/bdd-gherkin`
- [ ] **Task 50:** `automation-testing/coverage-mutation`, `automation-testing/tests-in-ci`

#### Track 4: TypeScript (Tasks 51-60, 30 lessons; template `napkin-math`; shop types and facts sheet from `2026-12-04-typescript-track.md` apply)

- [ ] **Task 51:** `ts-foundations/how-ts-checks`, `ts-foundations/inference-widening`, `ts-foundations/tsconfig-strictness`
- [ ] **Task 52:** `ts-foundations/object-types`, `ts-foundations/unions-intersections`, `ts-foundations/narrowing-control-flow`
- [ ] **Task 53:** `ts-foundations/typing-functions`, `types-in-practice/generics`, `types-in-practice/utility-types`
- [ ] **Task 54:** `types-in-practice/classes-structural`, `types-in-practice/modules-declarations`, `types-in-practice/errors-async`
- [ ] **Task 55:** `types-in-practice/runtime-validation`, `advanced-types/keyof-typeof-indexed`, `advanced-types/conditional-types`
- [ ] **Task 56:** `advanced-types/mapped-types`, `advanced-types/template-literal-types`, `advanced-types/variance-assignability`
- [ ] **Task 57:** `advanced-types/branded-types`, `advanced-types/exhaustiveness-satisfies`, `advanced-types/recursive-types`
- [ ] **Task 58:** `advanced-types/type-level-patterns`, `tooling-scale/compiler-pipeline`, `tooling-scale/build-performance`
- [ ] **Task 59:** `tooling-scale/type-testing`, `tooling-scale/migrating-js-to-ts`, `tooling-scale/typing-react-shop`
- [ ] **Task 60:** `tooling-scale/typing-express-api`, `tooling-scale/declaration-emit`, `tooling-scale/typescript-today`

#### Track 5: Frameworks & Libraries (Tasks 61-76, 47 lessons; template `napkin-math`)

- [ ] **Task 61:** `react/component-model`, `react/state-props`, `react/rendering`
- [ ] **Task 62:** `react/composition`, `react/effects`, `react/hooks-rules`
- [ ] **Task 63:** `react/refs-dom`, `react/memoization`, `react/state-management`
- [ ] **Task 64:** `react/forms`, `react/data-fetching`, `react/suspense-errors`
- [ ] **Task 65:** `react/transitions`, `react/server-components`, `react/testing-components`
- [ ] **Task 66:** `vue/vue-templates`, `vue/vue-reactivity`, `vue/vue-components`
- [ ] **Task 67:** `vue/vue-slots`, `vue/vue-watchers-lifecycle`, `vue/vue-composables`
- [ ] **Task 68:** `vue/vue-template-refs`, `vue/vue-provide-inject`, `vue/vue-forms`
- [ ] **Task 69:** `vue/vue-pinia`, `vue/vue-data-fetching`, `vue/vue-async-suspense`
- [ ] **Task 70:** `vue/vue-transitions`, `vue/vue-ssr-nuxt`, `vue/vue-testing`
- [ ] **Task 71:** `angular/ng-components-templates`, `angular/ng-signals`, `angular/ng-control-flow`
- [ ] **Task 72:** `angular/ng-inputs-outputs`, `angular/ng-content-projection`, `angular/ng-lifecycle-effects`
- [ ] **Task 73:** `angular/ng-dependency-injection`, `angular/ng-directives`, `angular/ng-pipes`
- [ ] **Task 74:** `angular/ng-forms`, `angular/ng-http-resources`, `angular/ng-rxjs-interop`
- [ ] **Task 75:** `angular/ng-routing`, `angular/ng-guards-resolvers`, `angular/ng-change-detection`
- [ ] **Task 76:** `angular/ng-defer-ssr`, `angular/ng-testing`

#### Track 6: Frontend (Tasks 77-91, 44 lessons; template `big-o`, or `napkin-math` for `design-patterns`)

- [ ] **Task 77:** `how-the-web-works/url-to-pixels`, `how-the-web-works/html-document`, `how-the-web-works/the-dom`
- [ ] **Task 78:** `css/box-model`, `css/cascade-specificity`, `css/flexbox`
- [ ] **Task 79:** `css/grid`, `css/responsive-design`, `javascript-runtime/event-loop`
- [ ] **Task 80:** `javascript-runtime/closures-scope`, `javascript-runtime/promises-async`, `javascript-runtime/this-prototypes`
- [ ] **Task 81:** `browser-apis/events`, `browser-apis/fetch-cors`, `browser-apis/web-storage`
- [ ] **Task 82:** `rendering-performance/critical-rendering-path`, `rendering-performance/reflow-repaint`, `rendering-performance/core-web-vitals`
- [ ] **Task 83:** `rendering-performance/lazy-loading`, `accessibility/semantic-html`, `accessibility/keyboard-focus`
- [ ] **Task 84:** `accessibility/aria-basics`, `tooling/modules-bundlers`, `tooling/typescript-basics`
- [ ] **Task 85:** `tooling/frontend-builds`, `design-patterns/dp-module-singleton`, `design-patterns/dp-observer-pubsub`
- [ ] **Task 86:** `design-patterns/dp-factory-strategy`, `design-patterns/dp-proxy-decorator`, `design-patterns/dp-command-mediator`
- [ ] **Task 87:** `design-patterns/dp-container-presentational`, `design-patterns/dp-hoc-render-props-hooks`, `design-patterns/dp-provider-di`
- [ ] **Task 88:** `design-patterns/dp-headless`, `design-patterns/dp-csr-ssr`, `design-patterns/dp-static-isr`
- [ ] **Task 89:** `design-patterns/dp-streaming-islands`, `design-patterns/dp-mvc-mvvm`, `design-patterns/dp-flux`
- [ ] **Task 90:** `design-patterns/dp-micro-frontends`, `design-patterns/dp-design-systems`, `design-patterns/dp-virtualization`
- [ ] **Task 91:** `design-patterns/dp-optimistic-offline`, `design-patterns/dp-loading-patterns`

#### Track 7: Backend (Tasks 92-105, 40 lessons; template `big-o`, or `napkin-math` for `design-patterns`)

- [ ] **Task 92:** `http/request-response`, `http/methods-status-codes`, `http/headers-cookies`
- [ ] **Task 93:** `http/https-tls`, `apis/rest-design`, `apis/validation-errors`
- [ ] **Task 94:** `apis/pagination`, `apis/api-versioning`, `databases/sql-basics`
- [ ] **Task 95:** `databases/joins`, `databases/indexes`, `databases/transactions`
- [ ] **Task 96:** `databases/migrations`, `auth/password-hashing`, `auth/sessions-tokens`
- [ ] **Task 97:** `auth/oauth-basics`, `server-runtime/processes-threads`, `server-runtime/concurrency-models`
- [ ] **Task 98:** `server-runtime/node-event-loop`, `caching-jobs/app-caching`, `caching-jobs/background-jobs`
- [ ] **Task 99:** `caching-jobs/idempotency`, `testing-observability/unit-integration-tests`, `testing-observability/logging`
- [ ] **Task 100:** `testing-observability/metrics-tracing`, `design-patterns/dp-singleton-factory`, `design-patterns/dp-strategy-template`
- [ ] **Task 101:** `design-patterns/dp-adapter-facade`, `design-patterns/dp-decorator-proxy`, `design-patterns/dp-observer-events`
- [ ] **Task 102:** `design-patterns/dp-chain-middleware`, `design-patterns/dp-command-builder`, `design-patterns/dp-layered`
- [ ] **Task 103:** `design-patterns/dp-repository-uow`, `design-patterns/dp-dependency-injection`, `design-patterns/dp-hexagonal`
- [ ] **Task 104:** `design-patterns/dp-cqrs`, `design-patterns/dp-retry-circuit-breaker`
- [ ] **Task 105:** `design-patterns/dp-outbox`, `design-patterns/dp-saga`

Count: 20 + 19 + 9 + 10 + 16 + 15 + 14 = 103 lesson tasks covering 60 + 55 + 25 + 30 + 47 + 44 + 40 = 301 lessons.
Total: **105 tasks** (1 code, 1 docs, 103 lessons).

### Order, waves and gates

1. Task 1, then Task 2 (serial).
2. **Wave 0: Tasks 3 and 23 (the pilots).** Then the **pilot gate**: a `reviewer` (opus) reads both rewrites in full
   against "Explaining clearly", compiles and runs every code block, and checks that the prose matches the stages. The
   orchestrator fixes the pilots and, if the review shows a gap, tightens the style guide in `docs/authoring.md`. Only
   then do the pilots serve as templates.
3. **Per track, waves of up to 5 tasks in task order.** Generic CS: 4, 5, 6, 7, 8 / 9-13 / 14-18 / 19-22. System
   Design: 24-28 / 29-33 / 34-38 / 39-41. Testing: 42-46 / 47-50. TypeScript: 51-55 / 56-60. Frameworks: 61-65 / 66-70
   / 71-75 / 76. Frontend: 77-81 / 82-86 / 87-91. Backend: 92-96 / 97-101 / 102-105. The orchestrator may top up a
   short last wave with the next track's first tasks, once that track's gate is done.
4. **Track gate after each track** (7 gates, numbered G1-G7 in track order):
   - A `tester` (haiku) runs the Verification commands below, with `--outDir node_modules/.cache/cp-gate-<n>`, and
     reports failures briefly.
   - A `reviewer` (opus) reviews 5 lessons, focusing on the accuracy of the new code and explanations. It compiles and
     runs each self-contained block, checks claims against the old text (`git diff`), checks that prose matches the
     stage, and looks for padding and undefined terms. The samples:
     - G1 Generic CS: `recursion`, `hash-tables`, `dijkstra`, `knapsack`, `bitmask-tricks`
     - G2 System Design: `consistent-hashing`, `cap`, `rate-limiting`, `design-url-shortener`, `kafka-event-streaming`
     - G3 Testing: `bdd-gherkin`, `equivalence-boundaries`, `test-doubles`, `contract-testing`, `load-testing-k6`
     - G4 TypeScript: `utility-types`, `conditional-types`, `variance-assignability`, `recursive-types`, `typing-express-api`
     - G5 Frameworks: `effects`, `memoization`, `vue-reactivity`, `ng-signals`, `ng-change-detection`
     - G6 Frontend: `event-loop`, `cascade-specificity`, `fetch-cors`, `critical-rendering-path`, `dp-flux`
     - G7 Backend: `indexes`, `transactions`, `sessions-tokens`, `node-event-loop`, `dp-outbox`
   - Findings are fixed before the next track starts: by the orchestrator for small fixes, or by a fix-up
     `lesson-writer` on the affected files. A pattern found in the sample (for example, a misuse of a term) goes into
     the writer prompt for every later track.

### Resuming after an interruption

The orchestrator ticks a task's box in this plan once its verification passes (this plan file is the only file it
edits for tracking). On resume: `git status --short content/` lists the touched lessons. A task whose files are all
modified, and which passes its verification, is ticked. A partly done task is rerun on its untouched files only. A
gate is done when its box is ticked here:

- [ ] Pilot gate  - [ ] G1  - [ ] G2  - [ ] G3  - [ ] G4  - [ ] G5  - [ ] G6  - [ ] G7  - [ ] Final verification

## Verification

After each track gate and at the end (the `tester`):

```bash
npm test
npx tsc -b --noEmit
npm run lint
npm run check:flows
npx vite build --outDir node_modules/.cache/cp-final --emptyOutDir   # agents never run npm run build
```

Plus, at the end:
- `git diff --stat -- content/ | tail -1` shows 301 files changed (no `_track.yaml` among the lesson edits).
- `git diff -U0 -- content/ | grep -E '^[-+](## |title:|order:|group:|level:|summary:|    step:)'` prints nothing.
- The count of `<Flow`/`<Scene`/`<Diagram`/`<Demo stage` per file is unchanged against `HEAD` (a one-line loop over
  `git ls-files content/**/*.mdx`). Any difference must be a stage fix that a writer reported.

The orchestrator then checks by hand in `npm run dev`. Open `big-o`, `napkin-math`, `bdd-gherkin`, `utility-types`,
`ng-signals`, `flexbox` and `dp-outbox`. Check that code blocks highlight in light and dark themes, that a step with 2
blocks reads well beside the stage at 1280px and 390px wide (blocks scroll sideways, not the page), that the stage
still matches the text, and that the Flows still play.

## Risks

- **Accuracy at scale.** Hundreds of new code blocks and explanations are written by sonnet, and the reviewer samples
  only 35 of 301 lessons. The mitigations are writer-side compiling and running (verify step 3), the pilot gate, and
  feeding each gate's findings forward. Blocks that cannot run alone (Angular, Vue SFC, Express with `pg`, k6) are
  checked only by reading. The G5 and G7 reviewers should spend most of their time on those.
- **Prose that drifts from the stage.** A worked example with values that differ from the Scene or Flow confuses more
  than terse text. Writers take values from the stage first, and reviewers check it.
- **Padding.** "Length doesn't matter" invites filler. The style guide bans it, and reviewers flag it.
- **Raw-line content tests catch code inside fences.** The step-count test counts `^## ` anywhere in the file, and the
  comment test flags a `//` line directly above `export ` anywhere. Both now apply inside the new code. Task 2
  documents this, and verify step 1 catches it.
- **Task 1 on the existing corpus.** A lesson with 3 fences in one step would fail the new rule. Task 1 merges such
  fences in place and reports them.
- **Voice drift across about 100 agents.** The two reviewed templates and one shared prompt limit it. Generic CS gains
  `ts` in 28 lessons that had no code, which was a deliberate language-agnostic choice before; that decision now
  changes.
- **Uncommitted track-order edits** in `CLAUDE.md`, `README.md` and three `_track.yaml` files share the working tree.
  Task 1 touches only `CLAUDE.md` line 33 (if confirmed). When committing, stage by path so the two changes stay
  separate.
- **Cost and time.** 103 writer runs plus 8 opus reviews. Checkboxes and the resume rule let the work stop at any
  wave boundary.

## Pilot lessons learned (from the opus review of Tasks 3 and 23) — every writer applies these

- Templates: `content/generic-cs/foundations/big-o.mdx` (Scene/Diagram lessons) and `content/system-design/foundations/napkin-math.mdx` (Flow lessons). Big-O and recursion show the right density: code, then 1-2 sentences naming the line that matters.
- Vary the opening; a question is a tool, not a ritual. Skip it on recap steps ("What should you take away?" sounds forced).
- Code must earn its place: prefer one small function per lesson that later steps reuse and extend (like `estimate`, `pageLoad`). Cut one-liners that only restate arithmetic (`console.log(latencyMs)`).
- If a snippet uses a variable from an earlier step, say so. Never claim output the code does not print; for multi-line output show the real lines. Use toFixed/Math.round for floats.
- Run every runnable ts snippet: `npx tsc --strict --outDir node_modules/.cache/cp-<task>/out <file>.ts` then `node` on the compiled .js (Node refuses to strip types under node_modules). Do not use /tmp.
- "Try it yourself" commands must actually work (no reserved domains like shop.example with claimed output).
- Start the worked example from the stage's own numbers, then generalise; don't invent a different n.
- Every new figure or claim you add (not in the original) must be checked against definitions earlier in the lesson — all pilot errors were in new wording, not original facts.
- Cut meta sentences ("one idea per step", "every word is defined"). Keep "In plain words:" lines — they work.
- Address the reader as "you", not "we".
- Inter-lesson links exist and are good: `[Title](#/track/slug)`. Keep existing ones; add one where a term is taught elsewhere.

## Gate G1 lessons learned (Generic CS review) — every writer applies these too

- An output comment must be the literal console output: every printed line (multi-line output as multiple comment lines), arrays with brackets as `console.log` prints them, nothing extra ("then: 6"). A `// f(x) -> result` note is fine only for a value that is not printed.
- When turning "we" into "you", rewrite the whole sentence; before reporting, grep your files' prose for leftover we/our/us.
- "Next step" / "step N" / "two steps ago" references must match the real step order; check each one.
- A block that calls helpers the lesson never shows must say so in one line ("`insert` is the function from step 4").
- Size claims must compare growth, not one tiny example (say n·W vs 2ⁿ, not "21 cells instead of 8 subsets").
- When code must reproduce a stage (tree, tour, order), make tie-breaking match the stage instead of explaining a mismatch.

## Gate G2 lessons learned (System Design review) — every writer applies these too

- Round in the prose, not in the code: print the exact value (`toFixed(1)`), and say "about N" in the sentence. No "why it prints 436 not 435" asides.
- Every number from the stage that the text uses must be derivable from earlier values; if it is an assumption, say so.
- Security snippets must model the advice taught elsewhere (constant-time compares, required protocol parameters, current hashing).
- A cleanup/delete in code must not contradict a guarantee stated in the same step.
- Don't repeat an adjacent Callout in an "In plain words" line — keep one.
- Code lines ≤72 characters (wrap long SQL/HTTP; say "wrapped for width" for protocol lines).
- Avoid "simply", "just", "obviously".
- Library semantics must be exact (e.g. Kafka commits the next offset; `acks: 1` needs idempotence off).
- Use "you" also inside Flow note/label strings (keep their length similar so layout holds).

## Gate G3 lessons learned (Testing review) — every writer applies these too

- Check every shop figure against rules already stated in the course: SAVE10 needs a $20+ subtotal; standard shipping $5; express $9 ($4 members); prices in cents in code (if you use dollars to keep sums short, say so in one line).
- Order status values are lowercase (`pending`, `paid`, `shipped`) unless the lesson's existing code says otherwise.
- Prose that explains a number must be physically consistent ("at the same moment" vs "in the same minute").
- Grep your Flow notes too for we/our/us before reporting.
- Before reporting, run `git diff --stat <your files>` and confirm every file you claim to have rewritten shows as changed.
- Shop catalogue: keep the products and prices each lesson already uses; never rename or reprice an existing product (Frameworks, Frontend and Backend also use a Pen). Testing/TypeScript use Mug 800, Cap 1200, Tote 2000 cents. Before introducing a product or price, grep your track for it and match the existing one.

## Gate G4 lessons learned (TypeScript review) — every writer applies these too

- Don't "correct" an existing claim unless you verified the new version (tool run or official doc). Writers turned correct claims into wrong ones; when unsure, keep the original and flag it in your report.
- Every Flow label/note must say the same thing as the prose beside it; when you change one, change the other.
- One comment style for compiler/runtime errors: `// error TS2345: <message>`; for values: `// type: X` or the literal printed output.

## Gate G5 lessons learned (Frameworks review) — every writer applies these too

- A writer reversed a correct claim (ngOnChanges does fire for signal inputs). Keep every existing claim unless an official doc says otherwise; cite it in your report.
- When you reuse a helper from another lesson (e.g. `createStockConnection` from Effects), use its exact name and shape; grep for it.
- Counts in prose must match the stage (number of cards, components visited).
- Version facts are checked against official release notes at the gate (Angular 22 made OnPush the default and Signal Forms/resource stable; React 19.3 transitions).
- MDX trap: a `{` outside backticks in prose is parsed as a JS expression and blanks the whole lesson. Quote compiler/runtime messages in prose as code spans (`Property 'x' does not exist on type '{ a: 1 }'`), never in plain quotes.

## Gate G6 lessons learned (Frontend review) — every writer applies these too

- A new code block that reuses a binding from an earlier step can behave differently in its new context (strict mode, scope, state). Redefine what the block depends on, and run it.
- Placeholder names are not values: `color: rust` is invalid CSS. Use real values.
- Writers carry old errors forward. Check unchanged claims in the steps you rewrite too, not only your own additions.
- Version facts verified at G6: Vite 8 (Mar 2026) bundles with Rolldown and strips types with Oxc; `content-visibility` Baseline Sep 2025, `contain-intrinsic-size` 2023.
