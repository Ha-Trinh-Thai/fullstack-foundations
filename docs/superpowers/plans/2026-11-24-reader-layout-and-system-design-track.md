# Three-column Reader + System Design Track Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the one-column lesson reader with a three-column reader (stage + stepper in the middle, step card + "You'll learn" on the right) for all tracks, add step metadata, link kinds with a legend and new block icons, then write all 40 System Design lessons module by module.

**Architecture:** Step metadata lives in MDX (`<StepMeta short kind />`) and frontmatter (`learn:`); the content index parses both (like step titles), so the reader knows every step's short label, kind and the checklist before the lesson loads. `LessonPage` is split into small components (`LessonHeader`, `Stepper`, `StepCard`, `LearnCard`); the stage keeps the persistent `Scene`. Scene controls are exposed to the reader through `ReaderContext` so R/Space work. Lessons are written by one writer agent per lesson, reviewed for facts, then checked in Chrome per module.

**Tech Stack:** React 18.3, react-router-dom 7, TypeScript strict, MDX 3, Motion, Vitest 5 + RTL.

**Spec:** `docs/superpowers/specs/2026-11-24-reader-layout-and-system-design-track-design.md` (also: `2026-11-24-isometric-diagram-kit-design.md`)

## Global Constraints

- No colour changes: existing tokens only (`src/styles/tokens.css`), light/dark, track accents.
- One reader for all tracks; existing lessons (Big-O, Napkin Math) keep working.
- No page-level horizontal scroll at any width ≥ 360px.
- `StepMeta.kind` ∈ `problem | idea | technique | solution | case | recap`; `Link.kind` ∈ `request | response | handshake | event | data` (default `request`).
- Lesson text, examples, numbers and pictures are original; only topic titles follow the reference outline. Never copy the reference site's wording or step lists.
- Each System Design lesson: 7–10 steps, every step has a `StepMeta` and a `Scene` (own or carried), `learn:` with 4–6 items, `status: ready`, correct engineering and arithmetic.
- Commits end with the Co-Authored-By trailer from the committer's own system reminder.

## Review Focus

1. A lesson with no `StepMeta` / no `learn` (all Generic CS/FE/BE drafts and stubs): the reader must render with title-derived labels, no badge, no checklist card.
2. Keyboard: R/Space must not fire while typing, Space must not hijack a focused button/link, and both do nothing on a step without a scene.
3. Narrow widths (390px): three columns collapse; the stepper scrolls inside itself; no page horizontal scroll.
4. `learn` items pointing at a step that does not exist → build error with file and item; ticks follow progress `lastStep` and done.
5. Next-button label on the last step (next lesson title) and on the intro ("Start").

---

### Task 1: Step metadata and "You'll learn" in the content index

**Files:** Modify `src/content-index/types.ts`, `steps.ts`, `parse.ts`, `buildIndex.ts`, `src/lesson/StepContext.tsx` (or `src/mdx/components.ts`), `src/test/fixtureIndex.ts`, `docs/authoring.md`. Tests: `src/content-index/parse.test.ts`, `buildIndex.test.ts`, `src/lesson/remark-steps.test.tsx`.

**Interfaces — Produces:**
- `type StepKind = 'problem'|'idea'|'technique'|'solution'|'case'|'recap'`
- `LessonMeta.steps: string[]` (unchanged, titles) **plus** `LessonMeta.stepInfo: { title: string; short: string; kind?: StepKind }[]` and `LessonMeta.learn: { text: string; step: number }[]` (empty array when missing).
- `stepsOf(tree)` also returns `short`/`kind` read from the first `<StepMeta>` JSX element in the step (string-literal attributes only); `short` defaults to the title.
- `StepMeta` is an MDX component that renders nothing.
- Build errors: `step "<title>": invalid StepMeta kind "<k>" (use …)`, `learn[<i>]: step <n> does not exist (lesson has <m> steps)`, `learn[<i>]: needs "text" and numeric "step"`.

- [ ] **Step 1: Failing tests:** parse — `stepsOf` returns `{short:'Find address', kind:'problem'}` for a step with `<StepMeta short="Find address" kind="problem" />`, and `short = title` without it; StepMeta inside a code fence is ignored. buildIndex — `learn` parsed into `{text, step}`; the three error messages; a lesson without either gets `stepInfo` with titles and `learn: []`. remark-steps — `<StepMeta>` renders nothing in the step body.
- [ ] **Step 2:** `npx vitest run src/content-index src/lesson/remark-steps.test.tsx` — Expected: FAIL.
- [ ] **Step 3: Implement**; update `fixtureIndex` (`L()` fills `stepInfo` from `steps`, `learn: []`); add a "Step metadata" section to `docs/authoring.md` and the new build errors to its table.
- [ ] **Step 4:** `npm test && npx tsc -b` — Expected: PASS.
- [ ] **Step 5: Commit** `feat: StepMeta and learn lists in the content index`

### Task 2: Link kinds with a legend, new Block icons

**Files:** Modify `src/diagram/iso/Link.tsx`, `Scene.tsx`, `Block.tsx`, `iso.module.css`, `docs/authoring.md`. Create `src/diagram/iso/Legend.tsx`. Test: `src/diagram/iso/kit-extras.test.tsx`.

**Interfaces — Produces:**
- `Link` prop `kind?: 'request'|'response'|'handshake'|'event'|'data'` → `data-kind`; dot colour per kind from existing tokens (request `--diagram-active`, response `--diagram-done`, handshake outlined `--diagram-stroke`, event `--accent`, data `--diagram-hot`); `failed` still overrides.
- `Scene` renders `<ul data-legend>` in the scene's bottom-left listing each kind used by a Link with `packets` (dot + word: "request", "response", "handshake", "event", "data"), in that fixed order; no legend when none.
- `Block.variant` adds `client` (laptop drawing; replaces the old client icon), `phone`, `browser`, `cdn`, `gateway`, `worker`, `bucket`, `lock`, `dns` — each a fresh, simple stroked icon on the front face.

- [ ] **Step 1: Failing tests:** legend lists exactly the kinds used (two links request+response → two items, in order); none without packets; link `data-kind` defaults to `request`; each new variant renders `data-variant` and an icon element.
- [ ] **Step 2:** `npx vitest run src/diagram/iso/kit-extras.test.tsx` — Expected: FAIL.
- [ ] **Step 3: Implement**; document in `docs/authoring.md`.
- [ ] **Step 4:** `npm test && npx tsc -b && npx eslint src` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(iso): link kinds with a legend, more block icons`

### Task 3: Three-column reader

**Files:** Modify `src/lesson/LessonPage.tsx`, `LessonPage.module.css`, `src/lesson/StepContext.tsx`, `src/diagram/iso/Scene.tsx` (register controls), `src/app/Sidebar.tsx` (+ css: progress meter). Create `src/lesson/LessonHeader.tsx`, `Stepper.tsx`, `StepCard.tsx`, `LearnCard.tsx`. Tests: `src/lesson/LessonPage.test.tsx` (extend), `src/lesson/reader.test.tsx` (new).

**Interfaces — Consumes:** Task 1 `stepInfo`, `learn`. **Produces:**
- `ReaderContext` gains `setSceneControls(c: { replay(): void; togglePause(): void } | null)`; a mounted `Scene` registers its controls (and clears on unmount).
- Layout per spec §A: header (breadcrumb `NN. Module / Lesson i of n`, title, chips minutes/level/`N steps`, summary) · stage card · `Stepper` (`nav aria-label="In this lesson"`, circle links with `aria-current="step"`, `data-done`, short labels, "Step N of M") · right column `StepCard` (`STEP N / M`, kind badge `data-kind`, step title `h2`, step body, Back / `Next: <short of next step>` / `Start` on intro / `Next lesson: <title>` or `Back to <track>` on the last step, keyboard hints) and `LearnCard` (only when `learn` non-empty; items `role=checkbox` read-only, `aria-checked` true when `step ≤ max(progress.lastStep, current)` or lesson done).
- Keys: R → replay, Space → togglePause (preventDefault), only when controls are registered, not typing, and (Space) focus is not a button/link/input.
- Sidebar: overall progress meter at the bottom ("Progress  done / total readable lessons").
- CSS: three columns ≥1100px (sidebar | middle | right ~340px), right column under the stage 760–1099px, single column <760px (stage, step card, stepper with `overflow-x:auto`, learn card).

- [ ] **Step 1: Failing tests:** stepper shows short labels and marks current/done; clicking circle 3 navigates to `/…/3`; step card shows `STEP 2 / 3`, kind badge, title, and `Next: <short of step 3>`; intro shows `Start`; last step shows `Next lesson: …`; LearnCard ticks item for step ≤ lastStep; lesson without `learn` shows no LearnCard and without StepMeta shows title labels and no badge (**RF 1**); R calls replay and Space calls togglePause only when registered, not while an input is focused, and Space ignored when a button has focus (**RF 2**); breadcrumb text; sidebar meter text.
- [ ] **Step 2:** `npx vitest run src/lesson src/app` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** `npm test && npx tsc -b && npx eslint src && npm run build` — Expected: PASS.
- [ ] **Step 5: Commit** `feat: three-column lesson reader with stepper, step card and learn list`

### Task 4: Big-O and Napkin Math adopt the new format

**Files:** Modify `content/generic-cs/foundations/big-o.mdx`, `content/system-design/foundations/napkin-math.mdx`.
- [ ] **Step 1:** Add a `StepMeta` (short label + kind) to every step and a `learn:` list (4–6 items) to each; Napkin Math links get kinds where meaningful.
- [ ] **Step 2:** `npm run build && npm test` — Expected: PASS.
- [ ] **Step 3: Commit** `content: step labels and learn lists for Big-O and Napkin Math`
- [ ] **Step 4 (controller):** Chrome check of the new reader with both lessons at 1440px, ~900px and phone width, light and dark (**RF 3**); fixes go back to Task 3's implementer.

### Tasks 5–14: System Design lessons, one module per task

Each lesson is written by its own writer agent from `docs/authoring.md`, the spec's §C and the Global Constraints, replacing the stub file in place (keep `title`, `order`; write `summary`, `minutes`, `level`, `learn`, `status: ready`). Per task: writers run one at a time; then one reviewer checks every lesson in the module for engineering correctness, arithmetic, original wording, stable ids and complete scenes; fixes go back to the writer; `npm run build && npm test` pass; the controller checks every lesson in Chrome (desktop + phone, light + dark) and sends layout fixes; commit `content: System Design — <module>`.

| Task | Module | Lessons (files in `content/system-design/<module>/`) |
|---|---|---|
| 5 | foundations | request-lifecycle, latency-throughput |
| 6 | scaling | vertical-horizontal, load-balancing, stateless, caching, cdn |
| 7 | data (part 1) | sql-nosql, indexes, storage-engines, replication, sharding, consistent-hashing |
| 8 | data (part 2) | unique-ids, cap, consensus, transactions, files |
| 9 | communication | apis, queues, pubsub, realtime |
| 10 | reliability | redundancy, rate-limiting, timeouts-retries, observability |
| 11 | architecture | microservices, service-discovery, sagas, batch-stream |
| 12 | security | authentication, authorization, encryption |
| 13 | shipping | cicd, testing |
| 14 | whole-systems | hld-lld, design-url-shortener, design-news-feed, design-chat |

- [ ] Each task: lessons written → reviewed → `npm run build && npm test` PASS → Chrome check → commit.

### Task 15: Final

- [ ] Whole-branch review (most capable model) of Tasks 1–4 code and a sampled content review across modules; one fix wave; Chrome spot-check; finishing menu.
