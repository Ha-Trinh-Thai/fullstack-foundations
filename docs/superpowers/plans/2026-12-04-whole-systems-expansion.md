# Whole Systems Expansion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Grow the System Design "Whole Systems" module from 4 lessons to 19. Five new design problems
(notification system, e-commerce orders, file upload, analytics dashboard, logging platform) and ten
"building blocks in practice" lessons, each building one feature of the shop with one tool or pattern. The
module gets two sidebar groups. The new lessons apply each concept inside a concrete shop system, with
config, numbers, failure drills and the choice between tools, and they do not re-teach the concept lessons.

**Out of scope:** rewriting `design-url-shortener.mdx` or `design-chat.mdx` (both already cover what was
asked, see Decisions); changing the concept lessons they point to (`communication/queues`, `pubsub`,
`data/transactions`, `architecture/sagas`, `reliability/timeouts-retries`, the Backend lessons);
components, `Flow`, the content index or lint rules; other modules and tracks.

**Tech stack:** MDX lessons with one `<Flow>` per step (`src/diagram/flow/Flow.tsx`), `content/system-design/_track.yaml`
groups (`src/content-index/buildIndex.ts`), `node scripts/check-flows.mjs <files>`.

## Decisions

- **No content change to the URL shortener or chat lessons.** The URL shortener already covers the API
  (step 3), storage (5), cache (7) and scale (2, 6, 10: stateless app servers, sharding, cache replicas,
  regions). Chat already covers WebSockets (5), real-time push (1, 6) and per-conversation ordering (9).
  Both get only the `group:` line.
- **Two groups, in this order: `"Method & Case Studies"`, `"Building Blocks in Practice"`.** This is what the
  user suggested. `hld-lld` stays first, so the method still opens the module. Group syntax copies Backend
  `design-patterns` (`groups:` on the module, `group: "…"` on the line after `order:`).
- **The case studies come before the building blocks.** The order follows the user's grouping. Case studies
  link forward to the building-block lessons by slug for depth. The slugs are fixed in this plan, so the
  links do not depend on task order.
- **Building-block order is foundation-first:** database, Redis, idempotency, then the generic queue and
  the three brokers (RabbitMQ, SQS, Kafka), then outbox, saga and circuit breaker, which combine the earlier
  ones. This differs from the user's list order; it does not change what is built.
- **The Kafka vs RabbitMQ vs SQS choice is taught once,** as step 9 of `kafka-event-streaming` (the last
  broker lesson), from the shared fact sheet below. `queue-order-processing` step 9 and the "when it fits"
  steps of the RabbitMQ and SQS lessons point to it. This avoids three slightly different comparison tables.
- **Each lesson's anti-duplication rule:** the intro names the concept lesson(s) in one sentence with a
  link and does not re-explain them. Each step must make a decision with a number, a config value, a
  failure drill or a trade-off that the listed overlap lessons do not already make. Every writer reads the
  overlap lessons' `##` headings before writing (listed per lesson).
- **Shared "shop at scale" numbers and broker facts** (below) are fixed in this plan. Six writers then agree
  on figures and vendor details, and the reviewer can check them against one sheet.
- **Templates:** `whole-systems/design-chat.mdx` for the design problems (method order: problem,
  requirements, estimate, API/data, design, deep dives, recap). `communication/queues.mdx` for the building
  blocks: it uses the shop, Flows, and numbers worked out in the prose, and it ends with a case step and a recap.
- **Code: at most 1 block per lesson** (System Design limit), used for the one load-bearing piece of
  config or SQL named per lesson. It is optional for the design problems.
- **Frontmatter:** `title`, `order`, `group`, `summary`, `minutes` (12-15), `level`, `status: ready`, `learn`
  (4-6 items, each pointing at the step that first teaches it). Quote strings containing `:` or `&`.

## Open questions

1. **Overlap with Backend.** Outbox (`backend/design-patterns/dp-outbox`), saga (`dp-saga`), circuit breaker
   (`dp-retry-circuit-breaker`), idempotency (`backend/caching-jobs/idempotency`) and transactions
   (`backend/databases/transactions`) already have full shop lessons that include tuning, CDC, pivots and
   Postgres isolation. This plan builds all 10 building blocks with an operations angle: numbers, config,
   failure drills and running it across services. The alternative is to drop those five and build 5 building
   blocks (queue, RabbitMQ, SQS, Kafka, Redis), linking to Backend for the rest. That is less content and no
   risk of repetition. Default if no answer: build all 10.

## Shared reference for all writers

### Shop at scale (every whole-systems shop lesson uses these figures)

- 5M daily visitors; **200,000 orders a day** (about 2-3 orders/s on average, 10/s in the busy hour).
- **Sale day: 300 orders/s for the first 10 minutes** (180,000 orders). Product pages: **5,000 reads/s** at
  peak, mostly the same 2,000 products. About 3 items per order.
- Storefront events (views, add-to-cart, clicks): **50M a day, 5,000/s at peak**, about 300 B each.
- **40 API instances**; Postgres **primary plus 2 replicas**; Redis; 50,000 sellers.
- Services and Flow node labels (use these exact names and kinds): `shoppers` (client), `shop API`
  (server), `orders db` (db, Postgres), `inventory` (server), `payments` (server), `payment provider`
  (external), `warehouse API` (external), `email provider` (external), `Redis` (cache), `<name> queue`
  (queue), `<name> worker` (worker). The lesson's subject (breaker, relay, orchestrator, lock, collector)
  is `kind: 'pattern'`.
- Any other figure a lesson needs is introduced and worked out in its own prose, and the hop notes repeat it exactly.

### Broker and tool facts (use these; do not add vendor prices or maximum message sizes)

| | RabbitMQ | AWS SQS | Kafka |
|---|---|---|---|
| Model | broker routes via exchanges to queues; message deleted on ack | managed queue; message deleted by the consumer | append-only log of partitions; consumers track offsets |
| Order | per queue, lost on redelivery / many consumers | Standard: best effort. FIFO: per `MessageGroupId` | per partition (per key) |
| Delivery | at-least-once with manual acks + publisher confirms | at-least-once (Standard); FIFO dedupes within a 5-minute window | at-least-once (commit after processing) |
| Replay | no (gone after ack) | no (gone after delete) | yes, within retention (by time/size) or compacted |
| Retries/DLQ | dead-letter exchange; quorum queue `delivery-limit` | redrive policy `maxReceiveCount` → DLQ; redrive back | no built-in: retry/DLQ topics by the app |
| Durability knobs | quorum queues (replicated, Raft), persistent messages, confirms | managed, replicated by AWS | replication factor 3, `acks=all`, `min.insync.replicas=2`, idempotent producer |
| Fits | task queues with routing, priorities, delays, per-message acks | AWS shops wanting zero ops, spiky async work | many readers of one stream, replay, high throughput, event history |

SQS details: visibility timeout default 30 s (up to 12 h, extend with `ChangeMessageVisibility`); long
polling up to 20 s; receive up to 10 per call; retention 4 days default, 14 days max; delay up to 15 min;
with Lambda, AWS advises a visibility timeout of at least 6 × the function timeout. Redis lock:
`SET key token NX PX 30000`, release with a compare-and-delete script. Postgres: default isolation Read
Committed; `lock_timeout`, `statement_timeout`, `idle_in_transaction_session_timeout`; serialization failure
`40001`, deadlock `40P01`; `FOR UPDATE SKIP LOCKED`.

### Flow and MDX rules (from the System Design Flows plan)

- One `<Flow label w={24} h nodes hops />` right after each step's `<StepMeta>`; `h` 8-12; 4-8 hops; at most
  6-8 nodes; at least 2.5 units between boxes a message travels between; message labels 20 characters at
  most. Each `note` says why and agrees with the prose and its numbers. Steps that compare keep the same
  nodes and positions.
- Hop kinds: request (default), `response`, `event` (events, notifications, fan-out), `data` (writes,
  replication), `error` (timeouts, 5xx, lost messages). Tones via `set`, short badges via `tag`.
- `{` and `<` in prose go in backticks; never a bare set like `{A, B}`; no double quotes inside attribute
  values; `\'` inside `'…'` strings. Links: `[Message Queues](#/system-design/queues)`,
  `[Transactional Outbox](#/backend/dp-outbox)`.

## Lessons

All files are in `content/system-design/whole-systems/`. Every step has one `<StepMeta short kind />` and one
`<Flow>`. "Overlap" lists what the writer reads first and must not repeat.

### Group "Method & Case Studies"

| order | slug | change |
|---|---|---|
| 1 | `hld-lld` | add `group:` only |
| 2 | `design-url-shortener` | add `group:` only |
| 3 | `design-news-feed` | add `group:` only |
| 4 | `design-chat` | add `group:` only |
| 5 | `design-notification-system` | new |
| 6 | `design-ecommerce` | new |
| 7 | `design-file-upload` | new |
| 8 | `design-analytics-dashboard` | new |
| 9 | `design-logging-platform` | new |

#### 5. `design-notification-system` — "Design a Notification System" (advanced, 13 min)
Summary: "Send order updates, password resets and sale campaigns over push, email and SMS: a queue per channel, retries with backoff, and at-least-once delivery that the user sees once."
Overlap: `communication/queues`, `communication/pubsub`, `reliability/timeouts-retries`.
1. **Sending inline** (problem): checkout calls the email provider inline; a slow provider slows checkout, and a 10M campaign blocks resets.
2. **Requirements** (technique): push, email, SMS; transactional vs marketing; preferences, opt-out, quiet hours; must never lose a reset or send it twice visibly; marketing may be hours late.
3. **Estimate** (technique): 200k orders × 3 notices = 600k a day; a 10M campaign over 1 h is about 2,800/s against a provider plan of 1,000/s, so it takes about 3 h and must be throttled.
4. **API and data model** (technique): `POST /notifications` with user, template, data and a dedupe key; tables for notification (unique dedupe key, status), preferences and templates.
5. **High-level design** (solution): service checks preferences, renders, writes the row, enqueues to per-channel queues; channel workers call the providers.
6. **Retries and backoff** (technique): 429/5xx retried with backoff and jitter; 4xx such as a dead device token stops and cleans up; max attempts go to a DLQ; transactional messages retry for 24 h.
7. **Delivery guarantee** (idea): at-least-once from the queue; the status row and a provider-side id dedupe; the gap (crash after the provider accepted, before the row is marked) and how small it is.
8. **Priorities and rate limits** (technique): separate critical, transactional and marketing queues; a token bucket per provider; campaigns drip; quiet hours become delays.
9. **Tracking and failover** (case): provider callbacks (delivered, bounced) update status; an SMS provider outage opens a breaker and switches to a second provider; bounce list.
10. **Recap** (recap).
Code (optional): the `POST /notifications` body as `json`.

#### 6. `design-ecommerce` — "Design an E-commerce Order System" (advanced, 14 min)
Summary: "Take orders at sale-day peaks without overselling stock or charging anyone twice: an order state machine, stock reservations, payment through a provider, and events out."
Overlap: `architecture/sagas`, `data/transactions`, `backend/databases/transactions` (the "two checkouts, one Mug" step). Link forward to the building blocks instead of re-teaching them.
1. **The last mug** (problem): two shoppers buy the last unit, and a double click charges one of them twice.
2. **Requirements** (technique): place, pay, reserve, confirm, cancel/refund; must not oversell, double charge or lose an order; product-page stock may be seconds stale.
3. **Estimate** (technique): 200k orders a day; sale 300 orders/s × 10 min = 180k; 5,000 page reads/s; orders 2 KB, so 400 MB a day.
4. **API and data model** (technique): `POST /orders` with an Idempotency-Key, `GET /orders/:id`, the payment webhook; orders, order_items, inventory (available, reserved), reservations (expires_at), payments.
5. **High-level design** (solution): orders, inventory and payments services each own a database; the catalogue read path is cached in Redis, separate from the write path.
6. **Order state machine** (idea): PENDING → RESERVED → PAID → CONFIRMED → SHIPPED, or CANCELLED; each transition is one conditional update, so a late or repeated event cannot move it backwards.
7. **Stock without overselling** (solution): conditional decrement into reserved; 15-minute reservation TTL released by a sweeper; the hot-SKU problem points to `db-transactions-in-practice`.
8. **Payment** (solution): authorize at checkout, capture at shipping; our key passed to the provider; the webhook confirms; a timeout is "unknown", so query before retrying (links `idempotency-end-to-end`, `saga-in-practice`).
9. **Events out** (technique): `order.placed` through an outbox to email, warehouse and analytics (links `outbox-in-practice`, `design-notification-system`).
10. **Trade-offs and recap** (recap).
Code (optional): the conditional stock update as `sql`.

#### 7. `design-file-upload` — "Design a File Upload Service" (advanced, 13 min)
Summary: "Let sellers upload product photos and videos up to 5 GB, resume after a dropped connection, and keep malicious files away from shoppers."
Overlap: `data/files` (object storage, direct upload, big files, processing, CDN). Point to it and focus on the upload protocol and security.
1. **Through the API server** (problem): 5 GB through app servers ties them up, and one drop restarts all 5 GB.
2. **Requirements and estimate** (technique): 50,000 sellers, 200k uploads a day, mostly 5 MB images, so about 1 TB a day; videos up to 5 GB; private invoices.
3. **The upload API** (technique): create (name, size, type, checksum) → upload id and part size; presigned part URLs; complete with the part list; abort; status.
4. **Chunks and resume** (solution): 8 MB parts make 640 for 5 GB; 4 in parallel; a checksum per part; resume asks the store which parts it already has.
5. **Where files land** (technique): a private quarantine bucket keyed by server-made ids, never the user's file name; a metadata row with state (uploading, scanning, ready, rejected); a lifecycle rule aborts incomplete uploads after 7 days.
6. **Who may upload what** (technique): authorize on create; presigned URLs for one key that expire in 15 minutes; the declared size is checked again on complete; per-seller quotas.
7. **What is inside** (solution): never trust extension or Content-Type; check magic bytes; malware scan; re-encode images (strips location data, breaks polyglot files); reject on failure.
8. **Processing pipeline** (technique): an upload-complete event → queue → scan → thumbnails/transcode → copy to the public bucket → ready; idempotent by upload id.
9. **Serving safely** (case): a separate domain for user content, our own Content-Type and Content-Disposition, CDN; invoices through short-lived signed GET URLs.
10. **Recap** (recap).
Code (optional): the create-upload response as `json`.

#### 8. `design-analytics-dashboard` — "Design an Analytics Dashboard" (advanced, 13 min)
Summary: "Give every seller a live dashboard of views, orders and revenue: ingest millions of events, pre-aggregate them, and draw each chart from a small table."
Overlap: `architecture/batch-stream` (windows, watermarks, batch vs stream), `communication/pubsub`.
1. **Counting raw rows** (problem): the dashboard runs counts over the orders database and slows checkout.
2. **Requirements and estimate** (technique): 50,000 sellers; views, add-to-cart, orders, revenue, conversion, unique visitors; 1-minute freshness; ranges from 1 hour to 1 year; 50M events a day, 5,000/s peak, 300 B each, so 15 GB a day.
3. **Ingestion** (solution): browser and services → collector (batch, validate schema, drop bots) → Kafka topic keyed by seller id; the page never waits (202).
4. **Event design** (technique): event id, event time vs ingest time, schema version; at-least-once means dedupe by event id.
5. **Aggregate as it arrives** (solution): per-seller per-minute rollups from a stream job; late events within a watermark (link `batch-stream`); rows written as idempotent upserts.
6. **Rollup tiers and storage** (technique): minute rows for 7 days, hours for 90, days forever; columnar store vs Postgres; raw events kept in object storage for backfill.
7. **Unique visitors** (idea): per-minute uniques cannot be summed; HyperLogLog sketches merge with about 1% error in a few KB.
8. **Query and charts** (technique): choose the tier from the range so a chart has at most about 500 points; cache results for 60 s; time zones.
9. **Corrections and backfill** (case): a counting bug is fixed by recomputing a range from raw events and overwriting rollups; refunds arrive as negative events.
10. **Recap** (recap).
Code (optional): the minute rollup table or chart query as `sql`.

#### 9. `design-logging-platform` — "Design a Logging Platform" (advanced, 13 min)
Summary: "Collect logs from every shop service at a million lines a second, find any line in seconds, and keep a year of them without paying for a year of fast disks."
Overlap: `reliability/observability` (structured and sampled logs), `backend/testing-observability/logging`.
1. **Logs on each box** (problem): ssh and grep over 2,000 containers; a dead instance takes its logs with it.
2. **Requirements and estimate** (technique): 300k lines/s average, 1M peak, 500 B each, so 150 MB/s and 13 TB a day raw, about 1.3 TB compressed; search 7 days in seconds; keep 1 year.
3. **Shipping** (solution): an agent per host tails stdout, batches, compresses and buffers on disk during network outages; structured JSON with service, level and trace id.
4. **A buffer in front** (technique): Kafka between agents and indexers absorbs bursts and indexer outages; partition by service; 24 h retention as a replay buffer.
5. **What to index** (idea): a full-text index on every word (fast search, an index as big as the data) vs labels only plus scanning compressed chunks (cheap ingest, slower search); pick per need.
6. **Hot storage and queries** (technique): partitions per day so a query touches only its range; trace-id lookup.
7. **Retention tiers** (technique): hot 7 days, warm 30, cold object storage for 1 year (about 475 TB compressed); delete by dropping whole days.
8. **Overload** (technique): drop debug first, sample info, never drop errors or audit; per-team quotas.
9. **A noisy deploy** (case): one service logs 10× after a release; its quota trips, Kafka absorbs the rest, and its team is alerted.
10. **Recap** (recap).
Code (optional): one structured log line as `json`.

### Group "Building Blocks in Practice"

Each intro opens with the shop feature being built and one sentence linking the concept lesson(s).

#### 1. `db-transactions-in-practice` — "Transactions & Isolation at Checkout" (advanced, 14 min)
Summary: "Pick an isolation level per operation, stop a sale-day hot row from turning into a queue, and set the timeouts and pool sizes that keep Postgres alive."
Overlap: `data/transactions` (anomalies, levels, 2PC), `backend/databases/transactions` (BEGIN/COMMIT, Postgres levels, retries, short transactions).
1. **One hot row** (problem): 300 orders/s update one SKU's stock row; at about 5 ms of lock each, the row allows about 200/s, and waiters pile up.
2. **Isolation per operation** (technique): reserve stock with Read Committed plus a conditional update; single-use coupon via a unique constraint; reports with a Repeatable Read snapshot on a replica; multi-row invariants with Serializable plus retry.
3. **Shorten the lock** (solution): no network calls inside the transaction (payment stays outside); one conditional `UPDATE … RETURNING`; about 1 ms of lock allows about 1,000/s.
4. **Split the hot row** (technique): stock in 10 bucket rows; take from a random bucket, fall back to others; sum for display.
5. **Timeouts as guardrails** (technique): `lock_timeout`, `statement_timeout`, `idle_in_transaction_session_timeout`; failing fast beats queueing. **Code:** `sql` with `SET LOCAL` timeouts and the conditional update.
6. **Retries and deadlocks** (case): retry `40001`/`40P01` up to 3 times with jitter; lock SKUs in sorted order.
7. **Pool math** (technique): 40 instances × 20 connections = 800 against `max_connections` 200; a transaction-mode pooler; pool sized to cores.
8. **Replicas and read-your-writes** (idea): read the new order from the primary right after checkout; reports go to a replica.
9. **The long transaction** (case): a 2-hour report transaction holds back vacuum and bloats tables; move it to a replica and alert on the oldest transaction's age.
10. **Recap** (recap).

#### 2. `redis-cache-and-locks` — "Cache & Locks with Redis" (intermediate, 14 min)
Summary: "Put a shared Redis in front of the product catalogue, survive hot keys and stampedes, and use it as a lock only where a lock is enough."
Overlap: `scaling/caching`, `backend/caching-jobs/app-caching` (in-process cache, TTL, stampede).
1. **5,000 reads a second** (problem): product pages push Postgres to 70% on sale day; most reads hit the same 2,000 products.
2. **Cache-aside, sized** (solution): versioned keys, 4 KB values, 100k products = 400 MB; TTL 5 min with jitter; a 95% hit rate leaves 250 db reads/s.
3. **Invalidate after commit** (technique): a price change deletes the key after commit via an event; bump the key version when the format changes.
4. **Stampede on one key** (solution): a hot key expires and 500 requests miss at once; single-flight refresh or serve stale while one request refreshes.
5. **A hot key** (technique): one product at 3,000 reads/s pins one Redis node; a 1-second in-process cache in front; read replicas.
6. **Redis is down** (case): the cache must be optional: 50 ms timeout, a breaker, and a concurrency cap on the database fallback.
7. **A lock for one job** (idea): the expired-reservation sweeper must run once across 40 instances. **Code:** acquire with `SET … NX PX` and a token, release with compare-and-delete.
8. **The lease runs out** (problem): a 40 s pause outlives a 30 s lease and two holders run; fencing tokens checked by the database, or renew while working.
9. **Lock or constraint** (technique): Redis locks for efficiency (duplicate work is only wasted work); money and stock use database constraints; separate instances for cache (evicting) and locks (no eviction).
10. **Recap** (recap).

#### 3. `idempotency-end-to-end` — "Idempotency: No Double Charges" (advanced, 13 min)
Summary: "Follow one order through every hop that can repeat it, and put the right dedupe key at each one so a shopper is charged once."
Overlap: `backend/caching-jobs/idempotency` (header, key table, edge cases), `communication/queues` (effectively once), `backend/design-patterns/dp-retry-circuit-breaker` (idempotency keys).
1. **Charged twice** (problem): a double click, a gateway retry, a redelivered message and a replayed webhook give two charges and three emails.
2. **Map the repeats** (technique): every hop that can repeat, and which key the hop before must supply.
3. **Browser to API** (solution): one Idempotency-Key per checkout attempt, scoped to user and endpoint; same key with another body is rejected (mechanics stay in the Backend lesson).
4. **Where keys live** (technique): Postgres in the order's transaction (strong) vs Redis with TTL (fast, can be lost on failover); 200k keys × 1 KB = 200 MB a day; TTL longer than the longest client retry.
5. **Queue consumers** (solution): record the message or order id in the same transaction as the effect; keep it longer than the queue can redeliver.
6. **Calling the provider** (solution): pass our key to the provider; on timeout retry with the same key, never a new one.
7. **Webhooks** (solution): dedupe by the provider's event id; the order state machine ignores events that would move it backwards.
8. **Effects you cannot dedupe** (case): emails and SMS get a key of order id plus type; where the provider cannot dedupe, rare duplicates are accepted and stated.
9. **Prove it** (technique): in staging, deliver every message twice and drop acks; track a "duplicates suppressed" metric.
10. **Recap** (recap).
Code (optional): the checkout request with its `Idempotency-Key` header as `http`.

#### 4. `queue-order-processing` — "Order Processing with a Queue" (intermediate, 13 min)
Summary: "Turn a paid order into warehouse picks, invoices and emails through queues sized with real numbers, with timeouts, retries and a dead-letter runbook."
Overlap: `communication/queues` (burst math, acks, effectively once, poison messages). Do not redo its burst arithmetic.
1. **Four jobs per order** (problem): warehouse pick, invoice PDF, email, analytics in one queue; slow PDFs hold up the warehouse.
2. **A queue per job type** (solution): the pipeline layout, each queue with its own workers and alarms.
3. **The message** (technique): envelope with message id, type, version, order id, created at; carry ids, not whole orders. **Code:** the envelope as `json`.
4. **Size the workers** (technique): 300 orders/s × 0.4 s = 120 in flight, so about 150 workers; the warehouse API takes 100 req/s, so concurrency is capped and the backlog drains after the sale.
5. **Ack timeout vs work time** (technique): timeout about 2× the p99 work time; extend it for long jobs; too short makes duplicates, too long slows recovery.
6. **Retries and the DLQ** (solution): transient vs permanent errors; 5 attempts with backoff; dead-letter queue; a runbook: inspect, fix, redrive; alert when the orders DLQ is not empty.
7. **Order per order** (idea): a "cancelled" can be processed before "paid"; the consumer checks the order state instead of trusting queue order.
8. **Watch age, not length** (technique): SLO "the warehouse sees every order within 2 minutes"; alert and autoscale on the age of the oldest message.
9. **Which broker** (idea): the same pipeline on RabbitMQ, SQS or Kafka; one line each, then links to the three lessons and Kafka step 9.
10. **Recap** (recap).

#### 5. `rabbitmq-background-jobs` — "Background Jobs with RabbitMQ" (intermediate, 14 min)
Summary: "Run the shop's emails, PDFs and image resizes on RabbitMQ: exchanges and routing keys, prefetch, delayed retries, and what happens when a node dies."
Overlap: `backend/caching-jobs/background-jobs` (Postgres jobs table, SKIP LOCKED), `communication/queues`.
1. **Outgrowing the jobs table** (problem): 2,000 jobs/s of polling load on the primary.
2. **Exchanges, queues, bindings** (idea): a topic exchange `jobs` with keys such as `email.order-confirmed`, `pdf.invoice`, `image.resize` bound to their queues.
3. **Durable by config** (technique): quorum queues on 3 nodes, persistent messages, publisher confirms. **Code:** declare the topology (`ts`, at most 15 lines).
4. **Acks and prefetch** (technique): ack after the work; prefetch 20 for 50 ms email jobs, 1 for 5 s PDF jobs so one worker does not hoard.
5. **Delayed retries** (solution): retry queues with TTLs (5 s, 60 s, 10 min) that dead-letter back to the work queue; an attempt counter.
6. **Poison messages** (solution): `delivery-limit` 5 → dead-letter exchange → parking-lot queue; alert; replay tool.
7. **A node dies** (case): 2 of 3 nodes keep the quorum queue up; unacked messages are redelivered, so jobs must be idempotent.
8. **Memory and disk alarms** (problem): consumers stop, queues grow, the broker blocks publishers and the API stalls; max-length with reject-publish for low-value jobs; monitoring.
9. **When it fits** (idea): routing, priorities, delays and per-message acks; no replay; link Kafka step 9.
10. **Recap** (recap).

#### 6. `sqs-async-processing` — "Async Processing with SQS" (intermediate, 14 min)
Summary: "Process payment webhooks and fulfilment on AWS with SQS: Standard or FIFO, visibility timeouts, batches, dead-letter redrive, and scaling on queue age."
Overlap: `communication/queues`.
1. **Webhooks that cannot wait** (problem): the provider wants a 2xx within seconds or it retries; processing takes 2 s and calls 3 services; sale-day spikes.
2. **Accept, enqueue, 200** (solution): verify the signature, send to SQS, answer; workers do the rest.
3. **Standard or FIFO** (technique): Standard for independent jobs; FIFO with `MessageGroupId` = order id when per-order order matters, at lower throughput.
4. **Visibility timeout and long polling** (technique): default 30 s; sized from p99 work time (6 × the function timeout with Lambda); extend for long jobs; 20 s long polling cuts empty receives.
5. **Batches and partial failures** (technique): receive up to 10; delete only what succeeded; Lambda reports batch item failures.
6. **DLQ and redrive** (solution): `maxReceiveCount` 5; DLQ retention longer than the source; redrive after the fix. **Code:** the redrive policy (`json` or `bash` CLI).
7. **Fan-out with SNS** (idea): an order-paid topic feeding one SQS queue per consumer, each with its own DLQ.
8. **Scale and alarm on age** (technique): `ApproximateAgeOfOldestMessage` alarm; scale on backlog per worker; cap concurrency to protect the database.
9. **Limits and when not SQS** (idea): no replay after delete; large bodies go to S3 with a pointer; 15-minute max delay, 14-day max retention; link Kafka step 9.
10. **Recap** (recap).

#### 7. `kafka-event-streaming` — "Event Streaming with Kafka" (advanced, 15 min)
Summary: "Stream the shop's order and click events to analytics, fraud and search: keys and partitions, durable producer settings, consumer lag, retention, and when Kafka is the wrong tool."
Overlap: `communication/pubsub` (log, replay, order within a partition, event design, outbox), `architecture/batch-stream`. Do not redo the replay case from pubsub.
1. **One event, many readers** (problem): `order.placed` must reach analytics, fraud, search and recommendations at 5,000 events/s, some of them replaying.
2. **Topics and keys** (technique): `orders` keyed by order id, `clicks` by session id; the key picks the partition; a hot key is a hot partition.
3. **How many partitions** (technique): 5,000/s ÷ 500/s per consumer = 10, so 24 for growth; adding partitions later moves keys.
4. **Don't lose an acked event** (technique): replication factor 3, `acks=all`, `min.insync.replicas=2`, idempotent producer; what happens when one broker dies. **Code:** the topic-create command (`bash`).
5. **Consumer groups and offsets** (idea): one group per service; commit after processing, so at-least-once and idempotent consumers.
6. **Lag is the health signal** (technique): lag in events and in seconds; alert above 60 s; scale consumers up to the partition count.
7. **Rebalances and poison events** (case): a crash pauses the group while it rebalances; one bad event blocks its partition until it is sent to a retry/DLQ topic after N tries.
8. **Retention and compaction** (technique): orders kept 7 days; a compacted topic keeps the latest product per key; 5,000/s × 1 KB × 7 days × 3 replicas ≈ 9 TB.
9. **Kafka, RabbitMQ or SQS** (idea): the decision from the fact sheet table, as a short list of questions (replay? many readers? routing and delays? zero ops on AWS?).
10. **Recap** (recap).

#### 8. `outbox-in-practice` — "Outbox: DB and Events in Step" (advanced, 13 min)
Summary: "Run a transactional outbox for the shop's order events in production: polling or CDC, relay throughput and lag, ordering, cleanup, and failure drills."
Overlap: `backend/design-patterns/dp-outbox` (table, relay, inbox, CDC, order, cleanup, lag), `communication/pubsub` (dual write, outbox). Concept in one sentence only.
1. **The order nobody shipped** (problem): the order committed, the publish failed, and the warehouse never heard.
2. **The outbox in the shop** (solution): the order transaction writes the order and an outbox row; a relay publishes to Kafka `orders`, keyed by order id.
3. **Polling relay by the numbers** (technique): poll every 200 ms, batch 500, two relays with SKIP LOCKED; 300 events/s fits; about 200 ms added latency. **Code:** the claim query (`sql`).
4. **Or CDC** (technique): read the WAL through a logical replication slot; no polling load; a stopped connector makes the slot keep WAL until the disk fills, so alert on slot lag.
5. **Pick one** (idea): polling for a few thousand events a second and a small team; CDC for many tables or high throughput.
6. **Order per order** (technique): key by order id; one active relay per key range; order across different orders does not matter.
7. **Broker down 10 minutes** (case): 300/s × 600 s = 180k rows wait; the relay catches up at 3,000/s in about 60 s; checkout is unaffected.
8. **Sent twice** (case): the relay crashes after publishing, before marking; consumers dedupe by event id (link `idempotency-end-to-end`).
9. **Cleanup and lag alerts** (technique): partition the outbox by day and drop old partitions, or delete sent rows in batches; alert when the oldest unsent row is older than 30 s.
10. **Recap** (recap).

#### 9. `saga-in-practice` — "Saga: Checkout Across Services" (advanced, 14 min)
Summary: "Run the shop's checkout saga for real: an orchestrator with durable state, timeouts that mean unknown, reservation TTLs as a safety net, and stuck sagas you can find and fix."
Overlap: `architecture/sagas` (steps, compensations, choreography vs orchestration, payment timeout), `backend/design-patterns/dp-saga` (orchestration, saved state, idempotent steps, pivot).
1. **Four services, one checkout** (problem): orders, inventory, payments and shipping each own a database, at 300 orders/s.
2. **The flow** (solution): reserve → authorize → confirm → capture at shipping, with each compensation; which step is the point of no return.
3. **Durable state** (technique): a saga row per order (state, step, attempts, deadline) moved through the outbox, or a workflow engine; pick by team and volume.
4. **A timeout means unknown** (case): payment times out; do not void blindly; query the provider by our key, then decide.
5. **Safety nets** (technique): a 15-minute reservation TTL and authorizations that expire on their own, so a lost saga leaks nothing forever.
6. **Compensations fail too** (case): the void call fails; retry with backoff for hours, then park for a person; never drop.
7. **Find stuck sagas** (technique): a count per state older than its deadline; a nightly reconciliation of orders against provider payments.
8. **Change it while it runs** (technique): version the definition; in-flight sagas finish on the old version; add steps, do not reorder.
9. **What the shopper sees** (idea): a "processing" state, the email after confirm, a cancel request mid-saga.
10. **Recap** (recap).
Code (optional): the saga state table as `sql`.

#### 10. `circuit-breaker-in-practice` — "Circuit Breaker: Surviving a Dead Provider" (intermediate, 14 min)
Summary: "Protect the shop when payments, shipping rates or recommendations fail: a breaker per dependency, a fallback for each, settings that fit real traffic, and a game day to prove it."
Overlap: `reliability/timeouts-retries` (timeouts, retries, open the circuit, degrade, sale-day case), `backend/design-patterns/dp-retry-circuit-breaker` (states, fallbacks, bulkheads, tuning, testing). Focus on the whole shop's dependency map, not on the state machine.
1. **Recommendations die** (problem): each product page waits 2 s on them; threads fill; checkout on the same instances fails too.
2. **Rank the dependencies** (technique): critical (payment, inventory), important (shipping rates, tax), optional (recommendations, reviews).
3. **A fallback for each** (solution): hide recommendations, cached reviews, a flat shipping rate, a clear "try again" for payment, never a fake success; optional second payment provider.
4. **Settings from traffic** (technique): 10 s window, at least 20 calls, open at 50% failures or slow calls over 1 s, open 30 s, 3 trial calls; low-traffic dependencies need count-based windows. **Code:** one breaker's config (`ts` or `yaml`).
5. **Wrapper order** (technique): timeout inside retry inside breaker; a 10% retry budget; the breaker counts final outcomes.
6. **Per instance or shared** (idea): 40 independent breakers converge quickly; per-host breakers or mesh outlier detection eject one bad host.
7. **Bulkheads** (technique): a concurrency cap per dependency (recommendations at most 20) so one slow dependency cannot take every thread.
8. **Watch it** (technique): state-change and fallback-rate metrics; page someone when the payment breaker opens.
9. **Game day** (case): inject failures into recommendations, then 2 s latency into payments; the page still loads, checkout shows a clear error, breakers close after recovery.
10. **Recap** (recap).

## Tasks

`SCRATCH` below is the orchestrator's live session scratchpad. The request named
`/private/tmp/claude-502/s/487577794499/scratchpad`, but the planner was told it is no longer available, so
use a live one. Never run `npm run build`.

### Task 1: Groups and ordering (orchestrator or `implementer`; do first, small)

**Files:** `content/system-design/_track.yaml`, `whole-systems/hld-lld.mdx`, `design-url-shortener.mdx`,
`design-news-feed.mdx`, `design-chat.mdx`.
- [ ] `_track.yaml`: under `whole-systems` add `groups: ["Method & Case Studies", "Building Blocks in Practice"]`.
- [ ] Each of the 4 lessons: add `group: "Method & Case Studies"` on the line after `order:` (orders stay 1-4).
- [ ] **Test:** `npx vitest run src/content-index`, then
  `npx vite build --outDir $SCRATCH/ws-1 --emptyOutDir` (the build fails if a lesson in a grouped module
  has no `group`).

### Tasks 2-7: Lessons (`lesson-writer`, independent of each other; no shared files; all depend on Task 1)

Each writer reads `CLAUDE.md`, `docs/authoring.md`, this plan's shared reference, its template, and the
`##` headings of every overlap lesson listed for its lessons. It then writes each lesson to the outline
above: same slug, title, order, group and summary; 10 steps (9 is allowed if two merge naturally, never
fewer than 7); learn list of 4-6 items.

| Task | Lessons | Template |
|---|---|---|
| 2 | `design-notification-system`, `design-ecommerce` | `design-chat.mdx` |
| 3 | `design-file-upload`, `design-analytics-dashboard`, `design-logging-platform` | `design-chat.mdx` |
| 4 | `db-transactions-in-practice`, `redis-cache-and-locks`, `idempotency-end-to-end` | `communication/queues.mdx` |
| 5 | `queue-order-processing`, `rabbitmq-background-jobs`, `sqs-async-processing` | `communication/queues.mdx` |
| 6 | `kafka-event-streaming`, `outbox-in-practice` | `communication/queues.mdx` |
| 7 | `saga-in-practice`, `circuit-breaker-in-practice` | `communication/queues.mdx` |

**Test per task:**
- `npx vitest run src/content-index` (Flow on every step, 1 code block, StepMeta, learn step numbers, groups);
- `node scripts/check-flows.mjs <the task's files>` reports nothing;
- `npx vite build --outDir $SCRATCH/ws-<task> --emptyOutDir` (helper scripts also go in `$SCRATCH/ws-<task>`);
- in the task's files, the number of `<Flow` equals the number of `^## ` lines, and there is no `<Scene`
  and no `export const`;
- every `](#/…)` link points at an existing slug (`ls content/*/*/<slug>.mdx`).

**Waves (5 agents at most):** Task 1 first. Wave A: Tasks 2-6. Wave B: Task 7. Before Wave B, the orchestrator
skims one lesson from Task 4 or 5 and passes any style fixes into the Task 7 prompt. Then run Verification and
the `reviewer`.

## Verification (after all tasks, one `tester` agent)

```bash
npm test
npx tsc -b --noEmit
npm run lint
npm run check:flows
npx vite build --outDir $SCRATCH/ws-final --emptyOutDir   # never npm run build
```

Plus: `grep -c "^group:" content/system-design/whole-systems/*.mdx` gives 1 for each of the 19 files.

Manual check in `npm run dev`: the System Design sidebar shows Whole Systems with two group headings, in
order: hld-lld, url shortener, news feed, chat, notification, e-commerce, file upload, analytics, logging,
then the ten building blocks in the order above. Open at least `design-ecommerce`, `kafka-event-streaming`
(step 9), `sqs-async-processing` and `circuit-breaker-in-practice`. Every step's Flow plays, loops and
steps. Light and dark themes, 1280px and 390px wide.

## Risks

- **Duplication with existing lessons** (the main risk; see Open question 1). The outbox, saga, breaker,
  idempotency and transactions lessons in Backend already cover tuning, CDC and testing. The reviewer
  compares each building block's steps against the listed overlap headings. A step that re-teaches a
  mechanism instead of making a shop-scale decision should be cut or merged.
- **Vendor facts.** SQS, RabbitMQ and Kafka details go out of date and are easy to get slightly wrong.
  Writers stick to the fact sheet, and avoid prices and size limits. The reviewer checks every config
  name (`min.insync.replicas`, `maxReceiveCount`, `delivery-limit`, `idle_in_transaction_session_timeout`)
  against it.
- **Number drift across six writers.** A hop note or a second lesson may give a different figure for the
  same thing (orders/s, events/s, instances). The reviewer checks the arithmetic in the estimate steps and
  that the shop figures match the shared sheet.
- **Module size.** 19 lessons in one module makes a long sidebar. Groups help; the user may later prefer
  "Building Blocks in Practice" as its own module (a `_track.yaml` and file-move change, not a rewrite).
- **Forward links.** Case studies link to building blocks that another writer is writing in parallel. The
  slugs here are final, so the links are safe, but a writer renaming a slug breaks them. Slugs must not change.
- **MDX traps.** JSON or config in prose (`{`), `<` in numbers such as `< 1 s`, and quotes inside `label`.
  The content tests and the build catch most of them.
