# Angular Module Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an "Angular" module after Vue in the Frameworks & Libraries track, with 17 full lessons that cover
modern Angular fundamentals on the same small shop as React and Vue. Every step teaches with one animated
`<Flow>`. Angular code blocks get syntax highlighting, and the track's text stops saying "React and Vue".

**Out of scope:** legacy-only material (NgModules as the main pattern, `*ngIf`/`*ngFor` as the main syntax,
`@Input()`/`@Output()` decorators as the main API; each gets one sentence where it matters), Angular Material,
NgRx, i18n, animations, the CLI's config files, a live Angular runtime in demos, and new components or kit
changes.

**Tech Stack:** MDX lessons, `<Flow>` (src/diagram/flow), `<Demo>` (plain JS), Shiki via `src/mdx/rehype-code.ts`.

## Decisions

Decisions made by the orchestrator (fixed):
- **Modern Angular only (v17-v19+)**: standalone components, `signal`/`computed`/`effect`, `@if`/`@for`/`@switch`,
  `input()`/`output()`/`model()`, `inject()`, `@defer`, and zoneless. This is what new apps use.
- **One `<Flow>` per step on the stage**: the user prefers animated flows (same as the Design Patterns modules).
- **At most 2 in-text plain-JS `<Demo>`s per lesson**, only where trying it by hand helps (there is no Angular runtime in the frame).
- **Slugs prefixed `ng-`**: slugs must be unique in the track, and this keeps them clear of React's and Vue's.
- **Five groups shaped like Vue's** and roughly 15 lessons.
- **Template lessons:** `content/backend/design-patterns/dp-singleton-factory.mdx` for the Flow style, and
  `content/frameworks/vue/vue-components.mdx` for the shop example, the voice, and the intro line that says the code is real but the demos are imitations.

Decisions made in this plan:
- **17 lessons instead of 15.** Forms get one lesson. Routing gets two: routes plus lazy loading, then guards plus resolvers. `@defer` shares a lesson with SSR because incremental hydration is built on `@defer`. Two routing lessons are clearer than one crammed lesson.
- **Groups:** `["Core", "Building Blocks", "Data & Forms", "Routing", "Rendering & Testing"]`. This follows Vue's five-group shape, with names that describe Angular's own split.
- **Lesson `order` runs 1-17 across the module**, the same as Vue (orders 1-15 with a `group` field).
- **Code fences:** use `angular-ts` for component classes that have an inline `template`, `angular-html` for templates on their own, and `ts` for plain TypeScript (services, routes, config, tests). With these grammars, the template syntax inside the class gets highlighted too.
- **API status wording:** if an API's stability changed across versions (`resource`, `httpResource`, `linkedSignal`,
  Signal Forms, zoneless, incremental hydration), the lesson says "in recent versions" and does not give a version number. If an API is still experimental, the lesson says so. This keeps the lessons from going stale.
- **Component names follow the current Angular style guide**: no `Component` suffix (`ProductCard`, file
  `product-card.ts`). The names then match the React and Vue lessons.
- **Flow node kinds:** components are `plain`, the lesson's subject is `pattern` (for example the signal, the injector or the guard), services are
  `worker`, the shop API is `server`, the user or browser is `client`, and storage is `db`. Use `zones` for injector levels and for the server and browser sides.

## Open questions (for the user)

1. Is 17 lessons OK? To get to 15, merge Routing with Guards & Resolvers and fold Pipes into Directives.
2. Signal Forms gets one step at the end of the Forms lesson and is marked experimental. Do you want more than that?

## Running example contract (every writer uses this)

- Products: `{ id: 'mug', name: 'Mug', price: 8 }`, `cap` "Cap" 12 and `pen` "Pen" 2 (dollars).
- Components: `App` (`app-root`), `ProductCard` (`app-product-card`, `product = input.required<Product>()`,
  `added = output<number>()`), `QtyPicker` (`app-qty-picker`, `qty = model(1)`), `CartBadge` (`app-cart-badge`).
  Later pages: `ProductList`, `ProductPage`, `CartPage`, `CheckoutPage`, `NotFound`.
- Cart state: in lessons 1-6 it lives in `App` as `lines = signal<CartLine[]>([])`, with `count` and `total` as
  `computed`. From lesson 7 on it lives in `CartService` (`providedIn: 'root'`, file `cart.service.ts`). The service keeps a private writable signal and exposes it read-only with `asReadonly()`, and it has `add(product, qty)`, `remove(id)`, `count` and `total`.
- API (the same endpoints as the Vue lessons): `GET /api/products`, `GET /api/products/:id` (`mug`/`cap`/`pen`; `nope` returns 404),
  `POST /api/orders`, `GET /api/reviews?product=<id>`.
- Routes: `''` goes to `ProductList`, `products/:id` to `ProductPage`, `cart` to `CartPage`, and `checkout` to `CheckoutPage` (lazy, guarded). `**` goes to `NotFound`.

## Global Constraints (every lesson)

- Path: `content/frameworks/angular/<slug>.mdx`. Frontmatter: `title`, `order`, `group`, `summary`, `minutes`, `level`, `status: ready`, and a `learn` list of 4-6 items.
- 8-9 `##` steps. Each step has one `<StepMeta short kind>` and **one `<Flow>`** (4-8 hops; narrate why, not only what).
- At most 3 code blocks of 15 lines each, and at most 2 in-text `<Demo>`s (each `html`/`css`/`js` string is at most 20 lines).
- MDX: Angular's `{{ }}`, `@if (...) {`, `[prop]`, `(event)` and `<ng-content>` go in backticks or fences in prose,
  **never bare**. No bare `{A, B}`. Never put a `//` line directly above an `export`. No double quotes inside attribute values.
- The intro links back to what React and Vue already taught (props down, events up, and so on) and does not re-teach it.
- Content is original writing. Facts must be accurate for current Angular (see the API status decision).
- Parallel writers do not run `npm run build`. They run the commands in Verification (scratch outDir).

## Review Focus

1. The Angular facts: `@for` requires `track`, `model()` with `[( )]`, OnPush plus signal semantics, what triggers change detection without zone.js, functional guards returning `UrlTree`/`RedirectCommand`, `httpResource` cancelling a stale request, and that hydration needs DOM structure that matches the server's.
2. No unescaped `{{`, `{` or `<ng-...>` in prose (an MDX crash, or the text disappears).
3. Flows: no overlaps (`check:flows`), labels of 20 characters or fewer, and a narration note on every hop.
4. The shop contract is the same across all 17 lessons (names, prices, endpoints, `CartService` from lesson 7 on).

---

## Lessons

| # | Slug | Title | Group | Summary |
|---|---|---|---|---|
| 1 | ng-components-templates | Components & Templates | Core | Standalone components, template bindings and bootstrapping the shop. |
| 2 | ng-signals | Signals | Core | `signal`, `computed` and `linkedSignal`: state the template can track. |
| 3 | ng-control-flow | Control Flow | Core | `@if`, `@for` with `track`, `@switch` and `@let` in templates. |
| 4 | ng-inputs-outputs | Inputs, Outputs & model() | Core | Signal inputs down, outputs up, and two-way binding with `model()`. |
| 5 | ng-content-projection | Content Projection | Core | `ng-content` slots, `ng-template` blueprints and content queries. |
| 6 | ng-lifecycle-effects | Lifecycle & Effects | Building Blocks | Lifecycle hooks, `DestroyRef`, `effect()` and render hooks. |
| 7 | ng-dependency-injection | Dependency Injection & Services | Building Blocks | `inject()`, the injector tree and a shared `CartService`. |
| 8 | ng-directives | Directives | Building Blocks | Attribute directives, host bindings, structural directives and composition. |
| 9 | ng-pipes | Pipes | Building Blocks | Built-in and custom pipes, pure vs impure, and the async pipe. |
| 10 | ng-forms | Forms | Data & Forms | Template-driven and reactive forms, validation, and Signal Forms. |
| 11 | ng-http-resources | HttpClient & Resources | Data & Forms | `HttpClient`, interceptors, `resource()` and `httpResource`. |
| 12 | ng-rxjs-interop | RxJS & Signals | Data & Forms | Observables, operators, `toSignal`/`toObservable` and clean-up. |
| 13 | ng-routing | Routing & Lazy Routes | Routing | Routes, links, params as inputs, child routes and lazy loading. |
| 14 | ng-guards-resolvers | Guards & Resolvers | Routing | Functional guards, redirects, `canMatch`, `canDeactivate` and resolvers. |
| 15 | ng-change-detection | Change Detection, OnPush & Zoneless | Rendering & Testing | How Angular knows what to re-render, and why signals make zone.js optional. |
| 16 | ng-defer-ssr | @defer, SSR & Hydration | Rendering & Testing | Deferred blocks, server rendering, hydration and incremental hydration. |
| 17 | ng-testing | Testing Angular Components | Rendering & Testing | TestBed, signal inputs, fake services, HTTP and routes, and the end of the track. |

Planned steps (the writer may merge or split one step if the material needs it, keeping 8-9 steps):

1. **Components & Templates:** A component is a class plus a template · Standalone components and `imports` ·
   Bootstrapping with `bootstrapApplication` and `appConfig` · Interpolation · Property binding · Event binding ·
   Class and style bindings · Template reference variables · Recap: the shop's first tree.
2. **Signals:** Who tells the view a value changed · `signal()`: call to read, `set` to write · `update()` and
   immutable arrays · `computed()`: derived, cached, lazy · Only what you read is tracked · The template is a
   consumer · `linkedSignal`: writable, but resets with its source · Equality and `untracked()` · Recap: the cart as signals.
3. **Control Flow:** Templates need branches and lists · `@if` / `@else if` / `@else` · `@if (x; as y)` ·
   `@for` and why `track` is required · `track p.id` vs `$index`: what moves in the DOM · `@empty` and `$index`,
   `$first`, `$last`, `$count` · `@switch` · `@let` · Recap (and the `*ngIf`/`*ngFor` you will still meet).
4. **Inputs, Outputs & model():** Data down, events up, in Angular · `input()` and `input.required()` · Transforms
   and aliases · Inputs are read-only signals · `output()` and `emit` · Listening in the parent with `$event` ·
   `model()`: two-way binding · `[(qty)]` on `QtyPicker` · Recap (+ the legacy decorators).
5. **Content Projection:** A Card that does not know its contents · `ng-content` · Multiple slots with `select` ·
   Fallback content · The parent owns projected content · `ng-template`: a blueprint that is not rendered ·
   `ngTemplateOutlet` with context · `contentChild()` / `contentChildren()` · Recap.
6. **Lifecycle & Effects:** Create, check, destroy · Constructor vs `ngOnInit` · `ngOnChanges` vs a `computed`
   from inputs · `ngOnDestroy` and `DestroyRef` · `effect()`: side effects from signals · When not to use an
   effect · `viewChild()` and the rendered DOM · `afterNextRender` / `afterRenderEffect` · Recap: save the cart to localStorage.
7. **Dependency Injection & Services:** Sharing a cart between distant components · `@Injectable({ providedIn: 'root' })`
   · `inject()` · `CartService` with a private writable signal and a public read-only one · The injector tree: root, route, component ·
   Component providers: one instance per component · `InjectionToken` for config · `useClass` / `useValue` /
   `useFactory` and swapping for tests · Recap.
8. **Directives:** Behaviour on existing elements · Class/style bindings vs `NgClass`/`NgStyle` · Writing
   `[appHighlight]` · `host` bindings and listeners · Directive inputs · `ElementRef` and when to avoid it ·
   Structural directives and `ng-template` · `hostDirectives` composition · Recap.
9. **Pipes:** Formatting in the template · `currency`, `date`, `number`, `percent` · Arguments and chaining ·
   A custom `@Pipe` · Pure pipes run only on new input · Impure pipes and their cost · The `async` pipe · Pipe or
   `computed`? · Recap.
10. **Forms:** Two (now three) ways to build a form · Template-driven: `FormsModule` and `ngModel` · Control
    states (touched, dirty, valid) and errors · Reactive: `FormGroup`/`FormControl` in the class · Typed forms
    and `NonNullableFormBuilder` · Validators, custom and cross-field · `FormArray` for dynamic lines · Submitting
    to `/api/orders` while pending · Signal Forms (experimental) and which to choose.
11. **HttpClient & Resources:** Talking to the shop API · `provideHttpClient(withFetch())` · `http.get<Product[]>`
    returns a cold Observable · Errors: `HttpErrorResponse` and retry · Functional interceptors · `resource()`:
    value, status, error as signals · `httpResource` driven by a product id signal · Changing the id cancels the
    old request · Recap.
12. **RxJS & Signals:** Streams vs values · Subscribe and unsubscribe · `map`, `filter`, `debounceTime` · `switchMap`
    for search-as-you-type · `toSignal()` · `toObservable()` · `takeUntilDestroyed()` · `rxResource` and when to
    stay in RxJS · Recap.
13. **Routing & Lazy Routes:** One page, many URLs · `Routes` and `provideRouter` · `router-outlet`, `routerLink`,
    `routerLinkActive` · Params as inputs (`withComponentInputBinding`) · `Router.navigate` · Child routes and
    layouts · `loadComponent` · `loadChildren` and route providers · Redirects, `**` and 404.
14. **Guards & Resolvers:** Code before a route opens · `canActivate` as a function · Redirect with
    `UrlTree`/`RedirectCommand` · `canMatch`: pick a route without loading code · `canDeactivate`: unsaved
    checkout · Resolvers: data before the page · Resolved data as inputs · Guards are UX, not security (the
    server checks) · Recap: the navigation lifecycle.
15. **Change Detection, OnPush & Zoneless:** Checking the tree to sync the view · zone.js patches async APIs ·
    Default: check everything · `OnPush`: skip unless inputs, events or signals · Mutating an input under OnPush:
    the stale view · Signals mark exactly the views that read them · Zoneless: what notifies Angular now ·
    Migrating: `markForCheck`, `async`, the `setTimeout` trap · Recap.
16. **@defer, SSR & Hydration:** Not everything must load first · `@defer` with `@placeholder`/`@loading`/`@error`
    · Triggers: viewport, idle, interaction, hover, timer, `when` · `prefetch` · SSR: HTML first · Hydration
    reuses the server DOM · Event replay · Incremental hydration with `hydrate on` · Browser-only code and recap.
17. **Testing Angular Components:** Test what the user sees · `TestBed` and `ComponentFixture` · Query and click
    the DOM · `componentRef.setInput` and `whenStable` · Fake a service with `providers` · `HttpTestingController`
    · `RouterTestingHarness` · Angular Testing Library (and the CLI's test runner) · Recap: the end of the track.

Demo ideas (optional, plain JS): signal/computed in 15 lines (2), `track` by id vs index (3), a pure pipe memo (9),
an OnPush stale view (15).

---

## Tasks

### Task 1: Module entry (orchestrator, one small edit, do this first)
**Files:** `content/frameworks/_track.yaml`
- [ ] Add the module after `vue`:
  ```yaml
    - id: angular
      title: "Angular"
      groups: ["Core", "Building Blocks", "Data & Forms", "Routing", "Rendering & Testing"]
  ```
  Also change the description to `"Building interfaces with React, Vue and Angular: components, state, data and testing."`
- [ ] **Test:** `npx vitest run src/content-index` passes. The module shows as "coming soon" in `npm run dev`.

### Task 2: Angular highlighting (`implementer`, independent)
**Files:** `src/mdx/rehype-code.ts`, `src/mdx/__fixtures__/angular-lang.mdx` (new), `src/mdx/code-blocks.test.tsx`, `docs/authoring.md`
- [ ] Failing test, modelled on the `vue` test: an `angular-ts` fence (a component with an inline template that uses `@if`) and an `angular-html` fence each render a `pre.shiki[data-lang=…]` with more than 5 styled spans.
- [ ] Add `'angular-html', 'angular-ts'` to `CODE_LANGS`. Add both to the "Code blocks" list in `docs/authoring.md`.
- [ ] Optionally extend the frameworks fence case in `content-lint.test.ts` line ~120 with an `angular-ts` fence.
- [ ] **Test:** `npx vitest run src/mdx src/content-index`, and `npx vite build --outDir <scratch> --emptyOutDir`.
- [ ] If Shiki's JS regex engine cannot compile these grammars, report it and stop. The fallback (orchestrator):
  writers use `ts` and `html`.

### Task 3: Cross-lesson text (`lesson-writer`, independent)
**Files:** `content/frameworks/vue/vue-testing.mdx`, `content/frameworks/react/component-model.mdx`, `README.md`, `CLAUDE.md`
- [ ] `vue-testing.mdx`: the ending no longer ends the track. It hands over to the Angular module: the same shop, built a third way.
- [ ] `component-model.mdx` intro: the track covers React, Vue and Angular.
- [ ] `README.md` and `CLAUDE.md`: wherever the Frameworks track names React and Vue, add Angular (wording only).
- [ ] **Test:** `npx vitest run src/content-index`. Grep `content/frameworks README.md CLAUDE.md` for "React and Vue" and update any leftovers.

### Tasks 4-8: Lessons (`lesson-writer`, one agent per batch, independent of each other; each depends on Task 1)
Each writer follows the Global Constraints, the running example contract and the two template lessons. Lesson 17's
last step ends the Frameworks & Libraries track.

| Task | Lessons (orders) |
|---|---|
| 4 (Batch A) | ng-components-templates (1), ng-signals (2), ng-control-flow (3), ng-inputs-outputs (4) |
| 5 (Batch B) | ng-content-projection (5), ng-lifecycle-effects (6), ng-dependency-injection (7), ng-directives (8) |
| 6 (Batch C) | ng-pipes (9), ng-forms (10), ng-http-resources (11) |
| 7 (Batch D) | ng-rxjs-interop (12), ng-routing (13), ng-guards-resolvers (14) |
| 8 (Batch E) | ng-change-detection (15), ng-defer-ssr (16), ng-testing (17) |

- [ ] **Test per batch:** `npx vitest run src/content-index` (limits, StepMeta, learn), `npm run check:flows` (no
  overlaps), and `npx vite build --outDir <scratch>/<batch> --emptyOutDir`.

**Waves (5 agents at most):** Task 1 first. Wave 1: Tasks 2, 3, 4, 5, 6. Wave 2: Tasks 7, 8. No two tasks share a file.

## Verification (after all tasks, a single agent)

```bash
npm test
npx tsc -b --noEmit
npm run lint
npm run check:flows
npm run build
```

Manual check in `npm run dev`:
- The Angular module appears after Vue with five group headings in order.
- Open every lesson. Each step's Flow plays, and Replay, Pause and Step work.
- Code blocks are highlighted in light and dark themes, including the template syntax inside `angular-ts`.
- Demos run.
- Next on `vue-testing` leads to `ng-components-templates`.
- `ng-testing` is the last lesson in the track.

## Risks

- **MDX vs Angular syntax:** a bare `{{ x }}`, `@if (a) {` or `<ng-content>` in prose crashes the page or silently drops text. The reviewer greps for `{{` and `<ng-` outside fences and backticks.
- **Fast-moving APIs:** the stability labels for `resource`/`httpResource`/`linkedSignal`/Signal Forms/zoneless/incremental hydration change between versions, and so does the CLI's default test runner. Keep the "recent versions" wording and check it against angular.dev.
- **Shiki grammars** (`angular-ts` embeds `angular-html` and its expression grammars) may fail under the JS regex engine or make the build noticeably bigger or slower. Task 2 has a fallback.
- **Consistency across parallel writers:** lessons refer back to each other ("in Signals we…"), but the writers cannot see each other's files. The contract above is the shared source; the final review checks names and cross-references.
- **Volume of flows:** about 150 Flows. Box overlaps and labels over 20 characters are the likely failures, and `check:flows` catches only layout problems, not whether the narration is correct.
