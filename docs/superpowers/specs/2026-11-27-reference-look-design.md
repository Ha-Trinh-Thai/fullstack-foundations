# Reference look: palette, page frame, icons and kit shapes (design)

Date: 2026-11-27 · Status: draft, awaiting approval · Builds on the isometric-kit, reader-layout and
Generic CS designs.

## Intent

The owner wants the site to look like the System Design reference site
(https://designed-to-scale.vercel.app, observed in Chrome on 2026-11-27, light and dark): its page
structure, its icon style, its colours in both themes, and above all its diagram look and motion.

**Why:** the owner studies with this site daily and finds the reference's warm, chunky diagrams
clearer and nicer to learn from than ours.

## Decisions already made by the owner

- **Approach B + device drawings:** restyle the whole site AND rebuild the kit's shapes (soft blocks, slabs, routed
  links, richer tags and stats), plus our own device drawings in the reference style (section E).
- **No top bar.** The reference's top bar (logo, Learn/Practice/Design Lab/Cheatsheets tabs,
  search, language) is out of scope. The theme toggle stays where it is today.
- The earlier "keep our colours" decision is **reversed**: adopt the reference palette.

## Anti-goals

- Copying the reference's SVG files, scene artwork (laptop, person, …), icon paths, wording, name,
  logo or byline. We match the *style*; icons come from **Lucide** (`lucide-react`, ISC licence),
  drawings are our own.
- Breaking any existing lesson: all 100 lessons keep their MDX; kit props stay backward compatible.

## A. Theme (both modes)

Observed values (computed custom properties on the reference, 2026-11-27):

| Role | Light | Dark |
|---|---|---|
| paper (page bg) | `#f4ebe0` | `#211e1a` |
| paper-2 | `#f7efe4` | `#25211c` |
| sheet (stage) | `#f9f2e8` | `#28241f` |
| card | `#f8f0e6` | `#26231e` |
| card-2 | `#f6eee3` | `#24201c` |
| line / line-soft / line-strong | `#ddd3c5` / `#e6ddd0` / `#c6bbac` | `#342f28` / `#29251f` / `#4f473d` |
| edge (outlines) | `#46413b` | `#c6bfb7` |
| ink / ink-2 | `#1d1b18` / `#34302b` | `#efe6d6` / `#ddd3c2` |
| muted / muted-2 | `#6f6961` / `#8b847a` | `#a3998b` / `#8d7f6c` |
| green / green-2 / green-3 | `#cfe3b2` / `#b2d491` / `#7fc278` | `#3f4c2b` / `#2e3b22` / `#7fc278` |
| green-tile | `#e8efd9` | `#505c38` |
| violet / violet-tile | `#e7ddf5` / `#ebe3f1` | `#493563` / `#4f3e5c` |
| orange | `#fcdcbd` | `#5a4531` |
| mint | `#dff0de` | `#3c5c3a` |
| rust / rust-2 | `#d0683a` / `#d97a4f` | same |
| drop (hard shadow) | ink | `#050403` |
| radius | 12px | 12px |

- Font: **JetBrains Mono** everywhere (self-hosted via `@fontsource/jetbrains-mono`, OFL; no
  network font request).
- Cards: 12px radius, 1px `line` border, hard offset "pop" shadow `1.5px 2.5px 0 var(--drop)` on
  raised elements (buttons, pills, active chips).
- Existing token names (`--bg`, `--surface`, `--text`, `--diagram-*`, `--track-*`, `--callout-*`)
  are kept and **re-pointed** to the new palette, so every component follows without edits; new
  tokens are added for the palette above.
- Track accents (4 tracks; the reference has one): Generic CS → green, Frontend → orange/rust,
  Backend → mint, System Design → violet, each with a light/dark pair from the palette.
- Theme toggle and `prefers-color-scheme` behaviour are unchanged.

## B. Page frame (no top bar)

Same three columns as today, restyled:
- **Course tree (left):** track header with an icon and lesson count; one coloured **folder icon
  per module** (colour cycles through the palette: green, orange, violet, mint, rust, …); lessons
  with a done check / current marker; module progress `n/m`; a **progress footer** card
  ("PROGRESS done/total" with a bar).
- **Lesson header:** breadcrumb `01. Module / Lesson i of n`, title, summary; chips with icons
  (clock = minutes, gauge = level, list = steps) as outlined pills.
- **Stage card:** stat cards row on top (icon + small-caps label + value; the stat that changed
  gets a green left bar), Replay / Pause as outlined pill buttons with icons, legend bottom-left.
- **Stepper:** numbered circles on a line, short labels, current filled green.
- **Right column:** step card (`STEP N / M`, kind badge as a rust/violet pill, title, body,
  callouts restyled — e.g. "key idea" violet card with icon), Back / "Next: …" (green pill button
  with arrow icon), keyboard hints as small keycaps; "You'll learn" card with checkboxes.

## C. Icons

`lucide-react` for every UI icon (chips, buttons, stat cards, folders, callouts, step badges) and
for Block top-face icons (the 24×24 Lucide glyph is mapped onto the top face with an isometric
SVG transform). Existing hand-drawn variant icons are replaced by Lucide equivalents (server →
`server`, db → `database`, cache → `zap`, queue → `list`, client → `laptop`, phone → `smartphone`,
browser → `app-window`, cdn → `globe`, gateway → `door-open`, worker → `cog`, bucket →
`archive`, lock → `lock`, dns → `globe`… exact picks are the builder's).

## D. Kit shapes and motion

Props stay backward compatible; looks change.

- **Block:** a *soft cube* — rounded top-face corners, thick `edge` outline (~2px), a role fill per
  variant from the palette (e.g. server navy-ish, dns olive, db green, cache orange, queue violet,
  plain card), icon on the top face, label centred below the icon. Statuses (`hot`, `down`,
  `active`, `done`) keep their meaning with palette colours (done = green-3, hot = orange/rust,
  down = rust dashed, active = a blue that fits the palette).
- **Slab:** new `Block variant="platform"` — a low, wide rounded slab (the thing devices sit on).
- **Tiles / Cubes / Crowd / Zone:** same thick-outline, warm-fill treatment; Zone keeps its dashed
  floor area in `line-strong`.
- **Link routing:** new `route?: 'straight' | 'elbow'`. Elbow = along floor x then y with a
  rounded corner (the reference's look). **Default per track:** System Design scenes default to
  `elbow`; Generic CS (trees, graphs, lists placed with `screen()`) default to `straight`. Scene
  learns the track from the reader context; a per-Link `route` overrides. New `dashed` prop.
  Packets follow the routed path. Dot colours: request = orange, response = green, handshake =
  outlined, event = muted, data = violet (light/dark pairs).
- **Tag:** outlined pill with hard shadow, optional `icon` (Lucide name) and optional `meter`
  (0..1, a tiny bar), monospace.
- **Stat:** optional `icon`; changed value → green left bar (+ the existing flash).
- **Note / Callout:** card style matching the palette.
- **Motion:** keep the existing model (moves spring, arrivals drop, exits lift, dots flow, Replay,
  Pause, reduced motion) and **tune** spring/timing so it feels like the reference: the builder
  compares side by side in Chrome and records the chosen values. Links draw along their route.

## E. Device drawings (added 2026-11-27, owner approved)

Our own isometric drawings in the reference's *style* (thick `edge` outline, warm palette fills,
chunky proportions), never traced or copied from its files:
- `client` (laptop with screen content bars), `phone`, `browser` (window with tab bar),
  `person` (small figure on a base, used by `Crowd` and a new `Block variant="person"`),
  `server` (rack with drive bays), `db` (cylinder with bands), `cache`, `queue`, `cdn`, `worker`,
  `bucket`, `lock`, `dns`, `gateway`.
- Device drawings (`client`, `phone`, `browser`, `person`) sit on a `platform` slab by default.
- They replace the current flat icons on those variants; other variants keep Lucide top-face icons.
- Drawn as SVG paths in our own code, projected with the existing isometric helpers.

## Testing

- Unit: elbow route geometry (path points, rounded corner, packets follow), per-track default and
  per-link override, `platform` variant, Tag `icon`/`meter`, Stat `icon` and changed-bar, Lucide
  icon mapped onto the top face (transform present), tokens resolve in both themes.
- Existing 280 tests stay green (props are compatible).
- Chrome: side-by-side with the reference at 1440px, light and dark; then a full walk of all 100
  lessons (no crash, no console warning) and a visual pass per module for overlaps the new routes or
  shapes cause; fix lessons where needed (layout only).
- Accessibility: contrast of text on the new fills checked (WCAG AA for body text).

## Non-goals

Top bar, Practice / Design Lab / Cheatsheets pages, search, language switch, copying the reference's files, name or branding,
lesson text changes.

## Clarifications (from the builder check; my calls)

- **What exists vs what's new.** Already built and only restyled: three-column reader, breadcrumb,
  chips, stage card with Stat row and Replay/Pause, stepper, step card with kind badge and keyboard
  hints, "You'll learn" card, sidebar progress meter. **New**: module folder icons in the course
  tree, icons in chips/buttons/stats/callouts, the Stat changed-bar, keycap styling, Tag
  icon/meter, Block `platform`, Link `route`/`dashed`, soft-cube geometry. So this is a restyle
  plus targeted component edits, not token changes alone.
- **Track accents** need not be distinguishable by colour alone: tracks are always named, and each
  gets a Lucide icon too. Contrast checks apply to text, not to accent swatches.
- **Reference availability.** It was reachable on 2026-11-27; the palette above is recorded. If it
  is unreachable later, motion keeps today's values (spring ~0.6 s, ~40 ms stagger) — no blocker.
- **Lesson edits allowed:** layout-only changes in MDX (positions, `screen()` coordinates, a
  per-Link `route`) are fine when the new shapes cause overlaps; text and states never change.
- **Top-face icon size rule:** drawn only when the block's top face is at least 1.5 × 1.5 units;
  smaller blocks show just the label. With both, icon on the top face, label centred under it on the
  front.
- **Backward compatible** means the prop API and the behaviour tests (enter/move/exit, Replay,
  Pause, links following, keys). Tests that assert exact old geometry or old icon paths may be
  updated when the look changes on purpose — say so in the commit.

## Left to the builder

Exact role-fill per variant, Lucide icon picks, spring numbers, outline widths, the rounded-corner
radius of soft cubes and elbows, module folder colour order, how the hard shadow is applied in SVG.
