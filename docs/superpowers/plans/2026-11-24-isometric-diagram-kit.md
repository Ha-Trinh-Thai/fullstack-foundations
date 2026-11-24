# Isometric Diagram Kit Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an isometric scene kit (`Scene`, `Block`, `Cubes`, `Crowd`, `Tiles`, `Zone`, `Link`, `Tag`, `Note`, `Stat`) animated with Motion, and rebuild the Big-O and Napkin Math lessons with it.

**Architecture:** `Scene` is a step diagram like `Diagram`: the reader's stage keeps it mounted, so each step's new children reconcile by `id`. `Scene` reads every child's target footprint from props (static `iso` descriptors on each component, like today's `sizeOf`), owns one set of Motion values per id (a registry in context), springs them to the new targets, and remembers the previous step's targets for Replay and the `Stat` flash. Pieces render from those live values, so `Link` and `Tag` follow moving ends. Pure math lives in `src/diagram/iso/geometry.ts`.

**Tech Stack:** React 18.3, TypeScript strict, `motion` (`motion/react`), SVG, CSS modules, Vitest 3 + jsdom + RTL.

**Spec:** `docs/superpowers/specs/2026-11-24-isometric-diagram-kit-design.md`

## Global Constraints

- No colour changes: only existing tokens (`--diagram-fill`, `--diagram-stroke`, `--diagram-hot`, `--diagram-down`, `--diagram-active`, `--diagram-done`, `--surface-*`, `--text`, `--text-muted`, `--border`, `--accent`). Hatched sides use `--accent`.
- No page layout change. The flat kit (`Diagram`, `Box`, `Arrow`, `Cells`, `Node`, `Edge`, `Label`, `Group`) keeps working and its tests stay green.
- All shapes and icons drawn fresh; nothing copied from the reference sites.
- `Cubes`/`Crowd` render at most 100 members; more is clamped with one console warning.
- Unknown ids in `Link`/`Tag` draw nothing and warn once (reuse `warnOnce` from `src/diagram/geometry.ts`).
- Pause stops flowing dots only. "Previous scene" = the scene last on screen (kept by the mounted `Scene`). First mount builds up from empty.
- Reduced motion: `MotionConfig reducedMotion="user"`, no dots, Replay disabled.
- Dependency: `motion@14.14.0` exact (no caret).
- Every commit ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. A `Link`/`Tag` whose end is a piece that is leaving (removed this step): it must not throw while the end's exit animation runs; the link disappears with it.
2. A step without a scene between two scene steps (stage unmounts `Scene`): the next scene builds up from empty without errors or stale registry entries.
3. `Cubes`/`Crowd` count going down then up again within a few steps: member keys stay stable, no duplicate keys.
4. Helper-scene fragments (`{servers(1)}`) inside `Scene`: flattened like the flat kit (`keyById`) so ids register and animate.
5. A scene at phone width (390px): the auto-framed view box keeps labels legible (content scales to fit, no horizontal scroll).

Each of these gets a test in the owning task (marked **RF n**).

---

### Task 1: Motion dependency, test setup, `Scene` counts as a step diagram

**Files:**
- Modify: `package.json` (add `"motion": "14.14.0"` to dependencies), `vitest.setup.ts`
- Modify: `src/content-index/steps.ts` (`isDiagram`), `src/content-index/buildIndex.ts:121`, `src/lesson/remark-steps.ts:62,67`
- Test: `src/content-index/parse.test.ts`, `src/content-index/buildIndex.test.ts`, `src/lesson/remark-steps.test.tsx`

**Interfaces:**
- Produces: `isDiagram(n)` true for JSX elements named `Diagram` **or** `Scene`. Error text: `has more than one <Diagram>/<Scene>`; intro warning text: `A <Diagram>/<Scene> before the first ## step is ignored (the intro has no stage)`.
- Produces: in tests, `MotionGlobalConfig.skipAnimations = true` (set in `vitest.setup.ts`, imported from `motion`), so animated values land on their targets synchronously.

- [ ] **Step 1: Write the failing tests**
  - `parse.test.ts`: `test('diagramsPerStep counts <Scene> like <Diagram>')` → `diagramsPerStep('## A\n<Scene />\n## B\n<Scene />\n<Diagram />')` equals `[1, 2]`.
  - `buildIndex.test.ts`: `test('a Scene and a Diagram in one step is an error')` → message matches `/One.*more than one <Diagram>\/<Scene>/`. Update the existing `more than one <Diagram>` assertion to the new text.
  - `remark-steps.test.tsx`: `test('a Scene is lifted into the stage and carried forward')` with a test `Scene` stub rendering `data-testid="scene-<id>"`: at step 2 (no own diagram) the last `setDiagram` call renders `scene-a`. And `test('two Scenes in one step fails compile')` rejects with `/more than one <Diagram>\/<Scene>/`.
- [ ] **Step 2: Run** `npx vitest run src/content-index src/lesson/remark-steps.test.tsx` — Expected: the new tests FAIL (Scene not recognised / old message).
- [ ] **Step 3: Implement** the `isDiagram` change and the two message changes; `npm install motion@14.14.0 --save-exact`; add `import { MotionGlobalConfig } from 'motion'; MotionGlobalConfig.skipAnimations = true;` to `vitest.setup.ts`. Update the build-error table row in `docs/authoring.md` to the new message.
- [ ] **Step 4: Run** `npm test` — Expected: all pass.
- [ ] **Step 5: Commit** `feat: Scene counts as a step diagram; add motion`

### Task 2: Pure isometric geometry

**Files:**
- Create: `src/diagram/iso/geometry.ts`
- Test: `src/diagram/iso/geometry.test.ts`

**Interfaces:**
- Produces (all exported from `geometry.ts`):
  - `C = 28` (px per floor unit). The value is the builder's call; tests use the functions, not literal pixel values.
  - `project(x: number, y: number, z = 0): { sx: number; sy: number }` — `sx = (x − y)·C·cos30°`, `sy = (x + y)·C·sin30° − z·C`.
  - `interface Footprint { x: number; y: number; z: number; w: number; d: number; h: number }`
  - `depthKey(f: Footprint): number` — larger = drawn later (nearer the viewer): `f.x + f.w + f.y + f.d + f.z * 0.01`.
  - `boxCorners(f): { top: Pt[4]; left: Pt[4]; right: Pt[4] }` screen polygons for the three visible faces.
  - `bounds(fs: Footprint[]): { minX; minY; maxX; maxY }` screen bounds of all corners; `frame(fs, pad = 24, min?: {w: number; d: number}): { x; y; width; height }` view box; empty input → a default box for a 8×8 floor.
  - `memberSlots(count: number, cols: number, max = 100): { slots: {x: number; y: number; z: number}[]; clamped: boolean }` — fills a `cols × cols` layer row-major, then stacks layers up (`z` + 1).
  - `staggerDelay(i: number, firstNew: number, step = 0.04, cap = 1): number` — `0` for `i < firstNew`, else `min((i − firstNew)·step, cap)`.
  - `changedStats(prev: Map<string,string>, next: Map<string,string>): Set<string>` — ids whose value differs from a previous entry (ids absent in `prev` count as changed only if `prev.size > 0`; on first mount everything is "new", not "changed").

- [ ] **Step 1: Write failing tests:** `project(1,0)` has `sx > 0` and `project(0,1)` has `sx < 0` with equal `sy`; `project(0,0,1).sy < project(0,0,0).sy`; `depthKey` orders `{x:0,y:0}` before `{x:2,y:0}`; `memberSlots(5, 2)` → 5 slots, slot 4 has `z: 1`, `clamped: false`; `memberSlots(150, 4).slots.length === 100` and `clamped: true`; `staggerDelay(3, 2)` = 0.04, `staggerDelay(1, 2)` = 0, `staggerDelay(200, 0)` = 1; `frame([])` has positive width/height; `frame` of a block at (10,10) contains its projected corners; `changedStats` cases (value changed, unchanged, first mount).
- [ ] **Step 2: Run** `npx vitest run src/diagram/iso/geometry.test.ts` — Expected: FAIL (module missing).
- [ ] **Step 3: Implement** the functions.
- [ ] **Step 4: Run** the same command — Expected: PASS.
- [ ] **Step 5: Commit** `feat(iso): projection, depth, framing and layout math`

### Task 3: `Scene`, registry, `Block`, `Zone`

**Files:**
- Create: `src/diagram/iso/Scene.tsx`, `src/diagram/iso/registry.ts`, `src/diagram/iso/Block.tsx`, `src/diagram/iso/Zone.tsx`, `src/diagram/iso/iso.module.css`, `src/diagram/iso/index.ts`
- Test: `src/diagram/iso/Scene.test.tsx`

**Interfaces:**
- Consumes: Task 2 geometry; `keyById` and `warnOnce` from `src/diagram/geometry.ts`.
- Produces:
  - Static descriptor on piece components: `type IsoPiece = { iso?: (props) => Footprint | null; layer?: 'floor' | 'links' | 'pieces' | 'overlay' | 'html' }`. `Block.iso = p => ({x,y,z:p.z??0,w:p.w??2,d:p.d??2,h:p.h??1})`; `Zone.iso` with `h: 0`, `layer: 'floor'`.
  - `registry.ts`: `useSceneValues(id): { x, y, z, w, d, h: MotionValue<number> } | undefined` and `SceneContext` holding `values: Map<string, ...>`, `targets: Map<string, Footprint>`, `playing: boolean`, `epoch: number`, `reduced: boolean`.
  - `Scene({ label, w, d, children })`: flattens children (`keyById`), collects footprints by id, creates missing Motion values set to the target (new pieces animate in via their own enter motion), and `animate(value, target, spring)` for existing ones (in `useLayoutEffect`). Removes registry entries only after their exit finishes (keep them while `AnimatePresence` holds the leaving node — **RF 1**). Renders `<div data-scene>` containing: an `<svg role="img" aria-label={label}>` with a floor-grid pattern, layers in order floor → links → pieces (sorted by `depthKey`) → overlay, each inside `<AnimatePresence>`; animated `viewBox` from `frame(...)`. SVG uses `width: 100%; height: auto` (**RF 5**).
  - `Block` renders `<g data-id data-variant data-status>`: three faces from `boxCorners` driven by live values; `hatched` variant fills the right face with a hatch pattern in `--accent`; `server`/`cache`/`queue`/`client` draw a small icon on the front face; `db` draws a cylinder; `label` text on the top face. Enter: inner `<motion.g initial={{ y: -4·C, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>` with a bouncy spring; exit: fade and lift.
  - `Zone`: dashed floor rhombus with `title` along its front edge; fades in/out.

- [ ] **Step 1: Write failing tests** in `Scene.test.tsx` (helper `byId(c, id)` = `[data-id="id"]`):
  - `Scene renders an svg labelled for screen readers`.
  - `Block renders data-id, variant and status, and its label`.
  - `pieces paint back to front`: Blocks at (4,0) and (0,0) given in that order → DOM order of `[data-id]` is `near-origin` first.
  - `same id keeps its DOM node across rerender` (render then `rerender` with the Block moved; `byId` returns the same element).
  - `removed id leaves the DOM` (after rerender without it, wrapped in `await waitFor`).
  - `helper fragments register ids` (**RF 4**): children `<>{[<Block id="a" …/>]}</></>`-style fragment; `byId(c,'a')` exists.
  - `unmount and remount builds a fresh scene` (**RF 2**): render, unmount, render again with a different block set → no errors, only new ids present.
  - `Zone draws on the floor layer before blocks`.
- [ ] **Step 2: Run** `npx vitest run src/diagram/iso` — Expected: FAIL.
- [ ] **Step 3: Implement** the files above.
- [ ] **Step 4: Run** `npx vitest run src/diagram/iso && npx tsc -b` — Expected: PASS, no type errors.
- [ ] **Step 5: Commit** `feat(iso): Scene with motion registry, Block and Zone`

### Task 4: `Cubes`, `Crowd`, `Tiles`

**Files:**
- Create: `src/diagram/iso/Cubes.tsx`, `src/diagram/iso/Crowd.tsx`, `src/diagram/iso/Tiles.tsx`
- Test: `src/diagram/iso/members.test.tsx`

**Interfaces:**
- Consumes: `memberSlots`, `staggerDelay`, registry values for the group's position.
- Produces:
  - `Cubes({ id, x, y, z=0, count, cols=4, tone: 'plain'|'hatched' })`, footprint `w = d = min(cols, count)`, `h = layers`. Members keyed `${id}:${i}`, rendered as unit cubes `data-member`; members `i ≥ previousCount` drop in with `staggerDelay(i, previousCount)`. Clamp warns once: `<Cubes id="x">: count N clamped to 100`.
  - `Crowd({ id, x, y, count, cols=4 })` same rules; members are small people (head circle + body) `data-member`.
  - `Tiles({ id, x, y, values, highlight=[], pointers={} })`, footprint `w = values.length, d = 1`. Tile `i` is `data-tile={i}` with `data-on` when highlighted (raised by 0.25 units); pointer pins are `data-pointer={name}` placed above their index and keyed by name so they glide.

- [ ] **Step 1: Write failing tests:** `Cubes renders count members`; `Cubes count down then up keeps unique keys` (**RF 3**: rerender 6 → 3 → 8; 8 members, no React duplicate-key warning — spy on `console.error`); `Cubes clamps above 100 and warns once`; `Crowd renders count people`; `Tiles highlights and pointers` (`data-on` on index 2; pointer `mid` exists and after rerender with `mid: 4` the same node is used).
- [ ] **Step 2: Run** `npx vitest run src/diagram/iso/members.test.tsx` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx vitest run src/diagram/iso` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(iso): Cubes, Crowd and Tiles`

### Task 5: `Link` and `Tag` that follow live positions, flowing dots

**Files:**
- Create: `src/diagram/iso/Link.tsx`, `src/diagram/iso/Tag.tsx`
- Test: `src/diagram/iso/links.test.tsx`

**Interfaces:**
- Consumes: `useSceneValues(id)`, `project`, `SceneContext.playing/reduced`.
- Produces:
  - `Link({ from, to, id?, label?, packets?: boolean | number, status='normal'|'failed' })`, `layer: 'links'`, `data-id = id ?? "from->to"`. Path from the floor-centre of `from`'s footprint to the nearest edge of `to`'s footprint, computed with `useTransform` over both ends' live values; arrowhead marker. `packets` (true = 1.5 dots/s, number = dots/s) draws `data-packet` circles advanced with `useAnimationFrame` only while `playing && !reduced`; `failed` dots turn `--diagram-down` and fade at the end. Draws in with `pathLength` 0 → 1.
  - `Tag({ for: string, tone='plain'|'hot'|'down'|'good', children })`, `layer: 'overlay'`, a pill above the target's top face, following its live values; pops in with scale.
  - Missing end → `warnOnce('<Link from="a" to="b">: unknown id "b"')` / `'<Tag for="x">: unknown id "x"'` and render nothing.

- [ ] **Step 1: Write failing tests:** `Link connects two blocks` (path `d` starts at `from`'s projected floor centre — compare with `project` of the footprint centre); `Link follows a moved block` (rerender with `to` moved; `d` changes); `Link to an unknown id warns once and renders nothing`; `Link whose end is leaving does not throw` (**RF 1**: rerender removing the `to` block and the link together; no error); `packets render dots, none under reduced motion` (mock `matchMedia` to reduce); `Tag sits above its block and warns on unknown id`.
- [ ] **Step 2: Run** `npx vitest run src/diagram/iso/links.test.tsx` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx vitest run src/diagram/iso` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(iso): links and tags that follow moving pieces`

### Task 6: `Stat`, `Note`, Replay and Pause

**Files:**
- Create: `src/diagram/iso/Stat.tsx`, `src/diagram/iso/Note.tsx`
- Modify: `src/diagram/iso/Scene.tsx`, `iso.module.css`
- Test: `src/diagram/iso/controls.test.tsx`

**Interfaces:**
- Consumes: `changedStats`; Scene's remembered previous targets.
- Produces:
  - `Stat({ id, label, value })`, `layer: 'html'`: rendered by `Scene` in a `<dl data-stats>` row above the svg, each `data-stat={id}`; `data-changed="true"` when `changedStats` flags it, re-triggering a CSS flash (`@keyframes`, disabled under reduced motion).
  - `Note({ title, corner='bottom-right', children })`, `layer: 'html'`: an `<aside>` absolutely placed over the scene corner (stacks below the svg under 600px width).
  - Scene controls: `<button>Replay</button>` and `<button>Pause</button>`/`<button>Play</button>` (`aria-pressed`). Replay: set every value that existed in the previous scene to its previous target without animation, remount pieces new since then (bump `epoch`, included in their keys) so they drop again, re-flash changed stats, then animate to current targets. With no previous scene, replay from empty. Under reduced motion Replay is `disabled`.

- [ ] **Step 1: Write failing tests:** `Stats render above the scene`; `a changed stat is flagged on the next scene, an unchanged one is not`; `first scene flags nothing as changed`; `Note renders title and text`; `Pause toggles to Play and stops dots` (dots keep their position over two `act` frames — use `vi.useFakeTimers()` and advance); `Replay re-mounts pieces new since the previous scene` (a block added in the second scene gets a new DOM node after Replay; a block present in both keeps its node); `Replay is disabled under reduced motion`.
- [ ] **Step 2: Run** `npx vitest run src/diagram/iso/controls.test.tsx` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test && npx tsc -b && npm run lint` — Expected: all pass, clean.
- [ ] **Step 5: Commit** `feat(iso): stats, notes, replay and pause`

### Task 7: Wire into MDX and document

**Files:**
- Modify: `src/mdx/components.ts`, `docs/authoring.md`, `README.md`
- Create: `src/lesson/fixtures/iso-scene.mdx`
- Test: `src/lesson/iso-scene.test.tsx`

**Interfaces:**
- Produces: `mdxComponents` includes `Scene, Block, Cubes, Crowd, Tiles, Zone, Link, Tag, Note, Stat` (no name clashes with the flat kit).

- [ ] **Step 1: Write the failing test** `iso scene lesson renders through the reader`: compile the fixture (two steps, second step moves a block and adds a Stat) with the real `mdxComponents` inside a `ReaderContext` like `authoring-snippet.test.tsx`; at step 2 the stage element renders `[data-scene]`, the moved block, and the stat. Add a helper-scene export in the fixture (`import { Block } from '/src/diagram/iso'`) to prove the documented pattern.
- [ ] **Step 2: Run** `npx vitest run src/lesson/iso-scene.test.tsx` — Expected: FAIL (components missing).
- [ ] **Step 3: Implement** the component map; write the **Scenes** section in `docs/authoring.md` (coordinates, each component's props as a table, animation rules, Replay/Pause, helper scenes, limits) and one README line.
- [ ] **Step 4: Run** `npm test` — Expected: PASS.
- [ ] **Step 5: Commit** `feat: isometric scenes available in lessons, documented`

### Task 8: Rebuild Big-O and Napkin Math

**Files:**
- Modify: `content/generic-cs/foundations/big-o.mdx`, `content/system-design/foundations/napkin-math.mdx`

- [ ] **Step 1: Big-O.** Steps: count steps not seconds (four labelled `hatched` platforms O(1), O(log n), O(n), O(n²) with `Cubes` piles for n = 2: 1, 1, 2, 4); double the input (n = 4: 1, 2, 4, 16); double again (n = 8: 1, 3, 8, 64); then `Tiles` steps for O(1) indexing, O(n) scan, O(log n) binary search with `lo/mid/hi` pointers; keep the "Keep only what dominates" step. `Stat`s: `n` and steps per complexity. Original wording, keep callouts.
- [ ] **Step 2: Napkin Math.** `Crowd` of users and one server `Block`; Stats Daily users / Avg req/s / Peak req/s / Servers / Storage per year filling in step by step; a `Zone` "web tier" where servers multiply to 9 with a load balancer; `Link`s with `packets`; a `db` block for storage; `Tag` "80%" on the hot server at peak; a `Note` with the arithmetic. Numbers unchanged from the current lesson (2,000 avg, 6,000 peak, 9 servers, ~550 TB/yr).
- [ ] **Step 3: Run** `npm run build && npm test` — Expected: build succeeds (content validated), tests pass.
- [ ] **Step 4: Commit** `content: Big-O and Napkin Math as isometric scenes`

### Task 9: Browser check

- [ ] **Step 1:** `npm run dev`; in Chrome open `#/generic-cs/big-o/1` and `#/system-design/napkin-math/1` at 1280px and 390px, light and dark. Check: blocks drop in on arrival; stepping forward/back moves pieces with links attached; cubes drop staggered; view re-frames; stats flash; dots flow; Pause/Play; Replay; no console errors; no horizontal scroll at 390px.
- [ ] **Step 2:** Fix anything found test-first (add the failing test to the owning test file, then fix), `npm test && npm run build && npm run lint`.
- [ ] **Step 3: Commit** any fixes `fix(iso): browser check findings`.
