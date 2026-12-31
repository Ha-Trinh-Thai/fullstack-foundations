# Foundations

A course site for full-stack fundamentals: Vite + React 18 + TypeScript, lessons in MDX, tests with vitest.
Twelve tracks (Generic CS, Frontend, Backend, Testing, DevOps, System Design, TypeScript, Frameworks & Libraries, Python, Rust, Go, AI). See `README.md` for the architecture and
`docs/authoring.md` for every lesson rule.

## Commands

```bash
npm run dev            # http://localhost:5173
npm test               # vitest (unit, component and content tests)
npx tsc -b --noEmit    # types
npm run lint
npm run check:flows    # layout of every <Flow> in content/ (exits 1 on overlaps, arrows through boxes…)
npm run build          # tsc + vite build; also validates all content
```

Node 22.12+ (`.nvmrc`). Parallel agents must not run `npm run build` (it writes `dist/`): use
`npx vite build --outDir <scratch dir> --emptyOutDir`.

## Where things are

- `content/<track>/<module>/<slug>.mdx`: lessons; modules and groups in `content/<track>/_track.yaml`.
- `src/content-index/`: parses and validates content; `lesson-limits.ts` + `content-lint.test.ts` hold the limits.
- `src/lesson/`: the step reader; `remark-steps.ts` lifts each step's stage element.
- `src/diagram/`: `Diagram` (flat), `iso/` (`Scene` kit), `flow/` (`Flow`, animated 2D sequence).
- `src/practice/`: the Practice section (`/practice`): stories as typed data in `stories/`, the scenario player, its own progress store; `src/app/` imports it only through `lazy.tsx`, and its pages list stories from `virtual:practice-index` and load one with `story-loader.ts`, never from `stories/index.ts`.
- `src/mdx/`: `Demo`, `Callout`, the MDX component map. `src/styles/tokens.css`: colours, never raw hex in components.
- `docs/superpowers/specs|plans/`: design notes and implementation plans, one file per feature.

## Rules

- Lessons: 7-10 `##` steps, one `<StepMeta>` and one stage element (`Flow`, `Scene` or `Demo stage`) per step,
  learn list of 4-6 items; every track at most 2 code blocks per step (25 lines each, lines ≤ 80 characters) and 2 in-text demos per lesson. Design
  Patterns modules (both tracks), System Design, Frameworks & Libraries, Testing, TypeScript, Python, Rust, Go, AI and DevOps use a `<Flow>` on every step.
- Practice stories: three options per scenario, exactly one correct, a 2D `<Flow>` of 3-6 hops for the problem and for each option; rules in `docs/authoring.md`, checked by `stories.test.ts`.
- Components: CSS modules + design tokens, accessible names on every control, respect reduced motion, a test
  next to the code (`*.test.tsx`).
- Content is original writing; the running examples are a shop (Frontend, Frameworks) and the Express + `pg` shop API (Backend; the Frameworks Express module builds it and the NestJS module rebuilds it); DevOps ships, runs and observes the shop API; Testing tests both; TypeScript types both; Python, Rust and Go use a small, self-contained example per lesson; AI uses `shop-ai`, a Python service answering from the shop's help pages, and its Claude module a TypeScript support assistant for the shop API, both with facts from the official docs, not from memory.
- Git: work on a branch, conventional messages (`feat(…)`, `content(…)`, `fix(…)`, `style(…)`), commit or push only
  when asked.

## Workflow and subagents

For anything beyond a small edit, use the `/deliver` skill: **evaluate → plan → implement → test → review**.
Agents live in `.claude/agents/` with their model pinned for cost and speed:

| Agent | Model | Use for |
|---|---|---|
| `scout` | haiku | read-only search: where is X, what does Y touch |
| `planner` | opus | writes the plan to `docs/superpowers/plans/` |
| `implementer` | sonnet | one code task, test-first |
| `lesson-writer` | sonnet | 1-4 lessons per agent, following a template lesson |
| `tester` | haiku | full verification, short failure report |
| `reviewer` | opus | independent review of the diff before commit |

Run independent tasks in parallel (one message, several agents, no shared files); keep to about 5 at once.
Do small lookups and one-file fixes yourself instead of spawning an agent.
