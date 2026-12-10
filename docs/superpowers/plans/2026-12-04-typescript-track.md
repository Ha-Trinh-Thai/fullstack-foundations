# TypeScript Track Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a seventh track, **TypeScript** (`content/typescript/`, `order: 7`, after Testing), that runs from the
checker's fundamentals to type-level programming. It has 4 modules and 30 lessons, and 11 of them (37%) are
`level: advanced`. The running example is the shop: products, cart, orders and the Express + `pg` API. The track is
wired like `testing`: a colour, an icon, the code-track limits and a `<Flow>` on every step.

**Out of scope:** re-teaching `frontend/tooling/typescript-basics` (it is linked; its intro only gets one forward
sentence). No changes to `Flow`, the reader, the content index or components beyond the wiring in Task 1. No new
highlight languages. No claims about TypeScript 6/7 release dates or benchmarks beyond the facts sheet.

**Tech stack:** MDX lessons with one `<Flow>` per step (`src/diagram/flow/Flow.tsx`), `_track.yaml` with module
`groups`, `src/content-index/lesson-limits.ts`, design tokens, `lucide-react` 1.81 icons.

## Decisions

- **Track id `typescript`; modules `ts-foundations`, `types-in-practice`, `advanced-types`, `tooling-scale`.** These
  ids are short and readable, and the user's "Session" means a track here. All 30 slugs below were checked and
  collide with no file in `content/`.
- **Code-track rules, like Testing:** at most 3 code blocks of 15 lines and 2 in-text demos, and a `<Flow>` on every
  step. The subject is code, and the caller asked for these rules. No demos are planned, because types do not run in
  a browser frame.
- **Colour: ochre/amber, not TypeScript blue.** Light `--track-typescript: #b8860b`, `--track-text-typescript: #7d5a06`
  (about 5.6:1 on `--card` `#f8f0e6`). Dark: `#e0b450` for both (about 8:1 on the dark `--card` `#26231e`). Hue
  about 43° is the widest gap left among the six tracks (green 110°, orange 18°, teal 150°, violet 260°, blue 200°,
  raspberry 330°). A blue or indigo would sit next to frameworks `#2f7fa8` or, in dark mode, system-design `#b79ae0`.
- **Icon: `braces`** (lucide `Braces`, confirmed in `node_modules/lucide-react` 1.81; `FileCode2` is not exported
  there). It is not used by any other track.
- **Four modules, levels rising:** Foundations (7, beginner/intermediate), Types in Practice (6, intermediate),
  Advanced Types (9; 8 advanced), Tooling & Scale (8; 3 advanced). The advanced share is 11/30.
- **Merges to stay at 30:** "unknown & errors" and "typing async" become one lesson (`errors-async`). "Compiler
  performance" and "project references/monorepos" become one (`build-performance`). "Typing JS libraries" is a
  step of `modules-declarations`. "Discriminated unions & exhaustiveness", "satisfies" and "const type params" are
  one lesson (`exhaustiveness-satisfies`). Discriminated-union basics live in `unions-intersections`.
- **Overlap with `frontend/tooling/typescript-basics`:** that lesson already teaches erasure, object types, unions
  with a first narrowing, a small generic, `unknown` vs `any`, strict mode and `tsc --noEmit`. `how-ts-checks` names
  it in its intro as the prerequisite. Lessons that go deeper on one of its steps link it in one sentence. Task 2 adds
  one sentence to the end of its intro pointing at `#/typescript/how-ts-checks`.
- **Shop types are fixed in one reference sheet** (below), so that 9 writers and the reviewer agree. It uses
  `CartItem`, as the request names it. `typescript-basics` used `CartLine`, and `how-ts-checks` mentions the rename
  in one clause.
- **Only verifiable version facts.** Every TypeScript, Node and library fact a writer may state is in the facts sheet
  with its version. Anything else stays without a version, or is left out.
- **Template:** `content/testing/automation-testing/unit-tests.mdx` (code plus a Flow on every step).
- **CLAUDE.md wording is changed in Task 1 only after the user confirms** (see Open questions), the same as in the
  Testing plan.

## Open questions

1. **CLAUDE.md edit.** The orchestrator asks the user to confirm before Task 1 edits `CLAUDE.md` (lines 4, 33-34 and 37). If the
   user says no, skip that file and do everything else.

## Shared reference for all writers

### The shop in types (use exactly these; introduce any other type in the lesson's own prose)

```ts
type Product = { id: number; name: string; cents: number; stock: number };
type CartItem = { readonly product: Product; qty: number };          // qty: whole number 1-10
type OrderStatus = 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';
type Order = { id: number; status: OrderStatus; items: CartItem[]; totalCents: number; createdAt: Date };
```

- Products: **Mug** (id 1, 800 cents), **Cap** (id 2, 1200), **Tote** (id 3, 2000). Money is always integer **cents**.
- Order moves: `pending → paid → shipped → delivered`; `cancelled` from `pending` or `paid`; `refunded` from
  `delivered`. Every other move is invalid.
- Payment union (used in `unions-intersections`, `exhaustiveness-satisfies`):
  `{ kind: 'card'; last4: string } | { kind: 'paypal'; email: string } | { kind: 'giftCard'; code: string }`.
- Events (used in `template-literal-types`, `variance-assignability`, `mapped-types`): `order:paid`, `order:shipped`,
  `order:cancelled`, each with `{ orderId: number }` plus kind-specific fields.
- Branded ids (introduced in `branded-types`; later lessons may use them): `ProductId`, `OrderId`, `Cents`.
- API: `GET /products`, `GET /products/:id`, `POST /cart/items`, `POST /orders` (201), `GET /orders/:id`,
  `PATCH /orders/:id`; Postgres through `pg` (`pool.query`). Web shop: React (product page, cart, checkout).
- Monorepo (used in `build-performance`, `typing-express-api`, `declaration-emit`): packages `shared-types`, `web`,
  `api`, and a published `@shop/sdk`.

### Version and tool facts (state them this way; leave out any version not listed here)

| Topic | Facts to use |
|---|---|
| TS 4.x features still relevant | 4.1 template literal types, key remapping `as`, recursive conditional types; 4.4 `useUnknownInCatchVariables` (part of `strict`), `exactOptionalPropertyTypes`; 4.5 `Awaited`, tail-recursive conditional types (depth up to about 1000); 4.7 `in`/`out` variance annotations, `infer X extends C`, `node16`/`nodenext` resolution; 4.9 `satisfies` |
| TS 5.0 | standard decorators (`experimentalDecorators` still used by Angular and NestJS), `const` type parameters, `moduleResolution: "bundler"`, `verbatimModuleSyntax` |
| TS 5.2-5.4 | 5.2 `using` / `await using` (needs `Symbol.dispose` at runtime and `esnext.disposable` in `lib`); 5.3 import attributes; 5.4 `NoInfer<T>`, narrowing kept in closures created after the last assignment |
| TS 5.5 | inferred type predicates (for example `arr.filter(x => x !== undefined)`), `isolatedDeclarations`, regex syntax checking, narrowing of `obj[key]` when both are constant |
| TS 5.6-5.9 | 5.6 errors on always-truthy or always-nullish checks, `--noUncheckedSideEffectImports`; 5.7 `--rewriteRelativeImportExtensions`, errors on never-initialized variables; 5.8 `--erasableSyntaxOnly`, `--module node18`; 5.9 `import defer`, `--module node20`, a shorter `tsc --init` |
| The native port | In March 2025 the TypeScript team announced a port of the compiler to Go, planned as **TypeScript 7**, with previews on npm as `@typescript/native-preview` (command `tsgo`). The team reported roughly 10x faster checks on large codebases. TypeScript 6.0 is described as a bridge release with deprecations. **No release dates**; say "check the TypeScript blog for the current status". |
| Node | Node can run `.ts` files by stripping types (`--experimental-strip-types` from 22.6; on by default from 23.6 and 22.18). Only erasable syntax works, so no `enum`, no `namespace` with code and no parameter properties. That is what `erasableSyntaxOnly` enforces. No type checking happens. |
| Strict family | `strict` turns on `noImplicitAny`, `strictNullChecks`, `strictFunctionTypes`, `strictBindCallApply`, `strictPropertyInitialization`, `noImplicitThis`, `useUnknownInCatchVariables`, `alwaysStrict` (and newer members as they are added). It does **not** turn on `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` or `noImplicitOverride`. |
| Compiler | phases: scanner, parser (AST), binder (symbols, flow nodes), checker, emitter (JS, `.d.ts`, source maps); the editor uses the language service (`tsserver`). Diagnostics: `--extendedDiagnostics`, `--generateTrace <dir>` plus `@typescript/analyze-trace`. Build: `incremental` (`.tsbuildinfo`), `composite` + `references` + `tsc -b` (this site's own `npx tsc -b`). Error 2589 "Type instantiation is excessively deep and possibly infinite"; 2590 "Expression produces a union type that is too complex to represent" |
| Transpile-only tools | esbuild, SWC and Babel strip types one file at a time and never check them. Vite uses esbuild for this in dev. `isolatedModules` flags code they cannot compile alone. |
| Zod (v4) | `z.object`, `z.string()`, `z.number().int().min(1).max(10)`, `z.enum([...])`, `z.coerce.number()`, `.transform`, `.brand<'OrderId'>()`, `z.infer<typeof S>` (= `z.output`), `z.input`, `S.parse` (throws), `S.safeParse` → `{ success: true, data }` or `{ success: false, error }` |
| Valibot | `import * as v from 'valibot'`; `v.object`, `v.pipe(v.number(), v.integer(), v.minValue(1))`, `v.picklist([...])`, `v.InferOutput<typeof S>`, `v.safeParse(S, x)` → `{ success, output, issues }`; modular, tree-shakable functions give small bundles |
| Standard Schema | a shared interface (`~standard` property) implemented by Zod, Valibot and ArkType, so libraries can accept any of them |
| Express (`@types/express`) | `Request<Params, ResBody, ReqBody, ReqQuery>`, `Response<ResBody>`, `RequestHandler`, `ErrorRequestHandler`; route-string params typed by `RouteParameters`; augment with `declare global { namespace Express { interface Request { user?: … } } }`; Express 5 forwards a rejected promise from an async handler to the error handler |
| `pg` (`@types/pg`) | `pool.query<Row>(text, values)` → `QueryResult<Row>` with `rows: Row[]`. The type argument is **not** checked against the SQL. `int8` (bigint) and `numeric` come back as **strings** by default. |
| React (`@types/react`) | `ReactNode`, `ComponentProps<'button'>`, `ChangeEvent<HTMLInputElement>`, `FormEvent<HTMLFormElement>`, `useState<Product \| null>(null)`, `useReducer` with a union of actions, `createContext<T \| null>(null)`; a generic arrow component in `.tsx` is written `<T,>` |
| Type testing | `// @ts-expect-error` fails the build if the next line has **no** error (`@ts-ignore` does not); Vitest `expectTypeOf(x).toEqualTypeOf<T>()`, `.returns`, `.parameter(0)`, `assertType<T>(x)`, run with `vitest --typecheck` on `*.test-d.ts` files (based on the `expect-type` library); tsd: `expectType<T>(x)`, `expectError(x)` in `index.test-d.ts` |
| Publishing | `declaration`, `declarationMap`, `emitDeclarationOnly`; `package.json` `exports` with a `types` condition listed first; `@arethetypeswrong/cli` (`attw --pack`) checks a package for ESM/CJS type mismatches; `isolatedDeclarations` makes exports carry explicit types, so other tools can emit `.d.ts` per file without the checker |
| Linting | typescript-eslint rules `no-floating-promises`, `no-misused-promises`, `no-explicit-any`, `switch-exhaustiveness-check` |
| Migration | `allowJs`, `checkJs`, `// @ts-check`, JSDoc `@param {Product} p`, `@typedef`; Airbnb's `ts-migrate` exists as a codemod (name it only, no claims about it) |

### Flow and MDX rules

- One `<Flow label w={24} h nodes hops />` right after each step's `<StepMeta>`; `h` 8-12; 4-8 hops; at most
  6-8 nodes; at least 2.5 units between boxes a message travels between; message labels of 20 characters or
  fewer. Each `note` says **why**, and agrees with the prose.
- **What a Flow shows in this track: values and types moving through the checker.** Node names and kinds:
  `editor` (client), `source.ts` or a file name (plain), `tsc` / `checker` (worker), `emitter` (worker),
  `output.js` (plain), `Node` / `browser` (server / client), `web shop` (client), `shop API` (server),
  `orders db` (db), `payment provider` (external). Use `kind: 'interface'` (dashed) for a type declaration
  (`Product`, `OrderStatus`). The lesson's subject (a conditional type, a brand, `satisfies`) is `kind: 'pattern'`.
  Hops: `request` = a value or argument passed; `data` = an inferred or computed type travelling (label it with
  the type, for example `'pending' | 'paid'`); `response` = assignable / check passes; `error` = a type error (label
  it with a short reason); `{ at }` = the checker working inside one node. Tags hold the current type of a node
  (`string`, `never`, `OrderId`). Use `tag` to show narrowing step by step.
- Generics, braces and angle brackets in **prose** go in backticks: `Array<T>`, `{ id: number }`, `T extends U`.
  An inline span with a backtick inside (template literal types) needs a double-backtick span:
  ``` `` `order:${OrderStatus}` `` ```. Never a bare set like `{A, B}`; no double quotes inside attribute values;
  `\'` inside `'…'` strings; no `//` comment line directly above an `export`. Inside Flow props (JS strings) `<T>`
  and braces are fine.
- Code fences: `ts`, `tsx`, `json`, `bash`, `js` (all highlighted). 3 blocks at most, 15 lines each at most. Write
  errors as `// error: <short paraphrase>`; quote a compiler message exactly only when it is in the facts sheet.
- Links: `[TypeScript Basics](#/frontend/typescript-basics)`, `[Promises & async/await](#/frontend/promises-async)`,
  `[Modules & Bundlers](#/frontend/modules-bundlers)`, `[Validation & Errors](#/backend/validation-errors)`,
  `[Repository & Unit of Work](#/backend/dp-repository-uow)`, `[Unit Tests with Vitest](#/testing/unit-tests)`,
  React lessons `#/frameworks/state-props`, `#/frameworks/state-management`, `#/frameworks/forms`; within the track
  `#/typescript/<slug>`. Writers check the exact title of a linked lesson in its frontmatter.
- Frontmatter: `title`, `order`, `group`, `summary`, `minutes`, `level`, `status: ready`, `learn` (4-6 items,
  each pointing at the step that first teaches it). Quote strings that contain `:` or `&`.

## Track file

`content/typescript/_track.yaml`:

```yaml
title: TypeScript
description: "TypeScript from how the checker thinks to type-level programming: inference, narrowing, generics, advanced types and tooling at scale."
color: typescript
order: 7
modules:
  - id: ts-foundations
    title: "Foundations"
    groups: ["The Checker", "Shaping Data"]
  - id: types-in-practice
    title: "Types in Practice"
    groups: ["Reusable Types", "Boundaries"]
  - id: advanced-types
    title: "Advanced Types"
    groups: ["Type Operators", "Soundness & Safety", "Type-Level Programming"]
  - id: tooling-scale
    title: "Tooling & Scale"
    groups: ["The Compiler", "Real Codebases"]
```

## Lessons

Every step has one `<StepMeta short kind />` and one `<Flow>`. Step lines give **title** (kind): content.
**Code** marks a step with a code block (at most 3 per lesson). Writers may adjust step titles slightly. Slugs,
orders, groups, levels and summaries stay fixed, because other lessons link to them. Every lesson has 9 steps;
7-10 are allowed.

### Module `ts-foundations` (7 lessons)

#### Group "The Checker"

**F1. `how-ts-checks`: "How the Checker Thinks" (order 1, beginner, 13 min)**
Summary: "What tsc really does with your code: types as sets of values, structural assignability, erasure, and why a passing check is a promise, not proof."
Intro: the track opener. It names [TypeScript Basics](#/frontend/typescript-basics) as the prerequisite, mentions `CartLine` → `CartItem`, and explains the Flow controls.
1. **The total that was a string** (problem): `totalCents` arrives as `"2000"` in JSON and `+` concatenates; what types can and cannot catch.
2. **Types are sets of values** (idea): `number`, the literal `800`, `never` (empty), `unknown` (everything); assignable means subset.
3. **Structural, not nominal** (idea): any object with the right shape fits; a product id and an order id are both `number` (forward link `branded-types`). **Code**.
4. **What tsc does** (technique): parse → check → emit; the editor runs the same checker (link `compiler-pipeline`).
5. **Erasure** (idea): the output is plain JS; `as` changes nothing at runtime.
6. **Fresh object literals** (technique): excess-property checks apply to literals, not to variables. **Code**.
7. **Sound enough, by design** (idea): the known holes: `any`, `as`, array indexing, method bivariance (forward links).
8. **Reading an error** (case): read an "is not assignable" chain from `Order` → `items` → `qty` from the bottom up.
9. **Recap** (recap).

**F2. `inference-widening`: "Inference & Widening" (order 2, beginner, 13 min)**
Summary: "How TypeScript works out the types you never wrote: literal widening, as const, contextual typing, return inference, and when an annotation still pays."
1. **Why status became string** (problem): `let status = 'pending'` is rejected by `setStatus(s: OrderStatus)`.
2. **Inference from initialisers** (idea): `let` widens, `const` keeps the literal.
3. **as const** (technique): readonly tuples and literal objects; `['S', 'M', 'L'] as const`. **Code**.
4. **Contextual typing** (idea): callback parameters typed from where the callback goes (`products.map(p => p.cents)`).
5. **Arrays and best common type** (technique): `[1, 'a']`, the empty array that evolves.
6. **Return type inference** (technique): inferred returns, and why exported functions are often annotated anyway. **Code**.
7. **Annotate or infer?** (solution): parameters and exports annotated, locals inferred.
8. **Inference gone wrong** (case): `useState(null)` and `let items = []` fixed with an annotation.
9. **Recap** (recap).

**F3. `tsconfig-strictness`: "tsconfig & Strict Mode" (order 3, intermediate, 14 min)**
Summary: "The compiler options that decide what TypeScript catches and what it outputs: the strict family, extra safety flags, target, lib, module and resolution."
Overlap: `typescript-basics` "unknown, any and strict mode" (link; this lesson goes flag by flag).
1. **Same code, different verdict** (problem): `order.note.length` passes with strict off.
2. **What strict turns on** (idea): the strict family from the facts sheet, one line each.
3. **Beyond strict** (technique): `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`. **Code**.
4. **target and lib** (technique): emitted syntax vs APIs assumed to exist.
5. **module and moduleResolution** (technique): `bundler` for the Vite web shop, `nodenext` for the API; import extensions.
6. **Flags for transpilers** (technique): `isolatedModules`, `verbatimModuleSyntax`, `erasableSyntaxOnly`.
7. **The shop's tsconfigs** (solution): a base config extended by `web` and `api`. **Code** (`json`).
8. **Turning strict on late** (case): flag by flag, folder by folder (link `migrating-js-to-ts`).
9. **Recap** (recap).

#### Group "Shaping Data"

**F4. `object-types`: "Object Types: Interfaces & Aliases" (order 4, beginner, 13 min)**
Summary: "Describe the shop's data with interfaces and type aliases: optional and readonly fields, index signatures, tuples, extending, and the real differences between the two."
1. **One shape, five copies** (problem): `Product` written inline in five files drifts.
2. **interface vs type** (idea): both describe objects; only `type` names unions and tuples; only `interface` merges.
3. **Optional, readonly, undefined** (technique): `note?:` vs `string | undefined`; shallow `readonly`; `ReadonlyArray`. **Code**.
4. **Extending** (technique): `extends` reports conflicts, `&` quietly makes a `never` field. **Code**.
5. **Index signatures and Record** (technique): stock by id; what `noUncheckedIndexedAccess` adds.
6. **Declaration merging** (idea): why libraries rely on it (Express `Request`, `Window`; link `modules-declarations`).
7. **Tuples** (technique): labelled, optional and rest elements.
8. **A team rule** (solution): pick one default and stay consistent.
9. **Recap** (recap).

**F5. `unions-intersections`: "Unions, Intersections & Literal Types" (order 5, intermediate, 14 min)**
Summary: "Combine types like sets: unions for either-or, intersections for both, literal types for exact values, never for impossible ones, and what to use instead of enums."
1. **Status as a string** (problem): `'shiped'` gets through.
2. **Literal unions** (technique): `OrderStatus`; typos caught, autocomplete.
3. **Or and and** (idea): what a union lets you touch (common members only); `string & number` is `never`.
4. **never, the empty set** (idea): it vanishes from unions; impossible states.
5. **Modelling with discriminated unions** (technique): the Payment union; impossible states unrepresentable. **Code**.
6. **Enums and their costs** (idea): emitted code, reverse mapping, not erasable, `const enum` with `isolatedModules`.
7. **Alternatives to enums** (solution): a literal union, or an `as const` object with a derived union. **Code**.
8. **The optional-field soup** (case): `{ last4?, email?, code? }` refactored into the Payment union.
9. **Recap** (recap).

**F6. `narrowing-control-flow`: "Narrowing & Control Flow" (order 6, intermediate, 15 min)**
Summary: "How the checker follows your if, switch and return to shrink a type, and how to teach it new checks with type predicates and assertion functions."
Overlap: `typescript-basics` "Unions and narrowing" (link).
1. **Possibly undefined** (problem): `findProduct(id).cents`.
2. **Control-flow analysis** (idea): a variable has a type at each point; assignments and returns change it.
3. **Built-in guards** (technique): `typeof`, truthiness (the `0` and `''` traps), `===`, `in`, `instanceof`, `Array.isArray`.
4. **Switch on a discriminant** (technique): one `OrderStatus` per case.
5. **Type predicates** (technique): `x is Product`; inferred predicates in `filter` (5.5). **Code**.
6. **Assertion functions** (technique): `asserts x is Product`, `asserts cond`. **Code**.
7. **Where narrowing is lost** (idea): callbacks, mutation, object properties; closures after the last assignment (5.4); copy to a `const`.
8. **Narrowing JSON** (case): `unknown` → guard → `Order`; a wrong guard lies (link `runtime-validation`).
9. **Recap** (recap).

**F7. `typing-functions`: "Typing Functions & Overloads" (order 7, intermediate, 14 min)**
Summary: "Write function types callers can't misuse: optional and default parameters, callbacks and void, rest tuples, this, and overloads versus unions."
1. **A function that accepts too much** (problem): `addToCart(product, qty, opts)` called wrong.
2. **Parameters** (technique): optional, default, typed destructured options.
3. **Function types and void** (technique): callback aliases; a `void` return means "ignored". **Code**.
4. **Rest parameters and tuples** (technique): labelled tuples, `Parameters<F>`.
5. **Overloads** (technique): `price(id)` vs `price(product)`; the hidden implementation signature. **Code**.
6. **Overloads or a union?** (solution): prefer unions or generics; overload when the return depends on the input form.
7. **this parameters** (technique): `this: HTMLButtonElement`; arrows vs methods.
8. **Callbacks that bite** (case): an `async` callback passed to `forEach` whose promise is dropped (link `errors-async`).
9. **Recap** (recap).

### Module `types-in-practice` (6 lessons)

#### Group "Reusable Types"

**P1. `generics`: "Generics" (order 1, intermediate, 15 min)**
Summary: "Write one function or type for many types: type parameters, inference from arguments, constraints, defaults, NoInfer, and the signs of too many generics."
Overlap: `typescript-basics` `first<T>` (link).
1. **Three copies or any** (problem): `firstProduct`, `firstOrder`, or `any` that loses the type.
2. **Type parameters** (idea): filled per call, inferred from arguments.
3. **Constraints** (technique): `byId<T extends { id: number }>`. **Code**.
4. **keyof constraints** (technique): `get<T, K extends keyof T>(obj: T, key: K): T[K]` (preview of `keyof-typeof-indexed`).
5. **Generic types and defaults** (technique): `Page<T>`, `ApiResult<T = unknown>`. **Code**.
6. **Who picks T** (idea): inference candidates; `NoInfer<T>` (5.4). **Code**.
7. **The rule of two** (solution): a type parameter should appear at least twice.
8. **A generic repository** (case): `Repository<T extends { id: number }>` over `pg` (link `dp-repository-uow`).
9. **Recap** (recap).

**P2. `utility-types`: "Built-in Utility Types" (order 2, intermediate, 13 min)**
Summary: "Derive new types from the ones you have, with Partial, Pick, Omit, Record, Exclude, ReturnType, Awaited and friends, instead of copying shapes."
1. **Product, NewProduct, ProductPatch** (problem): three hand copies drift.
2. **Partial, Required, Readonly** (technique): a `PATCH` body.
3. **Pick and Omit** (technique): create input without `id`; `Omit` does not check its keys. **Code**.
4. **Record** (technique): `Record<OrderStatus, string>` forces every label.
5. **Exclude, Extract, NonNullable** (technique): open statuses from `OrderStatus`.
6. **ReturnType, Parameters, Awaited** (technique): `Awaited<ReturnType<typeof getOrder>>`. **Code**.
7. **Omit on a union** (case): it collapses the Payment union; a distributive helper fixes it (link `conditional-types`). **Code**.
8. **One source of truth** (solution): derive everything from `Product`, or from a schema (link `runtime-validation`).
9. **Recap** (recap).

**P3. `classes-structural`: "Classes & Structural Typing" (order 3, intermediate, 14 min)**
Summary: "Use classes in TypeScript without surprises: fields and constructors, private versus #private, implements and abstract, and why two classes of the same shape are interchangeable."
1. **Any object will do** (problem): a plain object passes where a `Money` class is expected.
2. **Fields and constructors** (technique): `strictPropertyInitialization`, definite assignment. **Code**.
3. **Parameter properties are not erasable** (idea): `constructor(private repo: OrderRepo)` emits code; `erasableSyntaxOnly` and Node type stripping reject it.
4. **private vs #private** (technique): compile time vs runtime privacy.
5. **implements and abstract** (technique): `PgOrderRepo implements OrderRepo`; `implements` checks, it does not type the class. **Code**.
6. **Value and type** (idea): `typeof OrderService` vs `OrderService`; `InstanceType`.
7. **Structural compatibility** (idea): same shape, same type; a `private` member breaks it.
8. **Classes or modules?** (case): shop services; `override` with `noImplicitOverride`; standard decorators in one sentence.
9. **Recap** (recap).

#### Group "Boundaries"

**P4. `modules-declarations`: "Modules & Declaration Files" (order 4, intermediate, 14 min)**
Summary: "How types cross file and package boundaries: type-only imports, .d.ts files, @types packages, typing an untyped library, and augmenting one you don't own."
Overlap: `frontend/modules-bundlers` (link).
1. **Could not find a declaration file** (problem): an untyped shipping-rate client.
2. **Modules and type-only imports** (technique): `import type`, `verbatimModuleSyntax`.
3. **What a .d.ts is** (idea): types without code; `declare`; how tsc finds `types` and `@types/*` (DefinitelyTyped).
4. **Typing an untyped library** (technique): `declare module 'rate-client'`. **Code**.
5. **Module augmentation** (technique): `req.user` on Express `Request`. **Code**.
6. **Globals and env** (technique): `declare global`, Vite's `ImportMetaEnv` in `vite-env.d.ts`. **Code**.
7. **JSDoc types in JS files** (idea): `// @ts-check` (link `migrating-js-to-ts`).
8. **Broken library types** (case): conflicting `@types`; `skipLibCheck` and its trade-off.
9. **Recap** (recap).

**P5. `errors-async`: "Errors & Async Code" (order 5, intermediate, 15 min)**
Summary: "Type the parts that fail and the parts that wait: unknown in catch, custom errors, Result unions, Promise types and Awaited, and promises nobody awaited."
Overlap: `frontend/promises-async` (link).
1. **The error handler that crashed** (problem): `err.message` on a thrown string.
2. **catch gives you unknown** (idea): `useUnknownInCatchVariables`; narrow with `instanceof Error`.
3. **Custom errors** (technique): `OutOfStockError`, `cause`. **Code**.
4. **Errors as values** (technique): `Result<T, E>` for expected failures. **Code**.
5. **Promise types** (technique): `async` returns `Promise<T>`; `Awaited`; `Promise.all` infers a tuple. **Code**.
6. **res.json() is any** (idea): annotate it as `unknown`, then validate (link `runtime-validation`).
7. **Floating promises** (case): `forEach(async …)`, a missing `await`; `no-floating-promises`, `no-misused-promises`.
8. **Throw or return?** (solution): throw for bugs, return a `Result` for expected outcomes; Express 5 forwards rejections.
9. **Recap** (recap).

**P6. `runtime-validation`: "Runtime Validation with Zod & Valibot" (order 6, intermediate, 15 min)**
Summary: "Check data at the edges at runtime and get its static type for free: schemas, safeParse, inferred and transformed types, and where to validate in the shop."
Overlap: `backend/validation-errors` (link; that lesson is the HTTP side, this one the typing).
1. **The type said Order** (problem): the JSON disagreed, and nothing noticed until a crash.
2. **Schema first** (idea): one schema, the type inferred from it.
3. **A Zod schema** (technique): `z.object`, `z.infer`, `safeParse`. **Code**.
4. **Parse, don't validate** (idea): narrow once at the boundary into a trusted type.
5. **Input and output types** (technique): `z.coerce`, `.transform`, `z.input` vs `z.output` (query `qty=3`).
6. **Valibot** (technique): `pipe`, `InferOutput`, small bundles for the web shop. **Code**.
7. **Where to validate** (solution): bodies, env at startup, `localStorage`, webhooks; not between your own typed functions; Standard Schema.
8. **The webhook that lied** (case): the payment provider sends `amount` as a string; `safeParse` → 400 and a log.
9. **Recap** (recap).

### Module `advanced-types` (9 lessons)

#### Group "Type Operators"

**A1. `keyof-typeof-indexed`: "keyof, typeof & Indexed Access" (order 1, intermediate, 14 min)**
Summary: "Derive types from values and from other types: typeof on a value, keyof for property names, indexed access for property types, and lists that become unions."
1. **Two lists to keep in sync** (problem): a status array and the `OrderStatus` union.
2. **typeof in type position** (technique): a type taken from a value.
3. **keyof** (technique): `keyof Product`; with index signatures `string | number`.
4. **Indexed access** (technique): `Product['cents']`, `Order['items'][number]`. **Code**.
5. **Arrays to unions** (technique): `typeof STATUSES[number]` with `as const`. **Code**.
6. **Objects to unions** (technique): `typeof LABELS[keyof typeof LABELS]`.
7. **Generic property access** (solution): `pluck<T, K extends keyof T>`. **Code**.
8. **A typed sort column** (case): the admin product table accepts only real columns.
9. **Recap** (recap).

**A2. `conditional-types`: "Conditional Types & infer" (order 2, advanced, 16 min)**
Summary: "Branch at the type level with extends ? :, pull types out of other types with infer, and control when a conditional type distributes over a union."
1. **The return type depends on the input** (problem): `load('order')` vs `load('product')`.
2. **T extends U ? X : Y** (idea): a question put to the assignability check.
3. **infer** (technique): `ElementOf`, a home-made `ReturnType`, unwrapping a promise. **Code**.
4. **Distribution** (idea): a naked type parameter maps over each union member.
5. **Stopping distribution** (technique): `[T] extends [U]`; `IsNever<T>`. **Code**.
6. **Filtering unions** (technique): `Exclude`/`Extract` are conditional types; `Extract<OrderEvent, { type: 'order:paid' }>`.
7. **infer with a constraint** (technique): `infer N extends number` (4.7).
8. **A typed loader** (case): a resource map plus a conditional return; the implementation still needs an assertion (a known limit). **Code**.
9. **Recap** (recap).

**A3. `mapped-types`: "Mapped Types & Key Remapping" (order 3, advanced, 15 min)**
Summary: "Build object types by looping over keys: mapped types, readonly and optional modifiers, key remapping with as, and keeping or dropping keys by their values."
1. **Form state for every field** (problem): values, errors and touched copied by hand.
2. **Looping over keys** (idea): `[K in keyof T]`; rebuild `Partial`. **Code**.
3. **Modifiers** (technique): `+readonly`, `-?`, a `Mutable<T>`.
4. **Homomorphic mapping** (idea): mapping over `keyof T` keeps modifiers, and arrays stay arrays.
5. **Key remapping with as** (technique): getters with ``get${Capitalize<K>}``. **Code**.
6. **Filtering keys** (technique): `as never` drops a key; `PickByValue<Product, number>`.
7. **Mapping over a union** (technique): a handler map keyed by event `type`. **Code**.
8. **Checkout form state** (case): one `FormState<Address>` instead of three copies.
9. **Recap** (recap).

**A4. `template-literal-types`: "Template Literal Types" (order 4, advanced, 14 min)**
Summary: "Treat strings as types: build string unions from templates, change case with intrinsic helpers, and parse strings like route paths with infer."
Writers: inline template types need double-backtick spans (see Flow and MDX rules).
1. **Stringly typed events** (problem): `on('order:payed')` compiles.
2. **Templates of unions** (idea): `order:${…}` over a union gives the cross product.
3. **Intrinsic string types** (technique): `Uppercase`, `Lowercase`, `Capitalize`, `Uncapitalize`.
4. **A typed event bus** (technique): event names plus a payload map. **Code**.
5. **Parsing with infer** (technique): `/orders/:id/items/:itemId` → `{ id: string; itemId: string }`. **Code**.
6. **Typed Express routes** (case): `RouteParameters` already does this (link `typing-express-api`).
7. **Limits** (idea): cross products explode (error 2590) and slow the checker.
8. **Patterned strings** (solution): `SKU-${number}`, and why `${number}` also accepts `1e3`. **Code**.
9. **Recap** (recap).

#### Group "Soundness & Safety"

**A5. `variance-assignability`: "Variance & Assignability" (order 5, advanced, 15 min)**
Summary: "When is a Box of Cap a Box of Product? Covariance, contravariance, method bivariance, the unsound corners TypeScript accepts on purpose, and in/out annotations."
1. **The cart that took the wrong item** (problem): array covariance lets a `DigitalProduct[]` receive a physical product. **Code**.
2. **Subtypes again** (idea): `DigitalProduct` is a subset of `Product`.
3. **Covariance** (idea): outputs and readonly arrays are safe.
4. **Contravariance** (idea): parameters flip the direction.
5. **strictFunctionTypes and methods** (technique): method shorthand stays bivariant; property syntax does not. **Code**.
6. **Invariance** (idea): a read-write box must match exactly.
7. **in and out** (technique): `Producer<out T>`, `Consumer<in T>` (4.7); checked, rarely needed. **Code**.
8. **Event handlers** (case): a `PaidEvent` handler registered for every `OrderEvent`.
9. **Recap** (recap).

**A6. `branded-types`: "Branded & Nominal Types" (order 6, advanced, 14 min)**
Summary: "Stop mixing up values that share a shape: brand ProductId, OrderId and Cents, create them through smart constructors, and keep brands across validation and the database."
1. **The refund that hit the wrong order** (problem): two `number` arguments swapped.
2. **Why structure allows it** (idea): same shape, same type.
3. **A brand** (technique): `number & { readonly __brand: 'OrderId' }`; the `unique symbol` variant. **Code**.
4. **Smart constructors** (technique): `toOrderId` checks once; the only `as` in the code. **Code**.
5. **Units** (technique): `Cents` arithmetic returns plain `number`; helper functions keep the brand.
6. **Brands at the edges** (technique): Zod `.brand<'OrderId'>()`; branding `pg` rows in the repository. **Code**.
7. **What brands cost** (idea): JSON drops them, ergonomics suffer, libraries don't know them.
8. **Where they pay** (solution): ids, money, sanitized HTML, a validated email.
9. **Recap** (recap).

**A7. `exhaustiveness-satisfies`: "Exhaustiveness, satisfies & const Type Parameters" (order 7, advanced, 15 min)**
Summary: "Make the compiler tell you what you forgot: exhaustive switches with never, typed state transitions, satisfies for checked but precise config, and const type parameters."
Overlap: `unions-intersections` step 5 (link; this lesson is about what the compiler enforces).
1. **A status nobody handled** (problem): a new `'partially_refunded'` label returns `undefined`.
2. **Exhaustive switches** (technique): `assertNever(x: never)`; `Record<OrderStatus, …>` as the alternative. **Code**.
3. **Typed transitions** (technique): a map from each status to its allowed next statuses; `ship()` accepts only `paid`.
4. **Annotations widen** (idea): `Record<string, Route>` forgets which keys exist.
5. **satisfies** (technique): checked without widening; `as const satisfies` (4.9). **Code**.
6. **const type parameters** (technique): `<const T extends readonly string[]>` (5.0). **Code**.
7. **Annotation, satisfies or as const?** (solution): a decision table.
8. **Checkout step config** (case): typed steps, known keys, and an error for an unknown one.
9. **Recap** (recap).

#### Group "Type-Level Programming"

**A8. `recursive-types`: "Recursive Types" (order 8, advanced, 15 min)**
Summary: "Types that refer to themselves: JSON values, deep readonly and partial, typed dot-paths into an order, and the depth limits of the checker."
1. **A deep patch** (problem): `Partial<Order>` is shallow, but the address is nested.
2. **Self-referencing aliases** (idea): a `Json` type and a category tree.
3. **DeepReadonly and DeepPartial** (technique): stop at primitives and functions; handle arrays. **Code**.
4. **Dot paths** (technique): `Path<Order>` → `'items' | 'shipping.city' | …` with template literals. **Code**.
5. **Recursive conditional types** (technique): flatten nested arrays; the tail-recursive form.
6. **Depth limits** (idea): error 2589; tail recursion (4.5) up to about 1000 levels.
7. **Keeping them cheap** (solution): a depth counter tuple. **Code**.
8. **A typed get** (case): `get(order, 'shipping.city')` returns `string`.
9. **Recap** (recap).

**A9. `type-level-patterns`: "Type-Level Programming: Patterns & Limits" (order 9, advanced, 16 min)**
Summary: "Put the pieces together: builders that track state in types, a typed query helper for pg, tuple counting, readable type errors, and how to tell clever types from useful ones."
1. **Types that compute** (idea): the type system is a small language; whether you should use it is the real question.
2. **Builders that track state** (technique): `OrderBuilder<HasItems, HasAddress>`; `build()` only when complete. **Code**.
3. **A typed query helper** (technique): `select('orders', ['id', 'status'])` → `Pick<OrderRow, …>`; the SQL itself is still unchecked. **Code**.
4. **Counting with tuples** (technique): length as a number, and where it stops.
5. **One clever type or a few overloads?** (idea): readability and error messages.
6. **Errors for humans** (technique): message-carrying `never` results, `NoInfer`.
7. **Measure and test** (case): `--extendedDiagnostics` (link `build-performance`) and `expectTypeOf` (link `type-testing`). **Code**.
8. **When to stop** (solution): a checklist of who reads it, error quality, compile time, and a simpler runtime check.
9. **Recap of the module** (recap).

### Module `tooling-scale` (8 lessons)

#### Group "The Compiler"

**T1. `compiler-pipeline`: "Inside the Compiler" (order 1, intermediate, 14 min)**
Summary: "Follow a file through tsc: scanner, parser, binder, checker and emitter, the language service in your editor, and why fast transpilers skip the checker."
1. **Vite builds, tsc fails** (problem): the same file, two verdicts.
2. **Scanner and parser** (idea): tokens → AST.
3. **Binder** (idea): symbols, scopes, flow nodes for narrowing.
4. **Checker** (idea): the biggest phase; lazy and cached.
5. **Emitter** (technique): JS, `.d.ts`, source maps; downlevelling per `target`.
6. **The language service** (technique): `tsserver` behind completions and quick fixes.
7. **Transpile-only tools** (technique): esbuild, SWC, Babel, Node type stripping; why `isolatedModules`. **Code** (`json` scripts: `tsc --noEmit` next to `vite build`).
8. **The native compiler** (idea): TypeScript 7 in Go, `tsgo` previews; check its status.
9. **Recap** (recap).

**T2. `build-performance`: "Scaling the Build: Performance & Project References" (order 2, advanced, 15 min)**
Summary: "Find what makes type checking slow and fix it, then split a large codebase into project references that build incrementally with tsc -b."
1. **The editor freezes** (problem): a 40-second check in the shop monorepo.
2. **Measure first** (technique): `--extendedDiagnostics`, `--generateTrace`, `@typescript/analyze-trace`. **Code** (`bash`).
3. **What costs time** (idea): huge unions, deep conditional types, intersections, giant inferred return types.
4. **Cheap fixes** (solution): `interface extends`, annotated exported returns, `skipLibCheck`, `incremental`.
5. **Project references** (technique): `composite`, `references`, `tsc -b`, `.tsbuildinfo`; this site uses `tsc -b`. **Code** (`json`).
6. **The shop monorepo** (case): `shared-types`, `web`, `api`; only what changed rebuilds.
7. **Workspaces and paths** (technique): npm workspaces; `paths` aliases that bypass references.
8. **When not to split** (idea): small repos pay the setup and get little back.
9. **Recap** (recap).

**T3. `type-testing`: "Testing Your Types" (order 3, advanced, 13 min)**
Summary: "Write tests for the types themselves: @ts-expect-error, expectTypeOf in Vitest, tsd for published packages, and what type tests should cover."
Overlap: `testing/unit-tests` (link for the runner).
1. **A refactor that widened a type** (problem): `Path<Order>` became `string` and nothing failed.
2. **Tests the checker runs** (idea): compile-time assertions.
3. **@ts-expect-error** (technique): negative tests; why not `@ts-ignore`. **Code**.
4. **expectTypeOf in Vitest** (technique): `toEqualTypeOf`, `.returns`, `.parameter(0)`; `vitest --typecheck` with `*.test-d.ts`. **Code**.
5. **tsd for libraries** (technique): `expectType`, `expectError`.
6. **What to test** (solution): public utility types, inference of generic functions, error cases.
7. **In CI** (technique): type tests next to `tsc -b`.
8. **Testing the shop's types** (case): `Path<Order>` and branded ids. **Code**.
9. **Recap** (recap).

#### Group "Real Codebases"

**T4. `migrating-js-to-ts`: "Migrating a JavaScript Codebase" (order 4, intermediate, 14 min)**
Summary: "Move the shop API from JavaScript to TypeScript without a freeze: allowJs, checkJs and JSDoc, file-by-file conversion from the leaves, and a strictness ratchet."
1. **50,000 lines of JS** (problem): a big-bang rewrite is not an option.
2. **allowJs** (technique): a mixed project.
3. **checkJs and JSDoc** (technique): types without renaming files. **Code** (`js`).
4. **Converting a file** (technique): leaves first (utils, models), then upwards.
5. **any as scaffolding** (idea): explicit `any`, a tracked `@ts-expect-error`, `no-explicit-any` as a warning.
6. **The strictness ratchet** (solution): count errors per flag; CI fails if the count grows. **Code**.
7. **Data types first** (technique): domain types and db rows before handlers.
8. **Tools** (case): codemods such as `ts-migrate`, and why a person still reviews the output.
9. **Recap** (recap).

**T5. `typing-react-shop`: "Typing the React Shop" (order 5, intermediate, 15 min)**
Summary: "Type the shop's React code: props and children, events, state and reducers with unions, context without a fake default, and generic components."
Overlap: `frameworks/state-props`, `state-management`, `forms` (link; this lesson only adds the types).
1. **Props typed as any** (problem): a `ProductCard` that accepts anything.
2. **Props and children** (technique): `ReactNode`; extend `ComponentProps<'button'>`. **Code** (`tsx`).
3. **Events** (technique): `ChangeEvent<HTMLInputElement>`; inline handlers infer.
4. **useState** (technique): inferred types; `useState<Product | null>(null)`.
5. **useReducer with action unions** (technique): `CartAction`, exhaustive. **Code** (`ts`).
6. **Context without a fake default** (technique): `createContext<CartCtx | null>(null)` and a `useCart()` that throws.
7. **Generic components** (technique): `List<T>` with `renderItem`; `<T,>` in `.tsx`. **Code** (`tsx`).
8. **A typed fetch hook** (case): returns a status union (links `errors-async`, `runtime-validation`).
9. **Recap** (recap).

**T6. `typing-express-api`: "Typing the Express + pg API" (order 6, intermediate, 15 min)**
Summary: "Type the shop API end to end: params, bodies and responses, a typed req.user, pg query rows, async errors, and a contract shared with the web shop."
1. **req.body is any** (problem): a typo in a field name ships.
2. **Request generics** (technique): `Request<{ id: string }, OrderDto, CreateOrderBody>`. **Code**.
3. **Validate, then trust** (technique): a Zod middleware that hands on a typed body.
4. **req.user** (technique): augmentation (link `modules-declarations`).
5. **Typing pg queries** (technique): `pool.query<OrderRow>`; unchecked generics; `int8`/`numeric` as strings. **Code**.
6. **Rows, domain, DTOs** (idea): three shapes and the mappers between them; brands at the repository.
7. **Async handlers and errors** (technique): Express 5 forwards rejections; `ErrorRequestHandler`.
8. **A shared contract** (solution): schemas in `shared-types` used by `web` and `api`. **Code**.
9. **Recap** (recap).

**T7. `declaration-emit`: "Publishing Types: Declaration Emit & isolatedDeclarations" (order 7, advanced, 14 min)**
Summary: "Ship a typed package: generate .d.ts files, point package.json exports at them, check them with attw, and turn on isolatedDeclarations for fast, parallel declaration emit."
1. **Users get any** (problem): `@shop/sdk` ships without types.
2. **Declaration emit** (technique): `declaration`, `emitDeclarationOnly`, `declarationMap`.
3. **exports and types** (technique): a `types` condition first. **Code** (`json`).
4. **ESM, CJS and resolution** (idea): `nodenext` vs `bundler` consumers; `attw --pack`. **Code** (`bash`).
5. **What leaks into .d.ts** (idea): inferred export types become public API.
6. **isolatedDeclarations** (technique): explicit export types (5.5); per-file `.d.ts` by other tools. **Code**.
7. **Versioning types** (solution): a type change can be a breaking change; type tests guard it.
8. **Publishing from the monorepo** (case): `@shop/sdk` built from `shared-types`.
9. **Recap** (recap).

**T8. `typescript-today`: "TypeScript 5.x and What Comes Next" (order 8, intermediate, 13 min)**
Summary: "The recent features worth knowing, from using declarations and NoInfer to erasableSyntaxOnly and Node's type stripping, and the native compiler on the way."
1. **Reading release notes** (problem): which of forty features matter to the shop?
2. **using** (technique): release a `pg` client with `Symbol.dispose` (5.2). **Code**.
3. **Decorators** (idea): standard (5.0) vs `experimentalDecorators`.
4. **Better inference** (technique): `NoInfer`, inferred predicates, closure narrowing.
5. **Safer checks** (technique): always-truthy checks (5.6), never-initialized variables (5.7), regex syntax (5.5).
6. **Running TS directly** (technique): Node type stripping, `erasableSyntaxOnly`, `rewriteRelativeImportExtensions`. **Code** (`json`).
7. **The native port** (idea): TypeScript 7 and `tsgo`, 6.0 as the bridge; no dates.
8. **Keeping up** (solution): one minor at a time, read "Breaking changes", let type tests catch drift.
9. **Recap of the track** (recap).

## Tasks

Agents never run `npm run build`. Each task builds to `node_modules/.cache/ts-<task>`.

### Task 1: Wire the TypeScript track (`implementer`, test-first; do first)

**Files:** `content/typescript/_track.yaml` (new), `src/styles/tokens.css`, `src/styles/tokens.test.ts`,
`src/ui/Icon.tsx`, `src/ui/Icon.test.tsx`, `src/app/accent.ts`, `src/content-index/lesson-limits.ts`,
`src/content-index/content-lint.test.ts`, `README.md`, `docs/authoring.md`, `CLAUDE.md` (only after the user
confirms, Open question 1). This mirrors commit `ce02cc3`. Every change is one to three lines, and they pass or fail together.

- [ ] **Failing tests first:**
  - `tokens.test.ts`: the `tracks` list gains `'typescript'`; add `describe('typescript track colour')` expecting
    light `#b8860b` and dark `#e0b450` for `--track-typescript`.
  - `Icon.test.tsx`: `<Icon name="braces" />` renders an `svg`.
  - `content-lint.test.ts`: `typescript/advanced-types/x.mdx` allows 3 fences of 15 lines and flags a 4th;
    `typescript/ts-foundations/x.mdx` with a step without `<Flow>` is flagged (`step 2 "…" has no <Flow>`).
  - `src/app/accent.test.ts` needs no edit: it fails as soon as `_track.yaml` exists without an icon or token.
    Consider raising its `toBeGreaterThanOrEqual(6)` to 7.
- [ ] **Then make them pass:**
  - `tokens.css`: light `--track-typescript: #b8860b;` after `--track-testing`, `--track-text-typescript: #7d5a06;`
    after `--track-text-testing`; dark both `#e0b450` in the same places.
  - `Icon.tsx`: import `Braces`, add `braces: Braces`.
  - `accent.ts`: `typescript: 'braces'`.
  - `lesson-limits.ts`: `CODE_TRACKS` adds `'typescript'`; the regex becomes
    `/^(frameworks|system-design|testing|typescript)[\\/]|[\\/]design-patterns[\\/]/`; update both doc comments.
  - `content/typescript/_track.yaml` as in "Track file".
- [ ] **Docs:** `README.md` line 3 "six tracks" → "seven tracks" plus a bullet
  `- **TypeScript**: how the checker works, generics and advanced types, up to type-level programming and tooling at scale`.
  `docs/authoring.md`: line 12 adds `typescript`; line 377 ("The Testing track, like …") adds TypeScript; line 508
  and the checklist lines 541 and 549 add TypeScript. `CLAUDE.md` (if confirmed): line 4 "Six tracks (…, Testing)"
  → "Seven tracks (…, Testing, TypeScript)"; lines 33-34 add TypeScript to the code-block group and to the
  Flow-on-every-step list; line 37 adds "; TypeScript types both".
- [ ] **Test:** `npx vitest run src/styles src/ui src/app src/content-index`; `npx tsc -b --noEmit`; `npm run lint`;
  `npx vite build --outDir node_modules/.cache/ts-1 --emptyOutDir` (a track with four empty modules builds and
  shows "coming soon").

### Tasks 2-10: Lessons (`lesson-writer`; all depend on Task 1; independent of each other, no shared files)

Each writer reads `CLAUDE.md`, `docs/authoring.md`, this plan's shared reference, the template
`content/testing/automation-testing/unit-tests.mdx`, and `content/frontend/tooling/typescript-basics.mdx` (so it
does not repeat it). It writes each lesson to its outline: same slug, title, order, group, level and summary; 9 steps
as listed; a learn list of 4-6 items; a `<Flow>` in every step; code blocks only where the outline says **Code**
(at most 3, at most 15 lines each). Every code sample must type-check under `strict` as written, apart from the
lines marked `// error:`. Writers check unsure snippets in a scratch file under `node_modules/.cache/ts-<task>/` with
`npx tsc --noEmit --strict <file>`, and never inside `src/`.

| Task | Files (`content/typescript/…`) | Advanced |
|---|---|---|
| 2 | `ts-foundations/how-ts-checks`, `inference-widening`, `tsconfig-strictness`; plus one sentence at the end of the intro of `content/frontend/tooling/typescript-basics.mdx` linking `#/typescript/how-ts-checks` | 0 |
| 3 | `ts-foundations/object-types`, `unions-intersections`, `narrowing-control-flow`, `typing-functions` | 0 |
| 4 | `types-in-practice/generics`, `utility-types`, `classes-structural` | 0 |
| 5 | `types-in-practice/modules-declarations`, `errors-async`, `runtime-validation` | 0 |
| 6 | `advanced-types/keyof-typeof-indexed`, `conditional-types`, `mapped-types`, `template-literal-types` | 3 |
| 7 | `advanced-types/variance-assignability`, `branded-types`, `exhaustiveness-satisfies` | 3 |
| 8 | `advanced-types/recursive-types`, `type-level-patterns`; `tooling-scale/type-testing` | 3 |
| 9 | `tooling-scale/compiler-pipeline`, `build-performance`, `migrating-js-to-ts` | 1 |
| 10 | `tooling-scale/typing-react-shop`, `typing-express-api`, `declaration-emit`, `typescript-today` | 1 |

**Test per task:**
- `npx vitest run src/content-index` (Flow on every step, code limits, StepMeta, learn step numbers, groups);
- `node scripts/check-flows.mjs <the task's files>` reports nothing;
- `npx vite build --outDir node_modules/.cache/ts-<task> --emptyOutDir`;
- in each file the number of `<Flow` equals the number of `^## ` lines;
- every `](#/…)` link points at an existing slug (`ls content/*/*/<slug>.mdx`) or at a slug in this plan.

**Waves (5 agents at most):** Task 1 first. Wave A: Tasks 2-6. Wave B: Tasks 7-10. Before Wave B, the
orchestrator reads `conditional-types` from Task 6 (the first advanced lesson: code accuracy, Flows that show
types moving, MDX escaping) and passes any style fixes into the Wave B prompts. Then Verification and the `reviewer`.

## Verification (after all tasks, one `tester` agent)

```bash
npm test
npx tsc -b --noEmit
npm run lint
npm run check:flows
npx vite build --outDir node_modules/.cache/ts-final --emptyOutDir   # never npm run build for agents
```

Plus: `grep -c "^group:" content/typescript/*/*.mdx` gives 1 for each of the 30 files;
`grep -L "status: ready" content/typescript/*/*.mdx` prints nothing; `grep -l "level: advanced" content/typescript/*/*.mdx | wc -l` gives 11.

Manual check in `npm run dev` (orchestrator): the home page shows seven track cards with TypeScript last, in ochre
with the braces icon, distinct from Frontend's orange in both themes; the sidebar icon and the track page; the 4
modules show their groups in the order above. Open `how-ts-checks`, `conditional-types`, `template-literal-types`
and `typing-react-shop`: every Flow plays, loops and steps; `ts`/`tsx`/`json` blocks highlight; template-literal
backticks render as code, not broken text. Light and dark themes, 1280px and 390px wide (the home grid with seven
cards).

## Risks

- **Technical accuracy of advanced lessons.** Code that does not type-check, or wrong claims about distribution,
  variance or recursion limits, would hurt most here. Writers compile unsure snippets (Tasks 2-10). The reviewer
  copies every code block of Tasks 6-8 into a scratch file and runs `npx tsc --noEmit --strict` on it.
- **Version claims.** TypeScript 6/7, Node type stripping and Zod v4 are moving targets. The reviewer greps
  `content/typescript` for `TypeScript [0-9]`, `Node [0-9]` and `tsgo` and checks each hit against the facts sheet.
- **MDX traps specific to TS.** Prose generics (`Array<T>`), object types (`{ id: number }`) and template literal
  types (a backtick inside inline code) break MDX outside backticks or double-backtick spans. The content tests and
  the build catch most of them; the manual check covers rendering.
- **Flows for type-level ideas.** Abstract steps tempt writers to use a single pulsing node. The convention (types as
  `data` hops, verdicts as `response`/`error`, `tag` for the current type) gives every step a real sequence. The
  reviewer skims Task 6 for Flows that carry no information.
- **Overlap.** `typescript-basics`, `promises-async`, `validation-errors`, the React lessons and `testing/unit-tests`
  already cover parts of this. Each overlapping lesson links them and goes deeper. The reviewer compares the
  `narrowing-control-flow`, `errors-async`, `runtime-validation` and `typing-react-shop` steps against those
  lessons' `##` headings.
- **Shop drift.** The reference types (cents, `OrderStatus` spelling, Mug/Cap/Tote ids) recur in 30 files. The reviewer
  greps for `CartLine`, `price:` and upper-case statuses.
- **Home layout with seven cards** and the ochre track next to Frontend's orange: covered by the manual check. A
  bad wrap is a follow-up `style(…)` fix.
- **CLAUDE.md edits** need the user's confirmation (Open question 1).
