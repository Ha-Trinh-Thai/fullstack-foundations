# Writing a lesson

Every lesson is one `.mdx` file. Add the file and it shows up in the site. There's no list to
update by hand.

## Where it goes

```
content/<track>/<module>/<slug>.mdx
```

- `<track>` is one of `generic-cs`, `frontend`, `backend`, `system-design`.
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

Code inside an `export` doesn't get the automatic components, so import what it uses:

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

## Callouts

```mdx
<Callout kind="rule">Size for the peak, not the average.</Callout>
<Callout kind="cost" title="O(log n)">Each step halves the search space.</Callout>
```

`kind` is one of `cost`, `watch-out`, `rule`, `insight`, `remember`, `in-real-life`. Each kind has
its own label and colour. `title` overrides the label.

## MDX gotchas

- `{` and `<` start JSX in MDX. Inside prose, write them in backticks (`` `a < b` ``), or use words.
- Components (`Diagram`, `Box`, `Callout`, …) are available without imports.

## Build errors

`npm run dev` shows content errors as an overlay, and `npm run build` fails on them:

| Message | Fix |
|---|---|
| `module "x" is not listed in …/_track.yaml` | Add the module to `_track.yaml`, or move the file |
| `duplicate slug "x" in track "y"` | Rename one of the files |
| `missing "title"` / `missing numeric "order"` | Add the field to the frontmatter |
| `invalid status` / `invalid level` | Use one of the listed values |
| `step "…" has more than one <Diagram>/<Scene>` | Split the step, or merge the diagrams |
| `lessons must live inside a module folder` | Move the file into `content/<track>/<module>/` |
| `track folder has no _track.yaml` | Add `_track.yaml` to the new track folder |
| `invalid frontmatter YAML` | Fix the YAML between the `---` lines (quote strings that contain `:`) |
