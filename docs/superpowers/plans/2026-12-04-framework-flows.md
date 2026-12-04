# Framework Flows Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The React and Vue lessons (30 lessons, about 270 steps) teach on the stage with an animated 2D
`<Flow>` on every step, replacing both the 3D `<Scene>`s (React only: component-model, state-props, effects,
state-management) and the `<Demo stage>`s (every other step). The Flow makes the idea visible without clicking.
Each lesson keeps at most its 2 most hands-on demos as in-text demos. Angular already uses Flows and only gets a
layout clean-up.

**Out of scope:** rewriting prose or changing what a lesson teaches; adding, removing or reordering steps or
lessons; changing `learn` lists (step numbers stay valid because the step count does not change); code blocks;
changes to `Flow`, `Scene`, `Demo` or other components; Frontend/Backend tracks; rewriting Angular lessons.

**Tech stack:** MDX lessons, `<Flow>` (`src/diagram/flow/Flow.tsx`), `<Demo>` (plain JS), `npm run check:flows`.

## Decisions

- **One `<Flow>` per step for React and Vue, as in Angular and the Design Patterns modules.** The user asked for
  2D with animation, and the three framework modules then look and read the same.
- **Keep every step and its prose meaning.** Only sentences that point at the old stage ("click Add on the stage",
  "the 3D scene shows") are reworded to point at the Flow or the in-text demo. The `learn` step numbers stay valid.
- **At most 2 in-text demos per lesson (counting demos that are already in-text).** Same rule as the Frontend
  Design Patterns conversion; the limit test already enforces it.
- **Delete the Scene helpers** (`import { screen } …` and `export const node`/`n` at the top of component-model,
  state-props, effects, state-management) once no Scene uses them. Dead helpers confuse later writers.
- **Templates:** `content/frameworks/angular/ng-signals.mdx` (framework Flow style: component nodes, the subject as
  `pattern`, tags for state) and `content/backend/design-patterns/dp-singleton-factory.mdx` (hop narration).
- **Batches follow lesson order**, so each writer owns a stretch of the module and keeps names consistent within it.
- **Add a content test that every React, Vue and Angular step has a `<Flow>`**, run last. It stops the stage demos
  and Scenes from coming back. (Design Patterns has the same rule but only by convention.)

## Open questions (for the user)

1. `CLAUDE.md` says "Design Patterns modules use a `<Flow>` on every step". Should it also say "and the
   Frameworks & Libraries track"? Agents must not edit `CLAUDE.md` without your say-so, so this plan leaves it alone.
2. Demos that are dropped are deleted, not kept anywhere. Is that OK, or do you want the best extras kept as a
   third in-text demo in a few lessons? (That would need a change to the limit.)

## Conversion recipe (every lesson-writer follows this)

For each step, in order:

1. **Read the step's prose and its current stage element.** Write down the one idea the step teaches and the
   order things happen in. The Flow animates exactly that sequence: 4-8 hops, each `note` saying **why**, in one
   or two short sentences that agree with the prose.
2. **Replace the stage element** (`<Scene …>…</Scene>` or `<Demo stage …/>`) with one `<Flow label=… w h nodes hops />`
   in the same place (right after `<StepMeta>`). `label` is a full sentence for screen readers.
3. **Pick a shape** for the step from the patterns below. Use the same shape for steps that compare two things
   (for example two Flows with the same nodes: wrong way, then right way), so the difference is the only change.
4. **Demos:** across the lesson, pick at most 2 demos where using it by hand teaches something the Flow cannot
   (typing into a controlled input, a stale closure, a transition that stays responsive, a watcher firing).
   Keep each as an in-text demo: remove the `stage` prop, give it a `caption` and a `height` of about 120-220,
   and place it after the paragraph that explains it. Delete the other stage demos. Demos that are already
   in-text count toward the 2.
5. **Reword only demo-pointing sentences** ("click the button on the stage" becomes "watch the Flow" or "try it
   in the demo below"). Fix the intro line that says what the demos do if it now says the wrong thing.

### Flow shapes

| Shape | Use for | Layout |
|---|---|---|
| **Tree** | props down, events up, lifting state, context/provide, slots, composition | parent at top centre, children in a row below (y about 6-7); `edges` for the structure, hops for the messages |
| **Render timeline** | re-renders, batching, snapshots, memo, transitions, keys | left to right: trigger, then the framework, then the component(s), then the DOM; `zones` titled `render` and `commit` (Vue: `effect run` and `patch`) |
| **Reactivity graph** (Vue) | ref/reactive/computed/watch/nextTick | source signal on the left, `computed`/watcher in the middle, template/DOM on the right; hops `read` (track) and `changed` (trigger) |
| **Lifecycle** | effects, cleanup, mount/unmount, refs, template refs | component node in the middle, framework on the left, DOM/browser API on the right; `tag` the component with its phase (`mounted`, `cleanup`) |
| **Request** | data fetching, Suspense, error boundaries, async components, server actions | component, then a cache/query client (`cache`), then the shop API (`server`); `tag` the component `loading`/`ok`/`error`; a boundary is a `zone` |
| **Server/browser** | Server Components, SSR, Nuxt, hydration | `zones` titled `server` and `browser`, side by side |
| **Test** | testing lessons | the test (`client`) acts on the rendered component; a fake API or store (`external`/`worker`); the last hop is the assertion with `set: good` |

### Node and hop conventions (the shop)

- **Components** keep the names the lesson already uses (`App`, `ProductList`, `ProductCard`, `CartBadge`,
  `QtyPicker`, `CheckoutForm`, …), `kind: 'plain'`. Vue components may use `sub: 'ProductCard.vue'`.
- **The lesson's subject** (the hook, `ref`, `computed`, the store, the context, the boundary, the query cache)
  is `kind: 'pattern'`, labelled with the API name: `useState`, `cart (ref)`, `useCartStore`, `<Suspense>`.
- **The framework runtime** is a node labelled `React` or `Vue`, `kind: 'worker'`. **The DOM / browser / user**
  is `client` (`DOM`, `user`, `browser`). **The shop API** is `server` with the lesson's endpoints
  (`GET /api/products`). Storage is `db`, a query cache is `cache`, a third-party library is `external`.
- **Data:** products are Mug 8, Cap 12, Pen 2 (whatever the lesson already uses wins). State is shown with
  `tag` (`cart: [Mug]`, `count 1`, `render #2`) and tone with `set` (`hot` = re-rendering or stale,
  `good` = up to date, `down` = error or unmounted, `active` = focused).
- **Hop kinds:** a prop passed down is `data`; a callback or emit going up is `event`; a framework call or
  request is `request`; a returned value or response is `response`; a thrown error or a warning is `error`.
- **Labels:** message labels of 20 characters at most (`setCart([...])`, `emit('add')`, `props.count`);
  node labels short, with a wider `w` (about 0.25 units per character) for long names.
- **Layout:** canvas `w={24}` and `h` 8-12; at least 2.5 units between boxes a message travels between; nothing
  overlaps. Run `npm run check:flows` after each lesson.
- **MDX:** `{`, `<`, `{{ }}`, `v-if` attributes and JSX in prose stay in backticks; no double quotes inside
  attribute values; apostrophes inside `'…'` strings need `\'`.

## Tasks

### Tasks 1-8: Convert lessons (`lesson-writer`, independent of each other; no shared files)

Each writer follows the conversion recipe and the templates. **Test per task:** `npx vitest run src/content-index`
(limits, StepMeta, demo count), `npm run check:flows` (no problems in the task's files), and
`npx vite build --outDir /tmp/fw-<task> --emptyOutDir` (use the agent scratch dir). Also grep the task's files:
no `<Scene`, no `stage` prop, no leftover `screen`/`node` helpers, exactly one `<Flow` per `##` step.

| Task | Files (all under `content/frameworks/`) | Notes |
|---|---|---|
| 1 (R1) | `react/component-model.mdx`, `react/state-props.mdx`, `react/rendering.mdx`, `react/composition.mdx` | first two are Scene lessons: delete `screen` import and `node` helper; state-props already has 2 in-text demos (keep them, no more) |
| 2 (R2) | `react/effects.mdx`, `react/hooks-rules.mdx`, `react/refs-dom.mdx`, `react/memoization.mdx` | effects is a Scene lesson (delete `screen` and `n`); it has 1 in-text demo already |
| 3 (R3) | `react/state-management.mdx`, `react/forms.mdx`, `react/data-fetching.mdx`, `react/suspense-errors.mdx` | state-management is a Scene lesson (delete `screen` and `node`); it has 1 in-text demo already |
| 4 (R4) | `react/transitions.mdx`, `react/server-components.mdx`, `react/testing-components.mdx` | |
| 5 (V1) | `vue/vue-templates.mdx`, `vue/vue-reactivity.mdx`, `vue/vue-components.mdx`, `vue/vue-slots.mdx` | vue-components' intro says the demos imitate Vue; keep that sentence true |
| 6 (V2) | `vue/vue-watchers-lifecycle.mdx`, `vue/vue-composables.mdx`, `vue/vue-template-refs.mdx`, `vue/vue-provide-inject.mdx` | |
| 7 (V3) | `vue/vue-forms.mdx`, `vue/vue-pinia.mdx`, `vue/vue-data-fetching.mdx`, `vue/vue-async-suspense.mdx` | |
| 8 (V4) | `vue/vue-transitions.mdx`, `vue/vue-ssr-nuxt.mdx`, `vue/vue-testing.mdx` | vue-transitions: one kept in-text demo should show a real CSS transition (respect reduced motion) |

### Task 9: Angular layout polish (`lesson-writer`, independent)

**Files:** only the `content/frameworks/angular/ng-*.mdx` files that `check:flows` reports.
- [ ] Run `npm run check:flows` and fix every problem reported for `content/frameworks/angular/` by moving or
  resizing nodes, or shortening labels to 20 characters. Do not change hops, notes or prose.
- [ ] **Test:** `npm run check:flows` reports nothing for Angular; `npx vitest run src/content-index`.

### Task 10: "A Flow on every step" content test (`implementer`; depends on Tasks 1-9)

**Files:** `src/content-index/lesson-limits.ts`, `src/content-index/content-lint.test.ts`, `docs/authoring.md`
- [ ] Failing test first: a frameworks lesson whose step has a `<Demo stage>` or a `<Scene>` and no `<Flow>` gives a
  problem such as `step 3 "useState" has no <Flow>`; a lesson with a Flow on every step gives none; a
  `frontend/css/` lesson is not checked.
- [ ] Add the check to `lessonLimitProblems` for paths under `frameworks/` (reuse the step splitting already used
  by the limits). The existing real-content scan then covers all 47 lessons.
- [ ] `docs/authoring.md`: in the lesson checklist, the "Every step has its own `<Scene>`" line also names
  Frameworks & Libraries as a Flow-on-every-step track.
- [ ] **Test:** `npx vitest run src/content-index`.

**Waves (5 agents at most):** Wave 1: Tasks 1, 2, 5, 6, 9. Wave 2: Tasks 3, 4, 7, 8. Wave 3: Task 10, then
Verification.

## Verification (after all tasks, one agent)

```bash
npm test
npx tsc -b --noEmit
npm run lint
npm run check:flows
npx vite build --outDir <scratch dir>/fw-final --emptyOutDir   # never npm run build
```

Plus: `grep -rn "<Scene\|^\s*stage$" content/frameworks` returns nothing.

Manual check in `npm run dev`: open every React and Vue lesson; each step's Flow plays and loops, Replay, Pause,
Step and the hop dots work, and with reduced motion it starts paused. The kept in-text demos run under the step
text. state-props step 3 ("A snapshot per render") now shows two renders and the `setCart` message between them
clearly. Light and dark themes both read well.

## Risks

- **Narration drifting from the prose:** a note that contradicts a paragraph is worse than no Flow. The reviewer
  reads each step's notes against its text, focusing on subtle claims (React batching and snapshots, Vue's
  track/trigger and `nextTick`, Suspense fallbacks, Server Components vs client components, hydration).
- **Volume:** about 270 new Flows. Overlaps and long labels are likely; `check:flows` catches layout only.
- **Losing hands-on value:** some stage demos showed real behaviour (forms, transitions). Writers must keep the
  best 2 per lesson, not the first 2.
- **MDX breakage** when deleting the Scene helpers in the four Scene lessons (a `//` comment left above an
  `export`, a stray `{`), and Vue `{{ }}` or `@click` left bare in prose. The content tests catch most of it; the
  build catches the rest.
- **Consistency across writers:** node names and kinds must match the conventions above so the modules look the
  same; the reviewer spot-checks one lesson per batch.
