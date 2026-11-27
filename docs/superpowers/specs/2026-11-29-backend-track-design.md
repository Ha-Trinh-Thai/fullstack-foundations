# Backend track (design)

Date: 2026-11-29 · Status: proposed · Builds on the Frontend track design (Demo, highlighting, lint).

## Intent
Write all 25 Backend lessons (7 modules, stubs today) the same way as the other tracks, with more
code than Generic CS / System Design because backend work is code: SQL, HTTP messages, handlers.

## Decided by the owner
- Up to **3 highlighted code blocks of ≤15 lines** per Backend lesson (same as Frontend).
- **Live demos** where plain JavaScript can honestly *simulate* the idea, clearly labelled as a
  simulation (no servers or databases run in the browser).
- 3D isometric scenes stay in the stage (unlike the CSS module).

## Changes to the kit (small)
1. Lint: Backend uses the Frontend fence limits (3 × 15 lines); others unchanged.
2. Highlighting adds `sql`, `http`, `yaml` (and `python`? no — keep to the stack: js/ts for code).
3. Demos: unchanged component; ≤2 demos in the step text per lesson; JS demos only (a demo frame
   has no network or storage).

## Lessons (module order from `_track.yaml`)
HTTP: request-response, methods-status-codes, headers-cookies, https-tls · APIs: rest-design,
validation-errors, pagination, api-versioning · Databases: sql-basics, joins, indexes, transactions,
migrations · Auth: password-hashing, sessions-tokens, oauth-basics · Server Runtime:
processes-threads, concurrency-models, node-event-loop · Caching & Jobs: app-caching,
background-jobs, idempotency · Testing & Observability: unit-integration-tests, logging,
metrics-tracing.

Each lesson: the authoring checklist (7–10 steps, StepMeta, own Scene per step, learn 4–6, original
wording, accurate current facts) and the writer-brief lessons learned (status colours, compact
scenes, labels match drawings, no Tags on single tiles, check lesson order before "next/previous"
claims, demo scripts must parse, knob specificity).
- **One running example for the whole track:** a small shop API (`GET /products`, `POST /orders`,
  Postgres tables `products`, `orders`, `order_items`, `users`) in Node.js/TypeScript.
- **Overlap:** System Design already covers indexes, transactions, caching, APIs, queues,
  observability across many machines. Backend lessons stay *inside one service and one database*
  and name the System Design lesson for the bigger picture instead of repeating it. Frontend covers
  fetch/CORS, cookies in the browser and the browser event loop — reference, don't repeat.
- Demo ideas (simulations): a request parser, status-code picker, cookie attribute checker, a tiny
  in-memory table with a scan vs index lookup counter, a join over two arrays, transaction
  interleavings, a slow-hash timer (Web Crypto PBKDF2 is available in the frame), a token decoder,
  a cache with TTL, a job queue with retries, an idempotency-key store, a log/metrics counter.

## Process
Same as Frontend: writers per module (≤3 parallel), module fact review, fix round, Chrome walk with
overlap scan + demos clicked, final whole-branch review, merge on request.
