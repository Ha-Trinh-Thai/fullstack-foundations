---
name: deliver
description: Run a feature or content request through the full pipeline in this repo - evaluate, plan, implement, test, review - delegating each stage to the right subagent and model. Use when the user asks to build, add, convert or change something non-trivial, or types /deliver.
---

# Deliver: evaluate → plan → implement → test → review

You are the orchestrator. Keep your own context small: delegate reading and doing to subagents, and
keep only their conclusions. Stages and their agents (models are set in `.claude/agents/*.md`):

| Stage | Agent | Model | Why that model |
|---|---|---|---|
| 1. Evaluate | `scout` (1-3 in parallel) | haiku | searching and reading is cheap work |
| 2. Plan | `planner` | opus | design decisions are where mistakes cost most |
| 3. Implement | `implementer` / `lesson-writer` (parallel) | sonnet | strong coding at a third of the cost |
| 4. Test | `tester` | haiku | running commands and summarising logs |
| 5. Review | `reviewer` | opus | an independent, careful read |

## 1. Evaluate

- Restate the request in one sentence. If it is a one-file change or a question, skip the pipeline and
  just do it.
- Send `scout`s with **narrow, separate questions** in one message (e.g. "which components render the
  stage?", "what tests cover X?"). Do not send a scout for something you can answer with one Grep.
- Decide the size: **S** (1-3 files, do it yourself or one implementer, no plan file), **M/L** (plan it).

## 2. Plan (M/L only)

- Give `planner` the request, the scout findings and any user constraints. It writes
  `docs/superpowers/plans/<date>-<topic>.md`.
- Read the plan summary. If it has **Open questions** that change what gets built, ask the user (one
  AskUserQuestion with at most 3 questions). Otherwise state the plan in 3-5 lines and continue; for a
  large or risky plan, wait for the user's go-ahead.

## 3. Implement

- One agent per task. Launch **independent tasks together in one message** (no shared files); run
  dependent tasks after the ones they need.
- Code → `implementer`. Lessons → `lesson-writer` (1-4 lessons each, name a template lesson).
- Each brief: the plan path, the task number, the files it owns, and the verify commands. Tell parallel
  agents to build into their own `--outDir` in the scratchpad, never `npm run build`.
- Keep to about 5 agents at once unless the user asked for more.

## 4. Test

- Run `tester` once after all tasks finish. On failures, send the failing items back to the agent that
  owns those files (SendMessage keeps its context) or fix small ones yourself, then run `tester` again.
- For UI changes, also look at the result in the browser (the `run` or `claude-in-chrome` skill),
  at least one screen per new feature.

## 5. Review

- Run `reviewer` on the diff. Fix blockers and should-fix items (or explain why not), then a last
  `tester` run if anything changed.

## Finish

- Summarise for the user: what changed, how it was verified (with numbers), what you did not check, and
  any trade-offs.
- **Do not commit or push unless the user asks.** When asked: branch off `main` first, use conventional
  messages like the history (`feat(...)`, `content(...)`, `fix(...)`), and split commits by concern.

## Cost and speed rules

- Never give a subagent a job you can do in 1-2 tool calls.
- Opus only for planning and review; never for search, running tests or bulk writing.
- Parallelise only truly independent work; two agents editing one file waste both.
- Ask agents for short reports (they say what changed and what passed), never full logs or file dumps.
