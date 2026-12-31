# Writing a lesson

Every lesson is one `.mdx` file. Add the file and it shows up in the site. There's no list to
update by hand.

## Where it goes

```
content/<track>/<module>/<slug>.mdx
```

- `<track>` is one of `generic-cs`, `frontend`, `backend`, `system-design`, `frameworks`, `testing`, `typescript`, `python`, `rust`, `go`, `ai`, `devops`.
- `<module>` must be listed in `content/<track>/_track.yaml` (that file also sets the module order
  and titles). A module with no lessons shows as "coming soon".
- `<slug>` is the file name. It becomes the URL (`#/<track>/<slug>`) and must be unique within the
  track.

Most lessons already exist as **stubs**, so usually you just open the stub and start writing.

## Frontmatter

```yaml
---
title: Napkin Math          # required
order: 3                    # required: position inside the module
summary: One line shown on the intro and track page.
minutes: 10                 # optional
level: beginner             # optional: beginner | intermediate | advanced
status: draft               # stub | draft | ready   (missing → draft)
learn:                      # optional "You'll learn" checklist
  - text: Why one address is not enough
    step: 2                 # 1-based step that teaches it
---
```

- `stub`: listed in grey, and opens a "Not written yet" page.
- `draft`: readable, with a "Draft" badge.
- `ready`: finished.

## Steps

- Everything **before the first `##`** is the lesson intro (step 0). It's shown with the summary
  and a list of steps.
- **Each `##` heading starts a step.** The heading text becomes the step title.
- `###` and smaller are ordinary headings inside a step.
- `##` inside a fenced code block does not count.

### Step metadata

Put one `<StepMeta />` anywhere inside a step to label it in the stepper (it renders nothing):

```mdx
## Finding the right machine
<StepMeta short="Find machine" kind="problem" />
```

- `short`: a short stepper label (default: the step title).
- `kind`: `problem | idea | technique | solution | case | recap`. Shown as a badge; optional.
- Only string-literal attributes are read, and only the first `<StepMeta>` in a step counts.

## Diagrams

Put **at most one `<Diagram>` per step**. The reader lifts it out of the text and shows it in the
stage above.

- **A step without a diagram keeps showing the previous step's diagram.** Steps before the first
  diagram, and the intro, show no stage at all.
- A diagram in the intro is ignored.
- Each `<Diagram>` is a **complete scene**: copy the previous step's diagram and change what
  moves.
- **Reuse `id`s to animate.** An element with the same `id` in the next step slides or recolours
  smoothly. A new `id` fades in; a missing one disappears.

The canvas is a grid. One unit is 40px, and the default canvas is 24 × 13.5 units. Make it
smaller with `w`/`h` when the scene is small, so it renders larger on phones:

```mdx
<Diagram w={10} h={4.5} label="Binary search">
  <Cells id="arr" x={1} y={2} values={[1, 2, 3, 4]} highlight={[1]} pointers={{ mid: 1 }} />
</Diagram>
```

`label` is read by screen readers. Describe what the picture shows.

To avoid repeating a scene, export a **function that returns a fragment** and *call* it. Don't use
it as a `<Component />`: the diagram can only see elements it is given directly, so arrows can't
find boxes hidden inside a component, and those boxes won't animate.

Kit components (`Scene`, `Block`, `Tiles`, `Link`, `Tag`, `Stat`, `Note`, `Zone`, `Cubes`, `Crowd`,
`Callout`, `StepMeta`) are available in MDX without importing them, including inside `export`
helpers (MDX supplies them at runtime). Importing them is allowed but not required. Only `screen`
(a function, not a component) must always be imported. Example:

```mdx
import { Box } from '/src/diagram';

export const servers = (y) => (
  <>
    <Box id="s1" x={14} y={y} label="server" variant="server" />
    <Box id="s2" x={14} y={y + 3} label="server" variant="server" />
  </>
);

<Diagram>
  <Box id="lb" x={8} y={4} label="load balancer" />
  {servers(1)}
  <Arrow from="lb" to="s1" />
</Diagram>
```

Arrows jump straight to their new endpoints, while boxes slide over 0.4s.

### Primitives

All coordinates are grid units, with `x`/`y` at the top-left corner.

| Component | Props |
|---|---|
| `Box` | `id`, `x`, `y`, `w`=3, `h`=2, `label`, `variant`: `server` \| `client` \| `db` \| `cache` \| `queue` \| `plain`, `status`: `normal` \| `hot` \| `down` |
| `Arrow` | `from`, `to` (ids of Box/Node/Cells/Group), `id`, `label`, `animated` (moving dot) |
| `Cells` | `id`, `x`, `y`, `values` (array), `highlight` (indexes), `pointers` (`{ name: index }`) |
| `Node` | `id`, `x`, `y`, `label`, `status`: `normal` \| `active` \| `done` (a 1.5-unit circle) |
| `Edge` | `from`, `to`, `label` (a plain line between nodes) |
| `Label` | `id`, `x`, `y`, children (free text) |
| `Group` | `id`, `x`, `y`, `w`, `h`, `title`, children (a dashed zone; children keep absolute coordinates) |

An `Arrow` or `Edge` pointing at an unknown id draws nothing and prints a warning in the console.

## Scenes (isometric diagrams)

A `<Scene>` is a 3D-looking picture on a tilted floor grid. It works like `<Diagram>`: **at most
one per step**, each one a **complete scene**, and a step without one keeps the previous diagram.
Use a `Diagram` for flat boxes and a `Scene` when you want things to drop in, pile up and move.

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

In the next step, copy the scene and change it: add a `Block id="s3"`, change a `status`, move an
`x`. A piece with the same `id` moves and a new `id` drops in. There is no animation code to write.

### Coordinates

The floor is a grid. `x` runs **down-right**, `y` runs **down-left**, and `z` is **height**. A
unit cube is 1 × 1 × 1. A piece's `x`/`y` is the corner of its footprint nearest the top of the
screen. `w` is the size along `x`, `d` the size along `y`, `h` the height.

The scene frames itself around its pieces, so you never set a canvas size, and the floor grid
always runs past the edges. `w`/`d` on `Scene` set a *minimum* floor size for the grid; they never
widen the view, so a small scene on a big floor still fills the frame and stays readable.

### Components

| Component | Props |
|---|---|
| `Scene` | `label` (read by screen readers), `w`, `d` (minimum floor size; the view frames the pieces, not the floor) |
| `Block` | `id`, `x`, `y`, `z`=0, `w`=2, `d`=2, `h`=1 (0.3 for `platform`), `label`, `labelAt`=`top` (`front` moves the label to the front faces, as icons do, e.g. under a `Cubes` pile standing on the top face), `variant`: `plain` \| `hatched` \| `server` \| `db` \| `cache` \| `queue` \| `client` (laptop) \| `phone` \| `browser` \| `person` \| `cdn` \| `gateway` \| `worker` \| `bucket` \| `lock` \| `dns` \| `platform` (a low slab that devices stand on), `status`: `normal` \| `hot` \| `down` \| `active` (the current node) \| `done` (visited, settled, in the tree). `db` is a cylinder, the rest are soft cubes filled by role. A block at least 1.5 × 1.5 shows its role's icon on the top face and its label on the front; smaller blocks show only the label on top. **Devices** (`client`, `phone`, `browser`, `person`) are instead our own drawings (a laptop with screen bars, a phone lying screen-up, a browser window on a foot, a small figure) standing on a `platform` slab that fills the bottom of the footprint, labelled on the slab's front; at any size, 1 × 1 included, the drawing scales to the footprint and stays inside it, and the footprint (what `Link` and `Tag` attach to) is the same as before |
| `Cubes` | `id`, `x`, `y`, `z`=0, `count`, `cols`=4, `tone`: `plain` \| `hatched` (unit cubes in rows of `cols`, stacking up when a layer is full) |
| `Crowd` | `id`, `x`, `y`, `count`, `cols`=4 (small people — the same figure as `Block variant="person"`, one per floor unit — laid out like `Cubes`) |
| `Tiles` | `id`, `x`, `y`, `values` (array), `keys` (optional, one unique key per value: a tile follows its key, so a key at a new index slides there), `highlight` (indexes, they rise), `pointers` (`{ name: index }`, pins that glide; pins on the same slot stack upwards in the order listed), `w`=1 (width of every tile in floor units: a 1-unit tile fits about 6 characters, `w={2}` about 13, `w={3}` about 20) |
| `Zone` | `id`, `x`, `y`, `w`, `d`, `title` (a dashed floor area) |
| `Link` | `from`, `to` (ids), `id`, `label`, `packets` (`true`, or dots per second), `kind`: `request` (default) \| `response` \| `handshake` \| `event` \| `data` (dot colour), `status`: `normal` \| `failed` (failed dots are red whatever the kind), `arrow`=`true` (`false` draws the line with no arrowhead, for undirected edges; dots still flow `from` → `to`), `route`: `straight` \| `elbow` (default from the lesson's track, see below), `dashed` (dashed line, e.g. a cached or optional path) |
| `Tag` | `for` (an id), `tone`: `plain` \| `hot` \| `down` \| `good`, `icon` (an `Icon` name, drawn before the text), `meter` (0..1, clamped: a small bar after the text), children (an outlined pill above the piece; its width counts text, icon and meter, so keep children plain text) |
| `Stat` | `id`, `label`, `value` (a number card above the scene) |
| `Note` | `title`, children (a card in the footer strip under the scene, never over the drawing; `corner` is still accepted but ignored) |

A `Scene` shows a legend (dot + word) in the footer strip under the scene (notes sit on its right) for each `kind` used by a `Link` with `packets`, in the
order request, response, handshake, event, data; none when no link has packets.
Dot colours: request orange, response green, handshake outlined, event muted, data violet.

**Link routes.** `route="elbow"` runs the link along the floor axes with one rounded turn: it
leaves its `from` piece along the axis of the larger offset, from the middle of the facing edge,
turns once and enters the `to` piece through the middle of its facing edge. Pieces that share a
floor row or column get one straight segment instead (no corner). `route="straight"` is the old
centre-to-edge line. The default comes from the lesson's track: **System Design** lessons use
`elbow`, every other track (trees, graphs, lists placed with `screen()`) and scenes outside a
lesson use `straight`. A `route` on a single `Link` overrides it. The label sits in a pill at the
middle of the route; packets walk the route at an even speed, round the corner too.

`Link` and `Tag` take the `id` of any `Block`, `Cubes`, `Crowd`, `Tiles` or `Zone`.

### How it animates

- **Same `id` moves.** Position, size and status change smoothly (about 0.6s). Links and tags
  follow their pieces while they move.
- **A new `id` drops in.** Blocks, cubes and people fall from above with a small bounce; zones and
  links fade in; tags pop. Arrivals start after the moves, so the eye can follow.
- **A missing `id` fades out.**
- **Counts stagger.** Raise `count` and the new cubes or people drop in one after another. Lower
  it and the extras lift away.
- **The view re-frames** smoothly when the scene grows or shrinks.
- **A changed `Stat` flashes.**
- **"Previous" is the scene last on screen**, not the step before in the lesson. Going from step
  5 back to step 4 animates from 5's scene into 4's. When a lesson first opens, the scene builds
  up from empty.

Two buttons sit in the scene corner (above the scene on narrow screens):

- **Replay** shows the previous scene for a moment, exactly as it was (positions, pointers,
  highlights, statuses, tags, stat values, pieces that have since left), then plays every change
  again: moves, prop changes, pieces dropping in and pieces leaving, and changed stats flash.
- **Pause** stops the flowing dots (the button becomes **Play**). Moves already running finish by
  themselves.

With **reduced motion** switched on in the system settings, pieces jump to their end state, there
are no flowing dots, and Replay and Pause are disabled.

### Helper scenes

Same rule as for `Diagram`: export a **function that returns a fragment**, *call* it, and use the
components directly (importing them is optional):

```mdx
import { Block } from '/src/diagram/iso';

export const servers = (n) => (
  <>
    {Array.from({ length: n }, (_, i) => (
      <Block key={i} id={`s${i + 1}`} x={8} y={i * 3} variant="server" />
    ))}
  </>
);

<Scene label="Servers">
  <Block id="lb" x={4} y={3} label="load balancer" />
  {servers(3)}
  <Link from="lb" to="s1" packets />
</Scene>
```

Every piece a helper makes needs an `id`, and a `key` when it is made in a loop.

### Limits

- `Cubes` and `Crowd` draw **at most 100** members. A bigger `count` is cut to 100 and the console
  warns once. Keep counts literal and small.
- A `Link` or `Tag` pointing at an unknown `id` draws nothing and warns once in the console.
- Use each `id` once per scene. A duplicate warns.
- Pieces must be direct children of `<Scene>` (or inside a helper fragment). One wrapped in your
  own component draws nothing and warns once.
- A piece stacked on another (`z` above 0) can hide the label on the face beneath it. Move the
  label to the piece on top, or shift the piece.
- `Tiles` `keys` must have one entry per value and no repeats. Otherwise the row warns once in the
  console and falls back to index keys (no sliding).

### Algorithm scenes

Recipes for the Generic CS track. Nodes are small `Block`s (`w={1} d={1}`) placed by hand; there is
no layout engine. Edges join Blocks, never single tiles.

**Array with keys (a swap that slides).** Give each value a key that travels with it. `highlight`
and `pointers` stay **positions**, so "compare slots 1 and 2" reads the same before and after.

```mdx
<Scene label="Compare slots 1 and 2">
  <Tiles id="arr" x={0} y={0} values={[4, 9, 6, 2]} keys={['p', 'q', 'r', 's']} highlight={[1, 2]} pointers={{ j: 1 }} />
</Scene>

<Scene label="9 > 6, so they trade places">
  <Tiles id="arr" x={0} y={0} values={[4, 6, 9, 2]} keys={['p', 'r', 'q', 's']} highlight={[1, 2]} pointers={{ j: 1 }} />
</Scene>
```

Use letters (or a value plus a suffix) as keys, so two equal values still get different keys.
Without `keys`, a changed value just changes its label in place.

**Linked list.** One Block per node in a row, `Link`s for `next`, a `Tag` for `head`:

```mdx
<Scene label="A three-node list">
  <Block id="n1" x={0} y={0} w={1} d={1} label="5" />
  <Block id="n2" x={3} y={0} w={1} d={1} label="8" />
  <Block id="n3" x={6} y={0} w={1} d={1} label="1" />
  <Link from="n1" to="n2" />
  <Link from="n2" to="n3" />
  <Tag for="n1">head</Tag>
</Scene>
```

**Tree (undirected edges, traversal states).** `arrow={false}` for parent–child lines; `active` for
the node being visited now, `done` for the ones already visited:

```mdx
<Scene label="Visiting the left child">
  <Block id="r" x={3} y={0} w={1} d={1} label="10" status="done" />
  <Block id="l" x={1} y={3} w={1} d={1} label="4" status="active" />
  <Block id="g" x={5} y={3} w={1} d={1} label="17" />
  <Link from="r" to="l" arrow={false} />
  <Link from="r" to="g" arrow={false} />
</Scene>
```

**Lay trees and levels out on screen, not on the floor.** Floor `x` runs down-right and `y` runs
down-left, so a tree placed with `y` = depth slides off along a diagonal and its root ends up at
one side. Use `screen(col, row)` (import it with the pieces): it returns the floor `{ x, y }` of a
spot `col` units right and `row` units down **the screen**. Add a constant offset so every
coordinate stays ≥ 0 and inside the Scene `w` × `d`:

```mdx
import { Block, Link, Scene, screen } from '/src/diagram/iso';

export const node = (id, label, col, row, status) => {
  const p = screen(col, row);
  return <Block id={id} x={p.x + 6} y={p.y} w={1} d={1} label={label} status={status} />;
};

<Scene label="A root with two children">
  {node('r', '10', 0, 0)}
  {node('a', '4', -3, 3)}
  {node('b', '17', 3, 3)}
  <Link from="r" to="a" arrow={false} />
  <Link from="r" to="b" arrow={false} />
</Scene>
```

Rows 3 apart and siblings ≥ 2 columns apart keep blocks and their labels clear. A `Tiles` row
always runs down-right; for levels of arrays (divide and conquer, merge sort), start each level's
row at `screen(col, row)` with rows ≥ 2 apart, so levels stack down the screen without touching.
Never pile labelled Blocks on top of each other with `z` (the upper one hides the lower one's
label); lay a call stack out as a column with `screen(0, i * 1.5)` instead, top of the stack at
the top.

**Weighted graph.** The edge weight is the link `label`; a `Tag` holds a node's current distance:

```mdx
<Scene label="Distances after settling A">
  <Block id="A" x={0} y={0} w={1} d={1} label="A" status="done" />
  <Block id="B" x={4} y={0} w={1} d={1} label="B" />
  <Block id="C" x={2} y={3} w={1} d={1} label="C" />
  <Link from="A" to="B" label="7" arrow={false} />
  <Link from="A" to="C" label="2" arrow={false} />
  <Link from="C" to="B" label="3" arrow={false} />
  <Tag for="B" tone="hot">7</Tag>
  <Tag for="C" tone="hot">2</Tag>
</Scene>
```

**DP table.** One `Tiles` row per table row, `y` one apart; `highlight` the cells the current cell
reads and name the rows/columns in a `Note`:

```mdx
<Scene label="Filling row 2">
  <Tiles id="row0" x={0} y={0} values={[0, 0, 0, 0]} />
  <Tiles id="row1" x={0} y={1} values={[0, 1, 1, 1]} highlight={[2]} />
  <Tiles id="row2" x={0} y={2} values={[0, 1, '?', '']} highlight={[1, 2]} pointers={{ cur: 2 }} />
  <Note title="Rows">items 0–2; columns: capacity 0–3</Note>
</Scene>
```

**Stack / queue.** A stack is `Cubes` (a `count` that grows and shrinks) or a keyed `Tiles` row
whose top is its last index; a queue is a keyed `Tiles` row where a dequeue drops the first key and
the rest slide forward:

```mdx
<Scene label="After one dequeue">
  <Tiles id="q" x={0} y={0} values={[8, 3, 5]} keys={['k2', 'k3', 'k4']} pointers={{ front: 0, back: 2 }} />
</Scene>
```

(The step before showed `values={[6, 8, 3, 5]} keys={['k1', 'k2', 'k3', 'k4']}`: `k1` lifts away and
the others slide one slot left.)

## Flows (animated 2D)

The Testing, TypeScript, Python, Rust, Go, AI and DevOps tracks, like System Design and Frameworks & Libraries, use a `<Flow>` on every step.

A `<Flow>` is a flat 2D drawing that **animates by itself**: boxes for objects or services, arrows
between them, and messages that travel the arrows one **hop** at a time while a note under the
drawing says what is happening. It loops; **Replay**, **Pause** and **Step** sit beside the note,
one dot per hop lets the reader jump to any hop, and the reader's **R** / **Space** keys work as for
a Scene. With reduced motion it starts paused and Step moves one hop with no travel. Used by the
Backend Design Patterns module, where the order of calls is the lesson.

Like `Diagram` and `Scene`: **at most one per step** (it takes the step's stage), and a step without
one keeps the previous diagram. Everything is passed as props (arrays of plain objects), so a step's
flow is self-contained.

```mdx
<Flow
  label="A request goes through the service to the database and back"
  w={24}
  h={9}
  nodes={[
    { id: 'c', label: 'client', x: 0.5, y: 3.5, w: 4, h: 2, kind: 'client' },
    { id: 's', label: 'OrderService', sub: 'service', x: 9, y: 3.5, w: 5, h: 2, kind: 'server' },
    { id: 'd', label: 'Postgres', x: 19, y: 3.5, w: 4, h: 2, kind: 'db' },
  ]}
  hops={[
    { from: 'c', to: 's', label: 'POST /orders', note: 'The request arrives.' },
    { at: 's', note: 'The service checks the rules.', tag: { s: 'valid' } },
    { from: 's', to: 'd', label: 'INSERT', kind: 'data', note: 'It saves the order.', set: { d: 'good' } },
    { from: 's', to: 'c', label: '201', kind: 'response', note: 'The client gets 201 Created.' },
  ]}
/>
```

| Prop | Meaning |
|---|---|
| `label` | read by screen readers |
| `w`, `h` | canvas in grid units (40px), default 24 × 12. Smaller canvases render larger |
| `nodes` | `{ id, label, x, y, w=4, h=2, sub, kind, tone }`. `x`/`y` top-left in grid units. `sub` is a small second line (`«interface»`, a file name). `kind`: `plain` \| `client` \| `server` \| `db` \| `cache` \| `queue` \| `external` \| `worker` \| `interface` (dashed) \| `pattern` (violet, the object the lesson is about). `tone` is the starting tone |
| `edges` | optional `{ from, to, label, dashed }`: arrows drawn from the start (structure such as "implements"). Every pair a hop joins gets an arrow anyway, so most flows need none |
| `zones` | optional `{ x, y, w, h, title }`: dashed areas (layers, a process, the domain) drawn under everything |
| `hops` | the animation, in order (below) |
| `loop` | default `true` |

A **hop** is one of:

- `{ from, to, label, note, kind }`: a message with `label` travels `from` → `to`. `to` may be a list:
  one message per target at the same time (fan-out). `kind`: `request` (orange, default) \|
  `response` (green) \| `event` (blue) \| `data` (violet) \| `error` (red).
- `{ at, note }`: no travel; the node(s) in `at` pulse (work done inside one object).

Any hop can also carry `set: { id: tone }` (tones `normal` \| `hot` \| `down` \| `good` \| `active`) and
`tag: { id: 'text' }` (a small badge above the node; `''` removes it). Both apply **when the message
arrives** and stay for the following hops, so a flow can show state: a counter, a circuit breaker
going `OPEN`, a row marked `sent`. They reset when the flow loops.

Tips:

- 4-8 hops per flow. Each `note` is one or two short sentences: it is the narration, so say **why**,
  not only what.
- Keep at least 2.5 units between boxes that a message travels between, so the label is readable,
  and keep labels short (a message label of about 20 characters at most).
- Node labels shrink to fit their box; give long names a wider `w` (about 0.25 units per character).
- Apostrophes inside a `'…'` string need `\'`; or write the string with double quotes.

## Callouts

```mdx
<Callout kind="rule">Size for the peak, not the average.</Callout>
<Callout kind="cost" title="O(log n)">Each step halves the search space.</Callout>
```

`kind` is one of `cost`, `watch-out`, `rule`, `insight`, `remember`, `in-real-life`. Each kind has
its own label and colour. `title` overrides the label.

## Live demos

`<Demo>` shows a real, sandboxed HTML/CSS (and optionally JS) example in the step card, under the
step text. Use it where seeing the real thing helps (CSS layout, events, focus); it is available
without imports.

```mdx
<Demo
  height={150}
  caption="justify-content moves the free space"
  html={`<div class="row"><b>1</b><b>2</b><b>3</b></div>`}
  css={`.row { display: flex; gap: 8px; }
b { padding: 8px 12px; border: 1.5px solid var(--edge); border-radius: 8px; }`}
  knobs={[{ selector: '.row', property: 'justify-content', values: ['flex-start', 'center', 'space-between'] }]}
/>
```

- `html`, `css` (strings, use template literals), `height` (px, required so the panel does not jump).
- `html` is inserted into the frame's `<body>` as raw markup: don't put `</body>`, an unclosed `<!--`
  or a `<script>` in it (scripts go in the `js` prop).
- `knobs` (optional, at most 3): each is a row of buttons; picking a value re-renders the frame with
  `selector { property: value; }` added after your CSS. The first value is selected at the start.
- `showCss` (optional): a read-only CSS view under the frame with the knob line highlighted. On by
  default when there are knobs.
- `js` (optional): runs inside the frame (`sandbox="allow-scripts"`, never same-origin).
  `console.log`/`warn`/`error` and uncaught errors show in a small console under the frame (newest 8
  lines); **Run again** re-runs the script. Knob changes and theme changes also re-run it.
- `caption` (optional): shown under the demo and used as the frame title.
- `stage` (optional): shows the demo **in the middle stage instead of the step's diagram**, large,
  with its knobs and CSS view; `height` becomes the frame's minimum and it grows to fill the stage.
  A step with a stage demo has no `<Scene>`/`<Diagram>` of its own (one or the other, not both), and
  later steps without a diagram fall back to the last real diagram, not to the demo. Used in the CSS
  lessons, where the real rendered layout explains more than a 3D picture of it.
- The frame's base styles set **`box-sizing: border-box` on every element** (plus 12px body padding
  and a 13px mono font). A demo that teaches the default box model must set `box-sizing: content-box`
  itself. Knob rules are appended after your CSS, but specificity still decides: a knob on `button`
  loses to your `.bar > *` rule, so give knobs a selector at least as specific.
- The frame starts with our palette as CSS variables (`--card`, `--ink`, `--muted`, `--line`,
  `--edge`, `--green`, `--green-3`, `--rust`, `--font-mono`, …), a `--card` background and `--ink`
  text, and it follows the light/dark toggle. Use those variables instead of fixed colours.
- No external URLs, fonts or CDNs inside a demo. Respect reduced motion in demo CSS that animates.
- Limits (a test checks them): **at most 2 `<Demo>` in the step text per lesson** (stage demos don't
  count; there is at most one per step, and write `stage` as the first prop), and each `html`/`css`/`js` string is
  **at most 20 lines**.

## Code blocks

Fenced code blocks are highlighted at build time (light and dark themes, a small language tag, sideways
scroll inside the block). Highlighted languages: `html`, `css`, `js`, `ts`, `jsx`, `tsx`, `json`, `bash`,
`sql`, `http`, `yaml`, `vue`, `angular-html`, `angular-ts`, `python`, `rust`, `go`, `toml`, `ini`, `hcl`, `dockerfile` (and their usual aliases such as `javascript`, `typescript`, `sh`). Any other language, or none,
renders as plain text.

````mdx
```css
.card { display: grid; gap: 12px; }
```
````

Limits (a test checks them): **every track: at most 2 code blocks per step (the intro counts as a step), each at most 25 lines.** Code inside `<Demo>` props does not count.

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
   (id 2, 1200), Tote (id 3, 2000), carts, orders `pending → paid → shipped → delivered`, and the Express + `pg` API (the NestJS module rebuilds it). Python, Rust and Go lessons use their own small example instead of the shop (see "Python example rules", "Rust example rules" and "Go example rules" below). DevOps lessons use the shop API as it runs in production (see "DevOps example rules"). AI lessons use the shop's help pages and support assistant (see "AI example rules" and "Claude example rules").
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
| Python | `python`, `toml`, `bash`, `text` |
| Rust | `rust`, `toml`, `bash`, `text` |
| Go | `go`, `bash`, `text` (`go.mod` and `go.sum` in `text`) |
| DevOps | bash, yaml, ini (systemd units, env files), hcl (illustrative provider), dockerfile, json, sql, http, ts (the shop's own code), text |
| AI | `python`, `sql`, `json`, `bash`, `http`, `toml`, `yaml`, `dockerfile`, `text`; the Claude module uses `ts` (the official SDKs) instead of `python` |
| Frontend | `html`, `css`, `js`, `ts`, `tsx` |
| Backend | the language the lesson already uses for Express and `pg` (`js` or `ts`), plus `sql`, `http`, `bash` |
| Frameworks | `tsx` (React; Next.js, plus `ts`, `json`, `bash`, `dockerfile`, `http`, `text`), `vue` (Nuxt, plus `ts`, `json`, `bash`, `ini`, `sql`, `dockerfile`, `css`, `http`, `text`), `angular-ts`, `angular-html`, `ts` (NestJS, plus `bash`, `json`, `http`, `text`) |

### Code

- At most 2 blocks per step, 25 lines each, no line over 80 characters except in literal
  output blocks (`http`, `text`, `console`) (a test checks). Aim for 5-15 lines, with
  lines of 72 characters or fewer: wider lines scroll sideways on a phone.
- One idea per block. Leave out imports and setup that teach nothing, and say in the prose what is assumed ("`pool`
  is a `pg` Pool").
- Make it runnable as written where you can. Generic CS and TypeScript samples type-check under `strict` and run with
  `node --experimental-strip-types`. Python samples run as written on Python 3.12+. Rust samples compile as written on stable Rust 1.85+ with edition 2024. Go samples pass `go vet` and run as written on Go 1.25+. DevOps `bash` passes `bash -n`, `yaml` parses. Mark deliberate errors with `// error: <short reason>`.
- Show what it prints in a trailing comment (`// 9`) or in the sentence after the block.
- Use names from the shop or the stage (`prices`, `cart`, `orderId`), never `foo` or `bar` (Python, Rust, Go: the lesson's own example).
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

## Practice stories

A Practice story is not a lesson: it is typed data in `src/practice/stories/`, shown at `/practice/<story>`.
Each scenario is one outage. The learner sees the problem, picks one of three fixes and watches its result.
Copy the shape of `sale-day.ts`; the types are in `src/practice/types.ts`.

To add a story, write `stories/<story-id>.ts`, with each scenario in `stories/<story-id>/<scenario-id>.ts`,
and add it to the `stories` array in `stories/index.ts`. Its page, sidebar entry and progress need no more code.
The file name must be the story's id: a page downloads only the story it shows, and finds it by that name. The
build takes the titles and texts for the lists from `stories/index.ts` (`virtual:practice-index`).

| Field | What to write |
|---|---|
| `id` (story) | used in the URL and in saved progress |
| `title` (story) | the story's name, on its page and in the sidebar |
| `topic` (story) | the subject, such as `DevOps`; shown on the story card and above the title |
| `summary` (story) | one line for the card on the Practice home page |
| `intro` (story) | the setting, shown on the story page; say the figures are invented |
| `color` (story) | a track id such as `system-design`; it picks the accent colour |
| `situation` | 2-3 sentences with enough evidence to find the cause, without naming the answer |
| `question` | what the learner must decide, asked above the three fixes |
| `problem` | the `Flow` of the outage; it loops until the learner answers |
| `options` | three fixes, each with `why` (2-4 sentences) and a `flow` of what it causes, played once |
| `explainSimply` | a sample answer for a non-technical friend, using an everyday comparison |
| `costs` | what the correct fix makes harder |
| `lesson` | the written lesson that teaches the fix; the scenario must agree with it |
| `bottleneck` | the id of the box that must recover; only `stories.test.ts` uses it |

`stories.test.ts` checks every story file, registered or not. To test one story, run
`npx vitest run src/practice/stories -t "<story-id>"`. All story files are loaded together, so one that does
not compile fails every run: write the scenario files before the story file. It checks these:

- Every story file is registered in `stories/index.ts`, and a story has 6 to 12 scenarios.
- Ids are unique and use only `a-z`, `0-9` and `-`. Do not rename one later: saved progress uses them.
- Exactly one option is correct, and not always in the same position.
- Every flow has 3-6 hops and passes the layout rules of `npm run check:flows`.
- Boxes from the problem flow keep their `x` and `y` in every option flow, so results are easy to compare.
- `bottleneck` names a box in the problem flow and in every option flow. A wrong fix ends with it still `hot` or
  `down`; the right one ends with it `good`. The problem flow also ends with it `hot` or `down`.
- `color` is the colour of one of the tracks. At most two stories use it, and stories next to each other in
  `stories/index.ts` have different ones.
- The correct option is the longest of the three in at most half of a story's scenarios.
- Code words go in backticks, in pairs, and only in `situation`, `question`, `text`, `why`, `explainSimply`,
  `costs` and hop notes. Titles, labels and tags are printed as they are.

It cannot check these, so do it yourself:

- Every wrong option is something a reasonable engineer would try. Say what it does help with.
- Figures agree within a scenario and across the story, and the story's `intro` says they are invented.
- The correct fix is the best first move on the evidence shown, and is safe to copy.
- Watch every flow in the browser, in both themes.
- The sentence limits in the table above: 2-3 in `situation`, 2-4 in each `why`.
- The answer does not stand out by wording, and the positions of the answers follow no pattern.

## MDX gotchas

- `{` and `<` start JSX in MDX. Inside prose, write them in backticks (`` `a < b` ``), or use words.
- Components (`Diagram`, `Box`, `Scene`, `Block`, `Callout`, `Demo`, …) are available without imports, even
  inside `export` helpers. Only `screen` must be imported.
- Inside a code fence, never start a line with `## `: the step-count test counts it as a step. Write `# ` or put text before it.
- Inside a code fence, never put a `//` comment line directly above a line that starts with `export ` at column 0. The comment test flags it. Put a blank line between them, or move the comment to the end of a line.

## Python example rules

- One small example per lesson, named in its outline and kept across all its steps. No shop (Mug, Cap, Tote,
  orders, carts). Use small, real-looking values (`lap_times = [92.4, 88.1, 90.7]`) and `snake_case` names from
  the domain; never `foo` or `bar`.
- Python 3.12 is the baseline. Label newer features in the prose ("from Python 3.13").
- Standard library only. Exceptions are the tooling lessons (pytest, pip, uv, build, mypy, pyright, Ruff). Name
  other libraries in one clause, with no code and no claims about them.
- Run every snippet (`python3 -I`) and show real output. Label output that depends on the Python version, and do
  not quote exact tool versions in prose.
- No real network; simulate waits with `time.sleep` or `asyncio.sleep` and say so.

## Rust example rules

- One small example per lesson, named in its outline and kept across all its steps. No shop. Use small, real-looking
  values (`let splits = [312, 298, 305];`) and `snake_case` names from the domain; never `foo` or `bar`.
- Stable Rust 1.85+ with `edition = "2024"` in every `Cargo.toml` shown. Label newer features in the prose ("from
  Rust 1.88").
- Standard library only. Exceptions: tokio in the async lesson, thiserror and anyhow in the error-design lesson,
  serde and serde_json in the files and CLI lesson, and
  a `cargo add` line in the toolchain and modules lessons. Name other crates in one clause, with no code.
- Compile every snippet (`cargo run`, `cargo test`) and copy compiler errors from a real build into `text` blocks,
  trimmed to the error code, the `-->` location and the labels.
- Put generics, lifetimes and other Rust syntax in backticks in prose and headings (`Vec<i32>`, `'a`, `{}`): bare
  `<T>` is parsed as JSX and breaks the build.

## Go example rules

- One small example per lesson, named in its outline and kept across all its steps. No shop. Use small, real-looking
  values (`steps := []int{8432, 10210, 6977}`) and Go naming (`camelCase` locals, `PascalCase` exports, short receiver
  names, `err`, `ctx`); never `foo` or `bar`.
- Go 1.25 is the baseline: `go 1.25` in every `go.mod` shown. Label features from 1.18 onwards with their version the
  first time a lesson uses them ("since Go 1.22").
- Standard library only. Exceptions: `golang.org/x/sync/errgroup` in its own lesson, and the
  `modernc.org/sqlite` driver in the database/sql lesson. Name other tools in one
  clause, with no code.
- Show exactly what `gofmt` prints (tab indentation). Run `go vet` and `go run` or `go test` on every snippet and copy
  real output into `text` blocks. Show `go.mod` and `go.sum` in `text` fences.
- Put braces, `<-`, `*T`, square brackets and struct tags in backticks in prose and headings: bare `<T>` or `{}` is
  parsed as JSX and breaks the build.

## DevOps example rules

- The example is the shop API (Express + `pg`) as it runs in production. Keep its names, ports, hosts, versions and
  environment names identical across all DevOps lessons and consistent with the Frameworks Express module.
- Use only documentation-reserved names: hostnames ending in `example.com`, `example.org` or `.internal`, and IPs from
  10.x, 172.16-31.x, 192.168.x, 127.0.0.1, 0.0.0.0 or the three documentation ranges.
- One concrete tool per topic; name the alternatives in a clause, with no code. HCL uses an illustrative provider
  (`example_server`), not a real vendor's resources.
- Numbers are illustrative and labelled as the shop team's own. No benchmarks, prices, market-share or current
  vendor-product claims.
- Put `${{ }}`, `<pid>`, `*.yml`, `~1.4.0` and `[Unit]` in backticks in prose and headings: bare they are parsed as
  JSX, italics, strikethrough or links.
- The Docker module (`content/devops/docker/`, slugs `docker-`) is hands-on and links the container fundamentals
  instead of repeating them; commands in `bash`, output in `text`, `.dockerignore` in `text`, Compose in `yaml`,
  `daemon.json` in `json`.
- The Kubernetes module (`content/devops/kubernetes/`, slugs `k8s-`) is hands-on on a local kind cluster and links the
  Docker and fundamentals lessons instead of repeating them; manifests in `yaml`, commands in `bash`, output in `text`;
  put JSONPath, Helm templates and cron schedules in backticks.

## AI example rules

These cover every module of the AI track except Claude, which has its own rules below.

- The example is `shop-ai`, a small Python service that answers customers from the shop's help pages. Its policy text,
  questions, orders, `help_chunks` table and file names are fixed in `docs/superpowers/plans/2026-12-27-ai-track.md`.
- Python 3.12, single quotes, type hints. Run every snippet that can run without an API key; use a fake model for the rest,
  and present model text as an example reply, never as captured output.
- LLM, GenAI, Vector Databases and RAG lessons are vendor-neutral. Take library facts (LangChain, LangGraph, FastAPI,
  pgvector, Qdrant) from the official documentation, never from memory.
- Agent Harness lessons (slugs `hns-`) build `mini`, a small Python harness that fixes a bug in `shop-ai`. Its code, task
  and numbers are fixed in `docs/superpowers/plans/2026-12-30-ai-agent-harness.md`; quote that code exactly.
- Explain machine learning words (gradient, logit, softmax) at first use, with small numbers a reader can check by hand.
- No prices, benchmark scores or "best model" lists. Each topic has one home (see the plan); link there.
- Put `[0.1, 0.9]`, `{state}`, `<think>` and formulas in backticks in prose: bare braces and tags break the build.

## Claude example rules

- Lessons are in `content/ai/claude/`; the module's 7 groups are the modules of the former Claude track.
- The example is the support assistant of the shop: its files, tools, prompt, policy, orders 42, 57, 31 and 43, and
  token counts are fixed in `docs/superpowers/plans/2026-12-26-claude-track.md`. Claude Code lessons work in `shop-api`.
- Take every fact about Claude, Claude Code and MCP from the official documentation, never from memory.
- `ts` uses the official SDKs, single quotes and the constant `MODEL`. Raw HTTP only where the request is the topic.
- Prices, limits and the model table live in `claude-models` and `claude-cost-batches`, dated. Link there.
- Label beta features once per lesson. No marketing words, no benchmark numbers; name the limits.
- Prompts, `CLAUDE.md`, `SKILL.md` and agent files go in `text` fences. Put `<tags>` and `${{ }}` in backticks in prose.

## Build errors

`npm run dev` shows content errors as an overlay, and `npm run build` fails on them:

| Message | Fix |
|---|---|
| `module "x" is not listed in …/_track.yaml` | Add the module to `_track.yaml`, or move the file |
| `duplicate slug "x" in track "y"` | Rename one of the files |
| `missing "title"` / `missing numeric "order"` | Add the field to the frontmatter |
| `invalid status` / `invalid level` | Use one of the listed values |
| `step "…" has more than one <Diagram>/<Scene>` | Split the step, or merge the diagrams |
| `step "…": invalid StepMeta kind "…"` | Use one of `problem \| idea \| technique \| solution \| case \| recap` |
| `learn[i]: step n does not exist` | Point `step` at an existing step number (1-based) |
| `learn[i]: needs "text" and numeric "step"` | Write each item as `- text: …` and `step: <number>` |
| `lessons must live inside a module folder` | Move the file into `content/<track>/<module>/` |
| `track folder has no _track.yaml` | Add `_track.yaml` to the new track folder |
| `invalid frontmatter YAML` | Fix the YAML between the `---` lines (quote strings that contain `:`) |

## Lesson checklist

Before you finish a lesson, check:

- 7-10 `##` steps, each with one `<StepMeta short="..." kind="..." />`: `short` is 1-3 words and `kind` is a valid kind. Use string literals only; expressions like `kind={"x"}` are ignored.
- The `learn` list has 4-6 items, each pointing at the step that first teaches it.
- Every step has its own `<Scene>` (System Design, Frameworks & Libraries, Testing, TypeScript, Python, Rust, Go, AI, DevOps and both Design Patterns modules: its own `<Flow>`, checked by `content-lint.test.ts`).
- `Stat` ids start with `stat-`, and one id keeps one meaning (label and unit) across all steps.
- Piece ids are never reused for a different person or kind.
- `Tag` text is 1-3 words; put details in the `Note`.
- Footprints (including `Cubes` cols x rows) fit inside the Scene `w` x `d`.
- No double quotes inside attribute values.
- Never write a set like `{A, B}` as bare text in the lesson body or in JSX children: MDX runs it as JavaScript (letters crash the page; numbers show only the last one). Use inline code or `{'{A, B}'}`. A test checks this.
- Never put a `//` comment line directly above an `export` (MDX then reads the block as page text and the helper is undefined at runtime); use `{/* … */}` with a blank line after it. A test checks this.
- Code blocks and demos stay within the limits above (2 code blocks per step of at most 25 lines; 2 in-text demos per lesson). A test checks this.
- Each step follows "Explaining clearly": question, terms defined, why before how, a worked example, code walked through.
- Run `npm run build` after editing.
