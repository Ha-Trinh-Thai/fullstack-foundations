# HomePage wider + track-coloured card titles Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Widen the home page and restyle the track cards (no accent top border, title in track colour).

**Architecture:** A home-only container class in the shared CSS module; card rules edited in place.

**Tech Stack:** React 18, CSS modules (tests use `classNameStrategy: 'non-scoped'`), Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-03-homepage-cards-design.md`

## Global Constraints
- Home container max-width `1200px`; `.page` (880px) stays as-is for `TrackPage` and `NotFound`.
- Card border: `1px solid var(--border)` on all sides; no `border-top: 4px`.
- Card title colour: `var(--accent)` (set per card by `accent(t.color)`).

## Review Focus
- Light theme: track colours on `--surface` must stay readable (check in browser, both themes).
- Narrow window (~700px): cards wrap without horizontal scroll.
- Track pages must keep the 880px width (test below).

---

### Task 1: Home container and card restyle

**Files:**
- Modify: `src/app/pages.module.css` (add `.homePage`; edit `.card`, `.card h2`)
- Modify: `src/app/HomePage.tsx:14` (root uses `s.homePage`)
- Test: `src/app/shell.test.tsx`

- [ ] **Step 1: Write the failing test** `home uses the wide container; track pages keep the narrow one`: render `/`, expect `screen.getByRole('main').firstElementChild` (or the home root) to have class `homePage` and not `page`; render `/generic-cs`, expect its root to have class `page`.
- [ ] **Step 2: Run** `npx vitest run src/app/shell.test.tsx` — expect FAIL (no `homePage` class).
- [ ] **Step 3: Implement**: `.homePage` = `.page` padding with `max-width: 1200px`; `.card` drops `border-top`; `.card h2 { color: var(--accent); }`; `HomePage.tsx` root `className={s.homePage}`.
- [ ] **Step 4: Run** `npx vitest run` — all pass; `npx eslint . --ignore-pattern '.vite/**'` clean; `npm run build` succeeds.
- [ ] **Step 5: Browser check** home at full width and ~700px, dark and light theme.
- [ ] **Step 6: Commit** `feat(home): wider home page, track-coloured card titles` (spec, plan, code, test).
