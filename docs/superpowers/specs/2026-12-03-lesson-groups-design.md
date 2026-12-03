# Lesson groups inside a module (design)

Date: 2026-12-03 · Status: approved 2026-12-03

## Intent
Group the 15 React lessons by foundation inside the one React module (owner picked "groups inside
React" over splitting into modules), so a Vue module can later sit beside it with its own groups.

## Design
- `_track.yaml` module entry may list `groups: [..titles in order..]`. Lessons in that module set
  `group: "<title>"` in frontmatter. Build errors: group not in the module's list; module has groups
  but a lesson has none; lesson has a group but its module has none; `groups` not a list of strings.
- Index: `ModuleInfo.groups?: string[]`, `LessonMeta.group?: string`; lessons sort by group index,
  then `order`, so Next/Previous walks the groups in order. Modules without groups are unchanged.
- `lessonGroups(module)` (lookup.ts) returns consecutive runs `{ title?, lessons }` for rendering.
- Sidebar: a small muted, non-collapsible heading per group inside the module. Track page: an `h3`
  per group inside the module section.
- React groups: Core (Component Model, State & Props, Rendering, Composition) · Hooks (Effects,
  Rules of Hooks, Refs, Memoization) · Data & Forms (State Management, Forms & Actions, Data
  Fetching) · Async UI (Suspense & Error Boundaries, Transitions) · Server & Testing (Server
  Components, Testing Components). Orders renumbered 1–15 in that sequence.

## Approaches
1. **Groups declared on the module + `group` per lesson (picked):** explicit, validated, no folder moves.
2. Sub-folders per group: changes lesson paths and the module-folder rule in the index.
3. Split React into five modules: no kit change, but a long Frontend list (owner declined).

## Non-goals
Collapsible groups; groups in other tracks; changes to URLs or progress keys.
