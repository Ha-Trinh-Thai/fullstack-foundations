# HomePage: wider page and track-coloured card titles (design)

Date: 2026-12-03 · Status: approved 2026-12-03 · Size: small change

## Intent
The owner wants the home page wider and the track cards restyled: no coloured top border, and each
card title in its track's colour.

## Decisions (owner)
- Wider home page.
- Cards: remove the 4px accent top border; title text uses the track colour (`--accent`, which maps
  to `--track-<id>`, tuned per theme in `src/styles/tokens.css`).

## Calls made by Claude (approved with the design)
- Home only gets a new container, max-width ~1200px, so the four cards fit in one row on a laptop;
  the grid still wraps on narrow screens. `TrackPage` and `NotFound` keep `.page` (880px).
- Cards keep their 1px border on all sides, the hover lift and the accent progress bar.

## Approaches
1. **Home-only container class (picked):** add `.homePage` in `pages.module.css` and use it in
   `HomePage.tsx`. Smallest change; other pages unaffected.
2. Widen the shared `.page`: also widens track pages, which the owner didn't ask for.
3. Inline styles in `HomePage.tsx`: breaks the CSS-module convention.

## Non-goals
No new sections, content or layout changes beyond width and card styling.
