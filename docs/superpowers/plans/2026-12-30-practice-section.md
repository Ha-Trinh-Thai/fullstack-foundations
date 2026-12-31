# Practice Section Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Practice section beside Foundations where learners fix outages in a story, starting with "Sale Day" (six scenarios).

**Architecture:** Practice lives in `src/practice/`: typed story data, its own progress store, three pages and a player that reuses `<Flow>`. The shared `Layout` picks the sidebar and breadcrumb by section; everything that imports story data is behind `React.lazy`. The flow layout rules move out of `check-flows.mjs` into a module that the practice tests also use.

**Tech Stack:** React 18, TypeScript 5.6, react-router-dom 7 (hash router), CSS modules, vitest + Testing Library. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-30-practice-section-design.md`

## Global Constraints

- 2D only, using `<Flow>`; `Flow.tsx` is not changed.
- Existing URLs do not change. No track may have the id `practice`.
- Storage key: `foundations:practice`. Never write to `foundations:progress`.
- CSS modules and design tokens, no raw hex; accessible names on every control; meaning never by colour alone.
- Original writing only. Figures are invented for the story, and the story intro says so.
- Work on branch `feat/practice-section`. **Do not commit or push unless the user asks**; each task ends with its checks passing.
- Parallel agents must not run `npm run build`; use `npx vite build --outDir <scratch dir> --emptyOutDir`.

## Review Focus

1. `Next scenario` reuses the same route component: the next scenario must open with no choice, no verdict and no revealed answer. (Task 4)
2. Damaged or unavailable `localStorage`: Practice still works, and good entries survive bad ones. (Task 2)
3. Changing the choice after `Try it`: the verdict must not change or disagree with the drawing, so the options lock until `Try another fix`. (Task 4)
4. Opening a mistyped or old scenario link: `NotFound`, with navigation still usable. (Task 3)
5. Solving a scenario while the sidebar is visible: its mark and count update at once, without a reload. (Task 4)

## Files

| File | Responsibility |
|---|---|
| `scripts/flow-layout.mjs`, `scripts/flow-layout.d.mts` | Flow geometry rules and their types |
| `src/practice/types.ts` | `FlowSpec`, `Option`, `Scenario`, `Story` |
| `src/practice/lookup.ts` | Find stories and scenarios, build keys |
| `src/practice/practice-progress.ts` | Saved practice state |
| `src/practice/stories/index.ts`, `sale-day.ts` | Story registry and the first story |
| `src/practice/PracticeHome.tsx`, `StoryPage.tsx`, `ScenarioPage.tsx`, `ScenarioPlayer.tsx` | Pages and player |
| `src/practice/PracticeSidebar.tsx`, `PracticeCrumbs.tsx` | Practice parts of the shell |
| `src/practice/practice.module.css` | Styles for the above |
| `src/practice/lazy.tsx` | `React.lazy` wrappers, each inside `<Suspense>` |
| `src/app/section.ts` | Which section a path is in |
| `src/app/{router,Layout,Topbar,HomePage}.tsx`, `Layout.module.css` | Wiring and navigation |
| `src/test/fixtureStories.ts` | One story with two scenarios, for tests |

---

### Task 1: Shared flow layout rules

**Files:** Create `scripts/flow-layout.mjs`, `scripts/flow-layout.d.mts`; modify `scripts/check-flows.mjs`; test `src/diagram/flow/flow-layout.test.ts`.

**Produces:**
```ts
export interface FlowLayoutInput { w?: number; h?: number; nodes: FlowNode[]; edges?: FlowEdge[]; zones?: FlowZone[]; hops: FlowHop[] }
export function checkFlowLayout(flow: FlowLayoutInput): string[]; // messages exactly as the script words them today
export function isWarning(message: string): boolean;
```

- [ ] **Step 1:** Save the current output: `npm run check:flows > <scratch>/flows-before.txt`.
- [ ] **Step 2:** Write the failing test. Two default-size nodes `a` (0,0) and `b` (10,0) with a hop a→b return `[]`. Then one case per rule:
```ts
expect(checkFlowLayout(withNode({ id: 'b', x: 22, y: 0 }))).toContain('node b outside canvas');
expect(checkFlowLayout(withNode({ id: 'b', x: 2, y: 0 }))).toContain('overlap b a');
expect(checkFlowLayout(hopTo('ghost'))).toContain('hop 1: unknown id ghost');
expect(checkFlowLayout(nodeBetween('c'))).toContain('a->b crosses c');
expect(isWarning('a->b gap 2.00')).toBe(true);
expect(isWarning('a->b gap 1.20')).toBe(false);
```
- [ ] **Step 3:** Run `npx vitest run src/diagram/flow/flow-layout.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 4:** Move `segBox`, `exit`, `isWarning` and the rules between parsing and printing into `flow-layout.mjs`, unchanged. The script keeps file walking, `grab` and printing.
- [ ] **Step 5:** The test passes, and `npm run check:flows` output is identical to `flows-before.txt` (`diff` prints nothing).

### Task 2: Types, lookup and saved progress

**Files:** Create `src/practice/types.ts`, `lookup.ts`, `practice-progress.ts`, `stories/index.ts` (exports `stories: Story[] = []` for now), `src/test/fixtureStories.ts`; test `src/practice/practice-progress.test.ts`, `src/practice/lookup.test.ts`.

**Produces:** the types exactly as in the spec's Content model, plus:
```ts
// lookup.ts
export const scenarioKey: (storyId: string, scenarioId: string) => string; // "sale-day/slow-orders"
export function findStory(stories: Story[], id?: string): Story | undefined;
export function findScenario(story: Story, id?: string): Scenario | undefined;
export function nextScenario(story: Story, id: string): Scenario | undefined;
export function solvedCount(story: Story, progress: PracticeProgress): number;
// practice-progress.ts
export const PRACTICE_KEY = 'foundations:practice';
export interface ScenarioProgress { solved: boolean; tried: string[] }
export type PracticeProgress = Record<string, ScenarioProgress>;
export function loadPractice(): PracticeProgress;
export function resetPracticeCache(): void; // tests
export function usePractice(): {
  progress: PracticeProgress;
  openScenario(key: string): void; // clears `tried` if already solved, else changes nothing
  recordTry(key: string, optionId: string, correct: boolean): void;
};
```
`fixtureStories`: story `demo` with scenarios `one` and `two`, each with options `wrong-a`, `right`, `wrong-b` in that order; both link to `system-design/napkin-math`, which exists in `fixtureIndex`.

- [ ] **Step 1:** Write the failing tests:
  - a wrong try gives `{ solved: false, tried: ['wrong-a'] }`; repeating it does not add a duplicate
  - a right try sets `solved: true`; a later wrong try leaves `solved: true`
  - `openScenario` empties `tried` when solved and keeps it when not
  - storage `{"a/b":{"solved":true,"tried":["x"]},"c/d":5,"e/f":{"solved":"yes"}}` loads only `a/b`; `not json` and `[]` load `{}`; non-string entries in `tried` are dropped
  - when `Storage.prototype.setItem` throws, `recordTry` still updates `progress`
  - after `recordTry`, `localStorage.getItem('foundations:progress')` is `null`
  - `nextScenario(demo, 'one')` is `two`, and `nextScenario(demo, 'two')` is `undefined`; unknown ids give `undefined`
- [ ] **Step 2:** Run `npx vitest run src/practice`. Expected: FAIL.
- [ ] **Step 3:** Implement, using the `useSyncExternalStore` pattern in `src/lesson/progress.ts`.
- [ ] **Step 4:** Tests and `npx tsc -b --noEmit` pass.

### Task 3: Navigation, routes and list pages

**Files:** Create `src/app/section.ts`, `src/practice/PracticeHome.tsx`, `StoryPage.tsx`, `ScenarioPage.tsx`, `PracticeSidebar.tsx`, `PracticeCrumbs.tsx`, `lazy.tsx`, `practice.module.css`; modify `src/app/router.tsx`, `Layout.tsx`, `Layout.module.css`, `Topbar.tsx`, `HomePage.tsx`; test `src/practice/practice-shell.test.tsx`, `src/app/shell.test.tsx`.

**Consumes:** Task 2.
**Produces:** `sectionOf(pathname: string): 'foundations' | 'practice'`, where `/practice` and `/practice/...` are practice and `/practices` is not. `ScenarioPage` finds the scenario from `useParams()` (`story`, `scenario`) and renders its `h1` and situation; Task 4 adds the player.

- [ ] **Step 1:** Write the failing tests, with `../practice/stories` mocked by the fixture and `virtual:content-index` mocked as in `shell.test.tsx`. Pages are lazy, so use `findBy…`.
  - at `/generic-cs`, navigation "Sections" has links Foundations (`/`) and Practice (`/practice`); only Foundations has `aria-current="true"`; at `/practice/demo` only Practice does
  - `/practice` shows the story card with `0 / 2 solved`; with `demo/one` stored as solved it shows `1 / 2 solved`
  - `/practice/demo` lists both scenarios in order, linking to `/practice/demo/one` and `/practice/demo/two`, with the text "solved" on the solved one
  - on Practice routes navigation "Practice" is shown and "Course" is not; on `/generic-cs` the reverse
  - the breadcrumb at `/practice/demo/one` reads story › scenario, and the story is a link
  - `/practice/nope` and `/practice/demo/nope` show Not found, and the Sections links are still there
  - the home page's main area has a link to `/practice`
  - scrolling `<main>` and then going from `/practice/demo/one` to `/practice/demo/two` sets `scrollTop` to 0
- [ ] **Step 2:** Run `npx vitest run src/practice/practice-shell.test.tsx`. Expected: FAIL.
- [ ] **Step 3:** Implement.
  - Routes `practice`, `practice/:story`, `practice/:story/:scenario` go before `:track` and use the wrappers from `lazy.tsx`.
  - `Layout`: the page key uses three path segments on Practice and two elsewhere. It renders `PracticeSidebar` or `Sidebar` by section and passes `onNavigate` to both.
  - `Topbar`: the brand link in the breadcrumb is replaced by the Sections nav. Render the breadcrumb nav only when it has something to show.
  - Below 600px hide the whole breadcrumb and keep both section links visible.
  - `PracticeSidebar` shows every scenario, reusing the `navLesson` styles, with `n/total` per story.
  - `NotFound` takes `what`: pass "story" and "scenario".
- [ ] **Step 4:** Update only the existing `shell.test.tsx` assertions that expect the brand inside the breadcrumb. Add to `src/content-index/content-lint.test.ts` a test that no real track id is `practice`.
- [ ] **Step 5:** `npm test`, types and lint pass.

### Task 4: Scenario player

**Files:** Create `src/practice/ScenarioPlayer.tsx`; modify `ScenarioPage.tsx`, `practice.module.css`; test `src/practice/ScenarioPlayer.test.tsx`.

**Consumes:** Tasks 2 and 3.
**Produces:** `ScenarioPlayer({ story, scenario }: { story: Story; scenario: Scenario })`. `ScenarioPage` renders it with `key={scenarioKey(story.id, scenario.id)}`, which resets it between scenarios.

- [ ] **Step 1:** Write the failing tests, rendering through the router at `/practice/demo/one`:
  - three radios in a group named by the question; `Try it` is disabled until one is chosen
  - a wrong choice: heading "Not fixed" has focus, its `why` is shown, the drawing's accessible name is that option's `flow.label`, and neither "Explain it simply" nor `Next scenario` is there
  - after `Try it`, all radios are disabled and `Try it` is gone
  - `Try another fix`: the problem drawing is back, nothing is checked, the first radio has focus, and the option just tried reads "tried" and is enabled
  - the right choice: heading "Fixed it" has focus; the costs and a lesson link to `/system-design/napkin-math` are shown; the sample answer appears only after `Show a sample answer`
  - solving updates the sidebar count to `1/2` in the same render
  - `Next scenario` opens `two` with nothing checked, no verdict and `Try it` disabled; the last scenario instead has `Back to the story`, linking to `/practice/demo`
  - opening a solved scenario shows no verdict and no "tried" marks
- [ ] **Step 2:** Run the file. Expected: FAIL.
- [ ] **Step 3:** Implement. Local state is the chosen id, the submitted id and whether the sample answer is shown. Call `openScenario(key)` once on mount and `recordTry` on submit. Render one `<Flow>`: the problem with the default loop, or the submitted option's flow with `loop={false}`. The verdict heading has `tabIndex={-1}` and an icon beside its words. The lesson link's text is the lesson title from the content index.
- [ ] **Step 4:** Tests, types and lint pass.

### Task 5: The "Sale Day" story

**Files:** Create `src/practice/stories/sale-day.ts`; modify `stories/index.ts`; test `src/practice/stories/stories.test.ts`.

**Consumes:** `checkFlowLayout`, `isWarning` (Task 1); types (Task 2).
**Produces:** `saleDay: Story` with id `sale-day` and color `system-design`. Scenario ids in order: `one-busy-server`, `random-logouts`, `slow-orders`, `same-pages`, `hanging-payments`, `noisy-client`.

- [ ] **Step 1:** Write the failing test over the real `stories`, reading lessons with `buildIndex` as `content-lint.test.ts` does:
  - `saleDay` has the six ids above, in order
  - story, scenario and option ids are unique within their parent and match `/^[a-z0-9-]+$/`
  - three options, exactly one correct; the correct one is not at the same position in every scenario
  - no text field is blank; the linked lesson exists and its status is not `stub`
  - every flow (problem and options) has 3-6 hops and no `checkFlowLayout` message that is not a warning
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Read the six linked lessons in `content/system-design/`, then write the story from the spec's table: 24 flows in all. Each wrong option's flow ends with the real bottleneck still `hot` or `down`; each correct one ends with it `good`. Keep the node positions of the problem flow in the option flows, so the learner compares like with like. `why` is 2-4 sentences and says what the option does help with when that is true. `situation` is 2-3 sentences.
- [ ] **Step 4:** The test passes. Check each claim against its linked lesson and fix any disagreement.

### Task 6: Documentation and full verification

**Files:** Modify `README.md`, `CLAUDE.md`, `docs/authoring.md`.

- [ ] **Step 1:** README: the two sections and `src/practice/`. CLAUDE.md: `src/practice/` under "Where things are", and one rule line for stories. Authoring guide: a "Practice stories" section with the data shape, the rules `stories.test.ts` enforces and how to register a story.
- [ ] **Step 2:** Run `npm test`, `npx tsc -b --noEmit`, `npm run lint`, `npm run check:flows` and a build to a scratch directory. All exit 0. In the build output, story text (for example "Sale Day") is not in the entry chunk.
- [ ] **Step 3:** In a browser, play all six scenarios including one wrong answer each. Check light and dark themes, 375px width, the drawer, keyboard only, and reduced motion. No console errors.
- [ ] **Step 4:** Independent review of the full diff by the `reviewer` agent; fix what it confirms and repeat Step 2.
