# Frontend Track Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a sandboxed `<Demo>` component with knobs and console capture, build-time syntax highlighting for code blocks, per-track code/demo lint limits, then write all 29 Frontend lessons module by module.

**Architecture:** `Demo` renders an `<iframe sandbox srcdoc>` built from the lesson's html/css/js plus a `:root` block of resolved theme tokens; knobs and theme changes rebuild the srcdoc; JS demos get `allow-scripts` and a console-forwarding prelude. Highlighting is `@shikijs/rehype` (JS regex engine) in the MDX pipeline with two CSS-variable themes. Lessons follow the existing authoring checklist with Frontend-specific limits.

**Tech Stack:** React 18.3, MDX 3 (@mdx-js/rollup), Vite 6, Vitest 5 + RTL, Shiki (`@shikijs/rehype`).

**Spec:** `docs/superpowers/specs/2026-11-28-frontend-track-design.md`

## Global Constraints

- Demo: iframe never has `allow-same-origin`; `allow-scripts` only when `js` is given; `height` required; ≤ 3 knobs; ≤ 2 Demos per lesson; html/css/js strings ≤ 20 lines each.
- Code: Frontend ≤ 3 fenced blocks per lesson, ≤ 15 lines each; other tracks ≤ 1 (unchanged).
- Highlighting at build time only (no runtime highlighter in the bundle); languages html, css, js, ts, jsx, tsx, json, bash.
- Palette tokens only; demos themed from resolved tokens, light and dark.
- Lessons: 7–10 steps, StepMeta, learn 4–6, own Scene per step, original wording, `status: ready`, no `//` above export, no bare `{A, B}` in body; accurate current browser facts; React for Components & State.
- Commits end with the Co-Authored-By trailer from the committer's own system reminder.

## Review Focus

1. A demo whose CSS contains `</style>` or html containing `</body>`-like text must not break out of its slot in the srcdoc (escape or structure safely).
2. Theme toggle while a JS demo is running: frame rebuilt, log cleared, no message from a stale frame accepted.
3. Messages from other windows/frames (or a demo spoofing a different shape) are ignored.
4. Narrow right panel (300px) and phone width: frame and knobs fit, no page horizontal scroll; long code lines scroll inside the block.
5. Lessons in other tracks still build and render (highlighting change must not alter their code blocks' text or break the steps/remark pipeline).

---

### Task 1: Demo component, highlighting, lint limits

**Files:** Create `src/mdx/Demo.tsx`, `src/mdx/Demo.module.css`, `src/mdx/Demo.test.tsx`, `src/mdx/code.css` (or module); modify `src/mdx/components.ts` (register Demo), `vite.config.ts` (rehype Shiki), `src/main.tsx` or global CSS (code theme vars), `src/content-index/content-lint.test.ts` (per-track fence limits, Demo limits), `docs/authoring.md` (Demo + code sections), `package.json`.

**Interfaces — Produces:** `Demo({ html, css, js?, height, knobs?, caption?, showCss? })`; `buildSrcdoc({ html, css, js?, tokens, knobs })` (pure, exported for tests); highlighted `<pre class="shiki">` with `--shiki-light`/`--shiki-dark` variables.

- [ ] **Step 1: Failing tests:** srcdoc contains html, css and a `:root{--card:…}` block; `sandbox` attr is `""` without js and `"allow-scripts"` with js, never `allow-same-origin`; `</style>` inside css and `</script>` inside js cannot terminate their slots (escaped); clicking a knob value rebuilds srcdoc with `selector { property: value }` and marks the button `aria-checked`; CSS view highlights the knobbed declaration; theme attribute change rebuilds srcdoc with new token values; a `message` from the frame's window with `{type:'log', level, text}` appends a log line, a message from another source is ignored; Run again rebuilds; a ```css fence in an MDX test file renders `pre.shiki` with spans; content-lint: Frontend fence count/length limits and Demo count/length limits enforced, other tracks ≤ 1 fence.
- [ ] **Step 2:** `npx vitest run src/mdx src/content-index` — Expected: FAIL.
- [ ] **Step 3: Implement** (see spec Clarifications).
- [ ] **Step 4:** `npm test && npx tsc -b && npx eslint src && npm run build` — Expected: PASS; existing lessons' code blocks still render.
- [ ] **Step 5: Commit** `feat(mdx): live Demo component, build-time code highlighting, per-track lint limits`
- [ ] **Step 6 (controller):** Chrome: a throwaway flexbox demo with knobs, a JS demo with console log, a highlighted code block, light/dark, narrow panel.

### Tasks 2–9: Frontend lessons, one module per task

Writers (up to 3 in parallel, one file each), module reviewer (facts, code correctness, states, checklist), fixes, `npm run build && npm test`, controller Chrome walk + overlap scan + demos clicked, commit per lesson.

| Task | Module | Lessons |
|---|---|---|
| 2 | how-the-web-works | url-to-pixels, html-document, the-dom |
| 3 | css | box-model, cascade-specificity, flexbox, grid, responsive-design |
| 4 | javascript-runtime | closures-scope, this-prototypes, event-loop, promises-async |
| 5 | browser-apis | events, fetch-cors, web-storage |
| 6 | rendering-performance | critical-rendering-path, reflow-repaint, core-web-vitals, lazy-loading |
| 7 | components-state | component-model, state-props, effects, state-management |
| 8 | accessibility | semantic-html, keyboard-focus, aria-basics |
| 9 | tooling | modules-bundlers, typescript-basics, frontend-builds |

### Task 10: Final

- [ ] Whole-branch review (most capable model); one fix wave; re-review; full Chrome walk; finishing menu.
