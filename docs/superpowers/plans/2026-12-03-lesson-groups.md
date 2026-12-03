# Lesson groups Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Optional ordered groups inside a module, shown in the sidebar and track page; used by React.

**Architecture:** Parse `groups` in `parseTrack`, `group` per lesson in `buildIndex`, sort by group
index then order; `lessonGroups()` feeds `Sidebar` and `TrackPage`.

**Tech Stack:** TypeScript, React 18, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-03-lesson-groups-design.md`

## Global Constraints
- Modules without `groups` produce exactly the same index as before (`{ id, title, lessons }`).
- Error strings name the lesson path and the offending group.

## Review Focus
- A module with groups where two lessons share an `order` across groups: sort stays stable by group.
- Sidebar fold of the React module still hides its group headings.
- Next/Previous on the last lesson of a group goes to the first lesson of the next group.

---

### Task 1: Index groups (types, buildIndex, lessonGroups)
- [ ] Failing tests in `buildIndex.test.ts`: groups parsed onto the module; lessons sorted by group then order; errors for unknown group, missing group, group without module groups, non-list groups. `lookup.test.ts`: `lessonGroups` returns runs, and one untitled run for ungrouped modules.
- [ ] Implement in `types.ts`, `buildIndex.ts`, `lookup.ts`; run `npx vitest run src/content-index`.

### Task 2: Sidebar and track page headings
- [ ] Failing tests in `shell.test.tsx` with a grouped fixture module: sidebar and track page show group headings in order; folding the module hides them.
- [ ] Implement in `Sidebar.tsx`, `TrackPage.tsx`, `Layout.module.css`, `pages.module.css`.

### Task 3: React content
- [ ] `groups` on the React module; `group` + renumbered `order` on its 15 lessons; full suite, lint, build; browser check; commit.
