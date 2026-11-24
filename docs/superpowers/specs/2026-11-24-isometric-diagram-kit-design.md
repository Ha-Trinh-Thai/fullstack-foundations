# Isometric diagram kit (design)

Date: 2026-11-24 · Status: draft, awaiting approval · Builds on
`2026-11-24-foundations-course-site-design.md`

## Intent

The owner looked at the two reference sites (Algo Lab, System Design by Dilum Sanjaya) and wants
lesson diagrams that **look and move like theirs**: an isometric "3D" scene on a tilted floor grid,
where blocks drop in, piles of cubes grow, servers multiply, dots flow along links, and number
cards fill in as the lesson goes on.

**Why:** the animation is what makes a step click. The flat 2D boxes we have now explain less and
are less fun to study with.

Observed on the reference sites (Chrome, 2026-11-24):
- Algo Lab: isometric SVG, cream blocks with striped (hatched) accent sides, labelled platforms,
  cubes that fall onto platforms, the scene re-framing (zooming) as it grows.
- System Design: isometric SVG, rounded server blocks with icons, a crowd of small people, database
  cylinders, dashed floor zones, links with moving request dots, a summary card inside the scene,
  a row of number cards (Daily users, Peak req/s, Servers …) that flash when they change,
  Replay and Pause buttons.

## Goals

- A new set of MDX components for isometric scenes, usable in any lesson without imports.
- Same authoring model as today: **each step holds one complete scene; a piece that keeps its
  `id` animates to its new state**; a new `id` enters with an animation; a missing one leaves.
- Enter motions: blocks drop from above with a small bounce; extra cubes/people drop in one after
  another; links draw in; tags pop.
- Links stay attached to their ends **while** the ends move (fixes the deferred "arrows jump"
  minor for scenes).
- Request dots flow along links continuously. Scene corner has **Replay** (re-runs the move from
  the previous step's scene into this one) and **Pause** (stops dots and running tweens).
- The scene auto-frames its content and smoothly re-frames when content grows or shrinks.
- `Stat` number cards above the scene; a changed value flashes.
- Rebuild the two sample lessons (Big-O, Napkin Math) with the new kit.
- Respect `prefers-reduced-motion`: no tweens (jump to end state), no flowing dots.

## Non-goals

- No page layout change (the three-column layout is a later, separate piece of work).
- **No colour change.** Use the existing theme tokens (`--diagram-*`, `--surface-*`, `--text*`,
  track accent). Hatched sides use the track accent.
- No per-lesson animation scripts or timelines.
- The flat 2D kit (`Diagram`, `Box`, `Arrow`, `Cells`, …) is not removed; it keeps working.

## Anti-goals

- Copying the reference sites' code, SVG paths, icons or wording. Every shape is drawn fresh; only
  the general style (isometric, hatched sides, flowing dots) is shared.
- Making lessons slower to write: if a scene needs code, the kit is wrong.

## Approaches

| | Approach | Trade-off |
|---|---|---|
| A | Whole scenes per step + a hand-written animation engine | No dependency; all motion code is ours to build and test |
| **B (chosen)** | Whole scenes per step + the **Motion** library (`motion`, `motion/react`) for tweens, springs and enter/exit | Less engine code, proven springs and `AnimatePresence`; ~40 KB; following-links and staggering need some glue |
| C | A TypeScript timeline script per lesson | Most control over timing; lessons become code, breaks "add a file and it appears" |

The owner chose **B**.

## Authoring

```mdx
<Scene label="Peak traffic spread over servers">
  <Stat id="peak" label="Peak req/s" value="6,000" />
  <Zone id="web" x={7} y={0} w={6} d={10} title="web tier" />
  <Crowd id="users" x={0} y={4} count={12} />
  <Block id="lb" x={4} y={4} label="load balancer" />
  <Block id="s1" x={8} y={2} variant="server" />
  <Block id="s2" x={8} y={6} variant="server" status="hot" />
  <Link from="users" to="lb" packets />
  <Link from="lb" to="s1" packets />
  <Link from="lb" to="s2" packets />
  <Tag for="s2" tone="hot">80%</Tag>
  <Note title="Servers">6,000 ÷ 1,000 = 6, plus headroom → 9</Note>
</Scene>
```

### Coordinates

Floor grid units. `x` runs down-right, `y` runs down-left, `z` is height. A unit cube is 1 × 1 × 1.
Positions are the corner of a piece's footprint nearest the viewer's top. Screen projection is the
standard 2:1 isometric: `sx = (x − y) · C`, `sy = (x + y) · C/2 − z · C·k` (C and k are the builder's
call; pick so a unit cube reads as a cube).

### Components

| Component | Props | Notes |
|---|---|---|
| `Scene` | `label` (screen readers), optional `w`,`d` (minimum floor size) | Root. Draws the floor grid, the stat row, the scene, the controls and notes |
| `Block` | `id`, `x`, `y`, `z`=0, `w`=2, `d`=2, `h`=1, `label`, `variant`: `plain` \| `hatched` \| `server` \| `db` \| `cache` \| `queue` \| `client`, `status`: `normal` \| `hot` \| `down` | `db` draws a cylinder; others a box. Label on the top or front face |
| `Cubes` | `id`, `x`, `y`, `z`=0, `count`, `cols`=4, `tone`: `plain` \| `hatched` | Unit cubes laid in rows of `cols`, stacking up in layers when a layer fills. Count up → new cubes drop in, staggered; down → the extras lift away |
| `Crowd` | `id`, `x`, `y`, `count`, `cols`=4 | Small people on a footprint; same stagger rules as `Cubes` |
| `Tiles` | `id`, `x`, `y`, `values`, `highlight`, `pointers` (`{name: index}`) | Isometric array row for the CS track; highlighted tiles rise slightly; pointers are pins above tiles that glide between indexes |
| `Zone` | `id`, `x`, `y`, `w`, `d`, `title` | Dashed floor area with a title along its edge |
| `Link` | `from`, `to`, `id`, `label`, `packets` (bool or rate), `status`: `normal` \| `failed` | Floor-level line between two pieces' footprints, arrowhead at `to`. Follows moving ends every frame |
| `Tag` | `for` (an id), `tone`: `plain` \| `hot` \| `down` \| `good`, children | Pill floating above the piece; follows it |
| `Note` | `title`, `corner`=`bottom-right`, children | HTML card pinned over a scene corner |
| `Stat` | `id`, `label`, `value` | Number card in the row above the scene; flashes when `value` changed since the previous step |

`Link`/`Tag` pointing at an unknown id draw nothing and warn once in the console (same as today).

### Animation rules

- Same `id` in the next step: position, size and status animate (spring, ~0.6 s, no large
  overshoot). Ends of links and tags follow during the move.
- New `id`: `Block`/`Cubes`/`Crowd` members drop from ~4 units above with a slight bounce;
  `Zone`, `Link` fade/draw in; `Tag` pops; later enters are delayed slightly after moves
  (moves first, then arrivals) so the eye can follow.
- Missing `id`: fades out (and lifts slightly) via `AnimatePresence`.
- Count changes stagger by ~40 ms per member, capped so a large jump still finishes in ~1 s.
- Re-framing: the scene's view box animates to fit the new content's bounds plus padding.
- Paint order is back-to-front by footprint depth, recomputed per step.
- **Replay** puts every piece back to the previous step's state (or empty for the first scene
  step) without animation, then plays the transition again. **Pause** freezes dots and any running
  tweens; the button becomes **Play**.
- Reduced motion: `MotionConfig reducedMotion="user"`, dots hidden or static, Replay disabled.

### Decisions made while writing this up (my calls, the owner can override)

- **"Previous" means whatever scene was on screen last**, kept in memory by the stage, not the
  step before in lesson order. Going 5 → 4 animates from 5's scene into 4's. Replay and the `Stat`
  flash compare against that remembered scene.
- **Arriving on a lesson** (or opening a step from a link) builds the scene up from empty: pieces
  drop in and stats fill. Replay with nothing remembered also starts from empty.
- **Pause stops the flowing dots only.** Moves already running finish (they last under a second).
  Pieces animate with declarative Motion props; only link ends and tags read live positions.
- **Counts are literal and small.** `Cubes`/`Crowd` render at most 100 members (more is clamped,
  with a console warning). Big-O keeps `n` ≤ 8, so the largest pile (O(n²)) is 64 cubes.

### Integration

- `Scene` counts as a step diagram exactly like `Diagram`: one per step at most (build error
  otherwise), carried forward to steps that have none, ignored with a warning in the intro. The
  shared mdast rule (`isDiagram`) recognises both names; error messages say `<Diagram>/<Scene>`.
- The reader's stage keeps the same `Scene` element mounted between steps (already true for
  `Diagram`), so React reconciles by key and Motion animates.
- Components are added to `mdxComponents`; exported from `src/diagram/iso/`.
- `docs/authoring.md` gains a Scenes section; README mentions the kit.

## Content

Rewrite with the new kit (text may change to fit the pictures; all original):
- **Big-O**: platforms per complexity (O(1), O(log n), O(n), O(n²)) with piles of cubes for the
  step count; steps double `n` so piles grow at different rates; `Tiles` for indexing, scanning and
  binary search; `Stat`s for `n` and the step counts.
- **Napkin Math**: crowd of users, a lone server, a web-tier zone where servers multiply to 9,
  storage cylinder, flowing request dots, `Stat`s (Daily users, Avg req/s, Peak req/s, Servers,
  Storage/year) filling in step by step, a `Note` with the arithmetic.

## Testing

- Unit tests for projection, footprint depth order, bounds/framing, cube/crowd layout, stagger
  delays, and the `Stat` changed-value detection.
- Component tests in jsdom with Motion's animations skipped (test setup), asserting structure: ids,
  counts, link ends attached, tags placed, unknown-id warnings, Replay/Pause controls.
- Content-index test: `Scene` counts as a diagram (two in one step is an error).
- Browser check in Chrome at desktop and phone width, light and dark: enters, moves with links
  following, count growth, re-framing, Replay, Pause, reduced motion.

## Left to the builder

Exact isometric constants, spring settings, icon drawings, hatch pattern, label placement, how
`Note` and `Stat` are styled within the existing tokens, how members of `Cubes`/`Crowd` are keyed,
and the internal shape of the scene registry that lets links follow moving pieces.
