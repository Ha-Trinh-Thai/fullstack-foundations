# Collapsible modules in the sidebar (design)

Date: 2026-12-03 · Status: approved 2026-12-03 · Size: small change

## Intent
Every module in the sidebar (e.g. "01. HTTP 4/4") can be folded to hide its lessons, like tracks
already can.

## Decisions (owner)
- Option B: when a track opens, all its modules are expanded (as today); modules fold only on click.

## Calls made by Claude (approved with the design)
- Fold state lives in memory for the session and resets to all-open on reload (no storage).
- Navigating to a lesson inside a folded module unfolds that module, so the current lesson stays
  visible.
- Empty ("coming soon") modules fold the same way.
- The module row is a `<button aria-expanded>` with a chevron; title and done count stay visible.

## Approaches
1. **Per-module fold map in `Sidebar` state, keyed `track/module` (picked):** mirrors the track
   toggle, no new files.
2. `<details>/<summary>`: free semantics, but can't be re-opened programmatically on navigation
   without extra effect code and styles differ per browser.
3. Persist in localStorage (owner's option C): declined.

## Non-goals
No change to track toggling, the lesson page, or default open/closed tracks.
