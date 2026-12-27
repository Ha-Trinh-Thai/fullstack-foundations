# AI track, part 4: the `fastapi` module (16 lessons)

**Goal.** Teach FastAPI from the first route to a deployed service that streams model answers. The lessons build one service,
`shop-ai`: products, orders, and `/ask` over the help pages. Shared design: `2026-12-27-ai-track.md`.

**Out of scope.** WebSockets, templates, uploads, GraphQL, mounted apps, SQLModel, FastAPI Cloud, retrieval quality, prompting.

## 1. Checked facts

`D/` = `node_modules/.cache/ai-docs/fastapi/docs/en/docs/`, `S/` = `node_modules/.cache/ai-venv/lib/python3.12/site-packages/`.
Read in docs and source, **not run** (the planner had no shell). Output marked **[run]** must come from the writer's own run. If docs
and source disagree, the source wins.

**App and CLI**
- `fastapi[standard]` brings the CLI, uvicorn, `httpx2`, `python-multipart`, `pydantic-settings` (`S/fastapi-0.168.5.dist-info/METADATA`).
- `/docs`, `/redoc`, `/openapi.json` (OpenAPI 3.1.0) (`D/tutorial/first-steps.md`).
- `fastapi dev`: reload, `127.0.0.1`, sets `FASTAPI_ENV=development` if unset. `fastapi run`: no reload, `0.0.0.0`. Port 8000 or `PORT`.
  `[tool.fastapi] entrypoint = "shop_ai.main:app"` in `pyproject.toml` (`D/fastapi-cli.md`, `S/fastapi_cli/cli.py`).
- Style: `Annotated[int, Query(ge=1)] = 20`. `Query(custom=...)` was removed in 0.155: `json_schema_extra` (`D/release-notes.md`).

**Requests**
- First matching route wins (`D/tutorial/path-params.md`). Query model: `Annotated[Filters, Query()]`; `extra='forbid'` rejects every
  other query parameter, even one declared elsewhere (`D/tutorial/query-param-models.md`).
- JSON is parsed only with a JSON `Content-Type` (0.132, `D/advanced/strict-content-type.md`). `max_body_size` on app, router or
  route, default unlimited, else 413 (0.164, `D/advanced/request-body-limits.md`).
- Unparseable JSON gives its 422 **before** dependencies run; other field errors come **after**. So a missing token (401) beats a bad
  field, not broken JSON (`S/fastapi/routing.py` `get_request_handler`, `S/fastapi/dependencies/utils.py`).

**Responses and errors**
- The return type, or `response_model=` (wins), validates, documents, **filters** and serialises; a misfit is a 500
  (`D/tutorial/response-model.md`).
- `HTTPException` → `{"detail": ...}`. Validation → 422 `{"detail": [{type, loc, msg, input, ctx?}]}`, no `url`
  (`S/fastapi/exception_handlers.py`, `S/fastapi/_compat/v2.py`). Register handlers for Starlette's `HTTPException` (`D/tutorial/handling-errors.md`).
- `HTTP_422_UNPROCESSABLE_CONTENT`, `HTTP_413_CONTENT_TOO_LARGE`; the `_ENTITY` and `_ENTITY_TOO_LARGE` names are deprecated (`S/starlette/status.py`).

**async, dependencies, lifespan**
- `def` routes and dependencies run in a threadpool; helpers you call do not (`D/async.md`). 40 threads (`S/anyio/_backends/_asyncio.py`).
  `from fastapi.concurrency import run_in_threadpool`.
- A dependency runs once per request unless `use_cache=False` (`D/tutorial/dependencies/sub-dependencies.md`).
- `Depends(f, scope=...)`, exit code after `yield` (`D/tutorial/dependencies/dependencies-with-yield.md`; `request_response` in `routing.py`):
  - `'request'` (default): after the response is sent, and after background tasks;
  - `'function'`: after the route returns, **before** the response is sent;
  - `'lifespan'` (0.166): at shutdown; created once at startup.
- A `'request'` `yield` dependency cannot use a `'function'` one. A `'lifespan'` one uses only `'lifespan'` ones, no request parameters.
  An `except` that does not re-raise hides the error from the logs.
- `Depends(f, max_concurrency=5)` (0.163): others wait without holding a thread; per process; shared only through the same `Depends`
  object (`D/advanced/advanced-dependencies.md`).
- **Lifespan dependencies are the recommended way** to open pools and clients. `FastAPI(lifespan=...)` works; `@app.on_event` is
  deprecated (`D/advanced/lifespan.md`). `BaseSettings`, `SettingsConfigDict` from `pydantic_settings`, `@lru_cache` (`D/advanced/settings.md`).

**Routers, middleware, background**
- `APIRouter(prefix=, tags=, dependencies=)`; router dependencies run first. Do not read `router.routes`: since 0.137 it is a tree
  (`D/tutorial/bigger-applications.md`).
- The last middleware added is outermost (`D/tutorial/middleware.md`). CORS default: no origins, `GET`; no `'*'` with credentials
  (`D/tutorial/cors.md`). `BackgroundTasks`: after the response, same process (`D/tutorial/background-tasks.md`).

**Security** (`D/tutorial/security/oauth2-jwt.md`)
- **PyJWT** (`import jwt`, `jwt.exceptions.InvalidTokenError`) and **pwdlib** Argon2 (`PasswordHash.recommended()`,
  `verify(password, hash)`), not python-jose or passlib. Verify a dummy hash for unknown users. `sub` must be a string (`S/jwt/api_jwt.py`).
- `OAuth2PasswordBearer`: no header → 401 `{"detail":"Not authenticated"}`, `WWW-Authenticate: Bearer` (`S/fastapi/security/oauth2.py`).

**Streaming** (`D/tutorial/server-sent-events.md`, `S/fastapi/sse.py`, `routing.py`)
- `from fastapi.sse import EventSourceResponse, ServerSentEvent` (0.135): `response_class=EventSourceResponse` plus `yield`, any method.
  `data` is JSON-encoded, `raw_data` is not. Built in: `: ping` after 15 idle seconds, `Cache-Control: no-cache`, `X-Accel-Buffering: no`.
- `yield` without a response class sends `application/jsonl` (0.134).
- The 200 goes out before the first chunk. On disconnect the generator is cancelled (`S/starlette/responses.py`). A `'function'`
  connection closes about when the stream **starts**.

**Testing**
- `fastapi.testclient.TestClient` wants **`httpx2`**; `httpx` warns (`S/starlette/testclient.py`; the docs still say httpx). Without `with`, a
  lifespan dependency raises `DependencyScopeError`. Override lifespan dependencies **before** the `with` (`D/advanced/testing-lifespan.md`).
- Async: `@pytest.mark.anyio`, `AsyncClient(transport=ASGITransport(app=app), base_url='http://test')`; runs no lifespan (`D/advanced/async-tests.md`).

**Deployment**
- `--workers N`: N processes, each with its own pool and limits; one per container on a cluster; exec-form `CMD`; the
  `uvicorn-gunicorn-fastapi` image is deprecated (`D/deployment/docker.md`, `server-workers.md`).
- `FORWARDED_ALLOW_IPS` defaults to `127.0.0.1,::1`. Only `uvicorn` has `--timeout-graceful-shutdown` (default: no limit)
  (`S/uvicorn/config.py`, `main.py`). `FastAPI(root_path=)` is deprecated: `--root-path`.
- OpenTelemetry is built in; export needs `FASTAPI_OTEL_AUTO_CONFIGURE=true` and an OTLP endpoint (`D/advanced/opentelemetry.md`).

## 2. Shared code

**psycopg 3, not SQLAlchemy:** the other AI modules write SQL against `help_chunks` by hand, and its async pool fits `async def`.

`shop_ai/`: `main.py` (app, middleware, handlers), `config.py`, `models.py`, `errors.py` (`OrderNotFound`, `OutOfStock`), `db.py`,
`security.py` (passwords, tokens, `current_customer`), `llm.py` (`open_client`, `stream_answer`), `routers/{products,orders,auth,ask}.py`; from the
RAG module, unchanged: `retrieve.py`, `embed.py`, `answer.py`. Tests: `tests/{conftest,test_orders,test_ask}.py`.

Lessons 1-10 use dicts (`PRODUCTS`, `ORDERS`), in one file until lesson 9; from 11, Postgres. The JSON never changes. Keys are
`snake_case` (`shop-api` uses camelCase: say so once, in lesson 4).

```python
# models.py
class Product(BaseModel):
    id: int
    name: str
    price_cents: int
    stock: int

class OrderLine(BaseModel):
    product_id: int
    qty: int = Field(ge=1, le=10)

class OrderCreate(BaseModel):
    model_config = ConfigDict(extra='forbid')
    lines: list[OrderLine] = Field(min_length=1)

class OrderOut(BaseModel):
    id: int
    status: Literal['pending', 'paid', 'shipped', 'delivered']
    total_cents: int
    shipped_at: date | None = None
    delivered_at: date | None = None
    lines: list[OrderLine]

class AskIn(BaseModel):
    question: str = Field(min_length=3, max_length=500)

class AskOut(BaseModel):
    answer: str
    sources: list[str]

# config.py (with MODEL = 'claude-opus-5-6', EMBED_MODEL = 'voyage-4')
class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file='.env')
    database_url: str
    jwt_secret: SecretStr
    pool_size: int = 5

@lru_cache
def get_settings() -> Settings:
    return Settings()

# db.py
AppSettings = Annotated[Settings, Depends(get_settings, scope='lifespan')]

async def open_pool(settings: AppSettings) -> AsyncIterator[AsyncConnectionPool]:
    pool = AsyncConnectionPool(
        settings.database_url, min_size=1, max_size=settings.pool_size,
        open=False, kwargs={'row_factory': dict_row},
    )
    async with pool:
        await pool.wait()
        yield pool

PoolDep = Annotated[AsyncConnectionPool, Depends(open_pool, scope='lifespan')]

async def get_conn(pool: PoolDep) -> AsyncIterator[AsyncConnection]:
    async with pool.connection() as conn:  # commits, or rolls back on error
        yield conn

ConnDep = Annotated[AsyncConnection, Depends(get_conn, scope='function')]

# llm.py
async def open_client() -> AsyncIterator[AsyncAnthropic]:
    async with AsyncAnthropic(timeout=30.0, max_retries=2) as client:
        yield client

ClientDep = Annotated[AsyncAnthropic, Depends(open_client, scope='lifespan')]
```

`scope='function'` matters: with the default, the commit would run after the client had its 201.

```sql
CREATE TABLE customers (id bigint PRIMARY KEY, email text UNIQUE NOT NULL,
  password_hash text NOT NULL, role text NOT NULL DEFAULT 'customer');
CREATE TABLE products (id bigint PRIMARY KEY, name text NOT NULL,
  price_cents int NOT NULL, stock int NOT NULL CHECK (stock >= 0));
CREATE TABLE orders (id bigint GENERATED BY DEFAULT AS IDENTITY (START 58) PRIMARY KEY,
  customer_id bigint NOT NULL REFERENCES customers, status text NOT NULL DEFAULT 'pending',
  total_cents int NOT NULL, shipped_at date, delivered_at date, staff_note text);
CREATE TABLE order_lines (order_id bigint REFERENCES orders,
  product_id bigint REFERENCES products, qty int NOT NULL,
  PRIMARY KEY (order_id, product_id));
```

Rows: Ana (1, `ana@shop.test`), Sam (2, `sam@shop.test`, role `staff`), customer 7. Lines: 42 = 2 Mugs + 1 Cap, 57 = 1 Tote, 31 = 1 Cap,
43 = 1 Mug (800, `paid`, customer 7). Order 42 has `staff_note` `'Called twice'`; it and `customer_id` never leave the service. New orders start at 58.

| Route | Success | Errors |
|---|---|---|
| `GET /products?max_price_cents=&limit=20` | 200 list | 422 |
| `GET /products/{product_id}` | `{"id":1,"name":"Mug","price_cents":800,"stock":12}` | 404, 422 |
| `GET /orders/{order_id}` | `OrderOut` | 401, 404 (43 too) |
| `POST /orders` | 201, `Location: /orders/58` | 401, 409, 422 |
| `POST /auth/token` (form) | `{"access_token":"…","token_type":"bearer"}` | 401 |
| `POST /ask` | `AskOut` | 401, 422, 503 |
| `POST /ask/stream` | SSE | 401, 422, 503, then `error` events |
| `GET /healthz`, `/readyz` | `{"status":"ok"}` | 503 (`readyz`) |

SSE contract: `sources` `{"sources":["P2"]}`, many `token` `{"text":"…"}`, then `done` `{"stop_reason":"end_turn"}` or `error`
`{"message":"The answer stopped. Try again."}`.

`retrieve(question, k=4)` is synchronous: `await run_in_threadpool(retrieve, question)`. Rely only on chunks having `section` and `content`.
Samples stub it and the client. Example replies: tote, order 57 → "Unused items can be returned within 30 days of delivery. You
pay the return postage." `["P2"]`; Norway → "The help pages do not say. I can pass this to a person." `[]`.

## 3. Lesson outlines

Step format: `title: what it teaches. F: what the Flow shows. +` (code) or `–` (no code). **Every lesson has one more, last step: Recap,
no code, F: the lesson's main path once more.** `ex.` = the worked example. Links are `track/slug`; each lesson also links the next.

### 1 `fa-first-app` · First App: Routes & Automatic Docs · Getting Started · beginner
Turn a typed function into an HTTP endpoint with docs. ex. `GET /products/1`.
1. A function to share: Python functions, but the web shop speaks HTTP. F: browser → gap → function. –
2. App and route: `FastAPI()`, `@app.get`, path operation. F: method + path picks one of three functions. +
3. Run it: `fastapi dev`, reload. F: save → reload → `curl` gets the new answer. +
4. Who does what: uvicorn, ASGI, Starlette, Pydantic. F: the request through four layers and back. –
5. Dict to JSON: status, `content-type`, exact Mug body. F: dict → JSON bytes → browser. +
6. Docs from types: signatures → `/openapi.json` → `/docs`. F: one schema feeds the UI and a client generator. +
7. Wrong path or method: 404 `{"detail":"Not Found"}`, 405 **[run]**. F: two requests rejected at the router. +
Links: backend/request-response, python/py-decorators, python/py-venvs-packaging, frameworks/ex-why-express, frameworks/ex-openapi.

### 2 `fa-path-query` · Path & Query Parameters · Getting Started · beginner
Type hints convert, check and document URL values. ex. `/products?max_price_cents=1500&limit=2` → Mug, Cap.
1. Everything is text: `'800' < 1500` is a `TypeError`. F: URL → strings → crash. +
2. Path parameters: `product_id: int`. F: `'1'` → `1` → Mug. +
3. When it does not fit: `/products/mug` → `int_parsing`, `loc ["path","product_id"]`, `input "mug"`. F: stopped before the function. +
4. Query parameters: default = optional, none = required, `int | None`. F: three URLs, three argument sets. +
5. Limits: `Annotated[int, Query(ge=1, le=100)] = 20`; `limit=0` → 422 **[run]**. F: type, then rule, then default. +
6. Order of routes: `/products/cheapest` declared second gives a 422. F: first match wins; swapped, it works. +
7. A filter model: `Annotated[ProductFilter, Query()]`, `extra='forbid'` catches `?max_prise=`. F: query → model → function. +
Links: python/py-type-hints, backend/pagination, backend/rest-design.

### 3 `fa-request-body` · Request Bodies with Pydantic · Getting Started · beginner
Describe a JSON body as a class, receive a checked object. ex. `POST /orders`, 2 Mugs; bad twin: qty 0 and `is_admin`.
1. The body that lied: `await request.json()` takes anything. F: qty 0 reaches the order list. +
2. A model: `BaseModel`; a model parameter means body. F: JSON → `OrderCreate`. +
3. Rules on fields: `Field`, nested lists. F: each line checked against `ge=1, le=10`. +
4. The 422 body **[run]**, expected: `{"detail":[{"type":"greater_than_equal","loc":["body","lines",0,"qty"],"msg":"Input should be greater than or equal to 1","input":0,"ctx":{"ge":1}},{"type":"extra_forbidden","loc":["body","is_admin"],"msg":"Extra inputs are not permitted","input":true}]}`. F: both errors in one reply. +
5. Lax by default: `"2"` becomes 2; `strict=True`. F: same value, two modes. +
6. Your own rule: `@field_validator('lines')` refuses a repeated product. F: field rules, then yours. +
7. Shape, not stock: what needs the database is a 409. F: model gate, then service gate. –
8. What counts as JSON: missing `Content-Type` → 422; `max_body_size=65536` → 413. F: two bodies stopped early. +
Links: backend/validation-errors, frameworks/ex-validation, python/py-dataclasses-enums.

### 4 `fa-response-models` · Response Models & Status Codes · Getting Started · beginner
Declare what goes out, so private fields stay in. ex. order 42.
1. The note that leaked: the raw dict sends `staff_note`. F: note travels to the browser. +
2. Return type as filter: `-> OrderOut`, exact JSON of 42 (`"shipped_at":"2026-12-23"`). F: two fields dropped at the gate. +
3. Type or `response_model`: returning a dict upsets the type checker. F: checker and FastAPI read different places. +
4. In and out differ: the client sends lines, the server sets id and total. F: `OrderCreate` → order → `OrderOut`. +
5. 201 and Location: `status_code=`, `response.headers`. F: POST → 58 → follow the link. +
6. When you break the contract: no `total_cents` → 500 and a log line. F: the server refuses its own reply. +
7. Nulls: `response_model_exclude_none` against stable keys; the shop keeps `null`. F: two bodies, one client crash. +
Links: backend/methods-status-codes, backend/rest-design, frameworks/ex-request-response.

### 5 `fa-errors` · Errors & Exception Handlers · Getting Started · beginner
Right status, one translator, no leaks. ex. order 99; 5 Caps against stock 4.
1. None is not an answer: a missing order becomes a 500. F: `None` → `TypeError` → 500. +
2. HTTPException: `raise`, `{"detail":"Order 99 was not found"}`. F: raised two calls deep, straight out. +
3. Domain errors: `place_order` raises `OutOfStock`, knows no HTTP. F: same function called by a route and a script. +
4. One handler: `@app.exception_handler(OutOfStock)` → 409 `{"detail":"Only 4 of Cap left"}`. F: three routes → one handler. +
5. Which status: 400, 401, 404, 409, 422, 503. F: six shop cases sorted. –
6. Reshape the 422: `{"field":"lines.0.qty","message":…}`, without `input` (may hold a password). F: list → short list. +
7. Unexpected errors: generic 500 **[run]**, details in the log. F: message to client, traceback to log. +
Links: python/py-exceptions, backend/validation-errors, frameworks/ex-error-handling, backend/web-vulnerabilities.

### 6 `fa-async` · async def, def & the Threadpool · Core · intermediate
Choose per route, never block the loop. ex. `/ask` with a simulated 1 s model call, 10 callers.
1. Ten callers, ten seconds: `time.sleep` in `async def`. F: nine wait behind one. +
2. On the loop: `await asyncio.sleep(1)`, about 1 s in all **[run]**. F: ten waits overlap. +
3. In the threadpool: a `def` route leaves the loop free. F: loop → threads → loop. +
4. Forty threads: 100 slow `def` calls take three waves. F: counter 40, 40, 20. –
5. Choosing: awaitable → `async def`; blocking → `def`; neither → `async def`. F: three libraries routed. –
6. Mixing: `await run_in_threadpool(retrieve, question)`; helpers are not moved for you. F: one call hops to a thread. +
7. CPU work: a local model or Argon2 holds a core. F: thread, process, other service. –
8. Together: `asyncio.TaskGroup`, 0.3 s + 0.2 s → 0.3 s **[run]**. F: two calls side by side. +
Links: python/py-asyncio, python/py-asyncio-patterns, python/py-threads-gil, backend/concurrency-models.

### 7 `fa-dependencies` · Dependencies · Core · intermediate
Declare what a route needs; FastAPI builds, shares and cleans up. ex. `GET /orders/42`; `X-Customer-Id: 1` stands in for login until lesson 12.
1. The same five lines: lookup, owner, 404 in each route. F: three routes, one copy forgets the owner. +
2. Depends: a function with its own parameters. F: header → dependency → route argument. +
3. A named alias: `CustomerDep = Annotated[…]`. F: one alias, four routes. +
4. A tree: `get_own_order` needs `current_customer`; 43 → 404. F: tree resolved bottom-up, customer cached. +
5. Guards: `dependencies=[Depends(require_staff)]`. F: refused before the route. +
6. yield: setup, value, `finally`. F: open → use → close, also on error. +
7. When cleanup runs: `'request'` against `'function'`, print order **[run]**. F: two timelines, the reply in a different place. +
8. Swallowed errors: `except` without `raise`. F: 500 to the client, empty log. +
Links: backend/dp-dependency-injection, python/py-context-managers, backend/app-authorization.

### 8 `fa-lifespan-settings` · Settings & Lifespan · Core · intermediate
Read configuration once, open resources at startup, close at shutdown. ex. `Settings` and one `httpx2.AsyncClient`.
1. A client per request: a new TLS handshake each time. F: three requests, three handshakes. –
2. Settings: `BaseSettings`, types, `SecretStr`. F: env strings → typed object. +
3. Fail at the start: no `DATABASE_URL`, no process **[run]**. F: stopped before traffic. +
4. get_settings: `lru_cache`; `.env` only on a laptop. F: first call reads, later calls reuse. +
5. Lifespan scope: `Depends(open_client, scope='lifespan')`. F: startup → many requests → shutdown. +
6. What it may depend on: no request data; error text **[run]**. F: header → lifespan, refused. +
7. Older ways: `lifespan=` is fine, `on_event` deprecated. F: old pair → one `yield`. +
8. Per process: 4 workers, 4 clients, no shared memory. F: a counter that differs by worker. –
Links: devops/ops-config-environments, devops/ops-secrets, frameworks/ex-configuration, python/py-context-managers.

### 9 `fa-routers-structure` · Routers & Project Structure · Core · intermediate
Split one file without changing a URL. ex. the routes so far, moved into section 2's tree.
1. One file, 400 lines: two people, one conflict. F: four concerns in one box. –
2. APIRouter: prefix, tags. F: `/orders` + `/{order_id}` → full path. +
3. include_router: `main.py` only assembles. F: URL → router → route. +
4. The tree: each file's job, `entrypoint`. F: who imports whom, one direction. +
5. Rules for a router: `dependencies=`, run order. F: router guard → route guard → route. +
6. Thin routes: HTTP in the route, work in a function. F: test calls the function directly. +
7. Circular imports: `main` ↔ `routers.orders` **[run]**. F: the loop, then `db.py` breaks it. +
8. Versions: `prefix='/v1'`. F: one router under two prefixes. +
Links: python/py-modules-imports, backend/dp-layered, backend/api-versioning, frameworks/ex-routers.

### 10 `fa-middleware-background` · Middleware & Background Tasks · Core · intermediate
Run code around every request, and after the reply. ex. request id `req_8f2a`; a log row per question.
1. Every route needs it: middleware (all requests, raw) or dependency (some, typed)? F: both placed on the path. –
2. Around the route: `@app.middleware('http')`, `call_next`, `X-Request-Id`. F: in, route, out with header. +
3. The onion: last added is outermost, print order **[run]**. F: B → A → route → A → B. +
4. CORS: the shop's origin; a browser rule, not protection. F: preflight, then request; `curl` ignores it. +
5. After the reply: `BackgroundTasks.add_task`. F: reply first, then log row. +
6. Own resources: pass ids and open something new; the request's connection is closed. F: closed connection against a new one. +
7. Lost on restart: no retry; refunds need a queue. F: crash between reply and task. –
8. Middleware and streams: `call_next` returns when the reply starts. F: timer stops before the last token. +
Links: backend/dp-chain-middleware, frameworks/ex-middleware, backend/background-jobs, backend/logging.

### 11 `fa-database` · Postgres with psycopg · Data & Security · intermediate
One pool, one transaction per request, safe SQL. ex. 2 Mugs: stock 12 → 10, order 58, 1600 cents; then 5 Caps → 409.
1. Gone after a restart: dicts lose orders and differ by worker. F: restart empties the box. –
2. The pool: `open_pool`, `open=False`, `wait()`. F: startup fills it, requests borrow. +
3. A connection per request: `ConnDep`. F: borrow → use → return. +
4. Reading: `execute(sql, (order_id,))`, `dict_row`, never an f-string. F: SQL and value travel apart. +
5. Placing an order: `UPDATE … AND stock >= %s RETURNING price_cents`, then `INSERT`s. F: no row → `OutOfStock`. +
6. All or nothing: line two fails, stock is 12 again. F: rollback undoes line one. +
7. Commit before reply: why `scope='function'`. F: failed commit after a 201, against a 500. +
8. Pool size: 6 requests, 5 connections, waits up to 30 s; never hold one during a model call. F: the sixth waits. –
Recap names SQLAlchemy in one clause. Links: backend/connection-pooling, backend/transactions, backend/web-vulnerabilities, backend/migrations, frameworks/ex-transactions, ai/vdb-pgvector.

### 12 `fa-auth-jwt` · Login with JWT · Data & Security · intermediate
Check a password, issue a short token, know the customer. ex. Ana reads 42, is refused 43.
1. A header is not proof: `X-Customer-Id: 7` reads 43. F: Ana types a 7. +
2. Storing the password: pwdlib `hash`, `verify`. F: password → hash; no way back. +
3. The login route: `OAuth2PasswordRequestForm` (`username` holds the email), dummy hash, one vague 401, verify in the threadpool. F: wrong email and wrong password look the same. +
4. Signing: `sub '1'`, `iss 'shop-ai'`, `aud 'shop-web'`, `exp` 15 min, HS256; readable by anyone. F: claims + secret → token. +
5. current_customer: `jwt.decode` with `algorithms=['HS256']`, issuer, audience. F: header → checks → customer. +
6. Three failures: none, expired, tampered **[run]**. F: three 401s, three reasons in the log. +
7. Whose order: `WHERE id = %s AND customer_id = %s`; 404, not 403; never an id from the body or the model. F: 43 finds no row. +
8. Roles: `require_staff` → 403. F: Sam passes, Ana does not. +
9. One login, two services: accept `shop-api` tokens; shared secret or public key. F: who can sign, who can verify. –
Links: backend/password-hashing, backend/sessions-tokens, backend/app-authorization, backend/oauth-basics, frameworks/ex-jwt-auth.

### 13 `fa-testing` · Testing the API · Data & Security · intermediate
Call the app in memory, fake the model, keep the database real. ex. tests for `POST /orders` and `/ask`.
1. Clicking in /docs: a change breaks a route nobody clicked. F: manual path misses one. –
2. TestClient: no port, no network. F: test → app → response in one process. +
3. with, or no pool: `DependencyScopeError` **[run]**; a `client` fixture. F: startup skipped, then run. +
4. Overrides: `current_customer` → Ana; clear afterwards. F: arrow re-pointed for one test. +
5. A real Postgres: throwaway database, reseed per test, stock 12 → 10. F: seed → request → query. +
6. A fake model: override `open_client` before the `with`; test the 503. F: stub answers, then fails. +
7. Error bodies: `parametrize`, check `loc`; one test with real login. F: four bodies, four locations. +
8. Async tests: `anyio`, `ASGITransport`, no lifespan. F: when the test itself must await. +
Links: python/py-pytest, backend/unit-integration-tests, frameworks/ex-testing-routes, ai/genai-evals.

### 14 `fa-streaming` · Streaming with Server-Sent Events · Serving AI · advanced
Send an answer while it is written, and end it properly. ex. `/ask/stream` from a fake generator: "Unused items ", "can be returned ", "within 30 days of delivery."
1. Six silent seconds: first word at 1 s, not 6 (illustrative). F: two timelines. –
2. yield: a generator route, JSON Lines by default. F: item by item. +
3. The SSE format: `event:`, `data:`, blank line **[run]**. F: the contract's events in order. +
4. EventSourceResponse: `ServerSentEvent(event='token', data={'text': …})`. F: object → wire text. +
5. Reading it: `EventSource` only does GET, so `fetch`; `curl -N`. F: chunk → parser → bubble. +
6. Check before the 200: token, body, retrieval in dependencies. F: 401 possible left of the line, not right. +
7. Failing after the 200: send `error`; no `done` means incomplete. F: model breaks at token 2. +
8. Ana closes the tab: cancellation, `finally`, never swallow `CancelledError`. F: disconnect travels to the model call. +
9. What sits between: buffering, idle timeouts, ping; no database connection held. F: a proxy hoards tokens, then not. –
Links: python/py-generators, frameworks/ex-realtime, ai/claude-streaming, ai/lc-streaming, devops/ops-proxies-tls.

### 15 `fa-serving-llm` · Serving a Model Behind an API · Serving AI · advanced
Put retrieval and a model behind `/ask`, with limits on time, load and cost. ex. the tote question → P2; Norway → `[]`.
1. The slowest dependency: seconds, failures, a bill; the key stays on the server. F: 5 ms query beside a 6 s call. –
2. The whole path: token → validate → retrieve → prompt → model → `AskOut`. F: that path with values. +
3. One client: `open_client`; SDK default 10 min against our 30 s; 2 retries. F: retry inside the budget. +
4. Streaming the reply: `async with client.messages.stream(...)`, `text_stream`, `get_final_message()`. F: SDK chunks → our events. +
5. Mapping failures: `RateLimitError`, `APITimeoutError`, `APIStatusError` → 503, no vendor text. F: three errors, one body. +
6. Too many at once: a request-scoped `yield` slot, `max_concurrency=20`, held until the stream ends. F: number 21 waits. +
7. Bounding cost: 500 characters, `k=4`, `max_tokens`, daily count → 429. F: four gates. +
8. What to record: request id, sections, tokens, time to first token; not the question. F: one log line fills up. +
9. An agent behind the same route: same events; long runs need a job and a status URL. F: box swapped, contract kept. –
Links: ai/rag-retrieval, ai/rag-grounded-answers, ai/rag-production, ai/genai-safety-guardrails, ai/claude-errors-limits, ai/claude-cost-batches, ai/lg-streaming, backend/dp-retry-circuit-breaker.

### 16 `fa-deployment` · Deployment · Serving AI · advanced
Package it, size it, restart it without cutting answers. ex. the `shop-ai` container, 4 processes, pool 5.
1. Works on my laptop: `fastapi dev` listens on localhost only. F: outside request refused. –
2. The image: `python:3.12-slim`, requirements first, non-root, exec `CMD ["fastapi","run"]`. F: code change reuses the install layer. +
3. How many processes: `--workers 4` on one host, one per container on a cluster. F: the two layouts. +
4. Do the sums: 4 × 5 = 20 connections, 4 × 20 = 80 model calls. F: counters against Postgres's limit. –
5. Behind a proxy: `FORWARDED_ALLOW_IPS`, `--root-path`, no buffering of `/ask/stream`. F: https outside, http inside. +
6. Alive or ready: `/healthz` touches nothing, `/readyz` runs `SELECT 1`, neither calls the model. F: database down → no traffic, no restart. +
7. Stopping cleanly: `uvicorn … --timeout-graceful-shutdown 30`, below the platform's kill timeout. F: SIGTERM → streams finish → pool closes. +
8. Before traffic: migrations as their own step, platform secrets, `openapi_url=None` (hiding is not security). F: migrate → start → ready. +
9. Seeing it run: built-in OpenTelemetry, opt-in export, exclude `/healthz`. F: one trace with its spans. +
Links: devops/docker-dockerfile-instructions, devops/docker-pid1-healthcheck, devops/docker-image-security, devops/ops-proxies-tls, devops/ops-rollbacks-migrations, devops/ops-tracing, devops/k8s-probes-lifecycle, ai/lg-deployment, ai/claude-language-models (next).

## 4. Tasks

All `lesson-writer`, **independent**, no shared files: `content/ai/fastapi/<slug>.mdx`.

| Task | Lessons | Template (`content/…`) |
|---|---|---|
| T1 | 1-3: `fa-first-app`, `fa-path-query`, `fa-request-body` | `frameworks/express/ex-validation.mdx` |
| T2 | 4-6: `fa-response-models`, `fa-errors`, `fa-async` | `frameworks/express/ex-error-handling.mdx`; `python/py-ecosystem/py-asyncio.mdx` for 6 |
| T3 | 7-10: `fa-dependencies`, `fa-lifespan-settings`, `fa-routers-structure`, `fa-middleware-background` | `frameworks/express/ex-middleware.mdx` |
| T4 | 11-13: `fa-database`, `fa-auth-jwt`, `fa-testing` | `frameworks/express/ex-postgres.mdx`, `ex-jwt-auth.mdx` |
| T5 | 14-16: `fa-streaming`, `fa-serving-llm`, `fa-deployment` | `ai/claude/claude-streaming.mdx` |

Each writer builds the needed part of section 2 in the scratchpad, runs every sample (Postgres: `with pg() as uri:`) and replaces every
**[run]**. Docker and proxy samples cannot run: say so in the report. If section 2 fails, report the exact fix to the coordinator, who
tells all five. Proof: `npx vitest run src/content-index` and `npm run check:flows` pass for its files.

## 5. Verification

`npm test`, `npm run lint`, `npm run check:flows`, `npm run build`. In the browser: `/ai` shows 16 lessons in 4 groups; step through
`fa-dependencies` and `fa-streaming`. Check `#/ai/…` links once the other modules exist.

## 6. Risks

- **Fresh APIs** (scopes, `max_concurrency`, `fastapi.sse`, `httpx2`): do not "correct" them from memory; use section 1's sources.
- **Unrun code:** T4 runs `db.py` first. The scope timing behind lessons 7, 10, 11 and 14 deserves a joint review.
- **RAG interface:** `section` and `content` on chunks are an assumption about the RAG plan; T5 checks it.
- **Security samples:** algorithm pinned, one vague login error, 404 for another customer's order, no real-looking secret.
