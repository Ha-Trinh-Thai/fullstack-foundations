# Reference Look Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the site to the reference's palette, font, page frame and icon style, rebuild the isometric kit's shapes (soft cubes, slabs, routed links, richer tags/stats), add our own device drawings, tune motion, and keep all 100 lessons working and readable.

**Architecture:** Existing token names are re-pointed to the new palette (plus new palette tokens) so components follow; targeted component edits add Lucide icons and new UI details. Kit props stay backward compatible: new looks come from new geometry/CSS, new optional props (`route`, `dashed`, `icon`, `meter`, `variant="platform"|"person"`), and a `DiagramDefaults` context the lesson page fills from the track (System Design → elbow links). Device drawings are our own SVG paths projected with the existing isometric helpers.

**Tech Stack:** React 18.3, TypeScript strict, MDX 3, Motion 14, Vitest 5 + RTL, `lucide-react` (ISC), `@fontsource/jetbrains-mono` (OFL).

**Spec:** `docs/superpowers/specs/2026-11-27-reference-look-design.md`

## Global Constraints

- Palette values exactly as the spec's table (light and dark); font JetBrains Mono, self-hosted; card radius 12px; hard shadow `1.5px 2.5px 0 var(--drop)`.
- Never copy the reference's files, SVG paths, drawings, name, logo, byline or wording. Icons: Lucide only (or our own drawings).
- Kit prop API backward compatible; behaviour tests (enter/move/exit, Replay, Pause, links follow, keyed tiles, pins) stay green. Tests asserting exact old geometry/icon paths may be updated on purpose — say so in the commit.
- No top bar; theme toggle and `prefers-color-scheme` behaviour unchanged.
- Link route default: `elbow` in System Design lessons, `straight` everywhere else; per-Link `route` overrides.
- Block top-face icon only when the top face is ≥ 1.5 × 1.5 units.
- Body text contrast WCAG AA in both themes.
- Lesson edits allowed only for layout (positions, `screen()` coordinates, per-Link `route`); never text or states.
- Commits end with the Co-Authored-By trailer from the committer's own system reminder.

## Review Focus

1. Dark mode: every new fill/outline/text pairing readable (no dark-on-dark labels on role fills).
2. Elbow links between pieces that are aligned on one floor axis (a straight segment, no zero-length corner), and between pieces that move: the routed path and its packets follow during the move.
3. Replay/Pause and reduced motion still work with the new shapes and routes (no tween left running, dots hidden under reduced motion).
4. Existing lessons with small Blocks (`w=d=1`): no icon, label still readable; a person/device variant on a 1×1 footprint doesn't overflow.
5. Phone width (390px): stat cards with icons wrap without page horizontal scroll; course tree folder icons don't push text.

---

### Task 1: Theme, font and icon foundation

**Files:** Modify `src/styles/tokens.css`, `src/styles/global.css`, `src/main.tsx` (font import), `package.json`. Create `src/ui/Icon.tsx` (thin wrapper over lucide-react: `<Icon name size />` with `aria-hidden` default) and `src/styles/tokens.test.ts`.

**Interfaces — Produces:** CSS tokens `--paper --paper-2 --sheet --card --card-2 --line --line-soft --line-strong --edge --ink --ink-2 --muted --muted-2 --green --green-2 --green-3 --green-tile --violet --violet-tile --orange --mint --rust --rust-2 --drop --pop-shadow --radius` in `:root` and `:root[data-theme='dark']`; existing `--bg --surface --surface-2 --text --text-muted --border --focus --diagram-* --track-* --callout-*` re-pointed to them; `--font-sans` and `--font-mono` = JetBrains Mono stack. `Icon` component: `({ name: keyof typeof lucide icons subset, size?: number, className?, title? })`.

- [ ] **Step 1: Failing tests:** tokens.test.ts parses tokens.css and asserts every palette token above exists in both blocks with the spec's exact hex values; `--bg` resolves to `var(--paper)` (or the same hex); Icon renders an `<svg aria-hidden="true">` and a `title` makes it `role="img"`.
- [ ] **Step 2:** `npx vitest run src/styles src/ui` — Expected: FAIL.
- [ ] **Step 3: Implement**; `npm i lucide-react @fontsource/jetbrains-mono`; import the font weights 400/600/700 in main.tsx.
- [ ] **Step 4:** `npm test && npx tsc -b && npx eslint src && npm run build` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(theme): reference palette, JetBrains Mono, Lucide icon wrapper`

### Task 2: Page frame restyle with icons

**Files:** Modify `src/app/Sidebar.tsx`, `src/app/Layout.module.css`, `src/app/Topbar.tsx` (style only, no new tabs), `src/lesson/LessonHeader.tsx`, `Stepper.tsx`, `StepCard.tsx`, `LearnCard.tsx`, `LessonPage.module.css`, `src/mdx/Callout.tsx` + css, `src/diagram/iso/Scene.tsx` (Replay/Pause buttons with icons), `src/diagram/iso/Stat.tsx`. Tests: extend `src/app/shell.test.tsx`, `src/lesson/reader.test.tsx`, `src/mdx/Callout.test.tsx`.

**Interfaces — Consumes:** Task 1 tokens and `Icon`. **Produces:** sidebar module rows with `data-folder-color` (index into a 6-colour palette cycle) and a folder icon; track header icon per track (`TRACK_ICONS` map); progress footer card; chips with icons (clock, gauge, list-ordered); Replay (`rotate-ccw`) / Pause (`pause`/`play`) pill buttons; StepCard kind badge pill and `Next` pill with `arrow-right`; keyboard hints as `<kbd>`; Callout kinds each with an icon; `Stat` optional `icon` prop and `data-changed` → green left bar.

- [ ] **Step 1: Failing tests:** sidebar renders a folder icon per module with `data-folder-color` cycling 0..5; chips contain svg icons; Replay/Pause buttons contain icons and keep their accessible names; `<Stat icon="clock" …>` renders an icon; a changed Stat has `data-changed`; each Callout kind renders an icon; keyboard hints are `<kbd>` elements.
- [ ] **Step 2:** `npx vitest run src/app src/lesson src/mdx src/diagram/iso` — Expected: FAIL.
- [ ] **Step 3: Implement** (CSS uses the new tokens; outlined pills with hard shadow; 12px cards).
- [ ] **Step 4:** `npm test && npx tsc -b && npx eslint src && npm run build` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): reference page frame — folder icons, icon chips, pill buttons, stat icons`
- [ ] **Step 6 (controller):** Chrome side-by-side with the reference at 1440px and 390px, light and dark; layout fixes back to this task.

### Task 3: Kit — soft cubes, role fills, Lucide top-face icons, platform slab

**Files:** Modify `src/diagram/iso/Block.tsx`, `iso.module.css`, `geometry.ts` (rounded top-face path helper), `Tiles.tsx`, `Cubes.tsx`, `Zone.tsx`, `docs/authoring.md`. Test: `src/diagram/iso/kit-look.test.tsx` (new); update `kit-extras.test.tsx` icon assertions if they test old paths.

**Interfaces — Produces:** `geometry.roundedTop(f: Footprint, r: number): string` (SVG path of the top face with rounded corners); Block `data-variant` fills from a `ROLE_FILL` map (CSS custom properties per variant, light/dark); `Block variant="platform"` (low slab, default `h=0.3`); top-face Lucide icon group `data-icon="<name>"` drawn only when `w ≥ 1.5 && d ≥ 1.5`, mapped with an isometric `transform="matrix(...)"`; statuses use palette colours (done → green-3, hot → rust/orange, down → rust dashed, active → a palette blue added in Task 1 if needed — record the hex in the commit).

- [ ] **Step 1: Failing tests:** `roundedTop` returns a closed path with arc/curve commands and the four corners inside the footprint; a 2×2 server Block renders `[data-icon="server"]` with a matrix transform; a 1×1 Block renders no `[data-icon]` but keeps its label; `variant="platform"` renders with `data-variant="platform"` and height 0.3; every existing variant still renders.
- [ ] **Step 2:** `npx vitest run src/diagram/iso` — Expected: FAIL.
- [ ] **Step 3: Implement**; thick edge outline (~2px), warm fills for Tiles/Cubes/Zone.
- [ ] **Step 4:** `npm test && npx tsc -b && npx eslint src && npm run build` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(iso): soft cubes with role fills, top-face Lucide icons, platform slab`

### Task 4: Kit — routed and dashed links, per-track default

**Files:** Modify `src/diagram/iso/Link.tsx`, `geometry.ts` (`elbowRoute`), `Legend.tsx`, `iso.module.css`, `Scene.tsx`; create `src/diagram/iso/DiagramDefaults.tsx`; modify `src/lesson/LessonPage.tsx` (provide defaults from the lesson's track). Test: extend `src/diagram/iso/links.test.tsx`.

**Interfaces — Produces:** `geometry.elbowRoute(a: Pt3, b: Pt3, radius: number): { d: string; length: number; at(t: number): Pt }` (floor path along x then y with one rounded corner; straight when aligned on an axis); `DiagramDefaultsContext` `{ linkRoute: 'straight' | 'elbow' }` default `straight`; LessonPage provides `elbow` when `trackId === 'system-design'`; Link props `route?`, `dashed?`; packets move along `at(t)`; legend dot colours from the palette (request orange, response green, handshake outlined, event muted, data violet).

- [ ] **Step 1: Failing tests:** `elbowRoute` for (0,0)→(4,3) has two segments joined by a curve and `length` ≈ 4 + 3 − corner saving; for (0,0)→(4,0) it is a single straight segment; a Link inside `DiagramDefaultsContext elbow` renders a path containing a curve command, while `route="straight"` overrides; `dashed` sets `stroke-dasharray`; packets' positions lie on the route at t = 0, 0.5, 1; links still follow moving ends (existing tests stay green).
- [ ] **Step 2:** `npx vitest run src/diagram/iso src/lesson` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** `npm test && npx tsc -b && npx eslint src && npm run build` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(iso): elbow-routed and dashed links, System Design defaults to elbow`

### Task 5: Kit — Tag icon/meter, Note style

**Files:** Modify `src/diagram/iso/Tag.tsx`, `Note.tsx`, `iso.module.css`, `docs/authoring.md`. Test: extend `kit-look.test.tsx`.

**Interfaces — Produces:** Tag props `icon?: string` (Lucide name, drawn before the text, counted in the pill width) and `meter?: number` (0..1, a small bar after the text; clamped, with `aria-label` "N%"); outlined pill with hard shadow; Note card styled to the palette.

- [ ] **Step 1: Failing tests:** `<Tag icon="globe">x</Tag>` renders an icon and widens the pill; `meter={0.3}` renders a bar 30% full and `aria-label="30%"`; meter values outside 0..1 are clamped; plain Tags unchanged in structure.
- [ ] **Step 2:** `npx vitest run src/diagram/iso` — Expected: FAIL.
- [ ] **Step 3–4:** Implement; `npm test && npx tsc -b && npx eslint src && npm run build` — PASS.
- [ ] **Step 5: Commit** `feat(iso): tags with icon and meter, restyled notes`

### Task 6: Device drawings

**Files:** Create `src/diagram/iso/drawings.tsx` (our own isometric drawings: client/laptop, phone, browser, person, server, db, cache, queue, cdn, worker, bucket, lock, dns, gateway); modify `Block.tsx` (variants `client|phone|browser|person` use drawings and sit on a platform slab; others keep Lucide top-face icons), `Crowd.tsx` (members use the person drawing), `docs/authoring.md`. Test: `src/diagram/iso/drawings.test.tsx`.

**Interfaces — Produces:** `DRAWINGS: Record<DrawingName, (f: Footprint) => ReactNode>`; `Block variant="person"`; drawings scale to the footprint and stay inside it.

- [ ] **Step 1: Failing tests:** each drawing renders `[data-drawing="<name>"]` within the block's projected bounds for footprints 1×1 and 2×2; `variant="client"` renders a platform slab under the laptop; Crowd members render person drawings and the member count is unchanged.
- [ ] **Step 2:** `npx vitest run src/diagram/iso` — Expected: FAIL.
- [ ] **Step 3–4:** Implement (fresh drawings in the reference style; never traced); `npm test && npx tsc -b && npx eslint src && npm run build` — PASS.
- [ ] **Step 5: Commit** `feat(iso): our own device drawings in the reference style`
- [ ] **Step 6 (controller):** Chrome side-by-side of kit pieces vs the reference, light and dark.

### Task 7: Motion tuning (controller-led)

- [ ] Compare in Chrome, side by side, enter / move / exit / dots / Replay with the reference; adjust `MOVE`, `EXIT`, drop height, stagger and dot speed in `src/diagram/iso/registry.ts`; record before/after values in the commit message; existing behaviour tests stay green. Commit `feat(iso): motion tuned to the reference feel`.

### Task 8: Lesson layout pass (all 100 lessons)

- [ ] Controller: full Chrome walk (no crash, no console warning), then a visual pass per module in both themes. List overlaps/unreadable scenes caused by the new shapes/routes per lesson; dispatch fixers (one per module, layout-only edits: positions, `screen()` coordinates, per-Link `route`); re-check. Commit per module `content: layout pass — <module>`.

### Task 9: Final

- [ ] Whole-branch review (most capable model); one fix wave; scoped re-review; full Chrome walk; finishing menu.
