# Foundations — personal course site (design)

Date: 2026-11-24 · Status: draft, awaiting approval

## Intent

A personal study site, inspired by two sites by Dilum Sanjaya:
- Algo Lab: https://byte-sized-algorithms.vercel.app/
- System Design: https://designed-to-scale.vercel.app/

Both teach through **short lessons made of numbered steps**. Each step pairs a
little prose with an **animated diagram** and **callout cards** ("Cost",
"Watch out", "Rule of thumb"). The owner wants the same format for their own
full-stack fundamentals study, split into **four tracks**:

1. **Generic CS:** data structures and algorithms
2. **Frontend:** frontend fundamentals
3. **Backend:** backend fundamentals
4. **System Design:** distributed systems and scaling

**Why:** the site is the owner's own study notes. They add a lesson whenever
they learn a topic. Success means writing a new lesson is quick: create one
file, write the steps, drop in diagram components, and it appears in the site.

## Goals

- One site with 4 tracks → modules → lessons → steps.
- Lessons are MDX files. Adding a file is enough to publish a lesson (no
  registry to edit by hand).
- Step-through reading: one step at a time, with prev/next buttons, keyboard
  arrows, and a deep link per step (`#/system-design/napkin-math/3`).
- A small diagram kit of React SVG components that lessons compose per step.
- Callout component with a fixed set of kinds.
- Syllabus stubs: the outlines from both reference sites, plus proposed FE and
  BE outlines, exist as `status: stub` lessons so the owner can see the whole
  map and fill it in over time.
- Progress (lessons completed, last step viewed) and theme are stored in
  localStorage.
- Light and dark theme.

## Non-goals

- No backend, accounts, comments, search server or CMS.
- No translations (the reference site supports 20 languages; we don't).
- No quizzes or code playgrounds in v1 (they can be added later as MDX
  components).
- Isometric 3D-looking diagrams are not in v1. The kit starts as flat SVG, and
  an isometric look is a later enhancement.

## Anti-goals

- **Copying the reference sites' lesson text, diagrams, art or code.** There
  is no open-source license. We use only their *outline* (topic names and
  order) as a syllabus. All lesson prose and diagrams are written fresh.
- Authoring friction: if writing a lesson requires touching app code or
  writing large data objects, the design has failed.

## Constraints

- Static site: `npm run build` produces static files that can go to any host
  (Vercel, GitHub Pages) or just run locally. Hash routing, so no server
  rewrites are needed.
- Node 22, npm.
- The project lives in `/Users/trinhthaiha/Desktop/Others/Foundations FullStack`
  (currently empty, not a git repo; we `git init` it).

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | React + TypeScript + Vite, lessons as MDX with embedded diagram components | Quick to write lessons; diagrams are reusable components; the diagram kit is the main up-front cost |
| B | Plain JS, lessons as JS data objects driving a scene engine (how the reference sites work) | Closest to the original look; writing lessons is slow data entry |
| C | Astro Starlight / VitePress + custom steps component | Fastest setup; feels like docs, not step-through lessons; the framework limits customization |

The owner picked **A**.

## Design

### Tech (owner chose React + MDX; the rest is my call)

- Vite + React 18 + TypeScript (strict).
- `@mdx-js/rollup` for MDX, plus `remark-frontmatter` and
  `remark-mdx-frontmatter` so frontmatter is exported as data.
- `react-router-dom` with `createHashRouter`.
- Styling: plain CSS with CSS custom properties (design tokens) and CSS
  modules per component. No UI framework, which keeps the look custom.
- Tests: Vitest + React Testing Library.
- Lint/format: ESLint + Prettier.

### Content model

```
content/
  generic-cs/
    _track.yaml          # title, description, color, module list (id, title, order)
    foundations/
      big-o.mdx
      recursion.mdx
    arrays-strings/
      two-pointers.mdx
  frontend/ …
  backend/ …
  system-design/ …
```

- **Track**: a folder plus `_track.yaml`, which holds the track title, color,
  and the ordered list of modules (`id`, `title`).
- **Module**: a subfolder whose name is the module id.
- **Lesson**: one `.mdx` file. The slug is the file name, and it must be
  unique within its track.
- **Lesson frontmatter**:
  ```yaml
  title: Napkin Math
  order: 3                 # position within the module
  summary: Turn a product idea into servers and terabytes.
  minutes: 10              # optional
  level: beginner          # beginner | intermediate | advanced, optional
  status: stub             # stub | draft | ready
  ```
- **Steps**: each `##` heading in the MDX body starts a step. The heading text
  is the step title. Content before the first `##` is the lesson intro (step 0,
  shown as the lesson's landing screen with the summary and a step list).
- Step splitting is done by a small remark plugin at build time. It wraps each
  `##` section in `<Step title="…">`, so the reader can render one step at a
  time without parsing anything at runtime.
- Discovery: `import.meta.glob('/content/**/*.mdx', { eager: false })` for the
  lesson components, plus an eager glob of frontmatter and `_track.yaml` to
  build the sidebar index. Adding a file is enough to publish a lesson.
- `stub` lessons appear greyed out in the sidebar. They open a "not written
  yet" page that shows the summary. `draft` lessons show a small "draft" badge.

### Lesson page

```
┌ topbar: Foundations ▸ System Design ▸ Napkin Math        [theme] ┐
├ sidebar ─────────┬ stage ─────────────────────────────────────────┤
│ ▸ Generic CS     │  ┌ diagram (SVG) ─────────────────────────┐    │
│ ▾ System Design  │  │                                         │    │
│   01 Foundations │  └─────────────────────────────────────────┘    │
│    ✓ Request…    │  Step 2 of 5 · Size for the peak               │
│    ● Napkin Math │  prose …                                        │
│   02 Scaling     │  [Rule of thumb] Peak ≈ 2–3× average           │
│ ▸ Frontend       │                                                 │
│ ▸ Backend        │  ● ● ○ ○ ○        ‹ prev   next ›              │
└──────────────────┴─────────────────────────────────────────────────┘
```

- Routes: `#/` (home: the 4 track cards with progress), `#/:track` (track
  overview: modules and lessons), `#/:track/:lesson` (lesson intro),
  `#/:track/:lesson/:step` (step N, 1-based).
- Keys: ← / → move between steps. On the last step, "next" goes to the next
  lesson in the track.
- Reaching the last step marks the lesson completed. A "mark incomplete"
  control undoes it.
- Below about 960px wide, the sidebar becomes a drawer and the diagram stacks
  above the text.

### Diagram kit (v1, flat SVG)

The `<Diagram>` component is an SVG canvas with a fixed viewBox and a grid
coordinate system. Children are primitives placed on that grid:

- `Box` (server, client, db, cache, queue variants, with label and status:
  normal/hot/down)
- `Arrow` (from/to by id, optional label, animated "packet" dots)
- `Cells` (an array or string as a row of cells, with highlight/pointer
  markers; for algorithms)
- `Node` / `Edge` (trees and graphs)
- `Label`, `Group` (a zone with a title)

Lessons animate by rendering a different diagram per step. Elements that keep
the same `id` across steps transition smoothly between positions and states
(CSS transitions on transform, opacity and color). There is no imperative
animation API in v1.

**How a step's diagram reaches the stage** *(my call)*:
- Each step has **zero or one** `<Diagram>`. Two or more in one step is a
  build-time error.
- The remark step plugin **lifts** the step's `<Diagram>` out of the prose and
  passes it to `<Step diagram={…}>`. The reader renders it in **one persistent
  diagram area** that stays mounted across steps. React keeps primitives keyed
  by their `id`, so the same `id` keeps the same DOM node and CSS transitions
  fire.
- **A step with no diagram keeps showing the previous step's diagram.** If no
  step so far has a diagram (e.g. a prose-only lesson), the diagram area is
  hidden and the prose takes the full width.
- Each `<Diagram>` is a **complete scene**: the author restates the whole
  diagram for each step (copy-paste the previous one and change what moves).
  Steps that only patch the previous scene are deliberately *not* in v1
  (merging diagram state is a bigger piece of work). Recurring scenes can be
  pulled into a small local component in the lesson file to cut repetition.

### Callouts

`<Callout kind="…">`, with `kind` ∈ `cost | watch-out | rule | insight |
remember | in-real-life`. Each kind has a fixed label and color.

### Progress & theme

- localStorage keys use the prefix `foundations:`: `theme`, and
  `progress` = `{ [trackId/lessonSlug]: { done: boolean, lastStep: number } }`.
- Every read and write is wrapped in try/catch, so the site works without
  storage.
- The theme follows the system preference until the owner picks one. A small
  inline script in `index.html` sets the theme before first paint to avoid a
  flash.

### Syllabus stubs

- **Generic CS:** the Algo Lab chapter list: Foundations (Big-O, Memory &
  Pointers, Recursion, Divide & Conquer), Arrays & Strings, Linked Lists,
  Stacks & Queues, Hashing, Trees, Heaps, Graphs, Sorting & Searching, Greedy,
  Backtracking, Dynamic Programming, Bit Manipulation, Hard Problems.
  *(my call)* Each chapter gets 3–6 stubs named after **standard textbook
  topics** for that chapter (e.g. Trees: Binary Trees, Tree Traversals, Binary
  Search Trees, Balanced Trees, Tries). The builder writes these from general
  CS knowledge and does not copy Algo Lab's lesson list. Where Algo Lab used a
  standard name (Two Pointers, Sliding Window, LRU Cache), it naturally
  overlaps.
- **System Design:** the 9 modules and 40 topic names from designed-to-scale
  (Foundations, Scaling, Data & Storage, Communication, Reliability,
  Architecture, Security, Shipping, Whole Systems).
- **Frontend** (proposed, the owner edits freely):
  1. How the Web Works: URL to pixels, HTML, the DOM
  2. CSS: box model, layout (flex/grid), cascade
  3. JavaScript Runtime: event loop, closures, async/promises
  4. Browser APIs: events, storage, fetch
  5. Rendering & Performance: critical path, reflow/repaint, Core Web Vitals
  6. Components & State: React model, state, effects
  7. Accessibility
  8. Tooling: bundlers, modules, TypeScript
- **Backend** (proposed):
  1. HTTP: request/response, methods, status codes, headers, cookies
  2. APIs: REST design, validation, errors, versioning
  3. Databases: SQL basics, joins, indexes, transactions (single DB)
  4. Auth in an app: sessions vs tokens, password hashing
  5. Server Runtime: processes, threads, concurrency, Node event loop
  6. Caching in an app, background jobs
  7. Testing & Observability for one service
- **Line between Backend and System Design:** Backend covers what happens
  inside one service and one database. System Design covers what happens once
  there are many machines. Overlapping topics (caching, auth, transactions)
  live in both tracks at those two different levels.

### Seed content

So the engine is proven end to end, v1 ships **two fully written sample
lessons**, written fresh, not copied:
- `generic-cs/foundations/big-o.mdx` (uses `Cells`)
- `system-design/foundations/napkin-math.mdx` (uses `Box` and `Arrow`)

Every other lesson is a stub.

### Repo layout

```
src/
  app/            # router, layout, sidebar, topbar
  lesson/         # step reader, remark step plugin, progress hooks
  diagram/        # Diagram kit primitives
  mdx/            # Callout and the MDX components map
  content-index/  # glob loading, track/module/lesson index, validation
  styles/         # tokens.css, themes
content/          # the 4 tracks
docs/             # this spec, plans, and an "authoring a lesson" guide
```

### Validation

*(my call)* Validation runs **in Node**, as a small Vite plugin that reads
`content/` and the YAML directly. It runs at dev-server start, on content file
changes (shown as the Vite error overlay), and at `npm run build`, where any
error **fails the build**. It checks: duplicate slugs within a track, a module
folder not listed in `_track.yaml`, missing `title` or `order`, an invalid
`status`, and more than one `<Diagram>` in a step. The same plugin emits the
content index (tracks → modules → lesson metadata) as a virtual module that
the app imports. The validation logic is a pure function with unit tests.

A module that is **listed in `_track.yaml` but has no folder or lessons is
valid**. It shows in the sidebar as "coming soon".

## Left to the builder

- Exact visual design (palette, typography, spacing), within these limits:
  calm, readable, works in both themes, each track has its own accent color.
- Transition timing and easing details.
- Exact grid size of the diagram coordinate system.
- How the YAML is parsed (the `yaml` package inside the validation plugin).
- How many lessons each FE/BE module gets, whether "next" skips stubs, how
  resume works from the home page, and the Vite `base` path.
