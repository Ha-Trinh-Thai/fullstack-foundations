# Frontend track with live demos and highlighted code (design)

Date: 2026-11-28 · Status: approved by the owner (chat, 2026-11-28) · Builds on the reference-look and
Generic CS designs.

## Intent

Write all 29 Frontend lessons (8 modules, stubs today) the same way as Generic CS and System Design,
and — because frontend is about code you can see working — add **live demos** and **highlighted code
snippets**, both shown in the right panel (the step card, under the step text). The diagram stays in
the middle stage.

## Decisions made by the owner

- Live demos: yes. Demos and code snippets live in the right panel.
- All 29 lessons, module by module, same process (writer per lesson → module fact review → Chrome walk
  + overlap scan → commit).

## A. `<Demo>` — a live, sandboxed HTML/CSS(/JS) example

MDX usage (inside a step):

```mdx
<Demo
  height={180}
  html={`<div class="row"><b>1</b><b>2</b><b>3</b></div>`}
  css={`.row { display: flex; gap: 8px; } b { padding: 8px 12px; }`}
  knobs={[{ selector: '.row', property: 'justify-content', values: ['flex-start', 'center', 'space-between', 'space-around'] }]}
/>
```

- Renders an `<iframe sandbox srcdoc>` (no `allow-same-origin`, so the demo cannot touch the page,
  its storage or cookies; scripts only when `js` is given → `sandbox="allow-scripts"`).
- Props: `html` (string), `css` (string), optional `js` (string), `height` (px, required so the panel
  doesn't jump), optional `knobs` (list of `{ selector, property, values[], label? }`; at most 3 knobs;
  each is a segmented control above the frame; choosing a value updates the frame live by posting a
  message to it, no reload), optional `caption`, optional `showCss` (default true when knobs exist: a
  read-only CSS view under the frame with the knobbed declaration highlighted and its current value).
- Theme: the frame's base styles come from our tokens (light/dark) — background `--card`, text
  `--ink`, font JetBrains Mono — and update when the theme toggles.
- JS demos: `console.log` inside the frame is captured and shown in a small log panel under it
  (max ~8 lines, newest last); errors shown in the log in rust. A **Run again** button re-runs the
  script (reload of the frame only).
- Accessibility: the frame has a `title` (caption or "Live demo"); knobs are real buttons in a
  `role="radiogroup"` with `aria-checked`; keyboard usable; reduced motion respected by demo CSS where
  relevant (author guidance).
- Size: fits the right column (≈300–420px wide); the frame is 100% wide of the panel.
- Safety: content comes only from our own MDX (no user input), sandboxed anyway.

## B. Code snippets

- Fenced code blocks (` ```css `, ` ```html `, ` ```js `, ` ```ts `, ` ```tsx `, ` ```jsx `) get **syntax
  highlighting at build time** (Shiki via a rehype plugin) with two themes switched by our light/dark
  `data-theme` (CSS variables), so there's no runtime highlighter.
- Code blocks render in the step text, i.e. the right panel. They get the card style of the reference
  look, a small language tag, horizontal scroll inside the block (never the page).
- Limits: **Frontend lessons: up to 3 code blocks per lesson, each ≤ 15 lines.** Other tracks keep 1.
  The content-lint test enforces both (per track).

## C. The 29 lessons

Modules in `_track.yaml` order: How the Web Works (url-to-pixels, html-document, the-dom), CSS
(box-model, cascade-specificity, flexbox, grid, responsive-design), JavaScript Runtime (closures-scope,
this-prototypes, event-loop, promises-async), Browser APIs (events, fetch-cors, web-storage), Rendering &
Performance (critical-rendering-path, reflow-repaint, core-web-vitals, lazy-loading), Components & State
(component-model, state-props, effects, state-management), Accessibility (semantic-html,
keyboard-focus, aria-basics), Tooling (modules-bundlers, typescript-basics, frontend-builds).

Each lesson: the authoring checklist (7–10 steps, StepMeta, learn 4–6, own Scene per step, original
wording), plus for this track:
- A scene per step in the stage (DOM trees, box model slabs, scope zones, event-loop stack/queues,
  request routes, render pipeline, component trees…), using existing kit pieces.
- **Live demos where seeing the real thing helps** — required in the CSS module (each lesson ≥ 1 demo
  with knobs), and used in events, the box model, responsive design, reflow/repaint, focus, semantic HTML
  etc. — at most 2 demos per lesson so the panel stays readable.
- Code is correct, current and framework-neutral where possible; Components & State uses React (the
  site's own stack) and says so; no deprecated APIs.
- Browser facts stated accurately (e.g. INP replaced FID in Core Web Vitals in 2024; microtasks run
  before the next task; CORS is enforced by the browser).

## Non-goals

No editable code playground (knobs only), no external CDNs inside demos, no network calls from demos
except where a lesson explicitly shows a failing fetch (it fails in the sandbox, which is the point —
or simulate with a fake), no new tracks.

## Testing

- `Demo`: renders a sandboxed iframe with srcdoc containing the html/css; no `allow-same-origin`;
  `allow-scripts` only with `js`; knob buttons in a radiogroup, choosing one posts the new declaration
  (message handler tested) and highlights it in the CSS view; console capture shows log lines; height
  fixed; theme tokens injected and updated on theme change; title present.
- Highlighting: a ```css block renders highlighted spans with both theme variables; plain fences still
  render; no runtime highlighter in the bundle.
- Content lint: Frontend allows ≤ 3 code blocks of ≤ 15 lines; others 1; Demo count ≤ 2 per lesson.
- Per module: build + tests, Chrome walk (no console errors), overlap scan, demos clicked through.

## Clarifications (builder check, my calls)

1. **Theming the frame:** the frame can't read our CSS variables. The host reads the resolved token
   values (`getComputedStyle(document.documentElement)` for `--card`, `--ink`, `--muted`, `--line`,
   `--green-3`, `--rust`, font) and writes them as a small `:root{…}` block into the srcdoc; when the
   theme changes (`data-theme` attribute observed), the srcdoc is rebuilt.
2. **Knobs re-render the srcdoc** with the chosen declaration appended (`selector { property: value }`).
   A pure HTML/CSS demo therefore needs **no scripts at all** (`sandbox=""`); "no reload" is dropped —
   a re-render of a tiny document is instant. JS demos (`sandbox="allow-scripts"`) re-run on knob change
   or **Run again**; that double-firing is expected and fine. Console capture: a small injected prelude
   in JS demos forwards `console.log/error` via `parent.postMessage`; the host only accepts messages
   whose `source` is its own frame.
3. **Lint mechanics:** track = the path segment `content/<track>/`. Counted: fenced code blocks in the
   MDX body (outside `export`/`{/* */}`), not Demo props. Frontend ≤ 3 fences of ≤ 15 lines each; other
   tracks ≤ 1 (existing lessons already comply — verify). `<Demo` occurrences ≤ 2 per lesson; each
   Demo's `html`/`css`/`js` string ≤ 20 lines. Regex over source is fine (same approach as the existing
   lint tests).
4. **Mounting:** `Demo` is registered globally in `src/mdx/components.ts` (no imports in lessons). Code
   blocks are highlighted at build time by a rehype plugin, so the step text that StepCard renders
   already contains the highlighted `<pre>`; only CSS is needed for the card look.
5. **Shiki:** `@shikijs/rehype` with the **JavaScript regex engine** (no WASM), languages html, css, js,
   ts, jsx, tsx, json, bash; any other fence renders plain. Two themes emitted as CSS variables, switched
   by `data-theme` (and `prefers-color-scheme` if no explicit theme). Build-time only.
6. **Tests:** jsdom tests assert the srcdoc content, sandbox attributes, knob → new srcdoc, theme →
   new srcdoc, and the message handler with a mocked `MessageEvent` from the frame's window; no real
   frame execution.

## Left to the builder

Demo visual details (frame border, knob style within the reference look), the Shiki themes (pick two
that match the palette), how the CSS view highlights, log panel styling.
