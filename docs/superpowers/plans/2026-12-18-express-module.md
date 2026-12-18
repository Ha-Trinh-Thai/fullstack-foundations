# Express Module Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an **Express** module (`id: express`, 30 lessons in 9 groups) to the Frameworks & Libraries track,
right before `nestjs`. It builds the Backend track's shop API from an empty folder with Express 5 + `pg`. It goes
deeper on the framework than the Backend track did: the router and its path syntax, `app`/`req`/`res`, middleware
order, Express 5 async errors, settings, static files, streaming, and then JWT auth, testing, integrations
(OpenAPI, WebSockets/SSE, queues), security and production. The last lesson bridges to the NestJS module that follows.

**Out of scope:** editing Backend, TypeScript, Testing or NestJS lessons (they are linked, not changed; NestJS
back-links are a follow-up, see the end). No new track colour, no change to `lesson-limits.ts`, the reader, `Flow`
or the content index: Frameworks already needs a `<Flow>` on every step. No new highlight languages. No Express 4
tutorial (Express 4 appears only as "what changed" notes), no ORM, no GraphQL, no Fastify/Koa/Hono lessons (one
sentence each at most), no Passport strategies, no OAuth/OpenID provider integration, no templating beyond one step.

**Tech stack:** MDX lessons with one `<Flow>` per step (`src/diagram/flow/Flow.tsx`); `content/frameworks/_track.yaml`
module `groups`; a simple-icons brand logo (`siExpress`, simple-icons 16.41.0 is installed), as in commit `a7f33ad`.

## Decisions

- **Module `express`, folder `content/frameworks/express/`, slugs `ex-<slug>`, links `#/frameworks/ex-<slug>`.**
  The caller set these; `ex-` matches `nest-`, `ng-`, `vue-`. No `ex-` slug collides with an existing file.
- **Placed between `angular` and `nestjs`.** The user chose this: Express first, then Nest rebuilds the same API on
  top of Express 5, so the Nest lessons read as "the framework around what you just built".
- **30 lessons, 9 groups** (3 + 5 + 3 + 4 + 2 + 4 + 2 + 3 + 4). The user chose ~30, mirroring NestJS. Groups:
  Getting Started, Routing & Middleware, Errors & Validation, Data & Configuration, Auth, Web Features, Testing,
  Integrations, Production.
- **`order` runs 1-30 across the module.** `buildIndex.ts:197-198` sorts by group rank, then `order`; unique numbers
  keep the sequence unambiguous (the Nest module restarts per old module, which works but reads oddly).
- **Express 5 only, TypeScript (ESM) only.** Express 5 is what the Backend track (`dp-chain-middleware`) and Nest 11
  already assume. Code fences are `ts`. Express 4 differences appear as one-line "on Express 4…" notes where they
  explain a habit learners will meet in old code (async wrappers, `*` wildcards, `req.body` being `{}`).
- **Auth: JWT access tokens are the main path (the user chose this).** `POST /auth/login` returns a 15-minute
  access token in the JSON body; the client sends `Authorization: Bearer <token>`; a `requireAuth` middleware
  verifies it and sets `req.user` from the claims; `requireRole('admin')` reads the `role` claim. This matches
  `nest-authentication-jwt` (15 minutes, `sub`/`email`/`role` payload, Bearer header, 401 without a token), so the
  Nest lesson is the same design in decorators. Server-side sessions get **one** step (`ex-jwt-auth` step 2) that
  links `#/backend/sessions-tokens`.
- **Library: `jose`.** It is ESM-first and promise-based (fits the module's ESM + async code), ships its own types,
  has no dependencies, and `jwtVerify` takes an `algorithms` allow-list plus `issuer`/`audience` checks in one call,
  which is exactly Backend's "Verify everything, pin the algorithm". `jsonwebtoken` (CommonJS, callback/sync API) is
  named in one sentence as the library `@nestjs/jwt` wraps, so `ex-to-nestjs` can point out the swap.
- **Refresh tokens: opaque, rotated, in an httpOnly cookie.** The Nest lesson stops at "a refresh token closes the
  gap, see Sessions vs Tokens"; the Express module implements it once. A refresh token is 32 random bytes (not a
  JWT), stored as a SHA-256 hash in `refresh_tokens` with a 7-day expiry, sent as the `rt` cookie scoped to
  `path: '/auth'`. `POST /auth/refresh` rotates it (revoke old, issue new + a new access token); a revoked token
  presented again revokes every refresh token of that user (reuse detection). Logout revokes it. Reason: it keeps
  revocation server-side without a lookup on every request, and reuses the hashing idea learners saw in Backend.
- **Validation with zod, Problem Details errors, 422 for invalid input.** That is what Backend `validation-errors`
  teaches (RFC 9457 body, 422). Every error, including a failed login, uses the Problem Details body; the Backend's
  `{ error: 'bad credentials' }` becomes a 401 problem. (Nest keeps its own default shape and 400; `ex-to-nestjs`
  names this difference.)
- **One fixed value for each Backend inconsistency** (facts sheet below): status `'pending'` (as `docs/authoring.md`
  says, not `'new'`); products Mug/Cap/Tote (no Pen); a `role` column added by migration `005_user_role`; login at
  `POST /auth/login` (the auth router is mounted at `/auth`; one sentence says the Backend lessons used `/login`).
- **Structure: `createApp(deps)` + `server.ts`.** `createApp` builds the app from injected dependencies (pool,
  services, logger, config) and never listens; `server.ts` listens and handles shutdown. supertest needs exactly
  this split, and it is the composition root from `dp-dependency-injection`.
- **Queues with BullMQ, realtime with Socket.IO plus SSE.** Same tools as the Nest module (BullMQ, Socket.IO), so
  `ex-to-nestjs` can map each to its `@nestjs/*` wrapper. SSE is added because it is plain `res` streaming, which is
  what an Express lesson should show.
- **OpenAPI is spec-first** (`openapi.yaml` + `swagger-ui-express`). Express has no first-party generator; generating
  from zod (`@asteasolutions/zod-to-openapi`) and request validation against the spec (`express-openapi-validator`)
  are named in one sentence each.
- **Brand logo, no track colour.** `siExpress` in `Icon.tsx` `brands`, `express: 'express'` in `MODULE_ICONS`,
  `--brand-express` light `#000000`, dark `#e8e2d8`. Express's mark is black; this is the Rust pair, which the 3:1
  test already proves on all four backgrounds. Rust is a track icon and Express a module icon, so they never sit
  side by side.
- **Overlap rule.** Middleware chains, validation concepts, JWT structure and signatures, password hashing, caching,
  pagination, logging, testing strategy and layering are already taught in Backend. Each Express lesson links the
  Backend lesson in one sentence and teaches **the Express mechanism**. Writers read the overlap headings below.
- **No code compilation by writers.** The repo has no `express` runtime packages to run lessons against, and agents
  install nothing. Code follows the facts sheet; the reviewer checks API names against it.
- **Docs: the user approved** Task 1 updating `CLAUDE.md` (the running-examples line) and `README.md`.

## Open questions

None left. Resolved by the user: JWT is the main auth path; Task 1 may edit `CLAUDE.md` and `README.md`.

## Shared reference for all writers

### The shop API in Express (use these facts; introduce any other figure in the lesson's own prose)

- **Products:** Mug (id 1, 800 cents, stock 12), Cap (id 2, 1200, stock 4), Tote (id 3, 2000, stock 0, the
  out-of-stock case). Money is always integer **cents**. Quantity per order line: whole number **1-10**. For a race,
  say in prose "the Mug has one left" (as in Backend `transactions`, "Two checkouts, one Mug").
- **Tables:** `products (id, name, price_cents, stock)`, `users (id, email, password_hash, role)`,
  `orders (id, user_id, status, total_cents, created_at)` with status default `'pending'`,
  `order_items (order_id, product_id, qty, price_cents)`,
  `refresh_tokens (id_hash, user_id, expires_at, revoked_at, created_at)`. Migrations: `001_products`,
  `002_users_orders`, `003_order_items`, `004_refresh_tokens`, `005_user_role`
  (`role text NOT NULL DEFAULT 'customer'`). (The Backend `sessions` table is not used by this module.)
- **Types:** `type Role = 'customer' | 'admin'`; `type OrderStatus = 'pending' | 'paid' | 'shipped' | 'delivered' |
  'cancelled'`; `AuthUser { id: number; email: string; role: Role }` (the name used in `typing-express-api`);
  `req.user?: AuthUser` by declaration merging (link `#/typescript/typing-express-api`, step "req.user"; do not
  re-teach it).
- **Users:** ana@shop.test (id 1, customer), admin@shop.test (id 2, admin). Order **42** belongs to Ana:
  2 Mugs + 1 Cap = 2 × 800 + 1200 = **2800** cents, status `'pending'`.
- **Routes:** `GET /products` (public, `?sort=price|name`), `GET /products/:id`, `POST /products` (admin, 201),
  `PATCH /products/:id` (admin), `POST /products/:id/image` (admin, upload); `POST /auth/login` (200, token body),
  `POST /auth/refresh` (200, token body, rotates the `rt` cookie), `POST /auth/logout` (204), `GET /auth/me`;
  `POST /orders` (signed in, 201 + `Location: /orders/43`), `GET /orders` (own orders, `?limit=20&cursor=…`, link
  `#/backend/pagination`), `GET /orders/export` (admin, CSV stream; declared before `/orders/:id`), `GET /orders/:id`
  (owner or admin), `POST /orders/:id/cancel` (owner; 409 unless `'pending'`), `PATCH /orders/:id/status` (admin),
  `GET /orders/:id/events` (SSE); `GET /healthz`, `GET /readyz`, `GET /docs`. Origin of the web shop:
  `https://shop.example`. Port `3000`.
- **Files:** `src/app.ts` (`export function createApp(deps: AppDeps): Express`), `src/server.ts` (listen, shutdown),
  `src/config.ts`, `src/db.ts` (the `pg` Pool), `src/auth/tokens.ts` (`signAccessToken`, `verifyAccessToken`,
  `issueRefreshToken`, `rotateRefreshToken`), `src/routes/products.ts`, `orders.ts`, `auth.ts` (each exports a
  factory such as `ordersRouter(deps)` returning an `express.Router()`), `src/middleware/` (`requestId`,
  `requireAuth`, `requireRole`, `validate`, `errorHandler`, `notFound`), `src/services/orders.ts`
  (`OrdersService`), `src/errors.ts`. `AppDeps = { config, pool, orders, products, users, log }`.
- **Errors (Problem Details, `application/problem+json`):** `class HttpError extends Error { constructor(public
  status: number, public type: string, message: string) }`; types are `https://shop.example/problems/<slug>`:
  `validation` (422, with `errors: [{ field, message }]`), `unauthorized` (401, with `WWW-Authenticate: Bearer`),
  `forbidden` (403), `not-found` (404), `out-of-stock` (409; domain error `OutOfStockError` from `OrdersService`,
  mapped in `errorHandler`), `invalid-state` (409), `too-large` (413), `rate-limited` (429), `internal` (500: no
  detail, only `requestId`). Body fields: `type`, `title`, `status`, `detail`, `instance`, `requestId` (format
  `req_8f2a91`).
- **Tokens:** access token = JWT, HS256, 15 minutes, claims `sub: '1'` (a **string**: JWT `sub` is a string; convert
  with `Number(payload.sub)`), `email`, `role`, `iss: 'shop-api'`, `aud: 'shop-web'`, `iat`, `exp`. Login and refresh
  answer `{ "accessToken": "eyJ…", "tokenType": "Bearer", "expiresIn": 900 }`. Refresh token = 32 random bytes
  base64url, only its SHA-256 stored, 7 days, cookie
  `res.cookie('rt', token, { httpOnly: true, secure: true, sameSite: 'strict', path: '/auth', maxAge: 7 * 24 * 60 * 60 * 1000 })`.
  The web shop keeps the access token **in memory** (not `localStorage`) and calls `/auth/refresh` on start-up and
  on a 401.
- **Request id header:** `x-request-id`.

### Express and library facts (state APIs exactly like this; leave out anything not listed, or say "see expressjs.com")

| Topic | Facts to use |
|---|---|
| Version and runtime | Target **Express 5** (5.0 shipped in 2024; 5.1 became npm `latest` in 2025). Needs Node 18+; the course uses Node 22. `npm i express`, `npm i -D @types/express typescript tsx`. Mention the version only in `ex-why-express` and `ex-project-setup`, with "check expressjs.com for the current release". |
| Running | Dev: `npx tsx watch src/server.ts`. Build: `tsc` → `dist/`, run `node dist/server.js`. `"type": "module"` in `package.json`. |
| App | `const app = express();` `app.get/post/put/patch/delete(path, ...handlers)`, `app.all`, `app.use([path], ...middleware)`, `app.route(path).get(…).patch(…)`. `app.listen(3000)` returns a Node `http.Server`; in Express 5 its callback receives an error if listening fails. `http.createServer(app)` is the same thing, done by hand (needed for Socket.IO). |
| Express 5 changes | Rejected promises from handlers and middleware go to `next(err)` automatically. Path syntax (path-to-regexp 8): wildcards must be named, `/*splat` (one or more segments, `req.params.splat` is an **array** of segments), `/{*splat}` also matches the bare path; optional parts use braces, `/products{/:id}`; `?`, `+`, `(`, `)`, `[`, `]` are reserved, so no inline regex in path strings. `req.query` is a read-only getter; the default `query parser` is `'simple'` (no nested objects: `?a[b]=1` stays the key `a[b]`). `req.body` is `undefined` until a body parser runs. `express.urlencoded` defaults to `extended: false`. `res.status()` accepts only integers 100-999. Removed: `app.del`, `req.param(name)`, `res.send(status)` (use `res.sendStatus`), `res.json(obj, status)`, `res.redirect('back')`. `express.static` ignores dotfiles by default. `req.host` keeps the port. `res.clearCookie` ignores `maxAge`/`expires`. |
| Request | `req.params`, `req.query`, `req.body`, `req.get('authorization')` (case-insensitive), `req.is('application/json')`, `req.accepts('json')`, `req.ip`, `req.ips`, `req.protocol`, `req.secure`, `req.hostname`, `req.path`, `req.originalUrl`, `req.baseUrl`, `req.method`, `req.cookies` / `req.signedCookies` (with `cookie-parser`), `req.fresh`. Every param and query value is a string (or array) until you convert it. |
| Response | `res.status(201).json(body)`, `res.send(text or Buffer)`, `res.sendStatus(204)`, `res.set(name, value)` / `res.set({...})`, `res.get`, `res.type('csv')`, `res.location('/orders/43')`, `res.redirect(303, '/orders/43')`, `res.cookie(name, value, options)` (`maxAge` in ms), `res.clearCookie('rt', { path: '/auth' })`, `res.format({ json, text })`, `res.attachment('orders.csv')`, `res.sendFile(name, { root })`, `res.download`, `res.vary('Origin')`, `res.write` / `res.end` (it is a Node `ServerResponse`), `res.headersSent`, `res.locals`. One response per request: a second `res.json` throws `ERR_HTTP_HEADERS_SENT`. `res.json` sets `Content-Type: application/json; charset=utf-8`. |
| Routing | Routes match in declaration order, so `/orders/export` goes before `/orders/:id`. `express.Router({ mergeParams: true })`; `app.use('/orders', ordersRouter(deps))` (inside, paths are relative; `req.baseUrl` is `/orders`). `router.param('id', fn)` runs once per request for that param. `next()` → next matching layer; `next('route')` skips the rest of this route's handlers; `next('router')` leaves the router; `next(err)` jumps to error middleware. A request no route answers gets Express's 404 `Cannot GET /x` unless you add a final `notFound` middleware. |
| Middleware | Signature `(req, res, next)`; error middleware has **four** parameters `(err, req, res, next)` and is registered last. `app.use('/admin', mw)` matches `/admin` and `/admin/...` (prefix, and strips it from `req.url`); `app.get` matches the exact path. Configurable middleware is a factory: `const requireRole = (role: Role): RequestHandler => (req, res, next) => …`. Third-party: `cookie-parser`, `cors`, `helmet`, `express-rate-limit`, `multer`, `pino-http`, `swagger-ui-express`. |
| Internals | `app` is a function `(req, res)` handed to `http.createServer`. The router keeps a **stack of layers**; each layer has a path matcher and a handler. `handle` walks the stack, calls each matching layer, and `next` advances the index. A route layer holds its own stack of handlers per method. Error mode: once `next(err)` is called, only four-parameter layers run. `app.use` layers match by prefix; route layers match the whole path. `HEAD` falls back to `GET`; `OPTIONS` is answered with the `Allow` methods when no handler exists. |
| Body parsing | `express.json({ limit: '100kb' })` (100kb is the default; `strict` accepts only objects and arrays), `express.urlencoded({ extended: false })`, `express.text()`, `express.raw({ type: 'application/json' })` (for webhook signatures, link `#/backend/dp-adapter-facade`). A parser only runs when `Content-Type` matches; otherwise `req.body` stays `undefined`. Malformed JSON → error with `status: 400`, `type: 'entity.parse.failed'`; too big → `status: 413`, `type: 'entity.too.large'`. |
| Default error handler | Used when no error middleware sends a response. Uses `err.status` or `err.statusCode` (4xx/5xx), else 500. Sends an HTML page; the stack only when `NODE_ENV` is not `production`. If headers were already sent, it closes the connection: your handler should call `next(err)` when `res.headersSent`. |
| Settings | `app.set('trust proxy', 1)` (then `req.ip`, `req.protocol`, `req.secure` read `X-Forwarded-*` from one proxy hop), `app.disable('x-powered-by')`, `app.set('json spaces', 2)`, `app.set('etag', 'strong')` (default weak ETags on `res.send`/`res.json` bodies; `res.send` answers 304 when `req.fresh`), `app.set('env')` (from `NODE_ENV`, default `'development'`), `case sensitive routing`, `strict routing`, `query parser`. `app.locals` (app-wide), `res.locals` (one request). |
| Static and views | `app.use('/assets', express.static('public', { maxAge: '1y', immutable: true, index: false }))`; `fallthrough` (default `true`: a miss calls `next()`). SPA fallback: `app.get('/{*splat}', (req, res) => res.sendFile('index.html', { root: 'public' }))` after the API routes. Views: `app.set('view engine', 'ejs')`, `app.set('views', 'views')`, `res.render('receipt', { order })` (one step only). |
| Files and streams | `multer` 2: `const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });` `router.post('/:id/image', upload.single('image'), handler)`; `req.file` (`buffer`, `mimetype`, `size`, `originalname`); too big → `MulterError` with `code: 'LIMIT_FILE_SIZE'` (map to 413). Check `mimetype` against an allow list (`image/png`, `image/jpeg`). Streaming: `res.attachment('orders.csv')`, then `res.write(line)`; `write` returns `false` when the buffer is full, so `await once(res, 'drain')` (`node:events`); `res.end()`. `pipeline` from `node:stream/promises`; `pg-query-stream` named only. Client gone: `req.on('close')` / `res.writableEnded`. |
| HTTP caching | `res.set('Cache-Control', 'public, max-age=60')` for `GET /products`; `private, no-store` for `/orders/*`, `/auth/*`. ETag + `If-None-Match` → 304 with no body. A response that depends on `Authorization` must never be `public`. Redis: `ioredis`, `const redis = new Redis(process.env.REDIS_URL)`, `await redis.get('products:all')`, `await redis.set('products:all', json, 'EX', 60)`, `await redis.del('products:all')` after the `PATCH` commits. Cache-aside, keys, stampede: link `#/backend/app-caching`. |
| Validation | zod 4: `z.object`, `z.array(item).min(1)`, `z.number().int().min(1).max(10)`, `z.string().min(1)`, `z.enum(['price', 'name'])`, `z.coerce.number().int().min(1).max(100).default(20)` (query strings), `.strict()` rejects unknown keys. `schema.safeParse(value)` → `{ success: true, data }` or `{ success: false, error }`; `error.issues` items have `path` (array) and `message`. A `validate({ body, params, query })` middleware writes parsed values to `res.locals` (`req.query` is read-only in Express 5) or replaces `req.body`. Do not use zod's email/URL helpers. |
| Config | `node --env-file=.env` (Node 20.6+) or `process.loadEnvFile()`; tsx also reads `--env-file`. A zod schema `envSchema.parse(process.env)` at startup in `src/config.ts`: `PORT` (`z.coerce.number().default(3000)`), `DATABASE_URL`, `JWT_SECRET` (`z.string().min(32)`), `REDIS_URL`, `NODE_ENV` (`z.enum(['development', 'test', 'production'])`). The real environment wins over `.env`. `.env` in `.gitignore`, `.env.example` committed. |
| pg | `new Pool({ connectionString: config.DATABASE_URL, max: 10 })`; `pool.query('SELECT … WHERE id = $1', [id])` → `{ rows, rowCount }`; one client per transaction: `const client = await pool.connect(); try { await client.query('BEGIN'); … await client.query('COMMIT'); } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }`. Conditional stock update: `UPDATE products SET stock = stock - $1 WHERE id = $2 AND stock >= $1` and check `rowCount`. Error codes: `'23505'` unique violation, `'40001'` serialization failure. `bigint`/`numeric` come back as strings. `pool.end()` on shutdown. `pool.on('error', …)` for idle-client errors. |
| Auth (JWT) | `jose` (ESM, async). Key: `const secret = new TextEncoder().encode(config.JWT_SECRET)`. Sign: `await new SignJWT({ email: user.email, role: user.role }).setProtectedHeader({ alg: 'HS256' }).setSubject(String(user.id)).setIssuer('shop-api').setAudience('shop-web').setIssuedAt().setExpirationTime('15m').sign(secret)`. Verify: `const { payload } = await jwtVerify(token, secret, { algorithms: ['HS256'], issuer: 'shop-api', audience: 'shop-web' })`; it throws on a bad signature, wrong `alg`, `iss`, `aud` or an expired `exp` (`errors.JWTExpired`, from `jose`) → 401 problem. `requireAuth` reads `req.get('authorization')`, expects `Bearer <token>`, sets `req.user = { id: Number(payload.sub), email, role }`; `requireRole('admin')` → 403. Passwords: `argon2.hash(password)`, `argon2.verify(hash, password)` (link `#/backend/password-hashing`); one vague 401 for unknown email and wrong password. Refresh: `randomBytes(32).toString('base64url')` and `createHash('sha256')` from `node:crypto`; rotation in one transaction (`UPDATE refresh_tokens SET revoked_at = now() WHERE id_hash = $1 AND revoked_at IS NULL AND expires_at > now()` → `rowCount` 1, then insert the new one); `rowCount` 0 on a known-but-revoked hash → revoke all of the user's tokens, 401. `cookie-parser` reads `req.cookies.rt`. A role change takes effect at the next refresh (at most 15 minutes); revoking refresh tokens signs a user out within 15 minutes. Named only: `jsonwebtoken` (what `@nestjs/jwt` wraps), RS256 with a key pair (link `sessions-tokens` "The signature: one key or two"), `express-session` (sessions, one sentence). |
| Logging | `pino` + `pino-http`: `app.use(pinoHttp({ logger: log, genReqId: (req, res) => … }))`; `req.id`, `req.log.info({ orderId: 42 }, 'order placed')`; `customLogLevel` (4xx `warn`, 5xx `error`); `autoLogging: { ignore: (req) => req.url === '/healthz' }`; `redact: ['req.headers.authorization', 'req.headers.cookie']` on the logger. Echo the id in `res.set('x-request-id', id)`. Concepts: link `#/backend/logging`. |
| Testing | vitest + supertest: `import request from 'supertest'`; `await request(app).get('/products').expect(200)`; `.post('/orders').set('Authorization', 'Bearer ' + token).send(body)`. Tokens in tests: either log in once in `beforeAll` and keep `accessToken`, or a `tokenFor(user)` helper that calls `signAccessToken` with the test config's `JWT_SECRET` (fast; still exercises `requireAuth`). An expired token: sign with `setExpirationTime` in the past. `request.agent(app)` keeps the `rt` cookie for refresh tests. `createApp({ ...deps, orders: fakeOrders })` swaps a dependency. Middleware unit tests call the function with plain objects and a `vi.fn()` `next`. Real Postgres: link `#/backend/unit-integration-tests` ("A real Postgres for tests"); do not redo Testcontainers. |
| OpenAPI | `openapi.yaml` (OpenAPI 3.1) loaded with `yaml`'s `parse`; `app.use('/docs', swaggerUi.serve, swaggerUi.setup(spec))`; `app.get('/openapi.json', (req, res) => res.json(spec))`. `components.schemas`, `components.securitySchemes.bearerAuth` (`type: http`, `scheme: bearer`, `bearerFormat: JWT`), `security`, `paths./orders.post.requestBody`, `responses.'201'`, `application/problem+json`. Named only: `@asteasolutions/zod-to-openapi`, `express-openapi-validator`, client generators. Link `#/testing/contract-testing`. |
| Realtime | `socket.io` 4: `const server = http.createServer(app); const io = new Server(server, { cors: { origin: 'https://shop.example' } });` `io.use(async (socket, next) => …)` verifies `socket.handshake.auth.token` with the same `verifyAccessToken` (client: `io(url, { auth: { token } })`); `io.on('connection', (socket) => { socket.on('watchOrder', (orderId) => socket.join('order:' + orderId)); })`; `io.to('order:42').emit('orderStatus', { orderId: 42, status: 'shipped' })`; a connection outlives the 15-minute token, so check ownership on `watchOrder` and disconnect on expiry; `@socket.io/redis-adapter` named only. `ws` named in one sentence (`noServer` + the `upgrade` event). SSE: `res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' })`, `res.flushHeaders()`, `res.write('data: ' + JSON.stringify(e) + '\n\n')`, clean up on `req.on('close')`. The browser's `EventSource` cannot send an `Authorization` header, so the web shop reads the stream with `fetch` (which can); never put the token in the URL (it lands in logs). Link `#/system-design/realtime`. |
| Events and queues | Node `EventEmitter` (`node:events`): `events.emit('order.paid', { orderId: 42 })`, `events.on(...)` (same process, no retry). BullMQ 5 + Redis: `new Queue('email', { connection })`, `await emailQueue.add('order-confirmed', { orderId: 42 }, { attempts: 3, backoff: { type: 'exponential', delay: 1000 } })`; `new Worker('email', async (job) => { … }, { connection })` in a separate `src/worker.ts` process; `worker.on('failed', …)`; repeat: `await reports.upsertJobScheduler('nightly-report', { pattern: '0 3 * * *' }, { name: 'report' })` (runs once however many API instances). `connection = { host: 'localhost', port: 6379 }`. Link `#/backend/background-jobs`, `#/backend/dp-outbox`. |
| Security | `helmet` (`app.use(helmet())`: sets `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: no-referrer`, removes `X-Powered-By`). `cors({ origin: 'https://shop.example', credentials: true })` (answers preflight `OPTIONS`; `credentials` is needed only for the `rt` cookie on `/auth/refresh`). `express-rate-limit`: `rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: 'draft-8', legacyHeaders: false })` on `/auth/login` and `/auth/refresh` → 429; it needs a correct `trust proxy` to see client IPs. CSRF: routes that read the Bearer header are not exposed (a browser never attaches it on its own); the one cookie route, `/auth/refresh`, relies on `SameSite=Strict`, `path: '/auth'` and an `Origin` check (`csurf` is deprecated; name it only as such). XSS is the token's real enemy: keep the access token in memory, CSP from helmet. Body `limit`, `.strict()` schemas, `$1` parameters. Link `#/system-design/rate-limiting`. |
| Production | `NODE_ENV=production`. Graceful shutdown: `process.on('SIGTERM', …)` → `server.close()` (stops accepting, waits for in-flight requests), `server.closeIdleConnections()`, then `await pool.end()`, a hard-exit timer (10 s). Health: `/healthz` (process alive, 200) vs `/readyz` (`SELECT 1`, 503 while shutting down). Behind a load balancer: `server.keepAliveTimeout = 65_000; server.headersTimeout = 66_000;` (longer than the balancer's 60 s idle timeout). One process per container, scale with replicas: JWTs need no shared session store, every instance only needs the same `JWT_SECRET`; `node:cluster` and PM2 named only. Docker: multi-stage, `npm ci`, `tsc`, `node dist/server.js` (fence `text`). |

### Flow and MDX rules

- One `<Flow label w={24} h nodes hops />` right after each step's `<StepMeta>`; `h` 8-12; 4-8 hops; at most 6-8
  nodes; at least 2.5 units between boxes a message travels between; message labels of 20 characters or fewer. Each
  `note` says **why**, and agrees with the prose.
- **What a Flow shows in this module: a request moving through the Express stack.** Node names and kinds: `client`
  / `web shop` / `browser` (client); `Express app`, `router`, route handlers (`server`, `sub` = path or file name);
  the lesson's subject (a middleware, the error handler, the router stack, a parser, `requireAuth`) is
  `kind: 'pattern'`; `Postgres` (db); `Redis` (cache); `email queue` (queue); `worker` (worker); `load balancer`,
  `payment provider` (external); a type or schema (`interface`, dashed). Hops: `request` = an HTTP request or
  `next()`; `data` = a query, `req.body`/`req.user`/`res.locals` being filled, a token or value passed in;
  `response` = a reply; `error` = `next(err)` or an error status (label it `409 out-of-stock`); `event` = an emitted
  event, a queued job, a socket message; `{ at }` = work in one node. Use `zones` for the middleware stack
  (app-level, router, route) and processes; `tag` for state (`req.body: undefined`, `stack[3]`, `headersSent`,
  `exp 15m`, `revoked`).
- Generics, objects and arrow functions in **prose** go in backticks: `Request<{ id: string }>`,
  `{ mergeParams: true }`, `(err, req, res, next)`. Never a bare set like `{A, B}`; no double quotes inside attribute
  values; `\'` inside `'…'` strings. Express paths with braces (`/{*splat}`, `/products{/:id}`) **must** be in
  backticks in prose and headings. No `//` comment line directly above an `export` in a fence. Tokens in examples
  are shortened (`eyJhbGciOi…`), never a full real-looking JWT.
- Code fences: `ts` for Express code, `bash` for commands, `json` for bodies, JWT payloads and `package.json`,
  `http` for raw exchanges (Bearer headers, cookies, CORS preflight, SSE), `sql` for migrations, `yaml` for
  `openapi.yaml`, `text` for Dockerfiles and folder trees. **At most 2 blocks per step, 25 lines each, lines of 80
  characters or fewer** (aim for 5-15 lines of 72 or fewer). Leave out imports unless the import is the point. Do
  not repeat a whole block in a later step.
- Each step follows "Explaining clearly" in `docs/authoring.md`. Where it helps, one sentence names the Nest
  equivalent with a link (`#/frameworks/nest-<slug>`): this module is the "before" of the next one.
- Links (exact slugs): Backend `#/backend/<slug>`: `request-response`, `methods-status-codes`, `headers-cookies`,
  `rest-design`, `pagination`, `api-versioning`, `validation-errors`, `sql-basics`, `joins`, `transactions`,
  `migrations`, `indexes`, `sessions-tokens`, `password-hashing`, `oauth-basics`, `app-caching`, `background-jobs`,
  `idempotency`, `logging`, `metrics-tracing`, `unit-integration-tests`, `node-event-loop`, `dp-chain-middleware`,
  `dp-dependency-injection`, `dp-layered`, `dp-hexagonal`, `dp-adapter-facade`, `dp-outbox`; TypeScript
  `#/typescript/typing-express-api`, `runtime-validation`, `errors-async`, `tsconfig-strictness`; Testing
  `#/testing/api-testing`, `test-doubles`, `contract-testing`; System Design `#/system-design/realtime`, `queues`,
  `rate-limiting`, `caching`, `cdn`, `files`, `load-balancing`, `stateless`, `observability`, `authentication`,
  `authorization`; NestJS `#/frameworks/nest-<slug>` (30 files in `content/frameworks/nestjs/`). Writers check the
  linked lesson's exact title in its frontmatter.
- Frontmatter: `title`, `order`, `group`, `summary`, `minutes`, `level`, `status: ready`, `learn` (4-6 items, each
  pointing at the step that first teaches it). Quote strings that contain `:` or `&`.

### Overlap headings (read before writing; do not repeat these steps)

- `backend/dp-chain-middleware`: One request, many checks; Chain of Responsibility; Express middleware is a chain;
  Stopping the chain; Order matters; The onion: before and after next(); Errors take their own path; Where each link
  belongs. (`ex-middleware` and `ex-internals` go **below** this: layers, prefix matching, `next('route')`,
  factories, the router stack. Link the onion; do not redraw it.)
- `backend/validation-errors`: Never trust input; Validate at the edge; One schema, one source of truth; Syntax,
  semantics, conflict; A consistent error body; All errors at once; Do not leak internals; Validation is not
  sanitisation.
- `backend/sessions-tokens`: Logged in, then forgotten; A session row in Postgres; Logout, revocation and fresh IDs;
  Inside a JWT; The signature: one key or two; Verify everything, pin the algorithm; The revocation problem; Where the
  client keeps it; Choosing. (`ex-jwt-auth` links "Inside a JWT", "Verify everything, pin the algorithm", "The
  revocation problem" and "Where the client keeps it" and does not re-explain header/payload/signature, base64url or
  algorithm confusion. It teaches the Express wiring: sign at login, a verify middleware, refresh rotation.)
- `backend/headers-cookies`: Metadata on every message; Who writes which header; Agreeing on a format; Compression;
  Telling the browser how long to keep it; Setting a cookie; Reading it back; Headers that guard the browser.
- `backend/logging`: Searching at 3 a.m.; One event, one JSON line; Pick the right level; One line per request; A
  request id on every line; Log errors once, with the stack; Never log secrets; Write to stdout, skip the noise; Logs
  from background jobs.
- `backend/unit-integration-tests`: What a test buys; Unit tests for pure logic; Test behaviour, not implementation;
  Stubs, fakes and mocks; Don't mock the database; A real Postgres for tests; Testing through HTTP; The Mug race as a
  test; Flaky tests; How many of each.
- `backend/dp-layered`: The fat controller; Three layers; What goes where; Only call downward; DTOs at the edges;
  Testing one layer at a time; When layers become ceremony.
- `typescript/typing-express-api`: req.body is any; Request generics; Validate, then trust; req.user; Typing pg
  queries; Rows, domain, DTOs; Async handlers and errors; A shared contract.
- `testing/api-testing`: The UI hides API bugs; What to check; Happy path with supertest; Schemas; Negative cases;
  Auth and roles; Idempotency and retries; API tests in Playwright.
- `frameworks/nest-authentication-jwt` (same design, Nest wiring): Anyone can read order 42; The plan; Checking the
  password; Issuing a token; The AuthGuard; Global by default, public by choice; @CurrentUser; Passport, or not.
  Keep the numbers identical (15 minutes, the claim names, 401 without a token) so the two lessons compare.
- Also skim the headings of `backend/transactions`, `app-caching`, `background-jobs`, `pagination` before the
  lessons that link them.

## Module wiring

`content/frameworks/_track.yaml` (line 2 and a new module before `nestjs`):

```yaml
description: "Building interfaces with React, Vue and Angular, and the shop API with Express and NestJS: components, state, data, routing, middleware, dependency injection and testing."
modules:
  # react, vue, angular unchanged
  - id: express
    title: "Express"
    groups: ["Getting Started", "Routing & Middleware", "Errors & Validation", "Data & Configuration", "Auth", "Web Features", "Testing", "Integrations", "Production"]
  - id: nestjs
    # unchanged
```

## Lessons

Every step has one `<StepMeta short kind />` and one `<Flow>`. Step lines give **title** (kind): content. **Code**
marks a step with a code block (at most 2 per step). Writers may adjust step titles slightly; slugs, titles, orders,
groups, levels and summaries stay fixed because other lessons link to them. Each lesson has 8-9 steps as listed (7-10
allowed). Levels: 6 beginner, 2 advanced (`ex-internals`, `ex-transactions`), 22 intermediate.

### Group "Getting Started"

**E1. `ex-why-express`: "Why Express" (order 1, beginner, 12 min)**
Summary: "What Express adds on top of Node's http module: routing, middleware and a friendlier req and res, and the shop API this module builds with them."
Scope: the module opener; names the Backend shop API as the target, links `#/backend/request-response`, `#/backend/node-event-loop`; explains the Flow controls.
1. **A server with node:http** (problem): one `createServer` callback with an `if` per URL and hand-parsed JSON. **Code**.
2. **What a framework adds** (idea): routing, middleware, response helpers; Express is minimal and unopinionated (a library you call, unlike Nest).
3. **The same route in Express** (technique): `app.get('/products/:id', …)` and `res.json`. **Code**.
4. **Middleware is the whole idea** (idea): every feature, even body parsing, is a function in a chain (link `dp-chain-middleware`).
5. **Express 5** (idea): async errors, new path syntax, removed APIs; why old tutorials break; the version note.
6. **The ecosystem** (idea): helmet, cors, multer, pino-http are middleware; Fastify, Koa, Hono in one sentence; Nest runs on Express.
7. **The shop API map** (solution): routers, middleware and services this module builds, and which lesson builds each.
8. **Recap** (recap).

**E2. `ex-project-setup`: "Project Setup" (order 2, beginner, 13 min)**
Summary: "Start the shop API from an empty folder: TypeScript with ESM, a dev server that reloads, and the createApp and server.ts split that every later lesson relies on."
1. **An empty folder** (problem). 2. **Install** (technique): `npm init`, `express`, `@types/express`, `tsx`, `typescript`; `"type": "module"`. **Code** (`bash` + `json`). 3. **tsconfig for Node** (technique): `module`/`moduleResolution` `NodeNext`, `strict` (link `tsconfig-strictness`). **Code** (`json`). 4. **createApp** (technique): build and return the app, never listen. **Code**. 5. **server.ts** (technique): `listen(config.PORT)`; why two files (tests, workers). **Code**. 6. **Run and reload** (technique): `tsx watch`, `tsc` → `dist/`, `node dist/server.js`; npm scripts. 7. **Folder layout** (case): the tree from the facts sheet. **Code** (`text`). 8. **Recap** (recap).

**E3. `ex-request-response`: "Request & Response" (order 3, beginner, 14 min)**
Summary: "Read everything a request carries and answer it properly: params, query, headers and body on req, status, headers, JSON and redirects on res, and the one-response rule."
Overlap: `request-response`, `methods-status-codes` (link).
1. **What arrives** (problem): `GET /products/2?sort=price` with headers; where each part lands. 2. **req.params and req.query** (technique): strings only; `Number(req.params.id)`; Express 5's read-only `req.query`. **Code**. 3. **Headers and content** (technique): `req.get`, `req.is`, `req.accepts`. 4. **Status and JSON** (technique): `res.status(201).json`, `res.sendStatus(204)`, `Location`. **Code**. 5. **Headers on the way out** (technique): `res.set`, `res.type`, `res.vary`. 6. **Redirects** (technique): `res.redirect(303, …)` after a form POST; `'back'` is gone. 7. **One response per request** (case): double send → `ERR_HTTP_HEADERS_SENT`; `return res.json(...)`. **Code**. 8. **res.format** (technique): JSON or text for one route. 9. **Recap** (recap).

### Group "Routing & Middleware"

**E4. `ex-routing`: "Routes & Path Patterns" (order 4, beginner, 14 min)**
Summary: "Map URLs to handlers: methods and paths, route parameters, Express 5's named wildcards and optional segments, route order, and a 404 for everything else."
Overlap: `rest-design` (link).
1. **Which handler runs?** (problem). 2. **Method plus path** (idea): `app.get`, `app.post`, `app.all`; exact match. 3. **Route parameters** (technique): `:id`, several params, valid names. **Code**. 4. **Order matters** (case): `/orders/export` vs `/orders/:id`. 5. **Named wildcards** (technique): `/*splat`, `/{*splat}`, `req.params.splat` is an array. **Code**. 6. **Optional segments** (technique): braces; why `?` and inline regex are gone; validate the format in a handler or schema instead. 7. **app.route** (technique): one path, several methods. 8. **Nothing matched** (solution): a final `notFound` middleware returning a 404 problem. **Code**. 9. **Recap** (recap).

**E5. `ex-routers`: "Routers & Mounting" (order 5, beginner, 14 min)**
Summary: "Split the shop API into routers: express.Router, mounting at a prefix, router factories that take dependencies, router.param, and mergeParams for nested routes."
1. **One 600-line app.ts** (problem). 2. **express.Router** (idea): a mini app with its own stack. 3. **Mounting** (technique): `app.use('/orders', ordersRouter(deps))`; relative paths; `req.baseUrl`, `req.originalUrl`. **Code**. 4. **Router factories** (technique): pass `deps` in instead of importing a pool (link `dp-dependency-injection`). **Code**. 5. **router.param** (technique): load the order once for every `/:id` route. 6. **Nested routers** (technique): `/orders/:id/items` with `mergeParams: true`. 7. **Router-level middleware** (technique): `router.use(requireAuth)` protects one router only (forward link `ex-jwt-auth`). 8. **Versioned mounts** (case): `/v1` and `/v2` routers (link `api-versioning`). 9. **Recap** (recap).

**E6. `ex-middleware`: "Middleware in Depth" (order 6, intermediate, 15 min)**
Summary: "Go below the chain pattern: app, router and route-level middleware, prefix matching, next('route') and next('router'), configurable middleware factories, and passing data with res.locals."
Overlap: `dp-chain-middleware` (link; do not re-teach the chain or the onion).
1. **Where does this function run?** (problem). 2. **Three levels** (idea): app, router, route arguments. 3. **Prefix vs exact** (technique): `app.use('/admin')` vs `app.get('/admin')`; `req.url` stripping. **Code**. 4. **The next variants** (technique): `next()`, `next('route')`, `next('router')`, `next(err)`. **Code**. 5. **Factories** (technique): `requireRole('admin')`, `validate(schema)`. **Code**. 6. **Passing data** (technique): `req.user` vs `res.locals`. 7. **After the response** (technique): `res.on('finish')` for timing instead of code after `next()`. 8. **Ordering the shop app** (case): requestId → logger → helmet → cors → json → cookies → routers (`requireAuth` per router) → notFound → errorHandler. 9. **Recap** (recap).

**E7. `ex-body-parsing`: "Body Parsing" (order 7, intermediate, 13 min)**
Summary: "Turn request bodies into values: express.json and its limits, forms, raw bodies for webhook signatures, Content-Type matching, and what happens to bad or huge JSON."
1. **req.body is undefined** (problem): Express 5 has no body until a parser runs. 2. **express.json** (technique): mounting, `limit`, `strict`. **Code**. 3. **Content-Type decides** (idea): a `text/plain` POST leaves `req.body` undefined. 4. **Bad JSON** (case): `entity.parse.failed` → 400 problem in `errorHandler`. **Code**. 5. **Too large** (technique): `entity.too.large` → 413. 6. **Forms** (technique): `urlencoded({ extended: false })`, why simple. 7. **Raw bodies** (technique): `express.raw` on the webhook route only (link `dp-adapter-facade`). **Code**. 8. **Where parsers go** (solution): globally vs per router; uploads are not JSON (forward link `ex-uploads-streaming`). 9. **Recap** (recap).

**E8. `ex-internals`: "How Express Works Inside" (order 8, advanced, 15 min)**
Summary: "Open the box: the app as a request listener, the router's stack of layers, how next walks it, how error mode skips layers, and why order and prefixes behave as they do."
1. **Magic you can't debug** (problem): a middleware that never runs. 2. **app is a function** (idea): `http.createServer(app)`. **Code**. 3. **The layer stack** (idea): every `use`/`get` pushes a layer with a matcher. 4. **Walking the stack** (technique): a 20-line toy router with `next` advancing an index. **Code**. 5. **Route layers** (technique): a route holds per-method handlers; `next('route')` leaves it. 6. **Error mode** (technique): after `next(err)` only 4-argument layers match; arity is the signal. 7. **HEAD, OPTIONS and 404** (technique): what Express answers by itself. 8. **Debugging the stack** (case): `DEBUG=express:*`, a misplaced `app.use` found from the trace. **Code** (`bash`). 9. **Recap** (recap).

### Group "Errors & Validation"

**E9. `ex-async-errors`: "Async Handlers & Errors" (order 9, intermediate, 14 min)**
Summary: "Make failures in async code reach your error handler: rejected promises in Express 5, throwing vs next(err), callbacks and timers that escape, and the old asyncHandler wrapper."
Overlap: `typing-express-api` "Async handlers and errors", `errors-async` (link).
1. **The request that never answered** (problem): a rejected promise on Express 4 hangs. 2. **Express 5 forwards rejections** (idea). 3. **throw or next(err)** (technique): both reach the handler from an async function. **Code**. 4. **What escapes** (case): `setTimeout`, event callbacks, streams; wrap or `next(err)`. **Code**. 5. **Unhandled rejections** (technique): `process.on('unhandledRejection')` logs and exits; why not keep serving. 6. **The Express 4 wrapper** (idea): `asyncHandler` in old code. 7. **Fire and forget** (case): a promise you do not await. 8. **Recap** (recap).

**E10. `ex-error-handling`: "Error Middleware & Problem Details" (order 10, intermediate, 15 min)**
Summary: "Answer every failure in one shape: a four-argument error handler, HttpError and domain errors, Problem Details bodies, the 404 handler, headersSent, and what never leaks."
Overlap: `validation-errors` "A consistent error body", "Do not leak internals" (link).
1. **A 500 for an empty shelf** (problem): `OutOfStockError` for the Tote. 2. **Error middleware** (idea): four parameters, registered last. 3. **HttpError** (technique): class and throwing it. **Code**. 4. **The handler** (technique): map `HttpError`, `OutOfStockError`, parser errors to problems; else 500. **Code**. 5. **Domain errors stay domain** (idea): services never import Express. 6. **headersSent** (technique): delegate to `next(err)` when streaming started. 7. **Log once, leak nothing** (technique): log the stack with `requestId`; the client gets `internal` and the id. 8. **POST /orders failing** (case): 401, 422, 404, 409, 500 bodies side by side. **Code** (`json`). 9. **Recap** (recap).

**E11. `ex-validation`: "Validation Middleware with Zod" (order 11, intermediate, 14 min)**
Summary: "Validate params, query and body at the edge with zod schemas and one validate middleware, return all problems as a 422, and hand typed values to handlers."
Overlap: `validation-errors`, `runtime-validation`, `typing-express-api` "Validate, then trust" (link).
1. **The body that lied** (problem): `{ items: [{ productId: 1, qty: 0 }], isAdmin: true }`. 2. **A schema per route** (technique): `createOrderSchema` with `.strict()`. **Code**. 3. **safeParse and issues** (technique): `path` → `items.0.qty`. 4. **validate()** (technique): a factory for `body`, `params`, `query`. **Code**. 5. **The 422 body** (case): exact JSON with two field errors. **Code** (`json`). 6. **Query strings** (technique): `z.coerce`, defaults, `res.locals.query` because `req.query` is read-only. 7. **Typed handlers** (technique): `z.infer` and reading parsed values. 8. **What validation is not** (idea): stock and ownership are rules for the service (409, 403). 9. **Recap** (recap).

### Group "Data & Configuration"

**E12. `ex-configuration`: "Configuration" (order 12, intermediate, 12 min)**
Summary: "Read settings once and fail fast: .env files with Node's --env-file, a validated config module, NODE_ENV and app.get('env'), and secrets that stay out of git."
1. **process.env everywhere** (problem): `DATABSE_URL` misspelt. 2. **--env-file** (technique). **Code** (`bash`). 3. **A config module** (technique): `envSchema.parse(process.env)`. **Code**. 4. **Fail at startup** (idea): crash before listening; a `JWT_SECRET` shorter than 32 characters is refused. 5. **Pass config in** (technique): `createApp({ config, … })`, not imports, so tests set their own. 6. **NODE_ENV** (technique): what changes in Express (error pages, view cache). 7. **Secrets** (case): `.env.example`, platform secrets; rotating `JWT_SECRET` signs everyone out. 8. **Recap** (recap).

**E13. `ex-postgres`: "Postgres with pg" (order 13, intermediate, 14 min)**
Summary: "Connect the shop API to Postgres: one Pool for the process, parameterised queries in a small repository, mapping rows to objects, and pool errors and sizing."
Overlap: `sql-basics`, `typing-express-api` "Typing pg queries" (link).
1. **A client per request** (problem). 2. **One Pool** (idea): `src/db.ts`, `max`, created at startup. **Code**. 3. **Parameters** (technique): `$1`, never string concatenation. 4. **A repository** (technique): `productsRepo(pool)` with `findById` and `list`. **Code**. 5. **Rows to objects** (technique): `price_cents` → `priceCents`; bigint as string. 6. **Using it in a route** (technique): `GET /products/:id` → 404 problem when no row. 7. **Unique violations** (case): `23505` → 409. 8. **Pool health** (technique): `pool.on('error')`, sizing vs Postgres `max_connections`. 9. **Recap** (recap).

**E14. `ex-transactions`: "Transactions in Routes" (order 14, advanced, 15 min)**
Summary: "Place an order atomically: a dedicated client per transaction, BEGIN, COMMIT and ROLLBACK with release in finally, a conditional stock update, and a 409 when the Mug runs out."
Overlap: `transactions` (link; do not re-teach isolation).
1. **An order is four writes** (problem). 2. **One client** (idea): why `pool.query` cannot hold a transaction. 3. **The pattern** (technique): connect, BEGIN, COMMIT, ROLLBACK, release. **Code**. 4. **A withTransaction helper** (technique). **Code**. 5. **Locking stock** (technique): conditional `UPDATE … stock >= $1` and `rowCount`. 6. **Errors inside** (technique): rollback, then `throw new OutOfStockError` → 409 via E10. 7. **The leaked client** (case): a missing `release()` empties the pool after 10 orders. 8. **POST /orders end to end** (case): the last Mug, two buyers, one 201 and one 409. 9. **Recap** (recap).

**E15. `ex-app-structure`: "Structuring a Larger App" (order 15, intermediate, 14 min)**
Summary: "Grow the shop API without a fat app.ts: routers that only translate HTTP, services that hold the rules, createApp as the composition root, and fakes swapped in for tests."
Overlap: `dp-layered`, `dp-hexagonal`, `dp-dependency-injection` (link).
1. **The fat route** (problem): SQL, rules and HTTP in one handler. 2. **Three jobs** (idea): router, service, repository. 3. **OrdersService** (technique): no `req`/`res` inside. **Code**. 4. **Thin handlers** (technique): parse, call, map to status. **Code**. 5. **The composition root** (technique): `createApp(deps)` and `server.ts` building the real deps. 6. **Swapping fakes** (technique): `createApp({ ...deps, payments: fakePayments })`. 7. **Feature folders** (case): `orders/` with router, service, repo, schemas. 8. **When it is too much** (idea): what Nest does for you here (link `nest-modules`, `nest-providers-di`). 9. **Recap** (recap).

### Group "Auth"

**E16. `ex-jwt-auth`: "Login with JWT" (order 16, intermediate, 16 min)** *(renamed from `ex-sessions`; no file exists yet)*
Summary: "Sign shoppers in with JSON Web Tokens: a login route that checks the password and signs a 15-minute access token with jose, a middleware that verifies the Bearer header, and rotating refresh tokens."
Overlap: `sessions-tokens`, `password-hashing` (link; do not re-teach JWT structure, signatures or hashing); `nest-authentication-jwt` (same design; keep its numbers).
1. **Anyone can read order 42** (problem): no auth on `GET /orders/42`.
2. **Tokens or sessions** (idea): the **only** sessions step. A session is a random id plus a server-side row; a JWT is a signed claim the server checks without a lookup. Why the shop API picks tokens (a mobile app and the web shop, several instances, the same design as the Nest module) and what it gives up (instant revocation). Link `#/backend/sessions-tokens` ("Choosing").
3. **POST /auth/login** (technique): `validate` the body, look up the user, `argon2.verify`, one vague 401 problem; sign with `SignJWT`; answer `{ accessToken, tokenType, expiresIn: 900 }`. **Code**.
4. **What goes in the token** (idea): `sub`, `email`, `role`, `iss`, `aud`, `exp`; a string `sub`; nothing secret (the payload is readable). **Code** (`json`, the decoded payload).
5. **requireAuth** (technique): read `Authorization: Bearer`, `jwtVerify` with `algorithms`, `issuer`, `audience`; set `req.user`; 401 with `WWW-Authenticate: Bearer` (link `typing-express-api` "req.user"). **Code**.
6. **Expired after 15 minutes** (technique): `JWTExpired` → 401; the refresh token: opaque, hashed in `refresh_tokens`, `rt` cookie scoped to `/auth`. **Code** (the cookie options and the issue function).
7. **Rotation and reuse** (technique): `POST /auth/refresh` revokes the old token and issues a new pair in one transaction; a revoked token used again revokes the user's whole family; logout revokes and clears the cookie.
8. **Where the web shop keeps them** (case): the access token in memory, the refresh token in the httpOnly cookie, refresh on start-up and on a 401 (link `sessions-tokens` "Where the client keeps it"); the same token works for the mobile app; link `nest-authentication-jwt`.
9. **Recap** (recap).

**E17. `ex-authorization`: "Authorization: Roles & Ownership" (order 17, intermediate, 14 min)**
Summary: "Decide what a signed-in user may do: a requireRole middleware that reads the token's role claim, ownership checks for orders, 403 versus 404, and a rules table ready to become tests."
Overlap: `system-design/authorization` (link).
1. **A customer ships an order** (problem): Ana's valid token calls `PATCH /orders/42/status`. 2. **401 vs 403** (idea): no or bad token vs a valid token without the right. 3. **requireRole** (technique): a factory after `requireAuth` reading `req.user.role` from the claim. **Code**. 4. **Order of checks** (technique): `requireAuth` per router, `requireRole` per route; public `GET /products` outside both. 5. **A claim is a snapshot** (idea): a demoted admin keeps `role: 'admin'` until the token expires (at most 15 minutes); re-check the database for the few dangerous actions, or shorten the token. 6. **Ownership** (technique): the check in `OrdersService` compares `order.userId` with `req.user.id`, not a middleware. **Code**. 7. **403 or 404** (idea): hide other people's orders. 8. **A rules table** (case): role × route → status (forward link `ex-testing-routes`); policies as a `can(user, action, order)` function; link `nest-authorization-roles`. 9. **Recap** (recap).

### Group "Web Features"

**E18. `ex-settings-proxies`: "App Settings, Locals & Proxies" (order 18, intermediate, 13 min)**
Summary: "Tune Express with app.set: trust proxy behind a load balancer, x-powered-by, JSON formatting, ETags and routing flags, plus app.locals and res.locals."
1. **Every client has the same IP** (problem): `req.ip` is the load balancer, so the login rate limit blocks everyone at once. 2. **app.set and app.get** (idea): the settings table. 3. **trust proxy** (technique): `1` vs `true`, what it changes (`req.ip`, `req.protocol`, `secure` cookies such as `rt`). **Code**. 4. **Spoofed headers** (case): why `true` lets clients fake `X-Forwarded-For`. **Code** (`http`). 5. **x-powered-by and json spaces** (technique). 6. **ETag setting** (technique): weak vs strong, off (forward link `ex-http-caching`). 7. **app.locals and res.locals** (technique): app-wide values vs per-request ones. 8. **Routing flags** (technique): `case sensitive routing`, `strict routing`, `query parser`. 9. **Recap** (recap).

**E19. `ex-static-views`: "Static Files & Views" (order 19, beginner, 12 min)**
Summary: "Serve the web shop's built files from Express: express.static with cache headers, dotfiles, an SPA fallback with Express 5's wildcard, and server-rendered views in brief."
Overlap: `system-design/cdn` (link).
1. **Where does index.html come from?** (problem). 2. **express.static** (technique): mount at `/assets`. **Code**. 3. **Cache headers** (technique): `maxAge: '1y', immutable` for hashed files, `no-cache` for `index.html`. 4. **Dotfiles and fallthrough** (technique): ignored by default; a miss calls `next()`. 5. **SPA fallback** (technique): `app.get('/{*splat}', …)` after the API. **Code**. 6. **API 404s stay JSON** (case): mount order so `/orders/x` never returns HTML. 7. **Views** (technique): `view engine`, `res.render('receipt', { order })`. 8. **Or a CDN** (idea): when Express should not serve files at all. 9. **Recap** (recap).

**E20. `ex-uploads-streaming`: "Uploads, Downloads & Streaming" (order 20, intermediate, 15 min)**
Summary: "Handle files and big responses: multer uploads with size and type limits, sendFile and download, and a CSV export streamed with backpressure instead of buffered."
1. **A 40 MB photo** (problem). 2. **multipart is not JSON** (idea). 3. **multer** (technique): `upload.single('image')`, `req.file`. **Code**. 4. **Limits and types** (technique): `LIMIT_FILE_SIZE` → 413, mimetype allow list. 5. **Downloads** (technique): `res.sendFile` with `root`, `res.download`, path traversal. 6. **Streaming a CSV** (technique): `res.attachment`, `res.write`, `drain`. **Code**. 7. **The client leaves** (case): stop on `close`. 8. **Where files live** (idea): disk vs object storage (link `system-design/files`). 9. **Recap** (recap).

**E21. `ex-http-caching`: "HTTP Caching & Redis" (order 21, intermediate, 14 min)**
Summary: "Make GET /products cheap: Cache-Control headers, ETags and 304s that Express sends for you, private responses that must never be cached, and a Redis cache shared by every instance."
Overlap: `headers-cookies` "Telling the browser how long to keep it", `app-caching` (link).
1. **GET /products on every page view** (problem). 2. **Cache-Control** (technique): `public, max-age=60`. **Code**. 3. **ETags and 304** (technique): what `res.send` does with `If-None-Match`. **Code** (`http`). 4. **Private data** (idea): anything read with a Bearer token (`/orders/*`, `/auth/me`) gets `private, no-store`. 5. **One cache for many instances** (idea): a `Map` per process vs Redis. 6. **Cache-aside with ioredis** (technique). **Code**. 7. **Invalidate after commit** (technique): `del` after `PATCH` succeeds. 8. **Layers together** (case): browser, Redis, Postgres for one request. 9. **Recap** (recap).

### Group "Testing"

**E22. `ex-testing-routes`: "Testing Routes with supertest" (order 22, intermediate, 15 min)**
Summary: "Test the shop API through HTTP without a running server: supertest against createApp, fakes for slow dependencies, Bearer tokens for signed-in users, and the error cases from the rules table."
Overlap: `api-testing`, `unit-integration-tests` (link; do not redo Testcontainers).
1. **Green units, broken route** (problem): the error handler was never mounted in tests. 2. **supertest + createApp** (technique). **Code**. 3. **Assertions** (technique): status, `Content-Type`, body shape. 4. **Fakes through deps** (technique): `createApp({ ...deps, payments: fake })`. 5. **Signed in** (technique): a `tokenFor(user)` helper with the test `JWT_SECRET`, or one real login in `beforeAll`; `.set('Authorization', …)`. **Code**. 6. **The rules table** (case): no token 401, expired token 401, Ana on the admin route 403, someone else's order 404, Tote 409, `qty: 11` 422 in `it.each`. 7. **Refresh flow** (technique): `request.agent(app)` keeps `rt`; rotation returns a new token, the old one now gets 401. 8. **Real Postgres, fast and isolated** (idea): when to use it (link), one app per file, truncate between tests. 9. **Recap** (recap).

**E23. `ex-testing-units`: "Testing Middleware & Services" (order 23, intermediate, 13 min)**
Summary: "Test the pieces alone: a middleware called with plain objects and a spy for next, the error handler's mapping, and services that never saw Express."
Overlap: `test-doubles`, `unit-integration-tests` "Stubs, fakes and mocks" (link).
1. **A test per route is slow** (problem). 2. **Middleware is a function** (idea). 3. **Testing requireRole** (technique): fake `req` with a `user`, fake `res`, `vi.fn()` next. **Code**. 4. **Testing errorHandler** (technique): `OutOfStockError` → 409 body. **Code**. 5. **Services alone** (technique): `OrdersService` with a fake repo. 6. **Validation schemas** (technique): table tests on `safeParse`. 7. **What not to unit test** (case): thin handlers, SQL. 8. **Recap** (recap).

### Group "Integrations"

**E24. `ex-openapi`: "OpenAPI Docs" (order 24, intermediate, 13 min)**
Summary: "Describe the shop API in an OpenAPI file, serve it with Swagger UI, keep it in step with the zod schemas, and use it as a contract for the web shop."
1. **Docs that drift** (problem). 2. **OpenAPI** (idea): a machine-readable description. 3. **openapi.yaml** (technique): `POST /orders` with request and responses. **Code** (`yaml`). 4. **Serving it** (technique): `swagger-ui-express`, `/openapi.json`. **Code**. 5. **Problem responses and auth** (technique): a shared `Problem` schema; `bearerAuth` security scheme, so "Authorize" in Swagger UI sends the token. 6. **Spec first or code first** (idea): zod-to-openapi named; trade-offs. 7. **Checking the spec** (technique): a test that every route exists in the spec; `express-openapi-validator` named. 8. **The contract** (case): a generated client for the web shop (link `contract-testing`); link `nest-openapi`. 9. **Recap** (recap).

**E25. `ex-realtime`: "WebSockets & Server-Sent Events" (order 25, intermediate, 15 min)**
Summary: "Push order status to shoppers: server-sent events with plain res.write, a Socket.IO server sharing Express's HTTP server, rooms per order, token auth on connect, and many instances."
Overlap: `system-design/realtime` (link).
1. **Polling for shipped** (problem). 2. **SSE** (technique): `GET /orders/:id/events` behind `requireAuth`. **Code**. 3. **SSE limits** (idea): one way, text only; `EventSource` cannot send the Bearer header, so the web shop reads the stream with `fetch`; never a token in the URL. 4. **Socket.IO beside Express** (technique): `http.createServer(app)`, `new Server(server)`. **Code**. 5. **Rooms** (technique): `watchOrder` → `order:42`, after an ownership check. 6. **Auth on connect** (technique): `io.use` verifies `socket.handshake.auth.token` with `verifyAccessToken`; the socket outlives the token, so disconnect at `exp`. 7. **Pushing from a route** (technique): `PATCH /orders/42/status` emits `orderStatus`. 8. **Many instances** (case): Redis adapter named; link `nest-websockets`. 9. **Recap** (recap).

**E26. `ex-jobs-queues`: "Events, Jobs & Queues" (order 26, intermediate, 15 min)**
Summary: "Move slow work out of the request: in-process events, a BullMQ queue and a separate worker process, retries with backoff, and a nightly job that runs once."
Overlap: `background-jobs`, `dp-outbox`, `system-design/queues` (link).
1. **Checkout waits for the email** (problem): 800 ms of SMTP. 2. **EventEmitter** (technique): `order.paid`. **Code**. 3. **What events do not promise** (idea). 4. **A queue** (technique): `emailQueue.add` with attempts and backoff. **Code**. 5. **A worker process** (technique): `src/worker.ts`, `new Worker`. **Code**. 6. **Retries and failures** (technique): `failed` handler, idempotent jobs (link `idempotency`). 7. **Nightly report** (technique): `upsertJobScheduler` runs once across instances. 8. **Choosing** (case): event, queue or outbox; link `nest-events-queues`. 9. **Recap** (recap).

### Group "Production"

**E27. `ex-logging`: "Logging & Request IDs" (order 27, intermediate, 13 min)**
Summary: "Log every request as one JSON line with pino-http: a request id that follows the request, req.log in handlers, levels by status, redacted tokens and quiet health checks."
Overlap: `logging` (link; do not re-teach levels or JSON logs).
1. **Which line was Ana's?** (problem). 2. **pino-http** (technique). **Code**. 3. **Request ids** (technique): reuse `x-request-id` or make one; echo it. **Code**. 4. **req.log** (technique): child logger with the id and, after `requireAuth`, the user id (never the token). 5. **Levels by status** (technique): `customLogLevel`. 6. **Redact and ignore** (technique): `authorization` and `cookie` headers (a logged token is a stolen login for 15 minutes), `/healthz`. 7. **Errors once** (case): the error handler logs, pino-http does not log twice. 8. **Recap** (recap).

**E28. `ex-security`: "Security Hardening" (order 28, intermediate, 15 min)**
Summary: "Harden the shop API: helmet headers, CORS for the web shop, rate limits on login and refresh, where tokens are safe from XSS and CSRF, body limits, and errors that leak nothing."
Overlap: `headers-cookies` "Headers that guard the browser", `system-design/rate-limiting` (link).
1. **Login under attack** (problem). 2. **helmet** (technique): the headers it sets; CSP as the XSS backstop. **Code**. 3. **CORS** (technique): `cors({ origin, credentials })`; why credentials only matter for `/auth/refresh`. **Code**. 4. **The preflight** (case): `OPTIONS` exchange for a request with `Authorization`. **Code** (`http`). 5. **Rate limiting** (technique): `express-rate-limit` on `/auth/login` and `/auth/refresh` → 429; needs `trust proxy`. 6. **XSS and CSRF with tokens** (technique): Bearer routes are not CSRF-able; the `rt` cookie route uses `SameSite=Strict`, `path: '/auth'` and an `Origin` check; XSS can steal a token from `localStorage`, so memory plus CSP. 7. **Input limits** (technique): body `limit`, `.strict()`, `$1`, upload limits. 8. **Nothing leaks** (idea): no stack, no `x-powered-by`, generic 500, no token in logs or URLs; link `nest-security-essentials`. 9. **Recap** (recap).

**E29. `ex-production`: "Production-Ready Express" (order 29, intermediate, 15 min)**
Summary: "Ship the shop API: NODE_ENV=production, health and readiness checks, graceful shutdown on SIGTERM, keep-alive timeouts behind a load balancer, and a Docker build."
Overlap: `system-design/load-balancing`, `stateless`, `observability` (link).
1. **It works on my laptop** (problem). 2. **NODE_ENV** (technique): what Express changes. 3. **Health and readiness** (technique): `/healthz`, `/readyz` with `SELECT 1`. **Code**. 4. **Graceful shutdown** (technique): SIGTERM → `server.close` → `pool.end`. **Code**. 5. **Keep-alive timeouts** (case): 502s from the balancer and the fix. 6. **Many processes** (idea): replicas need only the same `JWT_SECRET`, no shared session store; cluster/PM2 named. 7. **A Docker build** (technique). **Code** (`text`). 8. **One request, every piece** (case): `POST /orders` through the whole module. 9. **Recap** (recap).

**E30. `ex-to-nestjs`: "From Express to NestJS" (order 30, intermediate, 13 min)**
Summary: "Map what you built by hand to Nest: routers to controllers, factories to providers, middleware to guards, pipes, interceptors and filters, and when each framework fits."
Scope: the module closer and bridge; each step pairs one Express piece with its Nest lesson; no Nest code beyond one short block.
1. **What you wired by hand** (problem): `createApp`, factories, middleware order. 2. **Routers → controllers** (idea): link `nest-controllers-routing`. 3. **createApp → the injector** (idea): link `nest-providers-di`. 4. **One middleware, four Nest pieces** (idea): `requireAuth` → guard, validate → pipe, timing → interceptor, errorHandler → filter (link `nest-request-lifecycle`). 5. **Side by side** (case): `requireRole('admin')` vs `@Roles(['admin'])`. **Code** (2 blocks; the Nest one copies the API from `nest-authorization-roles`). 6. **Same token, different defaults** (idea): the same 15-minute JWT and claims, signed with `@nestjs/jwt` (which wraps `jsonwebtoken`) instead of `jose`; 422 Problem Details vs Nest's 400 body. 7. **Express under Nest** (idea): Nest 11 runs on Express 5; `app.use` still works. 8. **Choosing** (case): small service vs large team. 9. **Recap of the module** (recap).

## Tasks

Agents never run `npm run build`. Each task builds to `node_modules/.cache/ex-<task>`.

### Task 1: Wire the module and the logo (`implementer`, test-first; do first)

**Files:** `content/frameworks/_track.yaml`, `src/ui/Icon.tsx`, `src/ui/Icon.test.tsx`, `src/app/accent.ts`,
`src/app/accent.test.ts`, `src/styles/tokens.css`, `src/styles/tokens.test.ts`, `README.md`, `docs/authoring.md`,
`CLAUDE.md` (approved by the user). More than 4 files, but each change is one to three lines and they pass or fail
together (as in the NestJS and brand-logo changes).

- [ ] **Failing tests first:**
  - `Icon.test.tsx:31`: add `'express'` to the brand `it.each` list.
  - `accent.test.ts:29`: expect `{ react: 'react', vue: 'vue', angular: 'angular', express: 'express', nestjs: 'nestjs' }`.
  - `tokens.test.ts:177`: add `'express'` to `brands` (3:1 on paper, sheet, card, card-2 in both themes).
- [ ] **Then make them pass:**
  - `Icon.tsx:9`: import `siExpress`; add `express: siExpress` to `brands` (between `angular` and `nestjs`).
  - `accent.ts`: `express: 'express'` in `MODULE_ICONS`.
  - `tokens.css`: `--brand-express: #000000;` after `--brand-angular` (light, about line 76) and
    `--brand-express: #e8e2d8;` in the dark block (about line 181).
  - `_track.yaml`: the new description and the `express` module before `nestjs`, as in "Module wiring".
- [ ] **Docs (approved):** `README.md:13` → "React, Vue and Angular, building the same shop three times, then
  Express building the Backend shop API from the framework up and NestJS rebuilding it". `docs/authoring.md:524` →
  "the Express + `pg` API (the Express module builds it, the NestJS module rebuilds it)"; the table row at line 541 →
  `ts` (Express and NestJS, plus `bash`, `json`, `http`, `sql`, `yaml`, `text`). `CLAUDE.md:37` → "(Backend; the
  Frameworks Express module builds it and the NestJS module rebuilds it)". `CLAUDE.md:4` lists tracks, not modules,
  so it stays.
- [ ] **Test:** `npx vitest run src/styles src/ui src/app src/content-index`; `npx tsc -b --noEmit`; `npm run lint`;
  `npx vite build --outDir node_modules/.cache/ex-1 --emptyOutDir` (an empty `express` module shows "coming soon").

### Tasks 2-9: Lessons (`lesson-writer`; depend on Task 1 for the module entry; independent of each other)

Each writer reads `CLAUDE.md`, `docs/authoring.md`, this plan's shared reference (shop facts, Express facts, Flow and
MDX rules, overlap headings), the template `content/frameworks/nestjs/nest-guards.mdx`, and the `##` headings of each
lesson it links as overlap. It writes each lesson to its outline: same slug, title, order, group, level and summary;
the listed steps; a learn list of 4-6 items; a `<Flow>` in every step; code where the outline says **Code**. Every
API name comes from the facts table. Writers install nothing and touch only their own files in
`content/frameworks/express/`. Every lesson that touches auth uses JWT as described; sessions appear only in
`ex-jwt-auth` step 2.

| Task | Files (`content/frameworks/express/…`) | Extra template | Advanced |
|---|---|---|---|
| 2 | `ex-why-express`, `ex-project-setup`, `ex-request-response`, `ex-routing` | `nest-why-nestjs.mdx` | 0 |
| 3 | `ex-routers`, `ex-middleware`, `ex-body-parsing`, `ex-internals` | `backend/design-patterns/dp-chain-middleware.mdx` | 1 |
| 4 | `ex-async-errors`, `ex-error-handling`, `ex-validation`, `ex-configuration` | `nest-exception-filters.mdx` | 0 |
| 5 | `ex-postgres`, `ex-transactions`, `ex-app-structure`, `ex-jwt-auth` | `nest-authentication-jwt.mdx` | 1 |
| 6 | `ex-authorization`, `ex-settings-proxies`, `ex-static-views`, `ex-uploads-streaming` | `nest-authorization-roles.mdx` | 0 |
| 7 | `ex-http-caching`, `ex-testing-routes`, `ex-testing-units`, `ex-openapi` | `testing/automation-testing/api-testing.mdx` | 0 |
| 8 | `ex-realtime`, `ex-jobs-queues`, `ex-logging` | `nest-websockets.mdx` | 0 |
| 9 | `ex-security`, `ex-production`, `ex-to-nestjs` | `nest-production-ready.mdx` | 0 |

**Test per task:**
- `npx vitest run src/content-index` (Flow on every step, code limits, StepMeta, learn step numbers, groups);
- `node scripts/check-flows.mjs <the task's files>` reports nothing;
- `npx vite build --outDir node_modules/.cache/ex-<task> --emptyOutDir`;
- in each file the number of `<Flow` equals the number of `^## ` lines, and there is no `<Scene`;
- every `](#/…)` link points at an existing slug (`ls content/*/*/<slug>.mdx`) or at an `ex-` slug in this plan.

**Waves (5 agents at most):** Task 1 first. Wave A: Tasks 2-6. Wave B: Tasks 7-9. Before Wave B, the orchestrator
reads `ex-middleware` (Task 3), `ex-error-handling` (Task 4) and `ex-jwt-auth` (Task 5) for Flow conventions, braces
in prose, code accuracy and the token facts, and passes any fixes into the Wave B prompts (Tasks 7-9 reuse
`requireAuth`, `tokenFor` and the refresh cookie). Then Verification and the `reviewer`.

## Verification (after all tasks, one `tester` agent)

```bash
npm test
npx tsc -b --noEmit
npm run lint
npm run check:flows
npx vite build --outDir node_modules/.cache/ex-final --emptyOutDir   # never npm run build for agents
```

Plus: `ls content/frameworks/express/*.mdx | wc -l` gives 30; `grep -L "status: ready"
content/frameworks/express/*.mdx` prints nothing; `grep -l "level: advanced" content/frameworks/express/*.mdx | wc -l`
gives 2; `grep -h "^order:" content/frameworks/express/*.mdx | sort -u | wc -l` gives 30;
`grep -l "sid\b\|express-session\|loadUser" content/frameworks/express/*.mdx` lists at most `ex-jwt-auth.mdx`.

Manual check in `npm run dev` (orchestrator): the Frameworks sidebar lists Express between Angular and NestJS with
the Express logo (black in light, light grey in dark) and its 9 groups in order, collapsible. Open `ex-why-express`,
`ex-internals`, `ex-error-handling`, `ex-transactions`, `ex-jwt-auth` and `ex-realtime`: every Flow plays, loops and
steps; `ts`/`bash`/`json`/`http`/`yaml` blocks highlight; paths like `/{*splat}` and generics in prose render as
code. Light and dark themes, 1280px and 390px wide. The track page description mentions Express.

## Risks

- **API accuracy without a running app.** Writers cannot execute the code. Most likely to drift: Express 5 path
  syntax (`/*splat` vs `*`, splat as an array, braces for optional segments), `req.query` being read-only,
  `req.body` undefined, the removed APIs, BullMQ `upsertJobScheduler`, `express-rate-limit` option names (`limit`,
  `standardHeaders`), multer 2 error codes, Socket.IO `io.use` and `handshake.auth`. The reviewer greps
  `app\.(get|use|all)\('` paths for `*` without a name, `\?` in paths, `res\.send\([0-9]`, `res\.redirect\('back'`,
  `req\.param\(` and checks every third-party call against the facts table.
- **JWT mistakes that teach a vulnerability.** `jwtVerify` without `algorithms`, `jwt.decode` used as if it
  verified, a numeric `sub`, secrets inline in code, tokens in `localStorage` or in a URL, a refresh token that is a
  long-lived JWT, `jsonwebtoken` calls mixed into `jose` code. The reviewer greps `jwtVerify\(` (each has
  `algorithms`), `decodeJwt`, `localStorage`, `?token=`, `jsonwebtoken`, and compares the 15-minute / claim names with
  `nest-authentication-jwt`.
- **Express 4 habits.** Writers trained on Express 4 code may add `asyncHandler` wrappers or `app.options('*', …)`.
  Only `ex-async-errors` step 6 shows the wrapper, labelled as Express 4.
- **Duplication with Backend and TypeScript.** Middleware, validation, JWT structure, logging and testing are taught
  there. The reviewer compares `ex-middleware`, `ex-validation`, `ex-jwt-auth`, `ex-logging` and `ex-testing-routes`
  with the overlap headings; a step that re-teaches a concept is cut to a link.
- **Shop drift and the fixed values.** `'pending'` (not `'new'`), Tote at 2000 with stock 0, order 42 = 2800, 422
  validation problems, `/auth/login`, the `role` column, `AuthUser`. The reviewer greps `'new'`, `Pen`, `/login'`
  without `/auth`, `error: 'bad credentials'`, `status: 400` on validation, `SessionUser`, and `$`-prices.
- **MDX traps.** Express paths with braces (`/{*splat}`, `/products{/:id}`) break MDX outside backticks, including in
  `##` headings and prose (inside Flow JS strings they are fine). The content tests and the build catch most.
- **Contradictions with the NestJS module.** Both use 15-minute JWTs now; the remaining differences (422 Problem
  Details vs Nest's 400 body, `pg` vs TypeORM, refresh tokens implemented here but only mentioned there) are named in
  `ex-to-nestjs` step 6; other lessons should not claim "the shop always returns 422".
- **Brand colour equals Rust's.** Acceptable (different places in the UI); the manual check confirms the logo reads
  in both themes.
- **Follow-up, not in scope:** NestJS lessons could link back (`nest-why-nestjs` step "The same route, twice" →
  `ex-routing`; `nest-middleware` → `ex-middleware`; `nest-exception-filters` → `ex-error-handling`;
  `nest-authentication-jwt` step 8 → `ex-jwt-auth` for refresh tokens). It is about four one-sentence edits in Nest
  files; do it in a separate `content(frameworks)` commit if the user wants it.
