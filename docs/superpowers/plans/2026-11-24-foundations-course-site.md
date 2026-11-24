# Foundations Course Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A static personal course site with 4 tracks (Generic CS, Frontend, Backend, System Design). Each lesson is an MDX file of `##` steps, read one step at a time, with a persistent animated SVG diagram and callouts.

**Architecture:** A Node-side Vite plugin reads `content/`, validates it (and fails the build on any error), and emits a `virtual:content-index` module. A remark plugin turns each `##` section into `<Step>`, with a `<StepDiagram>` (lifted, and carried forward from earlier steps) and a `<StepBody>`. The reader renders the MDX, shows only the current step's body, and draws its diagram in one persistent stage so elements keyed by `id` animate between steps.

**Tech Stack:** Vite, React 18.3, TypeScript (strict), `@mdx-js/rollup` + `@mdx-js/react` (MDX 3), `remark-frontmatter`, `remark-mdx-frontmatter`, `react-router-dom` 6 (`createHashRouter`), `yaml`, Vitest + React Testing Library + jsdom, ESLint + Prettier.

**Spec:** `docs/superpowers/specs/2026-11-24-foundations-course-site-design.md`

## Global Constraints

- Node 22, npm. `npm run build` outputs a static site. Hash routing only.
- TypeScript `strict: true`.
- Styling: plain CSS, custom properties in `src/styles/tokens.css`, CSS modules per component. No UI framework.
- Track ids (folder names): `generic-cs`, `frontend`, `backend`, `system-design`.
- Lesson `status` ∈ `stub | draft | ready`. `level` ∈ `beginner | intermediate | advanced`.
- Callout `kind` ∈ `cost | watch-out | rule | insight | remember | in-real-life`.
- localStorage keys: `foundations:theme`, `foundations:progress`. Every access is wrapped in try/catch.
- Routes: `#/`, `#/:track`, `#/:track/:lesson` (intro = step 0), `#/:track/:lesson/:step` (1-based).
- **Never copy** lesson text, diagrams, art or code from byte-sized-algorithms or designed-to-scale. Only topic names and order may be reused.

## Review Focus

1. A `##` line inside a fenced code block is not a step heading. The index's step titles and the remark plugin must agree (tests in Task 2 and Task 3).
2. A step URL that is out of range or not a number (`/99`, `/0`, `/-1`, `/abc`) redirects to the nearest valid step and does not crash (test in Task 7).
3. An unknown track or lesson slug in the URL shows a "Not found" page with a link home (test in Task 6).
4. localStorage that throws, or holds corrupt JSON, falls back to defaults (test in Task 5).
5. Going **back** to a step without its own diagram shows the diagram of the nearest earlier step, not the one you came from. Opening a lesson whose intro has no diagram hides the stage instead of showing the previous lesson's diagram (tests in Task 3 and Task 7).

---

## File Structure

```
index.html                         # inline theme script
vite.config.ts                     # react, mdx(+remark plugins), contentPlugin
src/main.tsx
src/app/router.tsx                 # createHashRouter routes
src/app/Layout.tsx(+.module.css)   # topbar, sidebar, outlet, drawer < 960px
src/app/Sidebar.tsx
src/app/Topbar.tsx                 # breadcrumb + ThemeToggle
src/app/HomePage.tsx  TrackPage.tsx  NotFound.tsx
src/app/theme.ts                   # getTheme/setTheme
src/content-index/types.ts         # shared types
src/content-index/parse.ts         # parseFrontmatter, stepTitles (pure)
src/content-index/buildIndex.ts    # buildContentIndex (pure, validates)
src/content-index/vite-plugin.ts   # contentPlugin (fs + virtual module)
src/content-index/virtual.d.ts
src/content-index/lookup.ts        # findLesson, nextLesson, lessonLoaders
src/lesson/remark-steps.ts         # remarkSteps
src/lesson/StepContext.tsx         # Step, StepDiagram, StepBody, ReaderContext
src/lesson/LessonPage.tsx(+css)    # reader
src/lesson/progress.ts             # progress store + useProgress hook
src/diagram/*.tsx                  # Diagram, Box, Arrow, Cells, Node, Edge, Label, Group
src/mdx/Callout.tsx  components.ts
src/styles/tokens.css  global.css
content/<track>/_track.yaml, content/<track>/<module>/<slug>.mdx
docs/authoring.md
```

---

### Task 1: Scaffold the project

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html`, `src/main.tsx`, `src/app/App.tsx` (temporary), `src/styles/tokens.css`, `src/styles/global.css`, `vitest.setup.ts`, `.eslintrc`/`eslint.config.js`, `.prettierrc`, `.gitignore`
- Test: `src/app/App.test.tsx`

**Interfaces:**
- Produces: `npm run dev | build | test | lint` scripts. Vitest uses jsdom and `@testing-library/jest-dom`, and shares `vite.config.ts` (so MDX imports work in tests).

- [ ] **Step 1:** `git init`. Scaffold with `npm create vite@latest . -- --template react-ts` (keep the existing `docs/`). Pin `react`/`react-dom` to `^18.3`. Install the stack listed above. Add `.gitignore` with `node_modules`, `dist`.
- [ ] **Step 2:** Configure `vite.config.ts`: `mdx({ providerImportSource: '@mdx-js/react', remarkPlugins: [remarkFrontmatter, remarkMdxFrontmatter] })` placed **before** `react({ include: /\.(mdx|tsx?)$/ })`. Vitest: `environment: 'jsdom'`, `setupFiles: ['vitest.setup.ts']`.
- [ ] **Step 3:** Write `tokens.css`: light tokens on `:root`, dark tokens on `:root[data-theme="dark"]`, track accents `--track-generic-cs`, `--track-frontend`, `--track-backend`, `--track-system-design`, and callout colors per kind. `global.css` sets `body` background and color from tokens.
- [ ] **Step 4: Write the failing test** `renders the site name`: render `<App />` and expect `getByText('Foundations')`.
- [ ] **Step 5:** Run `npx vitest run src/app/App.test.tsx`. Expect FAIL, then implement `App` to show "Foundations", and expect PASS.
- [ ] **Step 6:** Run `npm run build && npm run lint`. Both exit 0.
- [ ] **Step 7: Commit** (include `docs/`): `git commit -m "chore: scaffold Vite React TS + MDX project"`

---

### Task 2: Content index: parsing and validation (pure)

**Files:**
- Create: `src/content-index/types.ts`, `src/content-index/parse.ts`, `src/content-index/buildIndex.ts`
- Test: `src/content-index/parse.test.ts`, `src/content-index/buildIndex.test.ts`

**Interfaces:**
- Produces (`types.ts`):
  ```ts
  type Status = 'stub' | 'draft' | 'ready';
  type Level = 'beginner' | 'intermediate' | 'advanced';
  interface LessonMeta { track: string; module: string; slug: string; title: string; order: number;
    summary: string; minutes?: number; level?: Level; status: Status;
    path: string;            // '/content/<track>/<module>/<slug>.mdx' (matches import.meta.glob keys)
    steps: string[]; }       // step titles, in order (intro excluded)
  interface ModuleInfo { id: string; title: string; lessons: LessonMeta[] }   // lessons sorted by order
  interface TrackInfo { id: string; title: string; description: string; color: string; order: number; modules: ModuleInfo[] }
  interface ContentIndex { tracks: TrackInfo[] }                              // sorted by order
  interface RawTrackFile { track: string; yamlText: string }
  interface RawLessonFile { path: string; text: string }   // path as above
  ```
- Produces (`parse.ts`): `parseFrontmatter(text: string): { data: Record<string, unknown>; body: string }` (uses `yaml`; throws on invalid YAML). `stepTitles(body: string): string[]` (`##` headings, ignoring fenced ``` / ~~~ blocks). `diagramsPerStep(body: string): number[]` (count of `<Diagram` per step, same splitting rules, ignoring fenced blocks).
- Produces (`buildIndex.ts`): `buildContentIndex(tracks: RawTrackFile[], lessons: RawLessonFile[]): { index: ContentIndex; errors: string[] }`.
- `_track.yaml` shape: `title`, `description`, `color`, `order` (number), `modules: [{ id, title }]`. Module order is the list order. (`order` on tracks is my addition, so the home page has a fixed order.)

- [ ] **Step 1: Write failing tests** in `parse.test.ts`:
  - `stepTitles` returns `['A','B']` for `intro\n## A\ntext\n## B`.
  - `stepTitles` ignores a `## not a step` line inside a ```` ``` ```` block (Review Focus 1).
  - `diagramsPerStep` returns `[1, 0, 2]` for three steps with 1, 0 and 2 `<Diagram` tags.
  - `parseFrontmatter` returns `data.title === 'X'` and a body without the `---` fence.
- [ ] **Step 2: Write failing tests** in `buildIndex.test.ts`. Each one checks that `errors` contains a message naming the file path:
  - `duplicate slug within a track`: two files `/content/backend/http/a.mdx` and `/content/backend/apis/a.mdx`.
  - `module folder not listed in _track.yaml`.
  - `lesson missing title`, `lesson missing order`, `invalid status 'done'`.
  - `more than one Diagram in a step`.
  - `lesson file outside a module folder` (`/content/backend/a.mdx`).
  - `track folder without _track.yaml`.
  - `invalid YAML` in frontmatter or the track file.
  - Valid input: modules follow yaml order, lessons are sorted by `order`, tracks are sorted by `order`, and `steps` are filled in. A module listed in yaml but with no lessons is present, with `lessons: []` and no error.
- [ ] **Step 3:** Run `npx vitest run src/content-index` and expect FAIL.
- [ ] **Step 4:** Implement the three files to the signatures above. `buildContentIndex` collects every error and never throws.
- [ ] **Step 5:** Run `npx vitest run src/content-index` and expect PASS.
- [ ] **Step 6: Commit** `feat: content index parsing and validation`

---

### Task 3: Remark step plugin and step components

**Files:**
- Create: `src/lesson/remark-steps.ts`, `src/lesson/StepContext.tsx`
- Modify: `vite.config.ts` (add `remarkSteps` after the frontmatter plugins)
- Test: `src/lesson/remark-steps.test.tsx`

**Interfaces:**
- Produces: `remarkSteps(): Transformer` (unified plugin over the mdast).
  - Output shape: content before the first `##` → `<Intro>…</Intro>`. Each `##` section → `<Step index="N" title="…" hasDiagram="true|false">` (N starts at 1) containing an optional `<StepDiagram>` with the `<Diagram>` element, then `<StepBody>` with the remaining nodes (the `##` heading itself is removed; the reader shows the title).
  - **Carry-forward:** a step with no `<Diagram>` gets a deep clone of the nearest earlier step's diagram. Steps before any diagram get none (`hasDiagram="false"`).
  - More than one `<Diagram>` in a section → `file.fail('Step "<title>" has more than one <Diagram>')`.
- Produces (`StepContext.tsx`):
  ```ts
  interface ReaderCtx { current: number; setDiagram(el: React.ReactNode | null): void }
  const ReaderContext: React.Context<ReaderCtx>
  function Intro(p: { children }): JSX.Element | null      // renders only when current === 0
  function Step(p: { index: string; title: string; hasDiagram: string; children }): JSX.Element | null
  function StepDiagram(p: { children }): null              // when inside the current Step: useLayoutEffect → setDiagram(children)
  function StepBody(p: { children }): JSX.Element
  const stepComponents = { Intro, Step, StepDiagram, StepBody }
  ```
  When `Step` is current and `hasDiagram === 'false'`, it calls `setDiagram(null)`. When `Intro` is current, it also calls `setDiagram(null)`.

- [ ] **Step 1: Write failing tests.** Compile with `@mdx-js/mdx` `evaluate(src, { ...runtime, remarkPlugins: [remarkSteps], useMDXComponents: () => components })`, then render inside a test `ReaderContext.Provider` that records `setDiagram` calls:
  - `only the current step body renders`: current=2 shows step 2's text, not step 1's.
  - `intro renders at step 0`.
  - `step without its own diagram receives the earlier one`: steps 1 (Diagram `id="d1"`), 2 (none), 3 (Diagram `id="d3"`). current=2 → the recorded diagram contains `d1` (Review Focus 5).
  - `steps before any diagram set null`.
  - `## inside a code block is not a step` (Review Focus 1).
  - `two Diagrams in one step fails compile` (rejects, with a message containing "more than one").
- [ ] **Step 2:** Run `npx vitest run src/lesson/remark-steps.test.tsx` and expect FAIL.
- [ ] **Step 3:** Implement. Build JSX nodes as `mdxJsxFlowElement` with string-valued `mdxJsxAttribute`s. Clone with `structuredClone`.
- [ ] **Step 4:** Run the tests and expect PASS.
- [ ] **Step 5: Commit** `feat: remark step plugin and step components`

---

### Task 4: Diagram kit and Callout

**Files:**
- Create: `src/diagram/Diagram.tsx`, `Box.tsx`, `Arrow.tsx`, `Cells.tsx`, `Node.tsx`, `Edge.tsx`, `Label.tsx`, `Group.tsx`, `diagram.module.css`, `index.ts`; `src/mdx/Callout.tsx`, `Callout.module.css`, `src/mdx/components.ts`
- Test: `src/diagram/Diagram.test.tsx`, `src/mdx/Callout.test.tsx`

**Interfaces:**
- Grid: `viewBox="0 0 960 540"`, 1 grid unit = 40px (24 × 13.5 units). Every primitive takes grid coordinates.
- Props:
  - `Diagram { children; label?: string }`: renders `<svg role="img" aria-label={label}>`. It collects `{id → {x,y,w,h}}` from descendants that have `id` and `x`/`y` (walking `props.children` recursively) into `DiagramContext`, and re-keys children by `id`.
  - `Box { id; x; y; w?=3; h?=2; label?; variant?: 'server'|'client'|'db'|'cache'|'queue'|'plain'; status?: 'normal'|'hot'|'down' }`
  - `Arrow { id?; from: string; to: string; label?; animated?: boolean }`: endpoints are resolved from `DiagramContext`. An unknown id renders nothing and calls `console.warn` once.
  - `Cells { id; x; y; values: (string|number)[]; highlight?: number[]; pointers?: Record<string, number> }`
  - `Node { id; x; y; label; status?: 'normal'|'active'|'done' }`, `Edge { from; to; label? }`
  - `Label { id?; x; y; children }`, `Group { id; x; y; w; h; title; children }`
  - Every positioned element renders `<g data-id={id} style={{ transform: translate(px,px) }}>` with a CSS transition on transform, opacity, fill and stroke (~400ms ease). `prefers-reduced-motion` turns transitions off.
- `Callout { kind: CalloutKind; title?: string; children }`. The default titles: cost → "Cost", watch-out → "Watch out", rule → "Rule of thumb", insight → "Insight", remember → "Remember", in-real-life → "In real life". An unknown kind renders with the `insight` style and calls `console.warn`.
- `components.ts` exports `mdxComponents = { ...stepComponents, Diagram, Box, Arrow, Cells, Node, Edge, Label, Group, Callout }`. These are available in every lesson without imports.

- [ ] **Step 1: Write failing tests:**
  - `Box renders label and data-id`
  - `Arrow resolves endpoints between two Boxes`: the path's `d` starts near box A's edge.
  - `Arrow with unknown id renders nothing`
  - `same id keeps the same DOM node across rerender`: rerender with Box `x` changed. `getByTestId` / `[data-id=a]` is the same node (`toBe`) and its transform changed.
  - `Cells highlights indexes`
  - `Callout shows default title per kind` for all 6 kinds.
- [ ] **Step 2:** Run `npx vitest run src/diagram src/mdx` and expect FAIL.
- [ ] **Step 3:** Implement to the props above.
- [ ] **Step 4:** Run the tests and expect PASS.
- [ ] **Step 5: Commit** `feat: diagram kit and callouts`

---

### Task 5: Vite content plugin, lookup helpers, progress and theme storage

**Files:**
- Create: `src/content-index/vite-plugin.ts`, `src/content-index/virtual.d.ts`, `src/content-index/lookup.ts`, `src/lesson/progress.ts`, `src/app/theme.ts`
- Modify: `vite.config.ts` (add `contentPlugin()`)
- Test: `src/content-index/vite-plugin.test.ts` (fixture dir `src/content-index/__fixtures__/`), `src/content-index/lookup.test.ts`, `src/lesson/progress.test.ts`, `src/app/theme.test.ts`

**Interfaces:**
- `contentPlugin(opts?: { root?: string /* default 'content' */ }): Plugin`. It provides virtual module `virtual:content-index` (`export default <ContentIndex JSON>`). At `buildStart` it reads all files, runs `buildContentIndex`, and calls `this.error(errors.join('\n'))` if there are any errors (this fails the build; in dev, Vite shows its overlay). It calls `addWatchFile` on every content file. In `handleHotUpdate` for `content/**`, it invalidates the virtual module, re-validates, and sends an error overlay through `server.ws.send({ type:'error', … })` on failure.
- `virtual.d.ts`: `declare module 'virtual:content-index' { const index: ContentIndex; export default index }`
- `lookup.ts`:
  - `findTrack(index, trackId): TrackInfo | undefined`
  - `findLesson(index, trackId, slug): LessonMeta | undefined`
  - `allLessons(track): LessonMeta[]` (module order, then lesson order)
  - `nextReadableLesson(index, lesson): LessonMeta | null` (the next lesson in the same track whose status ≠ `stub`)
  - `lessonLoaders: Record<string, () => Promise<{ default: MDXContent }>>` = `import.meta.glob('/content/**/*.mdx')`
- `progress.ts`:
  - `type Progress = Record<string /* "track/slug" */, { done: boolean; lastStep: number }>`
  - `loadProgress(): Progress`, `saveProgress(p: Progress): void`
  - `useProgress(): { progress; markStep(key, step); setDone(key, done) }`
- `theme.ts`: `getStoredTheme(): 'light'|'dark'|null`, `setTheme(t): void` (sets `document.documentElement.dataset.theme` and stores it).

- [ ] **Step 1: Write failing tests:**
  - Plugin: on a valid fixture, `load('\0virtual:content-index')` returns JSON with the expected track. On an invalid fixture, `buildStart` calls `this.error` with the file path in the message. Call the hooks directly with a stub `this`.
  - Lookup: `nextReadableLesson skips stubs`, which returns `null` at the end of the track.
  - Progress: `loadProgress returns {} when getItem throws`, `loadProgress returns {} on corrupt JSON`, `saveProgress swallows setItem errors`, `markStep then loadProgress round-trips` (Review Focus 4).
  - Theme: `getStoredTheme returns null on junk value`.
- [ ] **Step 2:** Run `npx vitest run src/content-index src/lesson/progress.test.ts src/app/theme.test.ts` and expect FAIL.
- [ ] **Step 3:** Implement. Add an inline script to `index.html` that reads `foundations:theme` (in try/catch), falls back to `prefers-color-scheme`, and sets `data-theme` before first paint.
- [ ] **Step 4:** Run the tests and expect PASS. Then add an empty `content/` with one valid track and run `npm run build`; expect exit 0. Add a duplicate slug and expect the build to fail with the error. Revert the duplicate.
- [ ] **Step 5: Commit** `feat: content vite plugin, lookup, progress and theme storage`

---

### Task 6: App shell: router, layout, sidebar, home, track and not-found pages

**Files:**
- Create: `src/app/router.tsx`, `Layout.tsx`, `Layout.module.css`, `Sidebar.tsx`, `Topbar.tsx`, `HomePage.tsx`, `TrackPage.tsx`, `NotFound.tsx`
- Modify: `src/main.tsx` (wrap in `<MDXProvider components={mdxComponents}>` + `RouterProvider`). Delete the temporary `App.tsx` and its test.
- Test: `src/app/app.test.tsx`

**Interfaces:**
- Consumes: `virtual:content-index` (mock it in tests with `vi.mock`), `lookup.ts`, `useProgress`, `theme.ts`.
- Produces: `routes` array (exported for `createMemoryRouter` in tests); `<Layout>` renders `<Outlet/>`. The lesson route element is `LessonPage` from Task 7 (use a placeholder until then).
- Behavior:
  - Sidebar: tracks are collapsible and the current track is expanded. Modules show their `num` (01, 02… from position) and title. Lessons show ✓ (done), ● (current), greyed out (stub), or a "draft" badge. An empty module shows "coming soon".
  - Home: 4 track cards in the track's accent color, with "n / m lessons done" (counting non-stub lessons) and a "Continue" link to the most recently viewed lesson/step if there is one.
  - Track page: modules and lessons with summaries.
  - Topbar: breadcrumb and theme toggle.
  - Below 960px wide, the sidebar becomes a drawer opened by a menu button.

- [ ] **Step 1: Write failing tests** with `createMemoryRouter(routes, { initialEntries })`:
  - `home lists four tracks in order`.
  - `track page lists modules and lessons`.
  - `stub lesson appears greyed with aria-disabled` and `empty module shows coming soon`.
  - `unknown track shows Not found with link home`, `unknown lesson shows Not found` (Review Focus 3).
  - `theme toggle flips data-theme`.
- [ ] **Step 2:** Run `npx vitest run src/app` and expect FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the tests and expect PASS. Then `npm run dev` and check the shell at 1280px and 375px widths in the browser.
- [ ] **Step 5: Commit** `feat: app shell, navigation and track pages`

---

### Task 7: Lesson reader

**Files:**
- Create: `src/lesson/LessonPage.tsx`, `LessonPage.module.css`, `StubPage.tsx`
- Modify: `src/app/router.tsx`
- Test: `src/lesson/LessonPage.test.tsx` (fixture MDX in `src/lesson/__fixtures__/`, injected by mocking `lessonLoaders`)

**Interfaces:**
- Consumes: `findLesson`, `nextReadableLesson`, `lessonLoaders`, `ReaderContext`, `useProgress`, `mdxComponents`.
- Behavior:
  - It lazy-loads the MDX via `lessonLoaders[lesson.path]` and shows "Loading…" until it arrives.
  - `status: stub` → `StubPage` (title, summary, "Not written yet").
  - `status: draft` → a "Draft" badge next to the title.
  - Layout: the stage (diagram area) sits above the step text. When the diagram is `null`, the stage is hidden and the text takes the full width. The stage element **stays mounted across step changes** (the diagram is held in the `LessonPage` state that `ReaderContext.setDiagram` writes to). The diagram state resets to `null` when `track/lesson` changes.
  - Header: "Step N of M · <title>" from `lesson.steps`. Step 0 shows the lesson intro, the summary, and a numbered list of step links.
  - Footer: step dots (links), plus ‹ prev / next ›. On the last step, "next" goes to `nextReadableLesson`, or back to the track page if there is none.
  - Keys: ← / → (ignored when focus is in an input or textarea).
  - Step param: anything not an integer in `[0, M]` → `<Navigate replace>` to the clamped step (non-number → 0) (Review Focus 2).
  - Progress: every visit calls `markStep(key, step)`. Reaching step M calls `setDone(key, true)`. A "Mark incomplete" button calls `setDone(key, false)`.

- [ ] **Step 1: Write failing tests:**
  - `renders step 2 of 3 with its title and body`.
  - `→ key goes to the next step; ← goes back`.
  - `last step next links to the next non-stub lesson`.
  - `step 99 redirects to last step; step abc redirects to intro` (Review Focus 2).
  - `stage DOM node is the same across steps and contains the carried-forward diagram when going back` (Review Focus 5).
  - `opening a lesson whose intro has no diagram hides the stage` (Review Focus 5).
  - `reaching the last step marks done; Mark incomplete clears it`.
  - `stub lesson shows Not written yet`.
- [ ] **Step 2:** Run `npx vitest run src/lesson/LessonPage.test.tsx` and expect FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the tests and expect PASS.
- [ ] **Step 5: Commit** `feat: step-through lesson reader`

---

### Task 8: Syllabus stubs for all four tracks

**Files:**
- Create: `content/{generic-cs,frontend,backend,system-design}/_track.yaml` and one stub `.mdx` per lesson.

**Interfaces:**
- Stub file: frontmatter only (`title`, `order`, `summary`, `status: stub`, optional `level`). The `summary` is one line, written fresh.
- Track order and colors: generic-cs 1, frontend 2, backend 3, system-design 4. Colors match the token names from Task 1.
- Outlines come from the spec's "Syllabus stubs" section:
  - **System Design:** 9 modules (foundations, scaling, data, communication, reliability, architecture, security, shipping, whole-systems), with the 40 topic names listed in the spec appendix below.
  - **Generic CS:** 14 modules, each with 3–6 standard textbook topics written from general CS knowledge.
  - **Frontend** and **Backend:** the module lists from the spec, each with 3–5 lessons.
  - Lesson slugs are kebab-case and unique within a track.
- Generating the files with a throwaway script is fine. Don't commit the script.

- [ ] **Step 1:** Write the 4 `_track.yaml` files and all the stubs.
- [ ] **Step 2:** Run `npm run build`. Expect exit 0 (the content validation passes).
- [ ] **Step 3:** Run `npm run dev`. The sidebar shows all 4 tracks with their modules, and stub lessons are greyed out.
- [ ] **Step 4: Commit** `content: syllabus stubs for all four tracks`

System Design topics (from the spec's source outline):
foundations: request-lifecycle, latency-throughput, napkin-math ·
scaling: vertical-horizontal, load-balancing, stateless, caching, cdn ·
data: sql-nosql, indexes, storage-engines, replication, sharding, consistent-hashing, unique-ids, cap, consensus, transactions, files ·
communication: apis, queues, pubsub, realtime ·
reliability: redundancy, rate-limiting, timeouts-retries, observability ·
architecture: microservices, service-discovery, sagas, batch-stream ·
security: authentication, authorization, encryption ·
shipping: testing, cicd ·
whole-systems: hld-lld, design-url-shortener, design-news-feed, design-chat

---

### Task 9: Two sample lessons and the authoring guide

**Files:**
- Modify (replace the stubs): `content/generic-cs/foundations/big-o.mdx`, `content/system-design/foundations/napkin-math.mdx`
- Create: `docs/authoring.md`, `README.md`

**Interfaces:**
- Both lessons have `status: ready`, an intro paragraph, and 4–6 `##` steps, all **written fresh**.
  - Big-O uses `Cells` (e.g. scanning an array for O(n) vs indexing for O(1)) and at least two `Callout` kinds.
  - Napkin Math uses `Box` + `Arrow` (users → load balancer → servers, with the server count growing between steps by reusing the same `id`s) and walks DAU → average RPS → peak RPS → server count → storage.
  - At least one step in each lesson has no `<Diagram>`, to exercise carry-forward.
- `docs/authoring.md`: how to add a lesson (where the file goes, frontmatter fields, `##` = step, at most one `<Diagram>` per step and that it carries forward, full-scene restating, reusing ids to animate, a list of the diagram primitives with their props, callout kinds, statuses, and what the build errors mean).
- `README.md`: what the site is, `npm install`, `npm run dev`, `npm test`, `npm run build`, and a link to `docs/authoring.md`.

- [ ] **Step 1:** Write both lessons.
- [ ] **Step 2:** Run `npm run dev` and step through both lessons in the browser. Boxes that keep the same `id` slide (they don't jump). A step with no diagram keeps the previous one. Check back-navigation, and check light and dark themes.
- [ ] **Step 3:** Write `docs/authoring.md` and `README.md`.
- [ ] **Step 4:** Run `npm test && npm run lint && npm run build`. Everything exits 0.
- [ ] **Step 5: Commit** `content: Big-O and Napkin Math sample lessons, authoring guide`
