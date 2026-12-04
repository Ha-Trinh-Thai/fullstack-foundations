# System Design Flows Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every step of the System Design track (40 lessons, 386 steps) teaches on the stage with an animated
2D `<Flow>` instead of a 3D `<Scene>`. The user asked for this because "2D demo will better understand than
3D". Each Flow keeps its Scene's point, plays it as a sequence of requests, replies and failures, and agrees
with the prose. The last task makes "a Flow on every step" a test rule for the track.

**Out of scope:** changing what a lesson teaches; adding, removing or reordering steps or lessons; changing
`learn` lists (the step count does not change, so step numbers stay valid); code blocks (still at most 1 per
lesson); `Flow`, `Scene` or other components; deleting the iso kit (Generic CS, Frontend and Backend still use
it); other tracks; the `src/lesson/__fixtures__/napkin-math.mdx` test fixture.

**Tech stack:** MDX lessons, `<Flow>` (`src/diagram/flow/Flow.tsx`), `npm run check:flows`
(`node scripts/check-flows.mjs <files>` for single files).

## Decisions

- **One `<Flow>` per step, replacing the step's `<Scene>` in place** (right after `<StepMeta>`). This is what
  the user chose, and it matches Frameworks and both Design Patterns modules.
- **The two steps with no Scene get a Flow too:** `foundations/napkin-math.mdx` step 7 "Sanity-check the
  answer" and `scaling/cdn.mdx` step 9 "Recap". The rule test needs a Flow on every step, and a recap Flow
  that replays the lesson's main path in 4-6 hops is cheap.
- **Stat cards and Note boxes go away; their content moves into tags and hop notes.** A Flow has no Stat. The
  numbers are already in the prose. A step's headline figure (`165 ms`, `95% hit`, `6,000 req/s`) becomes a
  `tag` on the node it describes, set by the hop where it changes.
- **Delete every helper** (`import … from '/src/diagram/iso'`, the `{/* … */}` comment that documents the
  helpers, and every `export const`) in the 27 lessons that have them. Once the Scenes are gone they are dead
  code, and dead code misleads later writers.
- **Template:** `content/backend/design-patterns/dp-retry-circuit-breaker.mdx` (services, failures, tones,
  narration that says why). Batch 1's `foundations/request-lifecycle.mdx` is the second reference for later
  waves once it is done.
- **Batches follow module order,** so one writer owns a stretch of a module and keeps node names the same
  across its lessons.
- **The rule test reuses `needsFlowOnEveryStep`:** extend its regex to `system-design/`. This is one line
  plus a test case, and the existing real-content scan then covers all 40 lessons.

## Open questions

None that change what gets built. Task 12 edits one rule line in `CLAUDE.md` because the user asked for the
whole track to move to Flows. The orchestrator confirms with the user before that line is committed.

## Conversion recipe (every lesson-writer follows this)

For each `##` step, in order:

1. **Read the step's prose and its Scene** (its `label`, pieces, links, tags, stats and notes). Write down the
   one idea the Scene shows and the order in which things happen.
2. **Replace `<Scene …>…</Scene>` with one `<Flow label=… w={24} h nodes hops />`** in the same place. `label`
   is a full sentence for screen readers; reuse the Scene's label, reworded where it describes 3D motion.
3. **Animate the idea in 4-8 hops.** Each `note` is one or two short sentences that say **why**, and it must
   agree with the prose and keep its numbers.
4. **Steps that compare** (before/after, one server/many, miss/hit) use the same nodes and positions as the
   step before, so the only change is the point being made.
5. **Reword only sentences that refer to the 3D picture** ("the tower", "the glowing box", "the cubes pile
   up", "on the floor", "the scene", "watch the dots"). Point them at the Flow ("the Flow", "the red box",
   "the messages"), or drop the reference. Leave all other prose, Callouts, the code block and `learn` alone.
6. **Delete the helpers** at the top of the lesson once no step uses them (see Decisions).
7. Run `node scripts/check-flows.mjs <file>` after each lesson and fix everything it reports.

### Scene to Flow mapping

| Scene piece | Flow |
|---|---|
| `Crowd`, `Block variant="client"\|"phone"\|"browser"\|"person"` | node `kind: 'client'` (`users`, `viewers Sydney`, `phone`); a crowd's size goes in `sub` or a `tag` (`10M/day`) |
| `Block variant="server"\|"gateway"\|"cdn"\|"dns"` | `kind: 'server'`; label with the role (`origin`, `API gateway`, `edge Sydney`, `DNS`) |
| `Block variant="db"` / `"bucket"` | `kind: 'db'` (`Postgres`, `primary`, `replica 1`; a bucket is `media bucket`, `sub: 'object store'`) |
| `Block variant="cache"` | `kind: 'cache'` (`Redis`, `edge cache`) |
| `Block variant="queue"` | `kind: 'queue'` (`orders queue`, `Kafka topic`) |
| `Block variant="worker"` | `kind: 'worker'` (`email worker`, `batch job`) |
| a third party (payment provider, identity provider, email API) | `kind: 'external'` |
| the lesson's subject (load balancer, rate limiter, circuit breaker, consistent-hash ring, saga orchestrator, leader, service registry) | `kind: 'pattern'`, so the eye goes to it |
| `Block variant="lock"`, `plain`, `hatched` | `kind: 'plain'`, a `lock` gets `sub: 'lock'` |
| `Zone` (region, data centre, availability zone, shard, network side) | `zones` entry with `title` (`eu-west`, `AZ a`, `shard 2`, `public internet`) |
| `Tiles`, `Cubes` (a row of servers, a pile of data) | 2-4 nodes plus a `sub` or `tag` with the real count (`× 9`, `550 TB`); never draw more than 6 boxes of one kind |
| `Link kind="request"` with packets | hop `kind: 'request'` (default) with the method or message as `label` |
| reply, read result | `kind: 'response'` |
| replication, writes copied, data moved by a job | `kind: 'data'` |
| events, pub/sub, notifications, purges, heartbeats | `kind: 'event'`; fan-out uses `to: [...]` |
| timeouts, 5xx, rejected requests, lost messages | `kind: 'error'` |
| `status="hot"` (overloaded, busy, stale) | `set: { id: 'hot' }`, with a `tag` saying why (`100%`, `old logo.png`) |
| `status="down"` (failed, partitioned, unmounted) | `set: { id: 'down' }` |
| healthy, up to date, cache hit, committed | `set: { id: 'good' }` |
| `status="active"` / the current node in a walk-through | `set: { id: 'active' }` |
| `Tag` | `tag` on the hop where it becomes true (1-3 words, `''` removes it) |
| `Stat` | `tag` on the node it measures (`165 ms`, `2,000 req/s`), plus the number in that hop's note |
| `Note` / `sum(...)` box | the hop notes; the arithmetic stays in the prose |
| work inside one box (hashing, sorting, a vote count) | hop `{ at: 'id', note }` |

### Layout and MDX rules

- Canvas `w={24}`, `h` 8-12. Clients on the left, the subject in the middle, storage and third parties on the
  right; replicas, shards and regions stack vertically. At least 2.5 units between boxes a message travels
  between; nothing overlaps; zones contain their boxes with about 0.5 unit to spare.
- Message labels 20 characters at most (`GET /p/42`, `INSERT`, `replicate`, `429`). Node labels short; widen
  `w` about 0.25 units per character for long names.
- Node ids are short and stable within a lesson (`u`, `lb`, `s1`, `db`, `r1`); one id never changes meaning.
- `{`, `<` in prose stay in backticks. No double quotes inside attribute values; apostrophes inside `'…'`
  strings need `\'`.
- A recap step's Flow replays the lesson's main path (4-6 hops) with the solution in place, ending on `good`.

## Tasks

### Tasks 1-11: Convert lessons (`lesson-writer`, independent of each other; no shared files)

Each writer follows the recipe and the template. **Test per task:**
- `npx vitest run src/content-index` (limits, StepMeta, learn step numbers);
- `node scripts/check-flows.mjs <the task's files>` reports nothing;
- `npx vite build --outDir /private/tmp/claude-502/s/487577794499/scratchpad/sd-<task> --emptyOutDir` (never
  `npm run build`; any helper scripts go in that same `sd-<task>` folder);
- grep the task's files: no `<Scene`, no `/src/diagram/iso` import, no `export const`, and the number of
  `<Flow` equals the number of `^## ` lines.

All paths are under `content/system-design/`.

| Task | Files | Notes |
|---|---|---|
| 1 | `foundations/request-lifecycle.mdx`, `foundations/latency-throughput.mdx`, `foundations/napkin-math.mdx`, `scaling/vertical-horizontal.mdx` | napkin-math step 7 has no Scene: add a recap Flow (crowd, LB, 9 servers, storage; tags carry 10M/day, 6,000 req/s peak, 9 servers, 550 TB) |
| 2 | `scaling/load-balancing.mdx`, `scaling/stateless.mdx`, `scaling/caching.mdx`, `scaling/cdn.mdx` | cdn step 9 "Recap" has no Scene: add a recap Flow (viewer, edge, shield, origin; miss then hit) |
| 3 | `data/sql-nosql.mdx`, `data/indexes.mdx`, `data/storage-engines.mdx`, `data/replication.mdx` | |
| 4 | `data/sharding.mdx`, `data/consistent-hashing.mdx`, `data/unique-ids.mdx` | consistent-hashing draws a ring from helpers (`pos`, `node`, `vnode`, `keys`): show the ring as nodes on a circle-like layout or as an ordered row with a wrap-around edge; keys moving on a node change are `data` hops |
| 5 | `data/cap.mdx`, `data/consensus.mdx`, `data/transactions.mdx`, `data/files.mdx` | cap: a partition is a `down` link node or an `error` hop between two region zones; consensus: the leader is `pattern` |
| 6 | `communication/apis.mdx`, `communication/queues.mdx`, `communication/pubsub.mdx`, `communication/realtime.mdx` | |
| 7 | `reliability/redundancy.mdx`, `reliability/rate-limiting.mdx`, `reliability/timeouts-retries.mdx`, `reliability/observability.mdx` | timeouts-retries: match the retry/backoff wording of the Backend template, but keep this lesson's own numbers |
| 8 | `architecture/microservices.mdx`, `architecture/service-discovery.mdx`, `architecture/sagas.mdx`, `architecture/batch-stream.mdx` | sagas: compensations are `error` then `request` hops back along the chain |
| 9 | `security/authentication.mdx`, `security/authorization.mdx`, `security/encryption.mdx` | identity provider is `external`; a rejected request is `error` with `401`/`403` |
| 10 | `shipping/testing.mdx`, `shipping/cicd.mdx`, `whole-systems/hld-lld.mdx` | |
| 11 | `whole-systems/design-url-shortener.mdx`, `whole-systems/design-news-feed.mdx`, `whole-systems/design-chat.mdx` | biggest diagrams: keep 6-8 nodes per Flow and use zones (`write path`, `read path`) rather than drawing every box at once |

**Waves (5 agents at most):** Wave 1: Tasks 1-5. Wave 2: Tasks 6-10. Wave 3: Task 11. Wave 4: Task 12, then
Verification. (Before Wave 2 starts, the orchestrator skims one lesson from Wave 1 and passes on any style
fixes in the Wave 2 prompts.)

### Task 12: A Flow on every System Design step (`implementer`; depends on Tasks 1-11)

**Files:** `src/content-index/lesson-limits.ts`, `src/content-index/content-lint.test.ts`, `docs/authoring.md`,
`CLAUDE.md`
- [ ] Failing test first: in the "needs a `<Flow>` on every step" test, add
  `lessonLimitProblems('system-design/data/x.mdx', two(flow, '<Scene />'))` matching `/step 2/`, and the same
  lesson with `two(flow, flow)` giving `[]`. Rename the test to name System Design too.
- [ ] `lesson-limits.ts`: `needsFlowOnEveryStep` matches `^(frameworks|system-design)[\\/]` as well as
  `design-patterns`; update its doc comment.
- [ ] `docs/authoring.md`: the checklist line "Every step has its own `<Scene>` (…)" also names the System
  Design track; the Flows section's "Used by the Backend Design Patterns module" sentence names the
  Frameworks and System Design tracks too.
- [ ] `CLAUDE.md` (after the user confirms): the rule line becomes "Design Patterns modules (both tracks),
  the Frameworks & Libraries track and the System Design track use a `<Flow>` on every step."
- [ ] **Test:** `npx vitest run src/content-index` (the real-content scan must pass for all 40 lessons).

## Verification (after all tasks, one `tester` agent)

```bash
npm test
npx tsc -b --noEmit
npm run lint
npm run check:flows
npx vite build --outDir /private/tmp/claude-502/s/487577794499/scratchpad/sd-final --emptyOutDir   # never npm run build
```

Plus: `grep -rln "<Scene\|/src/diagram/iso\|^export const" content/system-design` returns nothing.

Manual check in `npm run dev`: open a few lessons per module (at least request-lifecycle, napkin-math step 7,
cdn steps 1 and 9, replication, consistent-hashing, cap, timeouts-retries, sagas, design-chat). Each step's
Flow plays and loops; Replay, Pause, Step and the hop dots work; with reduced motion it starts paused. Tones
read clearly (an overloaded server turns hot, a failed one down). Light and dark themes, 1280px and 390px wide.

## Risks

- **Narration drifting from the prose or the numbers.** The Scenes carried numbers in Stat cards; a note that
  gives a different figure than the paragraph is worse than no note. The reviewer checks numbers in the
  quantitative lessons (napkin-math, latency-throughput, cdn, caching, vertical-horizontal, files,
  design-url-shortener) and the subtle claims (CAP, consensus, replication lag, transactions, sagas).
- **Volume:** 386 new Flows. Overlaps and long labels are likely; `check:flows` catches layout only, not meaning.
- **Spatial ideas that 3D drew well** (the consistent-hash ring, AZ and region layouts, a fleet of nine
  servers) can turn into cluttered boxes. Writers should show fewer boxes with counts in tags.
- **MDX breakage when deleting helpers:** a leftover `{/* */}` comment, a stray `)` or `{` from an
  `export const … => (` block. The content tests and the build catch it.
- **Consistency across 11 writers:** the same concept (load balancer, primary/replica, queue) must use the same
  kind and naming everywhere; the reviewer spot-checks one lesson per batch against the mapping table.
- **`CLAUDE.md` edit** needs the user's say-so; the rest of Task 12 does not depend on it.
