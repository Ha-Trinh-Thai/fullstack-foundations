# Collapsible sidebar modules Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let each sidebar module fold and unfold; all start open.

**Architecture:** `Sidebar` keeps `folded: Record<string, boolean>` keyed `${track}/${module}`; module
title becomes a toggle button; an effect unfolds the module of the current lesson.

**Tech Stack:** React 18, react-router 7, CSS modules, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-03-sidebar-module-collapse-design.md`

## Global Constraints
- Default: every module expanded. Fold state not persisted.
- Module row: `<button type="button" aria-expanded>` containing chevron, folder icon, "NN. Title", count.

## Review Focus
- Keyboard: module button reachable with Tab and toggles with Enter/Space (native button).
- Navigating via Next/Back to a lesson in a folded module unfolds it (test below).
- Existing track tests that query `getAllByRole('button', { expanded: false })` must still pass.

---

### Task 1: Module fold toggle

**Files:**
- Modify: `src/app/Sidebar.tsx`, `src/app/Layout.module.css` (`.navModuleTitle` styled as a button, hover like `.navTrackBtn`)
- Test: `src/app/shell.test.tsx`

- [ ] **Step 1: Failing tests** (fixture: Generic CS → module "Foundations" with lesson "Big o"):
  - `sidebar modules start expanded`: at `/generic-cs`, module button /Foundations/ has `aria-expanded="true"`, link /Big o/ present.
  - `sidebar module folds and unfolds`: click it → `aria-expanded="false"`, link /Big o/ absent; click again → present.
  - `navigating to a lesson unfolds its module`: fold, then `router.navigate('/generic-cs/big-o')` → `aria-expanded="true"`.
- [ ] **Step 2: Run** `npx vitest run src/app/shell.test.tsx` — expect the three to FAIL.
- [ ] **Step 3: Implement** in `Sidebar.tsx` (fold map, toggle button, unfold effect on `[currentTrack, currentLesson]`) and the CSS.
- [ ] **Step 4: Run** `npx vitest run` (all pass), eslint clean, `npm run build` ok.
- [ ] **Step 5: Browser check** fold/unfold, keyboard toggle, both themes.
- [ ] **Step 6: Commit** `feat(sidebar): collapsible modules` with spec and plan.
