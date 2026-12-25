# Next.js Module Implementation Plan

> **For agentic workers:** work task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a **Next.js** module (`id: nextjs`, 28 lessons in 7 groups) to the Frameworks & Libraries track,
directly after `react` and before `vue`. It turns the React module's shop into a full-stack Next.js 16 App Router
app: routing, rendering, search, caching, mutations, forms, auth, security, assets, testing, performance, deployment
and monitoring, and it ends with the Pages Router and how to migrate from it. It teaches the framework's mechanics and
links the React and Frontend lessons that already teach the concepts.

**Out of scope:** building anything new on the Pages Router (the last lesson covers reading and migrating it),
Vercel-specific features, ORMs, auth libraries, styling with Tailwind, internationalisation, `output: 'export'`, and
everything under "Not confirmed" below. No change to `lesson-limits.ts`, the reader, `Flow` or the content index. No
new highlight languages. No edits to existing lessons except one sentence in `testing-components.mdx` that becomes
false (Task 1).

**Tech stack:** MDX lessons, one `<Flow>` per step; `_track.yaml` module `groups`; the simple-icons logo
`siNextdotjs` (exported by the installed version).

## Decisions

- **Folder `content/frameworks/nextjs/`, slugs `next-<name>`, links `#/frameworks/next-<name>`.** Matches `nest-`,
  `ex-`, `ng-`, `vue-`; no collisions.
- **28 lessons (the user approved 22, then asked for six more); `order` runs 1-28 across the module.** Setup is merged
  with "why", and `proxy` with request data, because each alone would be thin.
- **App Router with Cache Components on, as one model.** That is what a new app gets. The older App Router model
  (segment exports, `fetch` cache options) appears once, in `next-use-cache` step 8. The Pages Router appears only in
  `next-pages-router`; lesson 1 links there.
- **One home per topic.** `next-server-actions` defines, calls, validates, revalidates and redirects;
  `next-forms` has field errors, kept values, pending buttons, `bind` and optimistic updates. `after()` and
  `instrumentation.ts` live in `next-observability`, not in route handlers or deployment. `next-authentication` has
  sessions and access checks; `next-security` has headers, CSP and the framework's own protections.
- **The app reads Postgres itself through `lib/`.** It is a full-stack Next.js app, not a front end to the Express
  API; this is what makes Server Components, caching and Server Actions worth teaching. `next-data-fetching` says in one
  sentence that `lib/` could call the Express API instead.
- **Auth is a database session with an opaque `sid` cookie**, the design in `#/backend/sessions-tokens`. It needs no
  extra library and shows clearly why the proxy check (cookie present) is weaker than the real check (row exists).
- **The shop keeps its static shell and uses a CSP without nonces.** Nonces are incompatible with Partial
  Prerendering; `next-security` teaches both policies and this trade-off.
- **Money is integer cents in `Product.price`** (`800`), formatted by the React module's `formatPrice`. This keeps
  the React type `{ id, name, price }` and the house rule of cents.
- **Reviews, stock and search results are never cached; product name and price are.** One fixed split keeps the
  streaming, shell and caching lessons consistent.
- **Brand logo:** Next.js's mark is black, so it copies Express: `#000000` in both themes plus a light tile in dark.
- **The link check is a shell command, not a new test.** Nothing validates links today; a repo-wide test would be a
  separate change that might surface old links (listed as a follow-up).
- **Writers do not run Next.js code**, because the repo has no `next` package and agents install nothing. The facts
  below are the only source for API names.

## Open questions

None left. The user approved the plan and the Pages Router lesson.

## Shared reference for all writers

### The shop in Next.js (fixed; do not rename or renumber)

**Products:** Mug (id 1, `800`), Cap (id 2, `1200`), Tote (id 3, `2000`, stock 0). Mug stock 12, Cap stock 4. When
staff change a price, it is always the **Mug, 800 to 900**. "Product 4" is a product added after the build. Quantity
is a whole number 1-10. **Only in `next-search-pagination`** the shop "has grown to 50 products": 12 per page, 5 pages.
**Users:** Ana (id 1, `ana@shop.test`, customer), the admin (id 2, `admin@shop.test`).
**Order 42** is Ana's: 2 Mugs + 1 Cap = `2800`, status `pending`. Timings, labelled illustrative: `getProduct` 20 ms,
`getStock` 50 ms, `getReviews` 800 ms.

**Types** (`lib/types.ts`):

```ts
type Product = { id: number; name: string; price: number }; // cents
type Review = { id: number; author: string; text: string };
type CartLine = { productId: number; name: string; price: number; qty: number };
type Cart = { lines: CartLine[]; count: number; total: number };
type Session = { userId: number; role: 'customer' | 'admin' };
type Order = { id: number; userId: number; status: string; total: number };
type Search = { q: string; sort: 'name' | 'price'; page: number };
type FormState = {
  ok?: boolean;
  error?: string; // about the whole form
  fieldErrors?: Record<string, string>; // next-forms only
  values?: Record<string, string>; // next-forms only
};
```

**Routes and files** (`app/`; project name `shop`, no `src/`, alias `@/*`):

| URL | File | Notes |
|---|---|---|
| all | `app/layout.tsx` | root layout: `<html>`, header with `<CartBadge>` in its own `<Suspense>`, `{children}`, `{modal}` |
| `/` | `app/page.tsx` | home, featured products |
| `/products` | `app/products/page.tsx` | `ProductList`; `?q=` search, `?sort=price` or `name`, `?page=` |
| `/products/1` | `app/products/[id]/page.tsx` | `ProductPage`; siblings `loading.tsx`, `error.tsx`, `not-found.tsx`, `opengraph-image.tsx` |
| (modal) | `app/@modal/(.)products/[id]/page.tsx`, `app/@modal/default.tsx` | `QuickView`; default returns `null` |
| `/cart` | `app/cart/page.tsx` | `Cart`, `Checkout` |
| `/orders`, `/orders/42` | `app/(account)/orders/page.tsx`, `…/orders/[id]/page.tsx` | signed in; `app/(account)/layout.tsx` has the account menu |
| `/about` | `app/(marketing)/about/page.tsx` | second group, own layout |
| `/help`, `/help/shipping/eu` | `app/help/[[...slug]]/page.tsx` | optional catch-all |
| `/login` | `app/login/page.tsx` | `LoginForm` |
| `/admin/products/1` | `app/admin/products/[id]/page.tsx` | `PriceForm`, admin only |
| `/api/products` | `app/api/products/route.ts` | public JSON for the mobile app |
| `/api/webhooks/catalog` | `app/api/webhooks/catalog/route.ts` | the CMS posts `{ productId }` after a name or price edit; header `x-webhook-secret`, env `WEBHOOK_SECRET` |
| `/api/vitals` | `app/api/vitals/route.ts` | receives web vitals (`next-performance`) |
| `/api/health` | `app/api/health/route.ts` | for the load balancer |

Root files: `next.config.ts`, `proxy.ts`, `instrumentation.ts`, `instrumentation-client.ts`, `app/sitemap.ts`,
`app/robots.ts`. Site origin `https://shop.example`; product images come from `https://images.shop.example`.

**Components** (`components/`): Server: `ProductList`, `ProductCard`, `Results`, `PageLinks`, `Reviews`, `Stock`,
`CartBadge`, `Cart`, `Orders`. Client: `AddToCartForm`, `AddToCartButton` (submit button inside the form), `SearchBox`,
`SortSelect`, `CartLines` (rows with a quantity select), `SubmitButton`, `QuickView`, `LoginForm`, `PriceForm`,
`Checkout`, `MugViewer` (a browser-only 3D view), `WebVitals`.

**Data functions:**

| File | Functions |
|---|---|
| `lib/products.ts` | `getProducts()` cached, tag `products`, `cacheLife('hours')`; `getProduct(id: number): Promise<Product \| null>` cached, tag `product-<id>`, `cacheLife('hours')`; `getStock(id)`, `getReviews(productId)` and `searchProducts(search: Search): Promise<{ products: Product[]; total: number }>` **uncached**; `savePrice(id, price)` |
| `lib/cart.ts` | `getCart()` reads the `cartId` cookie, uncached; `addLine(cartId, productId, qty)`; `setLineQty(cartId, productId, qty)`; `deleteLine(cartId, productId)` |
| `lib/dal.ts` | `import 'server-only'`; `getSession(): Promise<Session \| null>`; `verifySession(): Promise<Session>` (redirects to `/login`); `requireAdmin()`; `getOrder(id): Promise<Order \| null>` (own order only) |
| `lib/format.ts` | `formatPrice(800)` gives `"$8.00"` |

A price change expires **both** tags, `product-<id>` and `products`, because the list shows the price too. Before
`next-use-cache`, lessons show these functions without the directive and say "uncached for now" only if caching
matters to the step. `db` is a stand-in for the database client, as in the React lesson.

**Actions** (`app/actions.ts`, `'use server'`): `addToCart(prev: FormState, formData: FormData)`,
`updatePrice(prev, formData)` (`requireAdmin`, `savePrice`, then `updateTag` for both tags), `login(prev, formData)`,
`logout()`, `placeOrder(prev, formData)` (fields `name`, `address`), `changeQty(productId, formData)`,
`removeLine(productId, formData)`. Cart actions end with `refresh()`: the cart is not cached, so there is no tag to
expire. (The React lesson uses `revalidatePath('/', 'layout')`; `next-server-actions` explains the difference in one
sentence.)

**Cookies:** `cartId` (random id, `httpOnly`, 30 days) and `sid` (random session id, `httpOnly`, `secure`,
`sameSite: 'lax'`, `path: '/'`, 7 days). Table `sessions (id_hash, user_id, expires_at)`: only the hash of `sid` is
stored, as in `#/backend/sessions-tokens` (that lesson uses a 1-hour expiry).

### Next.js facts (official docs, read 2026-12-25; Next.js 16.5, published 2026-12-02)

State APIs exactly like this. Items under "Not confirmed" must be left out or phrased as "see nextjs.org/docs".

**Setup**
- `npx create-next-app@latest my-app --yes`. Node 20.9+, TypeScript 5.1+. Defaults: TypeScript, ESLint, Tailwind, no `src/`, Cache Components on, alias `@/*`, `AGENTS.md`, no React Compiler.
- Scripts: `next dev`, `next build`, `next start`, `eslint`. `next build` no longer lints; `next lint` was removed in 16. Turbopack is the default for dev and build (`--webpack` opts out).
- App Router uses a bundled React canary; still declare `react` and `react-dom`.

**Files**
- `page`: `{ params: Promise<…>; searchParams: Promise<…> }`. `layout`: `{ children, params: Promise<…> }`; no `searchParams`/pathname, does not re-render on navigation. Root layout defines `<html>` and `<body>`.
- `template`: like a layout but remounts on navigation (not on search-param changes).
- `loading`: no props; wraps the page in `<Suspense>`.
- `error`: `'use client'`; props `error: unknown`, `retry: () => void` (stable in 16.3; re-fetches and re-renders). `reset` still exists: clears the state without re-fetching. `global-error`: same props, renders its own `<html>`/`<body>`.
- `not-found`: no props; shown by `notFound()` from `next/navigation`; 404 status only if thrown before streaming starts.
- `forbidden`/`unauthorized`: experimental (`authInterrupts`), not for production. One sentence at most.
- `route`: exports GET, HEAD, POST, PUT, DELETE, PATCH, OPTIONS: `GET(request: Request, { params }: { params: Promise<…> })`.
- `proxy.ts` (called `middleware` before 16): `export function proxy(request: NextRequest)`; Node.js runtime only; `export const config = { matcher: … }` with static constants. Codemod `npx @next/codemod@canary middleware-to-proxy .`
- `(group)`: not in the URL. Two groups resolving to the same path is an error. Multiple root layouts are allowed; moving between them is a full page load.
- `_folder`: private, never routed.
- `[id]` → `{ id: string }`; `[...slug]` → `string[]`, does not match the bare path; `[[...slug]]` → `string[] | undefined`, matches it too.
- `@slot`: passed to the parent layout as a prop, not in the URL. Soft navigation keeps the other slots' active page; hard navigation renders `default.tsx` for unmatched slots. Named slots that can be unmatched need `default.tsx` or the build fails.
- Intercepting: `(.)` same level, `(..)` one up, `(..)(..)` two up, `(...)` from `app`. Counts route segments, not folders; `@slot` folders do not count. Only on client-side navigation; a refresh or shared link renders the full page.
- Type helpers, global, no import, generated by dev/build/`next typegen`: `PageProps<'/products/[id]'>`, `LayoutProps<'/…'>`, `RouteContext<'/…'>`.

**Request data**
- `cookies()`, `headers()`, `draftMode()`: async only. `params`, `searchParams`: Promises. Client Component pages use `use(params)`; also `useParams`.
- `connection()` from `next/server`: defers rendering to request time.

**Caching** (Cache Components: `cacheComponents: true`, `partialPrefetching: true` in `next.config.ts`; on in new apps)
- Data access is dynamic by default; caching is opt-in. Next prerenders a static shell and streams the rest (Partial Prerendering).
- Reading `cookies()`, `headers()`, `searchParams`, un-sampled `params` or uncached data needs a `<Suspense>` boundary above it (or `loading.tsx`), otherwise a build error.
- `'use cache'`: file, component or function level; functions must be async; arguments and return values serializable (they form the key); `cookies()`/`headers()` rejected inside. In-memory by default. `'use cache: private'` (may read cookies/headers, per client) and `'use cache: remote'` (remote handler): one sentence each.
- `cacheLife(profile)` from `next/cache`, stale/revalidate/expire: default 5m/15m/never; seconds 30s/1s/60s; minutes 5m/1m/1h; hours 5m/1h/1d; days 5m/1d/1w; weeks 5m/1w/30d; max 5m/30d/1y. Or `{ stale, revalidate, expire }` in seconds.
- `cacheTag(...tags)` inside `'use cache'`.
- `updateTag(tag)`: Server Actions only; expires at once, so the user reads their own write.
- `revalidateTag(tag, profile)`: Server Actions and Route Handlers; use `'max'` (stale-while-revalidate). The one-argument form is deprecated.
- `revalidatePath(path, type?: 'page' | 'layout')`: Server Actions and Route Handlers. `refresh()` from `next/cache`: Server Actions; refreshes the client router, does not revalidate tagged data.
- `fetch` is not cached by default. `cache: 'force-cache'`, `next: { revalidate, tags }` belong to the older model. Identical fetches in one render are memoized; React `cache()` does that for other functions.
- With Cache Components the segment exports `dynamic`, `dynamicParams`, `revalidate`, `fetchCache`, `runtime` are not supported.
- `generateStaticParams`: returns an array of params; at least one with Cache Components; listed params prerendered at build, others on first request and then saved.
- Navigation hides the old route with React `<Activity>` rather than unmounting it: state is preserved, effects are cleaned up and recreated.

**Server Actions**
- `'use server'`. Every action is a public POST endpoint: authenticate, authorize and validate inside each. Origin is compared with Host. Body limit 1 MB (`experimental.serverActions.bodySizeLimit`, `.allowedOrigins`).
- One client dispatches its actions one after another. `redirect()` throws, so call `updateTag`/`revalidatePath` first and keep it out of `try/catch`.
- `const [state, action, pending] = useActionState(fn, initial)` from `react`. Captured closure values are encrypted; do not rely on that alone.

**Navigation**
- `<Link href prefetch replace scroll>`. Prefetches in production only, when visible: static routes fully, dynamic ones down to the loading boundary; with `partialPrefetching` the App Shell. `prefetch={false}` turns it off, `true` fetches everything.
- `useRouter` from `next/navigation` (client): `push`, `replace`, `refresh`, `prefetch`, `back`, `forward`. Prefer `<Link>`. Never push unsanitised URLs.
- `usePathname`, `useSearchParams`: client hooks. Wrap the component that calls `useSearchParams` in `<Suspense>` or the production build fails.
- `import Form from 'next/form'`: string action = GET form that updates search params with client-side navigation and prefetches the target; function action = Server Action.

**Assets and metadata**
- `next/image`: `src`, `alt`; `width`+`height` unless static import or `fill`. Defaults: `qualities: [75]`, WebP. `preload` replaces the deprecated `priority`. Remote images need `images.remotePatterns`.
- `next/font/google`, `next/font/local`: self-hosted at build; `display: 'swap'`; options `subsets`, `variable`, `weight` (required for non-variable fonts).
- `next/script` strategies: `beforeInteractive` (root layout), `afterInteractive` (default), `lazyOnload`.
- `export const metadata: Metadata` or `generateMetadata({ params }, parent): Promise<Metadata>`, never both in one segment; Server Components only; `metadataBase` for relative URLs.
- `app/sitemap.ts`: `(): MetadataRoute.Sitemap`. `app/robots.ts`: `(): MetadataRoute.Robots` with `rules`, `sitemap`. `opengraph-image.tsx`: `alt`, `size`, `contentType` exports; default function returns `new ImageResponse(…)` from `next/og`; `params` is a Promise.

**Security, testing, running**
- Proxy does optimistic checks only (read the cookie, no database). Real checks live in a server-only Data Access Layer: `import 'server-only'`, `verifySession` wrapped in React `cache`, returns small DTOs. Do not rely on layouts for auth.
- Env vars are server-only; `NEXT_PUBLIC_*` is inlined at `next build`. Runtime values: read after `await connection()`.
- `after(fn)` from `next/server`: runs after the response; best effort, no retry. In Server Components read cookies/headers before it.
- `instrumentation.ts`: `register()` once at server start; `onRequestError(error, request, context)`.
- Vitest + Testing Library with jsdom for sync components, client components and plain functions; async Server Components are not supported there: use Playwright.
- `output: 'standalone'` → `.next/standalone`, run `node .next/standalone/server.js` (`PORT`, `HOSTNAME`). Copy `public` and `.next/static` by hand; remove copied `.env` files.
- Several instances: shared `cacheHandlers` (plural, for `'use cache'`; the singular `cacheHandler` covers only ISR, route responses and images), same `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`, `deploymentId`. Behind nginx send `X-Accel-Buffering: no` so streaming works.

**Not confirmed:** minimum React version; `cacheComponents` default when the flag is absent; `unstable_cache` status; details of `output: 'export'`; `generateImageMetadata` signature; the field shapes inside `onRequestError`'s arguments (use only the three parameter names).

### Additional facts (checked against nextjs.org/docs and react.dev, 2026-12-25)

- `(await cookies()).set(name, value, options)` and `.delete(name)` work in Server Actions and Route Handlers, not while
  a Server Component renders.
- `GET` Route Handlers are not cached by default. To cache data in one, call a helper function marked `'use cache'`.
  `route.ts` and `page.tsx` cannot sit in the same segment (confirmed on the route handlers page).
- `redirect(path)` comes from `next/navigation`: 307 by default; in a Server Action, 303 for a form submitted without
  JavaScript and a client-side navigation with it. `permanentRedirect(path)` is 308.
- `NextResponse` from `next/server` has static methods: `NextResponse.next()`,
  `NextResponse.redirect(new URL('/login', request.url))`, `NextResponse.rewrite(url)`. `request.cookies.get('sid')`,
  `request.nextUrl.pathname`. Matcher `'/orders/:path*'` also matches `/orders` (`*` is zero or more).
- `useFormStatus` comes from `react-dom` and must be called in a component inside the `<form>`.
- In production an error thrown in a Server Component reaches `error.tsx` with a generic message and a `digest` that
  matches the server log. `error` is `unknown`: narrow it (`instanceof Error`) before reading `message` or `digest`.
- A slot keeps showing its page after a soft navigation to an unrelated route; `app/@modal/[...catchAll]/page.tsx`
  returning `null` closes it. `default.tsx` applies on hard navigation only.
- `next.config.ts`: `redirects()` returns `[{ source, destination, permanent }]` (308 when true, 307 when false);
  `headers()` returns `[{ source, headers: [{ key, value }] }]`. Both may be async.
- Env lookup, first match wins: `process.env`, `.env.$(NODE_ENV).local`, `.env.local` (skipped when `NODE_ENV` is
  `test`), `.env.$(NODE_ENV)`, `.env`. Keep `.env*.local` out of git.

**Search**
- `searchParams` is request-time: read it in a component under `<Suspense>` so the rest of the page prerenders.
- `router.push` and `router.replace` queue a transition; wrap them in `startTransition` from `useTransition` to get
  `isPending`.
- Debouncing, a `key` on `<Suspense>` and `new URLSearchParams(searchParams)` are plain React and web APIs, not Next.js
  rules. Present them that way.

**Forms**
- `updateUser.bind(null, id)` gives the server signature `(id, formData)` and works without JavaScript. A hidden input
  also works, but its value is visible in the HTML.
- With `useActionState` the action receives `(prevState, formData)` and the form component is a client component.
- Return field errors as state; a thrown error goes to the nearest error boundary.
- React resets uncontrolled fields after the action, so return the values and pass them as `defaultValue`.
- `useOptimistic(value, reducer?)` returns `[optimistic, setOptimistic]`. Call the setter inside an action or
  `startTransition`. When the action ends the real value renders, so a failure reverts by itself.
- `event.currentTarget.form?.requestSubmit()` submits from code.
- `Object.fromEntries(formData)` also contains `$ACTION_` fields.

**Security headers**
- Nonce CSP: `proxy.ts` makes `Buffer.from(crypto.randomUUID()).toString('base64')`, sets `x-nonce` and
  `Content-Security-Policy` on the request headers and the CSP on the response. Next applies the nonce to its own
  scripts. Nonces require dynamic rendering and are **incompatible with Partial Prerendering**: with our prerendered
  shell this is a real trade-off, so teach it.
- Without nonces: a static CSP from `headers()` in `next.config.ts`, which needs `'unsafe-inline'` for scripts.
- SRI is experimental (`experimental.sri.algorithm`). HSTS, `nosniff` and `Referrer-Policy` are general web practice:
  link frontend/browser-security and frameworks/ex-security.

**Performance**
- `dynamic(() => import('./C'), { loading, ssr: false })` from `next/dynamic`; `ssr: false` is not allowed in Server
  Components.
- `npx next analyze` shows Turbopack bundles (16.1+). Config: `experimental.optimizePackageImports`,
  `serverExternalPackages`.
- `useReportWebVitals(metric => …)` from `next/web-vitals`, in a client file: TTFB, FCP, LCP, CLS, INP; fields `id`,
  `name`, `value`, `delta`, `rating`.
- Fetch in parallel to avoid waterfalls.

**Observability**
- `instrumentation.ts` sits in the root (or `src`). `register()` finishes before the server takes requests. Guard
  Node-only code with `process.env.NEXT_RUNTIME === 'nodejs'` and a dynamic import.
- `registerOTel({ serviceName: 'shop-web' })` from `@vercel/otel`. Default spans include the root request span,
  `render route (app)`, `fetch …` and `generateMetadata`.
- `instrumentation-client.ts` runs before hydration and may export `onRouterTransitionStart(url, navigationType)`.

**Pages Router**
- `pages/` with `_app`, `_document` and `pages/api/*`. `getServerSideProps` returns `{ props }`; `getStaticProps`
  returns `{ props, revalidate }`; `getStaticPaths` returns `{ paths: [{ params }], fallback }`.
- App equivalents: an async Server Component; `'use cache'` + `cacheLife` in our model; `generateStaticParams`.
  `next/router` → `next/navigation`; `next/head` → `metadata`; `pages/api` → `route.ts`; `_app` + `_document` → root
  layout; `pages/404` → `not-found`.
- Both routers can coexist: moving between them is a full page load with no prefetch across.
- Incremental order: upgrade, add the root layout, move metadata, move a page as a `'use client'` file imported by
  `app/…/page.tsx`, switch the routing hooks, move data fetching, then styles.
- Do **not** repeat the migration guide's claim about the `fetch` default (it contradicts itself, and the `fetch`
  reference says not cached) or its Next 13 version numbers.

### Flow and MDX rules

- One `<Flow label w={24} h nodes hops />` right after each step's `<StepMeta>`: `h` 8-12, 4-8 hops, at most 7 nodes,
  at least 2.5 units between boxes a message travels between, message labels of at most 20 characters. Notes say
  **why** and agree with the prose.
- Kinds: `Browser` (`client`); page, layout, action and handler (`server`, `sub` = file name); the lesson's subject
  (`pattern`); `Postgres` (`db`); the cache or static shell (`cache`); CMS, CDN, mobile app (`external`). Hops:
  `request` for navigation, `data` for props, payload and queries, `response` for replies, `error` for failures,
  `event` for revalidation. Zones: `browser`, `server`, and `build` where build time matters.
- Fences have no titles: put the file name in the first line (`// app/products/[id]/page.tsx`) **followed by a blank
  line**, or in the prose. A `//` line directly above `export` fails a test.
- Languages: `tsx`, `ts`, `json`, `bash`, `dockerfile`, `http`, `text`. At most 2 blocks per step, 25 lines each,
  lines of 80 characters or fewer. In-text `<Demo>`s are optional, at most 2 per lesson, plain JavaScript.
- In prose and headings, put `[id]`, `[...slug]`, `(group)`, `@slot`, `<Link>`, `<Suspense>`, `{ id }` and
  `Promise<…>` in backticks.
- Follow "Explaining clearly" in `docs/authoring.md`. Label version-specific facts ("in Next.js 16").

### Already taught: link, do not re-teach

- `react/server-components`: the browser does all the work; server-only components; async data; the `'use client'`
  boundary; serializable props; Server Functions as form actions; every action is a public endpoint; benefits.
- `frontend/dp-static-isr`: static generation, `generateStaticParams`, timers, tags, `revalidateTag`, SWR at the CDN.
- `frontend/dp-streaming-islands`: streaming SSR, selective hydration, Partial Prerendering. `frontend/dp-csr-ssr`:
  CSR, SSR, hydration costs, metrics.
- `react/suspense-errors`: boundaries, nesting, reset and retry. `react/forms`: FormData, `useActionState`,
  `useOptimistic`, resetting a form. `react/react-routing`: route tables, params as strings, nested routes.
- `backend/pagination`: offset, drift, cursors, the response shape. `react/transitions`: `useTransition`.
- `frontend/browser-security`: XSS, escaping, CSP and its roll-out, clickjacking. `frameworks/ex-security`: helmet,
  CORS, rate limits.
- `frontend/core-web-vitals`: the vitals and how to improve them. `frontend/lazy-loading`: splitting the bundle.
- `backend/logging`: JSON lines, levels, request ids, secrets. `devops/ops-tracing`: traces, spans, the collector.

Links are `[Title](#/<track>/<slug>)`, with the exact title from the linked lesson's frontmatter. The outlines write
them as `track/slug`, with one exception: **`react/<slug>` means `#/frameworks/<slug>`**, because React is a module of
the `frameworks` track.

## Lessons

Step lines give **title** (kind): what the Flow shows. **Code** marks a code block. "Learn" items end with the step
that teaches them. Slugs, titles, groups, orders and levels are fixed; step titles may be adjusted slightly. All
lessons are `status: ready`; writers write the `summary` (one line) and set `minutes` by the authoring rule. The lesson
number is its `order`.

### Group "Getting Started"

**N1. `next-why-nextjs`: "Why Next.js & Project Setup"** (order 1, beginner)
Learn: what Next.js adds to React (2); create and run a project (3); what each generated file is for (4); dev, build and start (6); what this module builds (7).
Links: react/server-components, frontend/dp-csr-ssr, frontend/modules-bundlers, frameworks/vue-ssr-nuxt, frameworks/next-pages-router.
1. **React leaves the rest to you** (problem): a React shop needs a router, a server, a bundler and data loading, each wired by hand.
2. **What the framework adds** (idea): one request passes Next's router, server render and cache before the browser.
3. **Create the shop** (technique): the CLI writes the project with its defaults. **Code** (`bash`).
4. **The files you get** (idea): `app/`, `public/`, `next.config.ts`, and which part of Next reads each. **Code** (`text`).
5. **The first page** (technique): `app/page.tsx` renders on the server and the browser shows it. **Code**.
6. **Dev, build, start** (technique): on-demand compile in dev; prerender at build; serve in start; linting is separate. **Code** (`json` scripts).
7. **The shop you will build** (case): the route map, each area labelled with its lesson. One sentence: if you meet a `pages/` folder, see the last lesson (link).
8. **Recap** (recap).

### Group "Routing"

**N2. `next-file-routing`: "File-System Routing"** (order 2, beginner)
Learn: how folders become URLs (2); why only `page` makes a page public (3); the special files (4); keeping other files next to routes (5); typed page props (7).
Links: react/react-routing, frontend/url-history.
1. **Where is the route table?** (problem): a hand-kept table drifts from the files.
2. **Folders are segments** (idea): `/products/1` walks `app`, `products`, `[id]`.
3. **page makes it public** (technique): a folder without `page` answers 404. **Code**.
4. **Special files** (idea): `layout`, `error`, `loading` and `not-found` wrap one page; `route` answers HTTP instead of a page.
5. **Files that are not routes** (technique): colocated components and `_components` never get a URL. **Code** (`text`).
6. **One request, end to end** (case): `/products` finds the layout, then the page, then `getProducts`. **Code**.
7. **Typed props** (technique): `next typegen` writes `PageProps`; a wrong route name fails the check. **Code**.
8. **Recap** (recap).

**N3. `next-layouts-templates`: "Layouts & Templates"** (order 3, beginner)
Learn: the root layout's job (2); how layouts nest (3); what survives a navigation (4); what a layout cannot read (5); when to use a template (6).
Links: react/composition, react/component-model, frontend/html-document.
1. **The header on every page** (problem): copied headers remount and lose state.
2. **The root layout** (technique): `<html>`, `<body>` and `children`. **Code**.
3. **Nested layouts** (technique): `/orders` renders root, account layout, page. **Code**.
4. **Layouts stay mounted** (idea): from `/orders` to `/orders/42` only the page is replaced; the menu keeps its state.
5. **What a layout cannot see** (idea): no `searchParams` or pathname; a small client component with `usePathname` marks the active link. **Code**.
6. **Templates remount** (technique): the same navigation with `template.tsx` starts fresh. **Code**.
7. **A slow part in the root layout** (case): `CartBadge` reads a cookie, so it gets its own `<Suspense>`; a page's `loading.tsx` does not cover a layout.
8. **Recap** (recap).

**N4. `next-navigation`: "Navigation & Prefetching"** (order 4, beginner)
Learn: what `<Link>` does on a click (2); when prefetching happens and what it fetches (3); navigate from code (5); read the URL in client components (6); a search form with `next/form` (7).
Links: frontend/url-history, frontend/dp-loading-patterns, react/react-routing, react/effects, frameworks/next-search-pagination.
1. **A full page load per click** (problem): a plain anchor reloads everything.
2. **Link** (technique): the click fetches only the new segments. **Code**.
3. **Prefetching** (idea): a visible link fetches its route early, in production only; static routes against dynamic ones.
4. **Tuning a link** (technique): `prefetch={false}` on a long list, `replace`, `scroll`. **Code**.
5. **useRouter** (technique): `SortSelect` pushes `/products?sort=price`; why `<Link>` is preferred. **Code**.
6. **Reading the URL** (technique): `useSearchParams` under `<Suspense>`; without it the build fails. **Code**.
7. **Search with next/form** (technique): `?q=mug` without a full reload; live search and pages come later (link). **Code**.
8. **The page you left** (case): the old route is hidden, not unmounted; state stays, effects are cleaned up and run again.
9. **Recap** (recap).

**N5. `next-dynamic-routes`: "Dynamic Routes"** (order 5, intermediate)
Learn: read a param (2); validate it (3); catch-all and optional catch-all (4); search params (5); prerender known ids (6); what happens to a new id (7).
Links: frontend/dp-static-isr, react/react-routing, typescript/runtime-validation.
1. **A file per product?** (problem): three products, three copies of one page.
2. **One bracket folder** (technique): `/products/1` gives a Promise of `{ id: '1' }`. **Code**.
3. **Params are untrusted strings** (technique): `abc` fails the number check and ends in `notFound()`. **Code**.
4. **Catch-all segments** (technique): `/help` and `/help/shipping/eu` against `[...slug]` and `[[...slug]]`. **Code**.
5. **Search params** (technique): `?sort=price` arrives as a Promise and is checked against an allow list. **Code**.
6. **generateStaticParams** (technique): the build prerenders ids 1, 2 and 3. **Code**.
7. **Product 4 arrives** (case): the first request renders and is saved, the second is served from the saved copy; unlisted params need a `<Suspense>` or `loading.tsx` above.
8. **Client components and params** (technique): `useParams`, or `use(params)` in a client page.
9. **Recap** (recap).

**N6. `next-parallel-intercepting`: "Route Groups, Parallel & Intercepting Routes"** (order 6, advanced)
Learn: group routes without changing URLs (2); several root layouts (3); render a slot (4); why `default.tsx` exists (5); open a route as a modal (6); what a refresh shows (7).
Links: react/portals-dialogs, frontend/keyboard-focus, frameworks/next-layouts-templates.
1. **Two layouts, one level** (problem): account and marketing pages need different frames, with no extra URL part.
2. **Route groups** (technique): `(account)` and `(marketing)`; the same path in both is an error. **Code** (`text`).
3. **Several root layouts** (idea): crossing between them is a full page load.
4. **Slots** (technique): `@modal` arrives as a prop of the root layout. **Code**.
5. **default.tsx** (technique): soft against hard navigation; the build fails without it. **Code**.
6. **Intercepting a route** (technique): a click on the Mug in the list opens `QuickView` through `(.)products`. **Code**.
7. **Refresh and share** (case): the same URL loads the full page; the table of `(.)`, `(..)`, `(...)`, counted in segments.
8. **Closing the modal** (technique): `router.back()`, and the catch-all slot for other navigations; focus handling is linked. **Code**.
9. **Recap** (recap).

### Group "Rendering & Data"

**N7. `next-server-client`: "Server & Client Components in Next.js"** (order 7, intermediate)
Learn: what happens on first load and on navigation (2); choose where the boundary goes (3); pass server content through a client component (4); place providers (5); guard server code (6); fix a hydration mismatch (7).
Links: react/server-components (first), frontend/dp-csr-ssr, react/composition.
1. **Which side runs this?** (problem): an `onClick` in a server page is refused.
2. **First load and navigation** (idea): HTML plus RSC payload plus hydration, then payload only.
3. **Place the boundary** (technique): `ProductPage` on the server, `AddToCartForm` as the client leaf. **Code**.
4. **Server content inside a client shell** (technique): `QuickView` takes the server-rendered details as `children`. **Code**.
5. **Providers** (technique): a client provider in the root layout wraps `children` that stay on the server. **Code**.
6. **server-only** (technique): importing `lib/dal.ts` in a client file breaks the build instead of leaking. **Code**.
7. **Hydration mismatch** (case): a date formatted on both sides differs; move it to an effect or the server.
8. **Browser-only libraries** (idea): client components still render on the server, so use such a library in an effect; `next/dynamic` comes later (link next-performance).
9. **Recap** (recap).

**N8. `next-data-fetching`: "Data Fetching on the Server"** (order 8, intermediate)
Learn: read data in the component (2); a data layer in `lib/` (3); start reads together (4); avoid duplicate reads in one render (5); when to fetch in the browser (7).
Links: react/data-fetching, react/server-components, backend/connection-pooling, frameworks/ex-why-express.
1. **An API for your own page?** (problem): a page calling its own Route Handler adds a useless hop.
2. **Read in the component** (technique): `ProductPage` awaits `getProduct(1)`. **Code**.
3. **The lib layer** (technique): pages call `lib/products.ts`; only it knows SQL. **Code**.
4. **Start together** (technique): product 20 ms, stock 50 ms, reviews 800 ms: 870 ms in a row, 800 ms with `Promise.all`. **Code**.
5. **One render, one read** (technique): identical fetches are memoized; React `cache` for database functions; it lasts one request. **Code**.
6. **fetch is not cached** (idea): each request reaches the source; caching is a later, explicit choice (link next-use-cache).
7. **Fetching in the browser** (idea): polling and typing need a client library; pass a promise and read it with `use`.
8. **Never send the row** (case): select fields on the server so a private column does not reach the payload. **Code**.
9. **Recap** (recap).

**N9. `next-streaming-loading`: "Streaming & Loading UI"** (order 9, intermediate)
Learn: what `loading.tsx` does (2); stream one slow part (3); choose boundaries (4); design a fallback (5); what streaming does to status codes (7).
Links: react/suspense-errors, frontend/dp-streaming-islands, frontend/core-web-vitals, frontend/dp-loading-patterns.
1. **800 ms of nothing** (problem): reviews hold back the whole page.
2. **loading.tsx** (technique): the fallback goes out at once, then the page. **Code**.
3. **Suspense around the slow part** (technique): product first, `Reviews` later in the same response. **Code**.
4. **Where to put boundaries** (idea): one per independent wait; stock and reviews arrive on their own.
5. **Fallbacks that hold the space** (technique): a skeleton with the final height avoids a layout shift. **Code**.
6. **Do not await above the boundary** (case): moving `await getReviews` into the page blocks everything again. **Code**.
7. **The status is already sent** (idea): after the first byte, a missing product cannot become a 404 status.
8. **Streaming through a proxy** (idea): a buffering proxy holds the chunks back (link next-deployment).
9. **Recap** (recap).

**N10. `next-errors-not-found`: "Errors & Not Found"** (order 10, intermediate)
Learn: add an error boundary per route (2); retry (3); return expected errors instead of throwing (5); show a 404 (6); handle a root failure (7).
Links: react/suspense-errors, frontend/semantic-html, frameworks/next-streaming-loading, frameworks/next-observability.
1. **One failed query** (problem): the database is down and the whole page is lost.
2. **error.tsx** (technique): the nearest boundary replaces only its segment. **Code**.
3. **retry and reset** (technique): `retry` fetches again; `reset` only clears the state. **Code**.
4. **Errors bubble up** (idea): an error in a layout goes to the parent segment's boundary.
5. **Expected errors are values** (idea): sold out is returned as `FormState`, not thrown.
6. **notFound** (technique): product 999 shows `not-found.tsx`; the status is 404 only if nothing has streamed yet. **Code**.
7. **global-error** (technique): replaces the root layout, so it renders `<html>`. **Code**.
8. **What the shopper sees** (case): a generic message and a digest; the full error stays in the server log.
9. **Recap** (recap).

**N11. `next-search-pagination`: "Search, Filters & Pagination"** (order 11, intermediate)
Learn: keep filters in the URL (2); read them without losing the prerendered page (3); change one filter and keep the rest (4); search while typing (5); show that results are loading (6); build page links (7).
Links: react/transitions, backend/pagination, frontend/url-history, react/state-management, frameworks/next-navigation.
1. **Filters in useState** (problem): a refresh, the Back button or a shared link loses the search.
2. **The URL is the state** (technique): `?q=mug&sort=price&page=2` is parsed into a `Search` with an allow list and defaults; `page=-3` becomes 1. **Code**.
3. **Read it under Suspense** (technique): the page passes the promise down and `Results` awaits it, so heading and search box prerender. **Code**.
4. **Change one filter** (technique): `new URLSearchParams(searchParams)` (a web API) copies the rest; a new filter goes back to page 1. **Code**.
5. **Search while typing** (technique): five keys, one request: a 300 ms debounce in plain React, then `router.replace`. **Code**.
6. **Pending results** (technique): `startTransition` around the navigation; the old list dims while `isPending`. **Code**.
7. **Page links** (technique): 50 products, 12 per page, 5 pages; `PageLinks` are `<Link>`s on the server; offset drift and cursors are linked. **Code**.
8. **Old list or skeleton?** (case): a `key` on `<Suspense>` (a React feature) shows the fallback for a new search; without it the old list stays.
9. **Recap** (recap).

### Group "Caching"

**N12. `next-static-shell`: "The Static Shell & Cache Components"** (order 12, advanced)
Learn: what the static shell is (2); which reads make a hole (3); fix the missing-Suspense build error (4); read a page as shell and holes (6); when to wait for the request (7).
Links: frontend/dp-streaming-islands, frontend/dp-csr-ssr, frontend/dp-static-isr, frameworks/next-streaming-loading.
1. **Static or dynamic?** (problem): one cart badge should not make the whole page slow.
2. **Shell and holes** (idea): the build saves the shell; a request streams the holes.
3. **What makes a hole** (idea): cookies, headers, search params, unlisted params, uncached data.
4. **The build error** (technique): a cookie read without a boundary stops the build; `<Suspense>` fixes it. **Code**.
5. **The config switch** (technique): `cacheComponents` and `partialPrefetching`; on in new apps. **Code**.
6. **The Mug page, dissected** (case): name and price (cached, see next-use-cache) in the shell; stock, reviews and badge in holes. **Code**.
7. **Asking for request time** (technique): `await connection()` before reading a runtime value. **Code**.
8. **Keep holes small** (idea): move the boundary down so the shell keeps the header and layout.
9. **Recap** (recap).

**N13. `next-use-cache`: "use cache & Lifetimes"** (order 13, intermediate)
Learn: cache a function (2); what forms the key (3); set a lifetime (4); tag an entry (5); what must not be cached (6); recognise the older API (8).
Links: frontend/dp-static-isr, backend/app-caching, react/server-components.
1. **The same query, a thousand times** (problem): the Mug's name does not change between two visitors.
2. **'use cache'** (technique): the first call reads Postgres, the second reads the entry. **Code**.
3. **The key** (idea): `getProduct(1)` and `getProduct(2)` are two entries; arguments and results must be serializable.
4. **cacheLife** (technique): the `hours` profile on a timeline: stale 5 minutes, revalidate 1 hour, expire 1 day. **Code**.
5. **cacheTag** (technique): the list entry tagged `products`, the Mug entry tagged `product-1`; a tag names entries to expire later. **Code**.
6. **No cookies inside** (case): the call is rejected; read the cookie outside and never cache a cart for everyone. One sentence on `private`.
7. **Where entries live** (idea): memory of one instance; `remote` or a shared handler for several.
8. **The older model** (idea): `fetch` options and segment exports in existing code, not supported with Cache Components. **Code**.
9. **Recap** (recap).

**N14. `next-revalidation`: "Revalidation"** (order 14, intermediate)
Learn: expire at once after your own write (2); revalidate in the background (3); choose tag or path (4); refresh uncached data (5); pick the right call (7).
Links: frontend/dp-static-isr, react/data-fetching, frameworks/next-server-actions, frameworks/next-route-handlers.
1. **The Mug is still 800** (problem): the admin saved 900 and the page shows the old entry.
2. **updateTag** (technique): in `updatePrice` both tags expire, so the page and the list wait for 900. **Code**.
3. **revalidateTag** (technique): the CMS webhook marks both tags stale with `'max'`; one visitor gets the old copy, the next the new one. **Code**.
4. **By path** (technique): `revalidatePath('/products')` refreshes one page; a tag reaches every page that used the data. **Code**.
5. **refresh** (technique): the uncached cart badge updates; tagged entries do not. **Code**.
6. **After the write, never before** (case): revalidating first lets a reader store the old price again.
7. **Choosing** (solution): own write, someone else's write, uncached data, timer only.
8. **Recap** (recap).

### Group "Mutations & Requests"

**N15. `next-server-actions`: "Server Actions"** (order 15, intermediate)
Learn: write an action for a form (2); validate and return the answer (3); call one from an event handler (4); check the user in every action (5); update the screen after a write (6); redirect safely (7).
Links: react/server-components, react/forms, typescript/runtime-validation, backend/idempotency, backend/web-vulnerabilities, frameworks/next-forms.
1. **From click to database** (problem): an endpoint, a fetch and three states for one button.
2. **The action** (technique): `AddToCartForm` posts `productId=1`, `qty=2`. **Code**.
3. **Validate and return** (technique): `qty=99` comes back as `FormState`; `useActionState` shows `error` in one line. **Code** (2 blocks).
4. **Calling it without a form** (technique): a "Log out" button calls `logout` inside `startTransition`; a form is better when there is input. **Code**.
5. **A public endpoint** (case): a script posts to `updatePrice`; `requireAdmin()` stops it. **Code**.
6. **After the write** (technique): `refresh()` for the cart, `updateTag` for the price.
7. **redirect throws** (case): in `placeOrder`, a `redirect` inside `try/catch` is swallowed; call it last, outside. **Code**.
8. **One at a time** (idea): a client's actions queue; use them for writes, not reads; the 1 MB body limit.
9. **Recap** (recap): the next lesson builds a full form on this.

**N16. `next-forms`: "Forms in Depth"** (order 16, intermediate)
Learn: show an error next to its field (2); keep what the user typed (3); a pending submit button (4); pass an id with `bind` (5); update the screen before the server answers (6); submit from code (8).
Links: react/forms, frontend/native-forms, frontend/aria-basics, frontend/dp-optimistic-offline, backend/validation-errors.
1. **The form that forgets** (problem): in `Checkout` one bad field sends Ana back to an empty form.
2. **Field errors** (technique): `placeOrder` returns `fieldErrors.address`; the input points at the message. Read named fields: `Object.fromEntries` also holds `$ACTION_` fields. **Code** (2 blocks).
3. **Keep the values** (technique): React resets uncontrolled fields, so `values` comes back as `defaultValue`. **Code**.
4. **A pending button** (technique): `SubmitButton` calls `useFormStatus` inside the form. **Code**.
5. **Extra arguments with bind** (technique): `removeLine.bind(null, 1)` works without JavaScript; a hidden input is visible in the HTML. Both can be forged: the action takes the cart from the cookie. **Code**.
6. **Optimistic quantity** (technique): `CartLines` shows 3 Mugs at once while `changeQty` runs. **Code**.
7. **When it fails** (case): the action ends and the real quantity renders again by itself; an expected failure needs a message, a thrown one goes to the error boundary.
8. **Submit from code** (technique): the quantity select calls `requestSubmit()` on change. **Code**.
9. **Recap** (recap).

**N17. `next-route-handlers`: "Route Handlers"** (order 17, intermediate)
Learn: write a handler (2); read params and query (3); answer with the right status (4); check a webhook (5); cache what a handler reads (6); choose between a handler and an action (7).
Links: backend/methods-status-codes, backend/rest-design, backend/idempotency, frameworks/ex-why-express, frameworks/next-revalidation.
1. **Callers that are not your pages** (problem): the mobile app, the CMS and the load balancer need HTTP.
2. **route.ts** (technique): `GET /api/products` answers JSON. **Code**.
3. **Params and query** (technique): `RouteContext`, and `new URL(request.url).searchParams`. **Code**.
4. **Errors and status codes** (technique): bad JSON 400, unknown product 404. **Code**.
5. **The catalogue webhook** (case): check the secret, read `productId`, call `revalidateTag`. **Code**.
6. **Caching a GET** (technique): the handler is not cached; `getProducts()` with `'use cache'` is. **Code**.
7. **Action, handler or page read** (idea): a form, an outside caller and a page each take a different path.
8. **Recap** (recap).

**N18. `next-request-proxy`: "Request Data & Proxy"** (order 18, intermediate)
Learn: read cookies and headers (2); set a cookie (3); run code before a route (5); choose which paths it runs on (6); what does not belong in the proxy (8).
Links: backend/headers-cookies, frontend/browser-security, system-design/rate-limiting, frameworks/next-static-shell.
1. **Who is asking?** (problem): the same URL must answer differently for Ana.
2. **cookies and headers** (technique): `await cookies()` in `getCart`; the reading component needs a boundary. **Code**.
3. **Setting a cookie** (technique): `addToCart` creates `cartId`; rendering cannot. **Code**.
4. **Passing request data down** (idea): read once near the leaf, pass a plain value; one sentence on `draftMode()`.
5. **proxy.ts** (technique): no `sid`, so `/orders` redirects to `/login` before rendering. **Code**.
6. **The matcher** (technique): `/orders/:path*` and `/admin/:path*`; other paths skip it. **Code**.
7. **Redirects in config** (technique): a fixed old URL belongs in `next.config.ts`, not in the proxy. **Code**.
8. **Keep it thin** (case): a forged `sid` passes the proxy; the data layer catches it (forward link next-authentication). One sentence: it was `middleware.ts` before Next.js 16, with the codemod.
9. **Recap** (recap).

**N19. `next-authentication`: "Authentication & the Data Access Layer"** (order 19, advanced)
Learn: create a session at login (2); verify it once per request (3); put checks next to the data (4); why layouts and proxy are not enough (5); protect actions (6); log out (8).
Links: backend/sessions-tokens, backend/password-hashing, backend/app-authorization, backend/oauth-basics, system-design/authentication.
1. **Order 42 is one URL away** (problem): `/orders/42` answers anyone.
2. **Logging in** (technique): `login` checks the password, stores the hash of a new session id, sets `sid`. **Code**.
3. **verifySession** (technique): three components ask, React `cache` makes one query. **Code**.
4. **The Data Access Layer** (technique): `getOrder(42)` checks the owner and returns a small object. **Code**.
5. **Layers that are not enough** (case): the layout does not re-run on navigation; the proxy sees only that a cookie exists.
6. **Actions and handlers too** (technique): `updatePrice` calls `requireAdmin()` itself; a handler answers 401 instead of redirecting. **Code**.
7. **Back to where Ana was** (case): `?from=/orders/42`; accept only a local path, never a full URL or `//host`. **Code**.
8. **Logging out** (technique): delete the row, then the cookie. **Code**.
9. **Recap** (recap): one sentence says real projects often use an auth library, with the same layers.

**N20. `next-security`: "Security"** (order 20, advanced)
Learn: find the entry points (1); keep private data out of the payload (2); what Next checks for actions, and what it does not (3); set security headers (5); add a nonce CSP (6); weigh it against the static shell (7).
Links: frontend/browser-security, frameworks/ex-security, backend/web-vulnerabilities, system-design/rate-limiting, testing/security-testing, frameworks/next-authentication.
1. **Every door into the shop** (problem): forms, actions, handlers, URLs and scripts all reach the server or the page.
2. **What leaves the server** (technique): a whole user row passed as a prop lands in the page; `lib/dal.ts` returns a small object instead. **Code**.
3. **Built in for actions** (idea): Origin against Host, encrypted closures, the body limit; `allowedOrigins` behind a proxy. None of it replaces your own checks. **Code** (config).
4. **Handlers check for themselves** (technique): the webhook checks its secret; a handler that writes using the `sid` cookie needs its own CSRF defence, taught as general web practice (link web-vulnerabilities).
5. **Headers for every page** (technique): `headers()` sends HSTS, `nosniff`, `Referrer-Policy` and a static CSP, which needs `'unsafe-inline'` for scripts. **Code**.
6. **A nonce per request** (technique): `proxy.ts` makes the nonce and sets it on the request and the response; Next puts it on its scripts. The sample shows only the CSP and says the matcher must cover all pages. **Code**.
7. **Nonce or static shell** (case): a new nonce per request cannot sit in a prebuilt shell, so a nonce gives up Partial Prerendering; the shop keeps the shell. One sentence: SRI is experimental.
8. **A review with a script** (case): React escapes the text; raw HTML would not be; the weaker CSP is a second net only.
9. **Recap** (recap).

### Group "Assets & Metadata"

**N21. `next-images-fonts-scripts`: "Images, Fonts & Scripts"** (order 21, intermediate)
Learn: serve a sized image (2); allow remote images (3); load the main image early (4); self-host a font (5); delay a third-party script (7).
Links: frontend/core-web-vitals, frontend/lazy-loading, frontend/critical-rendering-path, frontend/browser-security.
1. **A 4 MB Mug** (problem): a camera photo in a 300-pixel card, and a page that jumps.
2. **next/image** (technique): the optimizer sends a small WebP; `width` and `height` hold the space. **Code**.
3. **Remote images** (technique): `images.shop.example` must be listed; others are refused. **Code**.
4. **fill, sizes and preload** (technique): the hero loads first, the rest when near. **Code**.
5. **next/font** (technique): the font is downloaded at build and served from the shop. **Code**.
6. **Swap** (idea): the fallback font shows first, then the web font.
7. **next/script** (technique): three strategies on a loading timeline. **Code**.
8. **One card, three fixes** (case): what the browser downloads for the product card before and after; sizes labelled illustrative.
9. **Recap** (recap).

**N22. `next-metadata-seo`: "Metadata & SEO"** (order 22, intermediate)
Learn: set a title and description (2); build metadata from data (3); why the read costs nothing extra (4); share previews (5); sitemap and robots (6).
Links: frontend/html-document, frontend/dp-csr-ssr, frameworks/next-use-cache.
1. **Every tab says "Shop"** (problem): search results and shared links show no product.
2. **The metadata object** (technique): root title and description, overridden by the page. **Code**.
3. **generateMetadata** (technique): product 1 gives "Mug"; never both forms in one segment. **Code**.
4. **One product, two readers** (idea): metadata and page share the cached `getProduct(1)`.
5. **Share images** (technique): `opengraph-image.tsx` draws the name and price; `metadataBase` completes the URL. **Code**.
6. **Sitemap and robots** (technique): products become entries; `/admin` is disallowed. **Code** (2 blocks).
7. **What a crawler receives** (case): the first HTML of the Mug page; robots rules are not access control.
8. **Recap** (recap).

### Group "Production"

**N23. `next-config-environment`: "Configuration & Environment"** (order 23, intermediate)
Learn: where configuration lives (2); which env file wins (3); build time against run time (4); fail early on a bad value (6); keep secrets out of the bundle (7).
Links: devops/ops-config-environments, devops/ops-secrets, typescript/runtime-validation, frameworks/ex-configuration.
1. **Works here, broken there** (problem): the same build with a missing `DATABASE_URL`.
2. **next.config.ts** (technique): the options used in this module, in one file. **Code**.
3. **Env files** (technique): the lookup order, first match wins. **Code** (`text`).
4. **NEXT_PUBLIC is baked in** (idea): one build promoted from staging keeps the staging value.
5. **Runtime values** (technique): `await connection()`, then `process.env`. **Code**.
6. **Validate at the start** (technique): a schema in `lib/env.ts` stops a bad deployment. **Code**.
7. **A leaked secret** (case): renaming a key to `NEXT_PUBLIC_…` ships it to every browser; rotate it.
8. **Recap** (recap).

**N24. `next-testing`: "Testing a Next.js App"** (order 24, intermediate)
Learn: pick the test level (2); test a client form (3); test an action as a function (4); test async pages in a browser (5); test against a production build (6).
Links: react/testing-components, testing/unit-tests, testing/test-doubles, testing/e2e-playwright, testing/locators-flakiness.
1. **What can a unit test render?** (problem): an async page is not supported by Testing Library in jsdom.
2. **Which tool for which part** (idea): functions and client components to Vitest, async pages to Playwright.
3. **A client component** (technique): `AddToCartForm` with a fake action shows its error. **Code**.
4. **An action** (technique): `addToCart` with `FormData` and a faked `lib/cart`; `qty=99` returns an error. **Code**.
5. **The page in a browser** (technique): open `/products/1`, add a Mug, the badge says 1. **Code**.
6. **Build, then test** (technique): dev does not prefetch or prerender like production, so CI runs `next build` and `next start`. **Code** (`bash`).
7. **Rules worth a test** (case): signed out on `/orders`, Ana on someone else's order, Ana calling `updatePrice`.
8. **Recap** (recap).

**N25. `next-performance`: "Performance"** (order 25, intermediate)
Learn: measure real visits (2); find a waterfall (3); see what is in the bundle (4); ship less client code (5); load a heavy part later (6).
Links: frontend/core-web-vitals, frontend/lazy-loading, frameworks/next-data-fetching, frameworks/next-images-fonts-scripts, frameworks/next-server-client.
1. **Slow, but where?** (problem): a slow Mug page could be the server, the bundle or an image; measure before changing.
2. **Real visits** (technique): `WebVitals` reports name, value and rating to `/api/vitals`. **Code**.
3. **Waterfalls** (technique): two reads in a row against two started together; one short reminder, then the link.
4. **Open the bundle** (technique): `npx next analyze` finds the 3D library in the first load (Next.js 16.1 or later). **Code** (`bash`).
5. **A smaller client boundary** (idea): moving `'use client'` down keeps formatting code on the server.
6. **next/dynamic** (technique): `MugViewer` loads when opened, with a fallback; `ssr: false` must sit in a client file. **Code**.
7. **Package options** (technique): `optimizePackageImports` and `serverExternalPackages`, and when to look for them. **Code**.
8. **The Mug page, before and after** (case): each fix matched to the vital it moves; numbers labelled illustrative.
9. **Recap** (recap).

**N26. `next-deployment`: "Deployment & Self-Hosting"** (order 26, intermediate)
Learn: what the build produces (2); keep only what the server needs (3); run it in a container (4); share state between instances (5); stream behind a proxy (6).
Links: devops/docker-multi-stage, devops/docker-pid1-healthcheck, devops/ops-proxies-tls, devops/ops-rolling-blue-green, system-design/cdn, frontend/frontend-builds.
1. **next dev is not a server** (problem): what a shopper must never hit.
2. **What next build makes** (idea): shells, server code and static files; a managed platform or your own Node server runs them.
3. **Standalone output** (technique): only the needed files; `public` and `.next/static` are copied by hand. **Code**.
4. **A container image** (technique): build stage and small run stage; no `.env` inside. **Code** (`dockerfile`).
5. **Two instances** (case): different memory caches and keys; shared `cacheHandler`, the same encryption key, a `deploymentId`. **Code**.
6. **Behind a proxy** (technique): nginx buffers the stream until `X-Accel-Buffering: no`; the load balancer calls `/api/health`. **Code**.
7. **One order, every piece** (case): Ana buys a Mug: proxy, shell, stream, action, revalidation.
8. **Recap** (recap): the next lesson watches it run.

**N27. `next-observability`: "Logging & Monitoring"** (order 27, intermediate)
Learn: run code at server start (2); record every server error (3); log without slowing the response (4); add traces (5); read a trace (6); watch navigations in the browser (7).
Links: backend/logging, backend/metrics-tracing, devops/ops-tracing, system-design/observability, frameworks/next-errors-not-found.
1. **Only Ana saw it** (problem): she reads out a digest; without logs nobody can find the error.
2. **instrumentation.ts** (technique): `register()` finishes before the first request; Node-only code sits behind `NEXT_RUNTIME` and a dynamic import. **Code**.
3. **Every server error** (technique): `onRequestError(error, request, context)` hands all three to the logger; the sample reads no fields of them. **Code**.
4. **after** (technique): `placeOrder` answers first and writes its log line afterwards; best effort, so not for emails that must arrive. **Code**.
5. **Traces** (technique): `registerOTel({ serviceName: 'shop-web' })` in `register`. **Code**.
6. **Reading a trace** (case): the root span, `render route (app)`, `generateMetadata` and `fetch …`; a slow database read is not among these default spans, so add your own (link ops-tracing).
7. **In the browser** (technique): `instrumentation-client.ts` runs before hydration and notes each route change. **Code**.
8. **From digest to cause** (case): digest, log line, trace, slow query; what to alert on is linked.
9. **Recap** (recap).

**N28. `next-pages-router`: "The Pages Router & Migration"** (order 28, intermediate)
Learn: read a `pages/` project (2); translate its data functions (3); translate static pages (4); find the new name for each API (5); run both routers together (6); move one page at a time (7).
Links: frontend/dp-csr-ssr, frontend/dp-static-isr, frameworks/next-use-cache, frameworks/next-layouts-templates, frameworks/next-dynamic-routes.
1. **An older shop** (problem): a job, a tutorial or an answer online shows `getServerSideProps`; which router is it?
2. **The pages folder** (idea): `_app` and `_document` wrap every page; `pages/api` holds endpoints. **Code** (`text`).
3. **getServerSideProps** (technique): `{ props }` for the page, against an async Server Component that reads by itself. **Code** (2 blocks).
4. **getStaticProps and getStaticPaths** (technique): `revalidate` and `paths`, against `'use cache'` with `cacheLife` and `generateStaticParams`. **Code** (2 blocks).
5. **A translation table** (idea): router hooks, head, API routes, layouts and 404, old name to new name.
6. **Both at once** (idea): `pages/` and `app/` in one project; crossing between them is a full page load, with no prefetch.
7. **Move one page** (technique): the old page becomes a `'use client'` file imported by `app/products/page.tsx`; then its hooks, then its data. **Code**.
8. **The order of work** (case): upgrade, root layout, metadata, pages one by one, hooks, data, styles; each stage can ship.
9. **Recap of the module** (recap): the shop from request to monitoring; names Vue as the next module.

## Tasks

Agents never run `npm run build`. Each task builds to `node_modules/.cache/next-<task>`.

### Task 1: Wire the module and the logo (`implementer`, test-first; no dependencies)

More than 4 files, but each change is one to three lines and they pass or fail together.

- [ ] **Failing tests first:** `src/ui/Icon.test.tsx:35` add `'nextjs'`; `src/app/accent.test.ts:29` add
  `nextjs: 'nextjs'`; `src/styles/tokens.test.ts:186` add `'nextjs'` to `brands`, `:190` to `tiled`, `:224-225` to the
  black-logo test and its name.
- [ ] **Make them pass:** `src/ui/Icon.tsx` import `siNextdotjs` and add `nextjs: siNextdotjs` to `brands`;
  `src/app/accent.ts` add `nextjs: 'nextjs'` to `MODULE_ICONS`; `src/styles/tokens.css` add
  `--brand-nextjs: #000000;` in both themes and `--brand-tile-nextjs: #e8e2d8;` in the dark block only.
- [ ] **`content/frameworks/_track.yaml`:** start the description with "Building interfaces with React, Next.js, Vue and
  Angular, …" and add between `react` and `vue`:

  ```yaml
    - id: nextjs
      title: "Next.js"
      groups: ["Getting Started", "Routing", "Rendering & Data", "Caching", "Mutations & Requests", "Assets & Metadata", "Production"]
  ```

- [ ] **`content/frameworks/react/testing-components.mdx:595`:** "The next module, Vue, builds the same shop with …"
  becomes "The next module, Next.js, turns this shop into a full-stack app. After it, Vue builds the same shop with …".
- [ ] **Docs:** `README.md:12` add "Next.js turning the React shop into a full-stack app" after the "three times"
  clause. `docs/authoring.md:542` change `tsx` (React) to: `tsx` (React; Next.js, plus `ts`, `json`, `bash`,
  `dockerfile`, `http`, `text`).
- [ ] **Test:** `npx vitest run src/styles src/ui src/app src/content-index`; `npx tsc -b --noEmit`; `npm run lint`;
  `npx vite build --outDir node_modules/.cache/next-1 --emptyOutDir`.

### Tasks 2-8: Lessons (`lesson-writer`; depend on Task 1; independent of each other)

Each writer reads `CLAUDE.md`, `docs/authoring.md`, this plan's shared reference and its own outlines, the template
`content/frameworks/react/server-components.mdx`, and the `##` headings of every lesson it links. It creates only its
own files in `content/frameworks/nextjs/`. If an outline needs an API that is not in the reference, the writer leaves
it out and says so in its report.

| Task | Lessons | Extra reading |
|---|---|---|
| 2 | N1 `next-why-nextjs`, N2 `next-file-routing`, N3 `next-layouts-templates`, N4 `next-navigation` | `react/react-routing` |
| 3 | N5 `next-dynamic-routes`, N6 `next-parallel-intercepting`, N7 `next-server-client`, N8 `next-data-fetching` | `frontend/dp-static-isr` |
| 4 | N9 `next-streaming-loading`, N10 `next-errors-not-found`, N11 `next-search-pagination`, N12 `next-static-shell` | `react/suspense-errors`, `frontend/dp-streaming-islands`, `backend/pagination` |
| 5 | N13 `next-use-cache`, N14 `next-revalidation`, N15 `next-server-actions`, N16 `next-forms` | `react/forms`, `frontend/dp-static-isr` |
| 6 | N17 `next-route-handlers`, N18 `next-request-proxy`, N19 `next-authentication`, N20 `next-security` | `backend/sessions-tokens`, `frontend/browser-security` |
| 7 | N21 `next-images-fonts-scripts`, N22 `next-metadata-seo`, N23 `next-config-environment`, N24 `next-testing` | `react/testing-components`, `frontend/core-web-vitals` |
| 8 | N25 `next-performance`, N26 `next-deployment`, N27 `next-observability`, N28 `next-pages-router` | `devops/docker-multi-stage`, `devops/ops-tracing`, `frontend/lazy-loading` |

**Test per task:** `npx vitest run src/content-index`; `node scripts/check-flows.mjs <the task's files>`;
`npx vite build --outDir node_modules/.cache/next-<task> --emptyOutDir`; the link check below, where only `next-` slugs
from unfinished tasks may be missing.

**Order:** Task 1 first (the facts are already checked). Then at most 5 writers at once: Tasks 2-6 start together, and
Tasks 7 and 8 each start as a slot frees up. While writers run, a content test may fail on another writer's
half-written file; each writer judges only its own files.

### Task 9: Link check (orchestrator; depends on Tasks 2-8)

- [ ] Run from the repo root; it must print nothing:

  ```bash
  grep -oh '](#/[a-z-]*/[a-z0-9-]*' content/frameworks/nextjs/*.mdx | sed 's|](#/||' | sort -u |
  while IFS=/ read -r track slug; do
    find "content/$track" -name "$slug.mdx" | grep -q . || echo "MISSING $track/$slug"
  done
  grep -n '](/' content/frameworks/nextjs/*.mdx   # links without the hash
  ```

### Task 10: Full verification (`tester`; depends on Task 9), then `reviewer`

## Verification

```bash
npm test
npx tsc -b --noEmit
npm run lint
npm run check:flows
npx vite build --outDir node_modules/.cache/next-final --emptyOutDir   # agents, instead of npm run build
ls content/frameworks/nextjs/*.mdx | wc -l                             # 28
grep -h '^order:' content/frameworks/nextjs/*.mdx | sort -u | wc -l    # 28
grep -L 'status: ready' content/frameworks/nextjs/*.mdx                # prints nothing
```

The user or the orchestrator runs `npm run build` once at the end, when no agent is working.

Manual check in `npm run dev`: the sidebar shows Next.js between React and Vue, with its logo readable in light and
dark (black on a light tile), 7 groups in order and `next-pages-router` last. Open `next-why-nextjs`,
`next-parallel-intercepting`, `next-search-pagination`, `next-static-shell`, `next-forms`, `next-security`,
`next-observability` and `next-pages-router` at 1280px and 390px: every Flow plays and steps, code is highlighted, and
`[id]` or `(.)` in prose renders as code. Click five links across tracks.

## Risks

- **API accuracy.** Nothing here is executed, and older Next.js habits are common. The reviewer greps for:
  `middleware.ts`, `next lint`, `priority` and `export const (dynamic|revalidate|runtime)` (allowed only where the text
  labels them old); `getServerSideProps`, `getStaticProps`, `next/router` and `next/head` (only in
  `next-pages-router`); `unstable_cache` (not allowed); one-argument `revalidateTag(`; un-awaited `params`,
  `cookies()` or `headers()`; `reset` used where `retry` is meant; fields read from `onRequestError`'s arguments.
- **Points the checked facts name but do not explain.** Keep the wording modest and let the reviewer check it: what
  `optimizePackageImports`, `serverExternalPackages` and `deploymentId` do (N25, N26), CSRF for cookie-based handlers
  (N20 step 4), and database reads being absent from the default spans (N27 step 6).
- **Suspense rules in samples.** A sample that reads a cookie, search params or uncached data with no boundary would fail
  a real build. Each such step shows the boundary or names it in the prose.
- **Security teaching.** Every action and handler sample that writes must check the user or a secret, or say that the
  check is left out. (`addToCart` works for guests through `cartId`; say so.) `NEXT_PUBLIC_` never carries a secret.
  `next-security` must not present the nonce CSP as working with the prerendered shell.
- **Duplication inside the module.** Compare N4 and N5 with N11 (search params), N15 with N16 (forms), N18 and N19
  with N20 (proxy, checks), N8 and N21 with N25 (waterfalls, images), N10 with N27 (digest). Each topic has one home;
  the other lesson links.
- **Duplication with other modules.** Compare N7, N9, N13, N14, N15, N16, N20, N25 and N27 with "Already taught"; cut a
  repeated concept to a link.
- **Drift between seven writers.** Check routes, tags, 800 to 900, cents, `sid` and `cartId` against the fixed domain;
  50 products appear only in N11. The `dp-static-isr` lesson uses the tag `product-mug`; that is its own example, and
  this module uses `product-1`.
- **MDX traps.** Bare `[id]`, `<Link>` or `{ id }` in prose; a file-name comment directly above `export`.

## Follow-ups (not in this change)

- `CLAUDE.md` is the user's file, so it is not edited. Suggested wording for its content rule: "the running examples are
  a shop (Frontend, Frameworks; the Next.js module turns the React shop into a full-stack app)".
- Back-links from `react/server-components` and `frontend/dp-static-isr` to the new lessons.
- A repo-wide content test that every `#/<track>/<slug>` link resolves.
