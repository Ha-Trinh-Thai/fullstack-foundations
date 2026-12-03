# Staircase favicon (design)

Date: 2026-12-03 · Status: approved 2026-12-03 · Size: small change · Superseded 2026-12-03: the owner replaced the staircase with an orange open book (Lucide "book-open", stroke #d0683a, pages #fcdcbd).

## Intent
Give the site a logo. The owner picked the **Staircase** sketch (four isometric blocks rising as
steps, from the tagline "one step at a time") and wants it used **only as the browser tab icon**.
The top bar and home page keep the plain "Foundations" text.

## Design
- `public/favicon.svg`: the staircase, four blocks with System Design (purple `#7a5cb0`) tallest at
  the back, then Backend (`#3f8f6b`), Frontend (`#d0683a`) and Generic CS (`#5a9a4f`) as the lowest
  step. Faces shaded from the light-theme track colours; outline in ink `#1d1b18`, switched to
  `#efe6d6` under `@media (prefers-color-scheme: dark)` inside the SVG so it reads on dark tabs.
- `index.html`: `<link rel="icon" type="image/svg+xml" href="./favicon.svg" />` (relative, matching
  Vite `base: './'`, so it works on Vercel, Netlify and sub-paths).

## Approaches
1. **SVG favicon with an in-file dark-mode outline (picked):** one sharp file at every size.
2. PNG/ICO set: blurry when scaled, several files, no dark-mode switch.
3. Inline React logo component: only needed for in-page use, which the owner declined.

## Non-goals
No logo in the top bar or home page; no apple-touch-icon or web manifest.
