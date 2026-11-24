# Three-column reader + the full System Design track (design)

Date: 2026-11-24 · Status: draft, awaiting approval · Builds on the course-site and isometric-kit designs.

## Intent

The owner wants lessons to read like the System Design reference site
(https://designed-to-scale.vercel.app/#/request-lifecycle/1, observed in Chrome on 2026-11-24) and
wants every System Design lesson written, not just Napkin Math.

**Why:** the owner studies system design with this site; 38 of its 40 lessons are empty stubs, and
the current one-column reader hides the text below the diagram.

## Decisions already made by the owner

- New layout for **all tracks** (one reader).
- Write **all 40** System Design lessons, **module by module**, checking each module in Chrome before
  the next. The owner may stop at any point.
- **Keep our colours** (existing tokens, light/dark, track accents).

## Goals

### A. Reader layout (all tracks)

Desktop (≥ 1100px), three columns:

1. **Left:** the existing course sidebar (unchanged), with an overall progress meter at the bottom.
2. **Middle:**
   - breadcrumb `01. Foundations / Lesson 1 of 3`;
   - title, plus chips for minutes, level and step count;
   - summary line;
   - the **stage** card (scene with its stats row and Replay/Pause, legend in the bottom-left);
   - an **"In this lesson" stepper**: numbered circles joined by a line, each with the step's short
     label, the current one highlighted, done ones filled, "Step N of M" on the right. Clicking a
     circle goes to that step.
3. **Right:**
   - the **step card**: `STEP N / M`, a kind badge, the step title, the step text with callouts;
   - Back / "Next: *short label* →" buttons, with keyboard hints under them (← → step, R replay,
     Space pause);
   - below the step card, a **"You'll learn"** card: a checklist from frontmatter, where items tick
     as the reader passes the step that teaches them.

Intro (step 0) shows the summary, the step list and the "You'll learn" card, with a Start button.

Below 1100px, the right column moves under the stage. Below 760px, a single column in this order:
stage, step card, stepper (scrollable horizontally inside itself), then the "You'll learn" card. The
sidebar is the existing drawer. There is never a page-level horizontal scroll.

Keyboard: ← → move between steps (existing); **R** = Replay, **Space** = Pause/Play when the step has
a scene (ignored while typing, and Space only when focus is not on a button or link).

### B. Lesson format additions (backwards compatible)

- **Step metadata:** an optional `<StepMeta short="Find address" kind="problem" />` anywhere in a
  step. `short` is the stepper label (defaults to the `##` title). `kind` is one of `problem`,
  `idea`, `technique`, `solution`, `case`, `recap`, and is shown as the badge (no badge when
  missing). The content index reads it, like it reads step titles, so the stepper and the Next
  button know every step's short label without loading the lesson.
- **"You'll learn":** frontmatter `learn:` with a list of items, each `{ text, step }`. The item is
  ticked once the reader has reached that step. It is validated: `step` must exist.
- **Scene legend:** `Link` gains `kind`: `request` | `response` | `handshake` | `event` | `data`
  (default `request`). Each kind has a dot colour from existing tokens. A scene shows a legend (dot +
  word) for the kinds its links use.
- **More Block variants** (fresh icons): `client` (laptop), `phone`, `browser`, `cdn`, `gateway`,
  `worker`, `bucket` (object storage), `lock` (auth/secrets), `dns`, plus the existing ones.
- **Free floor label:** `Label` for isometric scenes is **not** added. `Tag` and `Note` cover it.

### C. The System Design track

All 40 lessons in `content/system-design/` reach `status: ready`, in module order:
Foundations (3), Scaling (5), Data & Storage (11), Communication (4), Reliability (4),
Architecture (4), Security (3), Shipping (2), Whole Systems (4). Napkin Math gets `StepMeta` and
`learn` too.

Each lesson:
- 7–10 steps, each with a `StepMeta`;
- a problem → idea/technique → solution → case → recap arc, where it fits;
- an isometric scene per step that changes something meaningful (moves, arrivals, counts, flows,
  failures), with stable ids;
- correct, current engineering;
- **original wording, examples and scenarios.** Only the lesson topics and titles (already in our
  stubs) follow the reference outline. Step lists, text, numbers and pictures are our own.

## Non-goals

- No colour or theme change.
- No new tracks' content (Generic CS, Frontend and Backend stay as they are, but get the new
  layout).
- No "Practice", "Design Lab" or "Cheatsheets" pages, no search, no i18n.

## Approaches

| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | One reader layout for all tracks, lesson metadata in MDX (`StepMeta`, `learn`) read by the content index | One code path; small authoring additions; content index must parse one more element |
| B | Step metadata in frontmatter lists | Easy to parse, but step titles and metadata drift apart when steps are edited |
| C | Separate System Design reader | Two layouts to maintain; the owner chose all tracks |

## How the work runs

1. Plan and build the layout + format additions (tests first, reviewed).
2. Write lessons one module at a time. A writer agent drafts each lesson from `docs/authoring.md` and
   this spec. A reviewer checks the facts and the arithmetic. I then check the module in Chrome and
   send layout fixes back before the next module starts.
3. Final whole-branch review, then the finishing menu.

## Testing

- Layout: component tests for the stepper (labels, current/done, click navigates), the step card
  (badge, Next label from the following step's `short`), the "You'll learn" ticks, keyboard R/Space,
  and the intro. Content-index tests for `StepMeta` and `learn` (including validation errors).
- Kit: legend renders the kinds used; new variants render.
- Each module: `npm run build` (validates all content) and `npm test`; Chrome at 1440px and phone
  width, light and dark, every lesson, every step reachable, no console errors.

## Left to the builder

Exact breakpoints within the ranges above, chip and badge styling within the existing tokens, icon
drawings, how the stepper scrolls on phones, and each lesson's step breakdown and scenes.
