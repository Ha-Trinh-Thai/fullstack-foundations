# Fundamentals Gaps Implementation Plan

> **For agentic workers:** one agent per task. The orchestrator does Task 1 alone, then runs Tasks 2-15 in waves.

**Goal:** Add the 32 lessons the user approved, covering fundamentals that the eleven tracks skip or only mention:
4 Generic CS, 7 Frontend, 5 Backend, 4 System Design, 2 Testing, 1 TypeScript, 3 Frameworks, 2 Python, 1 Rust, 2 Go,
1 DevOps. Each one fits an existing module and links its neighbours instead of repeating them.

**Out of scope:** any other new lesson; new modules; renumbering or moving lessons; fact fixes in existing lessons (other
agents are doing that now); changes to `src/`. Existing lessons change only in Task 16, after the fact-checkers finish.

## Open questions

None that change what gets built. The Go choice is recorded under Decisions so the user can reverse it cheaply.

## What the code allows (checked)

- `src/content-index/buildIndex.ts` accepts any number as `order`, decimals included, and sorts by group position, then
  `order`. Nothing displays `order` or requires it to be unique or consecutive. So new lessons use decimals (`4.5`) and no
  existing file is renumbered.
- A module or group with no lessons is valid: only a lesson that names an unlisted group is an error.
- No test, component or README text hard-codes a lesson count or a real module or group list (tests use fixtures). No
  count needs an edit. `README.md` and `CLAUDE.md` stay unchanged.
- Vitest **mocks** the content index. It does not validate a real lesson's module, group, `learn` steps or MDX syntax:
  only a Vite build does. Writers therefore run the MDX check under "Shared rules" as well as the two standard commands.

## Decisions

- **Go: one lesson, "Structured Logs & Iterators".** It honours the approved count and is one story: a program writes JSON
  log lines with `slog`, then reads them back lazily through an `iter.Seq2` it writes itself. Steps 2-5 write, steps 6-8
  read. Splitting it later would mean moving steps 6-8 to a new file.
- **Three new groups, no new module.** React "Routing & Overlays", Vue "Routing" (Angular already has "Routing"), Go
  "Data & Logging". No existing group fits, and the titles of existing groups stay the same.
- **React group sits after "Async UI", Vue group after "Async & Motion".** Several lessons say "the next lesson, X".
  These positions break one such sentence (`vue-transitions`) instead of several.
- **Backend authorization and vulnerabilities go in `auth`**, although `oauth-basics` says it closes that module. Task 16
  fixes the sentence.
- **`k8s-gitops` lives in the Kubernetes module**, not `ops-delivery`: it needs manifests and Kustomize, taught there.
- **Two documentation exceptions** (Task 1): Rust may use `serde` and `serde_json`, and Go may use the
  `modernc.org/sqlite` driver, each in its own lesson. `database/sql` cannot run without a driver, and this one needs
  neither a server nor a C compiler.
- **Event sourcing overlaps `dp-cqrs`**, which already covers the fold and snapshots. The new lesson is about running it
  across machines: appends, projections, replays, erasure.

## Task 1: Groups and authoring rules (orchestrator, alone, first; blocks 10 and 12, and 15 for the serde rule)

**Files:** `content/frameworks/_track.yaml`, `content/go/_track.yaml`, `docs/authoring.md`.

`content/frameworks/_track.yaml`, modules `react` and `vue`:

```yaml
    groups: ["Core", "Hooks", "Data & Forms", "Async UI", "Routing & Overlays", "Server & Testing"]
    groups: ["Core", "Composition API", "Data & Forms", "Async & Motion", "Routing", "Server & Testing"]
```

`content/go/_track.yaml`, module `go-production`:

```yaml
    groups: ["Testing", "HTTP & JSON", "Data & Logging", "Performance"]
```

`docs/authoring.md`:
- Rust rules: after "thiserror and anyhow in the error-design lesson," add "serde and serde_json in the files and CLI
  lesson,".
- Go rules: replace "The one exception is `golang.org/x/sync/errgroup` in its own lesson." with "Exceptions:
  `golang.org/x/sync/errgroup` in its own lesson, and the `modernc.org/sqlite` driver in the database/sql lesson."

**Test:** `npx vitest run src/content-index src/app`.

## Shared rules for every writer

1. Read `CLAUDE.md`, all of `docs/authoring.md`, your template, and every lesson in your **Links** lines. Then write.
2. Create only your own files. Frontmatter: the given title, `order`, `group` (only where given), level and minutes
   (adjust minutes to the real reading time), a one-line `summary`, `status: ready`, and 4-6 `learn` items on the focus
   given, each pointing at the step that first teaches it.
3. Outlines give each step as **title**: key point. Keep the order and the point; you may polish a title. Step 1 has kind
   `problem`, the last has kind `recap`. Every step has one `<StepMeta>` and one stage element of the type given.
4. Facts under **Get right** are stated correctly here. If a check contradicts one, trust the check and report it.
   **[verify]** means confirm it or leave it out.
5. Run every sample you can (Node, Python, Rust, Go, a local Postgres) and copy real output. List what you could not run.
6. Links are `[Title](#/<track>/<slug>)`. You may link a slug from this plan that another task is still writing. End
   with a "Next" sentence as given.
7. `<Demo>` frames are sandboxed with no `allow-forms` and an opaque origin. Form submission does nothing there, so no
   `submit` event or native validation on submit: use `type="button"` and call `form.reportValidity()`. Web storage,
   cookies and changing the URL with `pushState` are not available either: show those with Scenes and code.

8. **Download nothing**: no `docker pull`, no package installs, no toolchains. For SQL you may start a throwaway container
   from an image that is already here (`docker run --pull=never postgres:17 ...`), bound to 127.0.0.1, with a name that
   starts with your task (`t8-pg`), and you must remove your own container when done. Touch no other container.
   Do not run `vite build`: several at once overload the machine.

**Verify, from the repo root** (every task; `<files>` are yours):

```bash
node scripts/check-flows.mjs <files>
npx vitest run src/content-index src/lesson
node --input-type=module -e '
import { readFileSync } from "node:fs";
import { compile } from "@mdx-js/mdx";
import gfm from "remark-gfm";
import fm from "remark-frontmatter";
for (const f of process.argv.slice(1)) {
  await compile(readFileSync(f, "utf8"), { remarkPlugins: [fm, gfm] });
  console.log("ok", f);
}' <files>
```

A vitest failure that names another agent's file is not yours: report it and do not fix it. Do not run a full build; only
the final tester does. Quote the paths, because the repository path contains a space.

## Task table

| Wave | Task | Lessons | Depends on |
|---|---|---|---|
| 0 | 1 | groups and rules (orchestrator) | none |
| A | 2 | `js-values-types`, `iterables-destructuring` | none |
| A | 3 | `css-positioning`, `css-transitions`, `native-forms` | none |
| A | 4 | `schema-design`, `sql-window-functions`, `connection-pooling` | none |
| A | 5 | `floating-point`, `text-encoding` | none |
| A | 6 | `tdd`, `security-testing` | none |
| B | 7 | `url-history`, `browser-security` | none |
| B | 8 | `app-authorization`, `web-vulnerabilities` | none |
| B | 9 | `bellman-ford-floyd-warshall`, `bloom-filters` | none |
| B | 10 | `react-routing`, `portals-dialogs`, `vue-router` | 1 |
| B | 11 | `py-regex`, `py-debugging-logging` | none |
| C | 12 | `go-database-sql`, `go-slog-iterators` | 1 |
| C | 13 | `search-indexes`, `geo-proximity` | none |
| C | 14 | `clocks-ordering`, `event-sourcing` | none |
| C | 15 | `typing-iterators`, `rs-files-cli-serde`, `k8s-gitops` | 1 |
| D | 16 | pointer edits in existing lessons | 2-15 and the fact-checkers |

All of Tasks 2-15 are executed by `lesson-writer`, share no files and are **independent** of each other. The waves only
keep to about 5 agents at once and put the most basic gaps first. After Wave A the orchestrator reads one lesson per
task and passes corrections on to Wave B.

---

## Task 2: JavaScript values (template `content/frontend/javascript-runtime/closures-scope.mdx`)

Stage: `<Scene>` on every step, plus at most 2 in-text `<Demo>` per lesson.

**`content/frontend/javascript-runtime/js-values-types.mdx`**: "Values, Types & Equality", order 0.5, beginner, 14 min.
Example: the shop cart `{ id: 1, name: 'Mug', cents: 800 }`. Learn: the types, copy vs share, `===`, conversion, copying.
1. **A total of "8001200"**: `+` joined two strings read from inputs; every value has a type, and operators depend on it.
2. **Seven primitives and objects**: everything that is not one of the seven primitive types is an object.
3. **Asking with typeof**: what it returns, and its two surprises.
4. **Copied or shared**: assigning a primitive copies it; assigning an object copies the reference.
5. **Passing to a function**: a function can change your object but cannot rebind your variable.
6. **Three kinds of equal**: `===`, `==` and `Object.is`; objects compare by identity.
7. **Conversion and truthiness**: convert on purpose with `Number()` and `String()`; the short list of falsy values.
8. **Missing values**: `null`, `undefined`, `?.`, and `??` against `||` for a quantity of 0.
9. **Copying an object**: spread is shallow; `structuredClone` is deep.
10. **Recap**.

Get right:
- The primitives are undefined, null, boolean, number, bigint, string and symbol. `typeof null` is `'object'`; `typeof` a
  function is `'function'`, although functions are objects.
- JavaScript always passes by value. For an object, the value is a reference.
- `NaN === NaN` is false and `Object.is(NaN, NaN)` is true. `0 === -0` is true and `Object.is(0, -0)` is false.
- Falsy: `false`, `0`, `-0`, `0n`, `''`, `null`, `undefined`, `NaN`. `[]`, `{}` and `'0'` are truthy.
- `x == null` is true for exactly null and undefined (ignore `document.all`). `??` falls back only for those two.
- `structuredClone` throws on functions and drops the prototype of class instances.

Links: `#/frontend/closures-scope`, `#/frontend/this-prototypes`, `#/generic-cs/memory-and-pointers`,
`#/generic-cs/floating-point`, `#/frontend/typescript-basics`. Next: `iterables-destructuring`.

**`content/frontend/javascript-runtime/iterables-destructuring.mdx`**: "Iterables, Spread & Destructuring", order 0.7,
beginner, 14 min. Example: cart lines and a `Map` of product id to quantity. Learn: unpacking, defaults, rest and spread,
the protocol, generators.
1. **Reading a cart line by line**: index loops and `item.a.b` chains hide the intent.
2. **Destructuring objects and arrays**: pick by name, or by position; rename, nest and skip.
3. **Defaults**: when they apply, and why a parameter object needs `= {}`.
4. **Rest collects, spread expands**: the same three dots in opposite roles.
5. **What for...of asks for**: `[Symbol.iterator]()`, then `next()` until `done`.
6. **Who is iterable**: arrays, strings, Map, Set and NodeList are; plain objects are not, so use `Object.entries`.
7. **Making your own**: a generator function pauses at each `yield`.
8. **Lazy and one-shot**: values are made on demand, and a generator object is used up once.
9. **Recap**.

Get right:
- A default applies only when the value is `undefined`, not `null`.
- Object spread copies own enumerable properties and needs no iterator; array and argument spread need an iterable.
- Spreading an endless generator never finishes. `break` in `for...of` calls the iterator's `return()`, so `finally` runs.
- The `value` returned with `done: true` is ignored by `for...of` and spread.
- `for...in` walks string keys, inherited ones included: do not use it for arrays.
- Iterator helpers (`.map`, `.take` on iterators) are recent: label them so.

Links: `#/frontend/js-values-types`, `#/frontend/the-dom`, `#/frontend/promises-async` (`for await`, named only),
`#/typescript/typing-iterators`. Next: `event-loop`.

## Task 3: CSS and forms (template `content/frontend/css/flexbox.mdx`; for `native-forms`, `content/frontend/accessibility/semantic-html.mdx`)

Stage: `<Demo stage>` on every step of the two CSS lessons; `<Scene>` on every step of `native-forms` with 2 in-text Demos.

**`content/frontend/css/css-positioning.mdx`**: "Positioning & Stacking Contexts", order 4.5, intermediate, 15 min.
Example: a product card with a "Sale" badge, a sticky shop header and a menu. Learn: the containing block, sticky,
stacking contexts, debugging z-index.
1. **A badge on the corner**: flex and grid place items beside each other; sometimes one must overlap.
2. **Normal flow and relative**: `relative` nudges the box but keeps its original space.
3. **Absolute**: leaves the flow and measures from its containing block.
4. **Fixed**: stays with the viewport, until an ancestor has a transform.
5. **Sticky**: behaves as normal until its threshold, then sticks inside its parent.
6. **Who paints on top**: default order, then `z-index`.
7. **z-index 9999 loses**: a child cannot leave its parent's stacking context.
8. **What creates a context**: the common triggers, and `isolation: isolate` to make one on purpose.
9. **The top layer**: `showModal()` and popovers sit above every `z-index`.
10. **Recap**.

Get right:
- An absolute box is placed against the **padding box** of its nearest ancestor that is positioned, or that has a
  transform, filter or similar; otherwise against the initial containing block.
- Sticky needs an inset such as `top`, sticks within the nearest scroll container, and stops at the end of its parent. An
  ancestor with `overflow: hidden` or `auto` is such a container and is the usual reason it "does not work".
- `z-index` works on positioned boxes and also on flex and grid items.
- Fixed and sticky boxes always create a stacking context; relative and absolute ones do when `z-index` is not `auto`.
  So do `opacity` below 1, `transform`, `filter`, `will-change` for those, and `isolation: isolate`.

Links: `#/frontend/box-model`, `#/frontend/flexbox`, `#/frontend/grid`, `#/frontend/keyboard-focus`,
`#/frameworks/portals-dialogs`. Next: `responsive-design`.

**`content/frontend/css/css-transitions.mdx`**: "Transitions & Animation", order 6, intermediate, 15 min. Example: an
"Add to cart" button, a cart drawer and a loading dot. Learn: transitions, easing, keyframes, cheap properties, reduced
motion. Every demo that moves includes a `prefers-reduced-motion` rule.
1. **A drawer that jumps**: an instant change hides where things went.
2. **transition**: property, duration, easing and delay.
3. **Easing**: ease-out for entering, ease-in for leaving, linear for steady progress.
4. **Where the rule goes**: put it on the base state so both directions animate.
5. **Cheap properties**: move with `transform`, fade with `opacity`.
6. **Keyframes**: motion that starts by itself, repeats or has several stages.
7. **Before and after**: `animation-fill-mode`, and what snaps back.
8. **Entering, leaving and height auto**: discrete properties and the grid-row trick.
9. **Reduced motion**: replace large movement; keep the information.
10. **Recap**.

Get right:
- A transition needs a change between two computed values. A new element has no "before", unless `@starting-style`
  provides one.
- `display` does not fade by default. `transition-behavior: allow-discrete` lets it switch at the right moment (newer).
- `height: auto` does not transition by default. Animating `grid-template-rows` from `0fr` to `1fr` works, with
  `overflow: hidden` on the child; `interpolate-size` is newer and not in every browser **[verify]**.
- Without `animation-fill-mode: forwards`, the element returns to its own styles at the end.
- `transform` and `opacity` can usually run on the compositor. `will-change` on everything wastes memory.
- Reduced motion means less motion, not necessarily none.

Links: `#/frontend/reflow-repaint` (owns the cost), `#/frontend/cascade-specificity`, `#/frameworks/vue-transitions`. Next:
`js-values-types`, "The JavaScript Runtime module".

**`content/frontend/browser-apis/native-forms.mdx`**: "Forms & Built-in Validation", order 4, beginner, 15 min. Example: the
shop checkout form (email, quantity, delivery). Learn: names and FormData, constraints, custom messages, submit, server
checks. Rule 7 above applies to both demos.
1. **A form without JavaScript**: the browser collects, validates and sends by itself.
2. **name, value, method**: what is sent for GET and for POST.
3. **The right input type**: keyboard, autofill and checks for free; every control has a `<label>`.
4. **Constraints in HTML**: `required`, `min`, `max`, `minlength`, `pattern`, `type="email"`.
5. **Asking for validity**: `checkValidity`, `reportValidity` and the `validity` object.
6. **Your own rule**: `setCustomValidity`, and clearing it.
7. **Taking over the submit**: `preventDefault`, `FormData`, `fetch`.
8. **Errors people can use**: `:user-invalid`, `aria-describedby`, focus on the first error.
9. **The server checks again**: anyone can send a request without your form.
10. **Recap**.

Get right:
- Only controls with a `name` that are not disabled are sent. An unchecked checkbox sends nothing.
- A `<button>` inside a form is `type="submit"` by default.
- `form.submit()` skips validation and the `submit` event; `form.requestSubmit()` runs both.
- `pattern` must match the whole value, and an empty optional field passes it. `minlength` is checked only after the user
  edits the value.
- `setCustomValidity('text')` keeps the field invalid until you call `setCustomValidity('')`.
- `FormData` gives strings (or files), and `input.value` is a string even for `type="number"`.

Links: `#/frontend/semantic-html`, `#/frontend/events`, `#/frontend/fetch-cors`, `#/backend/validation-errors`,
`#/frameworks/forms`. Next: `url-history`.

## Task 4: Databases (template `content/backend/databases/joins.mdx`)

Stage: `<Scene>` on every step, with at most 2 in-text `<Demo>`. SQL is Postgres. Use the tables of `sql-basics` and
`joins` exactly as they are declared there (`products`, `users`, `orders`, `order_items`).

**`content/backend/databases/schema-design.mdx`**: "Schema Design", order 2.3, intermediate, 16 min. Example: the shop gains
categories and saved addresses. Learn: keys, relationships, normal forms, constraints, when to copy data.
1. **One wide table**: an orders sheet that repeats Ana's email has update, insert and delete problems.
2. **Name the things**: one table per thing, one row per instance, one fact per column.
3. **Choosing a key**: natural against generated keys; a generated key still needs `UNIQUE` on the real-world one.
4. **One to many**: the foreign key goes on the "many" side.
5. **Many to many**: a join table, and columns that belong to the pair.
6. **Normal forms in plain words**: single values, then the whole key, then nothing but the key.
7. **Constraints**: `NOT NULL`, `UNIQUE`, `CHECK`, foreign keys and delete rules protect every writer.
8. **Copying on purpose**: `price_cents` on the order line, and measured denormalisation.
9. **Choosing types**: money, time, text and enumerated states.
10. **Recap**.

Get right:
- 2NF removes dependence on part of a composite key; 3NF removes dependence on another non-key column.
- `order_items.price_cents` is not duplication: the price paid is a different fact from today's price.
- Postgres creates an index for `PRIMARY KEY` and `UNIQUE`, but **not** for a foreign key's referencing column.
- `UNIQUE` allows many NULLs by default (`NULLS NOT DISTINCT` since Postgres 15). A `CHECK` that evaluates to NULL passes.
- `timestamptz` stores an instant, not a zone. Money goes in integer cents or `numeric`, never a float.

Links: `#/backend/sql-basics`, `#/backend/joins` (owns foreign keys), `#/backend/indexes`, `#/backend/migrations`,
`#/system-design/sql-nosql`. Next: `sql-window-functions`.

**`content/backend/databases/sql-window-functions.mdx`**: "CTEs & Window Functions", order 2.6, intermediate, 16 min.
Example: sales reports over a few orders, and the category tree from the previous lesson. Learn: CTEs, partitions,
ranking, running totals, recursion.
1. **Totals beside rows**: `GROUP BY` folds the rows you still wanted to see.
2. **Naming a step with WITH**: a CTE turns a nested query into readable steps.
3. **OVER keeps the rows**: an aggregate computed next to each row.
4. **PARTITION BY and ORDER BY**: which rows count, and in what order.
5. **Ranking**: `row_number`, `rank` and `dense_rank` on a tie.
6. **Top one per group**: rank in a CTE, filter outside it.
7. **Running totals and frames**: say `ROWS` explicitly.
8. **Previous row**: `lag` for change since the last order.
9. **Walking a tree**: a recursive CTE over categories.
10. **Recap**.

Get right:
- Windows run after `WHERE`, `GROUP BY` and `HAVING`, and before the final `ORDER BY` and `LIMIT`. So a window result
  cannot be used in `WHERE` of the same query.
- For values 1st, 1st, next: `rank` gives 1, 1, 3; `dense_rank` 1, 1, 2; `row_number` 1, 2, 3 in arbitrary order in the tie.
- With `ORDER BY`, the default frame is `RANGE` up to the current row **and its ties**. That surprises running totals and
  `last_value`.
- Since Postgres 12 a side-effect-free, non-recursive CTE used once is inlined; `MATERIALIZED` forces a separate step.
- A recursive CTE on data with a cycle and `UNION ALL` can loop forever; use `UNION` or `CYCLE` (Postgres 14).

Links: `#/backend/sql-basics`, `#/backend/joins`, `#/backend/indexes`, `#/generic-cs/recursion`. Next: `indexes`.

**`content/backend/databases/connection-pooling.mdx`**: "Connection Pooling", order 4.5, intermediate, 14 min. Example: the
shop API with `pg` and one Postgres. Learn: why pool, borrowing, sizing, waiting and leaks, external poolers.
1. **A connection per request**: TCP, TLS, login and a server process, for a 2 ms query.
2. **Borrow and return**: a pool keeps connections open and lends them.
3. **pool.query or pool.connect**: one statement, or a client held for a transaction.
4. **When all are busy**: requests queue; set a timeout so they fail clearly.
5. **How many are needed**: rate × time held.
6. **Counting the whole fleet**: pool size × processes must fit `max_connections`.
7. **Leaks and self-deadlock**: a missing `release()`, and a request that borrows twice.
8. **A pooler in between**: transaction mode, and what it takes away.
9. **What to watch**: `totalCount`, `idleCount`, `waitingCount`, and the pool's `error` event.
10. **Recap**.

Get right:
- `pg` defaults: `max` 10, `idleTimeoutMillis` 10000, `connectionTimeoutMillis` 0, meaning **wait without limit**.
- 200 requests a second, each holding a client for 20 ms, keep 200 × 0.02 = 4 connections busy on average.
- More connections do not mean more speed: past a small multiple of the cores, throughput falls.
- `max_connections` defaults to 100, and a few of those are reserved for superusers.
- An idle client that loses its connection emits `error` on the pool; with no listener, Node exits.
- In PgBouncer transaction mode, session state (`SET`, session advisory locks, `LISTEN`) does not carry over. Prepared
  statements at protocol level work since PgBouncer 1.21 when enabled.

Links: `#/backend/transactions`, `#/backend/dp-singleton-factory`, `#/frameworks/ex-postgres`,
`#/system-design/db-transactions-in-practice` (owns fleet pool maths), `#/go/go-database-sql`. Next: `migrations`.

## Task 5: Numbers and text in bits (template `content/generic-cs/bit-manipulation/binary-representation.mdx`)

Stage: `<Scene>` on every step.

**`content/generic-cs/bit-manipulation/floating-point.mdx`**: "Floating Point", order 4, beginner, 14 min. Example: 5.75, then
0.1 + 0.2. Learn: the layout, rounding, gaps, comparing, money.
1. **0.1 + 0.2 is not 0.3**: it prints `0.30000000000000004`.
2. **Fractions in binary**: places worth a half, a quarter, an eighth; 5.75 is `101.11`.
3. **0.1 never ends**: like 1/3 in decimal, so it must be rounded.
4. **Sign, exponent, fraction**: 64 bits, as scientific notation in base 2.
5. **Packing 5.75**: 1.4375 × 2², so the stored exponent is 2 + 1023 = 1025.
6. **Gaps grow**: neighbours get further apart, and integers stop being exact.
7. **Order matters**: rounding after each step, so addition is not associative.
8. **Special values**: Infinity, NaN and negative zero.
9. **Comparing and money**: a tolerance that fits the scale; cents as integers.
10. **Recap**.

Get right:
- A double has 1 sign, 11 exponent (bias 1023) and 52 stored fraction bits, giving 53 bits of precision.
- 0.1 is stored slightly off; the error is there before any addition. 0.5, 0.25 and 5.75 are exact.
- `Number.MAX_SAFE_INTEGER` is 2^53 − 1 = 9007199254740991, and `2 ** 53 + 1 === 2 ** 53` is true.
- `(0.1 + 0.2) + 0.3` is `0.6000000000000001`; `0.1 + (0.2 + 0.3)` is `0.6`.
- `Number.EPSILON` is 2^-52, the gap just above 1. It is not a tolerance for every size of number.
- NaN is not equal to itself; use `Number.isNaN`.

Links: `#/generic-cs/binary-representation`, `#/python/py-numbers-truthiness`, `#/rust/rs-scalar-types`,
`#/backend/schema-design` (money). Next: `text-encoding`.

**`content/generic-cs/bit-manipulation/text-encoding.mdx`**: "Text Encoding: Unicode & UTF-8", order 5, beginner, 14 min.
Example: the text `Café €5`, then one emoji. Learn: code points, UTF-8, length, mojibake, normalisation.
1. **Café turns into CafÃ©**: the bytes were fine; the reader used the wrong table.
2. **A number per character**: ASCII, then Unicode code points such as U+00E9.
3. **A code point is not bytes**: an encoding decides how to store the number.
4. **UTF-8 by size**: one to four bytes, with leading bits that say how many.
5. **Encoding é and €**: C3 A9, and E2 82 AC, worked bit by bit.
6. **Why UTF-8 won**: ASCII files stay valid, and a reader can find the next character start.
7. **UTF-16 and length**: why one emoji has `length` 2 in JavaScript.
8. **What a person calls a character**: combining marks, joined emoji, normalisation.
9. **At the edges**: decode on input, encode on output, and always name the encoding.
10. **Recap**.

Get right:
- `Café €5` is 7 code points and 10 UTF-8 bytes (3 + 2 + 1 + 3 + 1).
- UTF-8 uses 1 byte to U+007F, 2 to U+07FF, 3 to U+FFFF and 4 to U+10FFFF. Continuation bytes start with `10`.
- U+1F600 is `F0 9F 98 80` in UTF-8 and the pair `D83D DE00` in UTF-16. Its `.length` is 2; `[...s].length` is 1.
- UTF-16 is variable width too. Surrogates (U+D800 to U+DFFF) are not characters and are invalid in UTF-8.
- `é` can be one code point or `e` plus U+0301. They look the same and compare unequal until normalised (NFC).
- `TextEncoder` always produces UTF-8.

Links: `#/generic-cs/binary-representation`, `#/generic-cs/arrays`, `#/python/py-files-bytes`, `#/go/go-strings-runes`,
`#/rust/rs-slices`. Next: `p-vs-np`.

## Task 6: Testing (template `content/testing/automation-testing/unit-tests.mdx`; for `security-testing`, `api-testing.mdx`)

Stage: `<Flow>` on every step. Vitest and supertest, with the prices and tokens used by the template.

**`content/testing/automation-testing/tdd.mdx`**: "Test-Driven Development", order 3.5, group "Foundations", intermediate,
15 min. Example: `bundleDiscount(items)`: in every full set of three, the cheapest is free. Mug 800, Cap 1200 and Tote
2000 cost 4000 − 800 = 3200 cents. Learn: the cycle, small steps, refactoring, bugs, limits.
1. **Tests written after**: they tend to confirm the code you already have.
2. **Red, green, refactor**: three short phases with one job each.
3. **A list first**: write cases in words, simplest first.
4. **Red**: an empty cart; see it fail for the right reason.
5. **Green**: the least code that passes, even a constant.
6. **The next test forces the rule**: Mug, Cap and Tote replace the constant.
7. **Refactor on green**: change the shape, not the behaviour, and run the tests again.
8. **A bug starts with a test**: seven items reveal the grouping mistake.
9. **Where it helps and where it does not**: rules and bugs, against spikes and visual layout.
10. **Recap**.

Get right:
- One failing test at a time. TDD does not mean writing every test first.
- A test that has never failed proves little; a failure from a typo or a bad import is not the red you want.
- Refactoring changes structure without changing behaviour, and is never mixed with adding a case.
- TDD is a design and feedback habit. It does not replace integration, end-to-end or exploratory testing.
- State the rule for more than three items exactly (how sets are formed) and test 6 and 7 items against it.

Links: `#/testing/unit-tests`, `#/testing/test-doubles`, `#/testing/bdd-gherkin`, `#/testing/coverage-mutation`,
`#/testing/equivalence-boundaries`. Next: `api-testing`.

**`content/testing/automation-testing/security-testing.mdx`**: "Security Testing", order 10.5, group "Beyond Functional",
intermediate, 16 min. Example: the shop API with customers Ana and Ben and one admin. Learn: abuse cases, access tests,
input tests, scanners, reporting.
1. **Every test passes, Ben reads Ana's order**: functional tests ask what should work.
2. **Think like a misuser**: turn each rule into something that must be refused.
3. **The access matrix**: each role × each route, as a table test.
4. **Someone else's id**: the test no scanner writes for you.
5. **Tokens**: missing, expired, tampered, and still valid after a role change.
6. **Hostile input**: injection strings, extra fields, huge bodies; expect 4xx and no leak.
7. **Headers, cookies and limits**: assert flags and 429 like any other behaviour.
8. **Scanners**: code, dependency and running-app tools, and what each cannot see.
9. **Finding to fix**: a reproducible report, a failing test, then the fix.
10. **Recap**.

Get right:
- Only test systems you own or have written permission to test.
- A clean scan does not prove an app is secure. Scanners rarely find broken access rules, because they do not know them.
- ZAP's baseline scan is mostly passive; a full or active scan sends attacks and can change data, so not in production.
- 401 means not authenticated, 403 not allowed. The shop answers 404 for another customer's order.
- Assert the side effect as well as the status: after a refused `PATCH`, the row is unchanged.

Links: `#/testing/api-testing`, `#/devops/ops-shift-left-security` (owns pipeline scanning), `#/backend/web-vulnerabilities`,
`#/backend/app-authorization`, `#/testing/risk-regression`. Next: `bdd-gherkin`.

## Task 7: URLs and browser security (template `content/frontend/browser-apis/fetch-cors.mdx`)

Stage: `<Scene>` on every step, with at most 2 in-text `<Demo>`.

**`content/frontend/browser-apis/url-history.mdx`**: "URLs & the History API", order 5, intermediate, 14 min. Example: the shop's
`/products?sort=price` list and `/products/3` page. Learn: URL parts, search params, pushState and popstate, a tiny router,
deep links.
1. **The back button leaves the shop**: a page that swaps content without changing the URL.
2. **Parts of a URL**: `URL` instead of splitting strings.
3. **Search parameters**: `URLSearchParams` for filters and sort.
4. **pushState and replaceState**: a new entry, or a corrected one.
5. **popstate**: draw the page the user went back to.
6. **A router in twenty lines**: catch link clicks, change the URL, render.
7. **Clicks to leave alone**: new tabs, modifier keys, downloads, other origins.
8. **Refresh on a deep link**: the server must answer `/products/3` too.
9. **Title, focus and scroll**: what a full page load did for you.
10. **Recap**.

Get right:
- `pushState` and `replaceState` load nothing and do **not** fire `popstate`. Your code must render after calling them.
- `popstate` fires for back, forward and `history.go()` between entries of the same document.
- The new URL must be same-origin, or the call throws a `SecurityError`. The state must be cloneable.
- The part after `#` is not sent to the server.
- `URLSearchParams` decodes for you, treats `+` as a space, and returns strings or null.
- The Navigation API is the newer alternative: name it once **[verify browser support]**.

Links: `#/frontend/events`, `#/frontend/url-to-pixels`, `#/frameworks/ex-static-views` (the fallback), `#/frontend/keyboard-focus`,
`#/frameworks/react-routing`, `#/frameworks/vue-router`. Next: `browser-security`.

**`content/frontend/browser-apis/browser-security.mdx`**: "Browser Security: XSS, CSP & Clickjacking", order 6, intermediate,
16 min. Example: a shop product review that contains markup. Learn: how XSS works, safe output, CSP, framing, defence in
depth. Demo payloads stay harmless: they write text or log a line inside the sandbox.
1. **A review that runs code**: the page trusted text as HTML.
2. **What the script can do**: act as Ana, on your origin.
3. **Stored, reflected, DOM**: where the bad text came from.
4. **Text, not HTML**: `textContent`, and a sanitiser when HTML is truly needed.
5. **Escaping depends on place**: element text, attributes and URLs differ.
6. **CSP says what may run**: a nonce for your scripts, nothing for the rest.
7. **Rolling out a policy**: report first, then enforce.
8. **Clickjacking**: your page under someone else's button; `frame-ancestors`.
9. **Third parties and messages**: integrity hashes, `rel="noopener"`, and checking `event.origin`.
10. **Recap**.

Get right:
- A `<script>` inserted with `innerHTML` does not run, but `<img onerror>` does. So "no script tags" is not a filter.
- React and Vue escape text, but not raw HTML props, and escaping does not make a `javascript:` URL safe.
- CSP is a second layer. It limits an injection; it does not remove it.
- A nonce is new for every response. `'unsafe-inline'` is ignored for scripts when a nonce or hash is present.
- `frame-ancestors` replaces `X-Frame-Options` and is ignored in a `<meta>` policy.
- `HttpOnly` stops script from reading a cookie, not from sending requests with it.

Links: `#/frontend/fetch-cors` (owns the same-origin policy), `#/frontend/web-storage`, `#/backend/headers-cookies`,
`#/backend/web-vulnerabilities` (owns CSRF), `#/frameworks/ex-security`. Next: `critical-rendering-path`.

## Task 8: Security on the server (template `content/backend/auth/sessions-tokens.mdx`)

Stage: `<Scene>` on every step, with at most 2 in-text `<Demo>`. Express and `pg`, roles `customer` and `admin`, and
404 for another customer's order, all as in `ex-authorization`.

**`content/backend/auth/app-authorization.mdx`**: "Authorization in an App", order 4, intermediate, 15 min. Example: Ana's order
101, Ben, and an admin. Learn: roles, ownership in the query, lists, one policy, tests. Angle: **where in the code and
SQL** the rule lives; the middleware itself belongs to `ex-authorization`.
1. **Change 101 to 102**: Ben reads Ana's order (an insecure direct object reference, IDOR).
2. **Who, then what**: authentication against authorization; 401 against 403.
3. **Roles**: coarse rules, denied by default.
4. **Ownership in the query**: `WHERE id = $1 AND user_id = $2`.
5. **Writes too**: no row updated means refuse, with no gap between check and change.
6. **Lists, counts and exports**: the places where the filter is forgotten.
7. **One policy function**: `can(user, action, order)`, used by every route.
8. **403 or 404**: whether to reveal that the row exists.
9. **A net in the database**: row-level security as a second layer.
10. **Recap**: with the rules table as the test plan.

Get right:
- Unguessable ids (UUIDs) make guessing hard. They do not replace the check: ids leak in links and logs.
- Take the user id from the session or verified token, never from the body, query or a header the client sets.
- Hiding a button is not authorization.
- A role stored in a token stays valid until the token expires.
- Row-level security is skipped by superusers, roles with `BYPASSRLS` and, unless `FORCE`d, the table's owner. With a
  pool, set the user per transaction (`SET LOCAL` or `set_config(..., true)`).

Links: `#/backend/sessions-tokens`, `#/frameworks/ex-authorization`, `#/system-design/authorization` (relationships, tenants),
`#/frameworks/nest-authorization-roles`, `#/testing/security-testing`. Next: `web-vulnerabilities`.

**`content/backend/auth/web-vulnerabilities.mdx`**: "Common Web Vulnerabilities", order 5, intermediate, 16 min. Example: four
attacks on the shop API. Learn: one shared cause, then each attack and its fix.
1. **Input that becomes an instruction**: the pattern behind all four.
2. **SQL injection**: a quote ends the string and the rest is SQL.
3. **Parameters, and what they cannot do**: values travel apart from the SQL; column names need an allow-list.
4. **Mass assignment**: `{ "role": "admin" }` in a profile update.
5. **Allow-listed fields**: a schema chooses what may be written.
6. **CSRF**: another site makes Ana's browser send her cookie.
7. **Stopping CSRF**: `SameSite`, a token or an `Origin` check, and no changes on GET.
8. **SSRF**: "import image from URL" reaches your internal network.
9. **Stopping SSRF**: allow-list, resolved addresses, redirects, and network rules.
10. **Recap**: a table of attack, cause and fix.

Get right:
- A placeholder binds a value. It cannot stand for a table, a column or `ASC`; choose those from a fixed map.
- An ORM does not protect raw string-built queries.
- CSRF needs credentials the browser attaches by itself (cookies). A token that your script puts in a header is not
  exposed to it, though XSS is then the worry.
- CORS does not stop CSRF: a simple cross-site POST is sent, only its response is hidden.
- `SameSite=Lax` still sends cookies on top-level GET navigations, and works per **site**, not per origin.
- For SSRF, check the address actually connected to, again after each redirect; a name can resolve differently the second
  time. Block private, loopback and link-local ranges (cloud metadata is at 169.254.169.254).

Links: `#/backend/sql-basics`, `#/backend/validation-errors`, `#/frontend/fetch-cors`, `#/frontend/browser-security` (owns
XSS), `#/frameworks/ex-security`, `#/backend/app-authorization`. Next: `processes-threads`.

## Task 9: Paths and probabilistic sets (templates `content/generic-cs/graphs/dijkstra.mdx` and `content/generic-cs/hashing/collision-handling.mdx`)

Stage: `<Scene>` on every step.

**`content/generic-cs/graphs/bellman-ford-floyd-warshall.mdx`**: "Bellman-Ford & Floyd-Warshall", order 5.5, intermediate, 16 min.
Example: A→B 4, A→C 5, C→B −3, B→D 2. Learn: why Dijkstra fails, rounds, negative cycles, all pairs, choosing.
1. **A discount breaks Dijkstra**: B is settled at 4 before the route through C, which costs 2, is seen.
2. **Relax every edge**: no choosing, repeat.
3. **Round 1**: with edges in the order B→D, C→B, A→C, A→B, only C = 5 and B = 4 are found.
4. **Rounds 2 and 3**: B = 2 and D = 6, then D = 4.
5. **Why V − 1 rounds**: a shortest path has at most V − 1 edges.
6. **Negative cycles**: add D→C −2; one more round still improves.
7. **Every pair at once**: a distance matrix, and "may I pass through k?".
8. **Filling the matrix**: allow A, then B (A→D becomes 6), then C (A→B 2, A→D 4), then D.
9. **Which one when**: BFS, Dijkstra, Bellman-Ford, Floyd-Warshall with their costs.
10. **Recap**.

Get right:
- Bellman-Ford is O(V × E); Floyd-Warshall is O(V³) time and O(V²) space, with k as the **outer** loop.
- Round V improving something means a negative cycle **reachable from the source**, not merely somewhere in the graph.
- Negative edges are fine; a negative cycle means no shortest path exists for the vertices it can reach.
- The new cycle C→B→D→C sums to −3 + 2 − 2 = −3.
- Skip vertices still at Infinity when relaxing, and stop early when a round changes nothing.
- In Floyd-Warshall a negative cycle shows as a negative number on the diagonal.

Links: `#/generic-cs/dijkstra`, `#/generic-cs/bfs`, `#/generic-cs/graph-representations`,
`#/generic-cs/memoization-tabulation`. Say that this is the same Robert Floyd as the cycle finder in
`#/generic-cs/fast-slow-pointers` but a different algorithm. Next: `union-find`.

**`content/generic-cs/hashing/bloom-filters.mdx`**: "Bloom Filters", order 4, intermediate, 14 min. Example: "is this username
taken?" with 16 bits and 3 hashes. Learn: the two answers, adding, false positives, sizing, limits. Compute the hash
positions with the shown code; do not invent them.
1. **A set too big for memory**: a million names, asked on every keystroke.
2. **Bits instead of keys**: an array of bits and a few hash functions.
3. **Add**: set k bits.
4. **Look up a name that is there**: every bit is 1, so "maybe".
5. **Look up a name that is not**: one 0 bit is proof, "definitely not".
6. **A false positive**: other names set all of its bits.
7. **Choosing m and k**: about 9.6 bits a key and 7 hashes for 1%.
8. **No delete, no list**: why clearing a bit breaks other keys; counting filters named.
9. **Where it is used**: in front of a slower, exact check.
10. **Recap**.

Get right:
- No false negatives, as long as nothing is removed. "Maybe" must be confirmed by the real store.
- The false-positive rate is about (1 − e^(−kn/m))^k. The best k is (m/n) × ln 2.
- One million keys at 1% need about 9.6 million bits, roughly 1.2 MB, whatever the length of the keys.
- Adding more keys than planned raises the error rate; it does not fail. It cannot be resized without the keys.
- More hash functions is not always better: past the best k, the array fills up.

Links: `#/generic-cs/hash-tables`, `#/generic-cs/collision-handling`, `#/generic-cs/bitmask-tricks`,
`#/system-design/storage-engines` (filters in an LSM tree). Next: `binary-trees`.

## Task 10: Routing and dialogs (templates `content/frameworks/react/suspense-errors.mdx`, `content/frameworks/react/refs-dom.mdx` and `content/frameworks/angular/ng-routing.mdx` with `content/frameworks/vue/vue-pinia.mdx` for Vue style)

Stage: `<Flow>` on every step. Needs Task 1.

**`content/frameworks/react/react-routing.mdx`**: "Routing", order 13.3, group "Routing & Overlays", intermediate, 16 min.
Example: `/`, `/products/:id`, `/cart`, `/orders`. React Router in data mode. Learn: routes, links and params, nested
layouts, loaders, errors and lazy routes.
1. **One page, many URLs**: state alone breaks back, refresh and sharing.
2. **A route table**: `createBrowserRouter` and `RouterProvider`.
3. **Link and NavLink**: change the URL without reloading the page.
4. **Params are strings**: `useParams`, convert, handle "not found".
5. **Nested routes and Outlet**: the header stays while the page changes.
6. **Loaders**: data starts with the navigation, not after the render.
7. **Navigating from code**: after a form, in a handler or an action; `replace` for sign-in.
8. **Errors, 404 and lazy routes**: an error element, `*`, and code on demand.
9. **Protected routes**: redirect for comfort; the API decides.
10. **Recap**.

Get right:
- From version 7, imports come from `react-router`; `react-router-dom` remains for older code **[verify current major]**.
- Routes are ranked by how specific they are, not by the order written.
- Loaders of matched routes run in parallel, so nesting does not create a waterfall.
- Do not call `navigate()` while rendering. Use `<Navigate>`, a loader's `redirect`, or an event handler.
- A plain `<a href>` to your own page reloads everything.
- Going from product 1 to 2 keeps the same component mounted, so its state stays.

Links: `#/frontend/url-history` (owns history), `#/frameworks/state-management` ("The URL is state too"),
`#/frameworks/data-fetching`, `#/frameworks/suspense-errors`, `#/frameworks/ex-static-views`. Next: `portals-dialogs`.

**`content/frameworks/react/portals-dialogs.mdx`**: "Portals & Accessible Dialogs", order 13.6, group "Routing & Overlays",
intermediate, 15 min. Example: "Remove Mug from the cart?" and a toast. Learn: why portals, events, `<dialog>`, focus,
naming.
1. **A dialog cut in half**: the card's `overflow` and stacking context trap it.
2. **createPortal**: another place in the DOM, the same place in React.
3. **Events and context follow React**: a click in the portal bubbles to the React parent.
4. **What a dialog owes the user**: a name, focus in, focus kept, Escape, focus back.
5. **showModal does most of it**: the native element, opened from an effect.
6. **Keeping state in step**: Escape closes the element, so listen for `close`.
7. **Names and first focus**: `aria-labelledby`, and where focus should start.
8. **Portals that are not modal**: toasts and menus, and `aria-live`.
9. **Portals and the server**: no `document.body` there.
10. **Recap**.

Get right:
- A portal changes only the DOM parent. Context and React events still use the React tree.
- `showModal()` uses the top layer, makes the rest inert, closes on Escape and restores focus. The `open` attribute gives
  a **non-modal** dialog with none of that.
- A native modal does not need a portal to escape clipping or `z-index`.
- A click on the backdrop does not close it by default.
- In Strict Mode the effect runs twice in development, so its cleanup must call `close()`.

Links: `#/frontend/keyboard-focus` (owns focus rules), `#/frontend/css-positioning`, `#/frameworks/refs-dom`,
`#/frameworks/effects`, `#/frontend/dp-headless`. Next: `server-components`.

**`content/frameworks/vue/vue-router.mdx`**: "Vue Router", order 13.5, group "Routing", intermediate, 15 min. Same shop routes.
Learn: routes, params, component reuse, guards, lazy routes.
1. **One page, many URLs**: `v-if` on a string breaks back and refresh.
2. **createRouter**: routes, web history and `app.use(router)`.
3. **RouterLink and RouterView**: links, active classes and the slot for the page.
4. **Params as props**: `props: true` keeps the page testable.
5. **Same component, new id**: why the data stays old, and three fixes.
6. **Nested routes**: layouts, and child paths without a leading slash.
7. **push, replace and named routes**: navigate by name, not by gluing strings.
8. **Guards**: return `false`, a location, or nothing.
9. **Lazy routes, 404 and scroll**: `import()`, a catch-all, `scrollBehavior`.
10. **Recap**.

Get right:
- `/products/1` to `/products/2` **reuses** the component, so `onMounted` does not run again. Watch the param or prop, use
  `onBeforeRouteUpdate`, or give `<RouterView>` a key.
- `useRoute()` is reactive; destructuring `params` from it loses updates. Params are strings (or arrays of strings).
- Guards return a value; the `next()` callback is the old style.
- The catch-all is `/:pathMatch(.*)*`, in backticks in prose.
- `createWebHistory` needs the server fallback; `createWebHashHistory` does not.
- A guard improves the experience and protects nothing: the API must check.

Links: `#/frontend/url-history`, `#/frameworks/vue-async-suspense` (owns nesting with Suspense), `#/frameworks/vue-watchers-lifecycle`,
`#/frameworks/ng-routing`, `#/frameworks/vue-ssr-nuxt` (file routes). Next: `vue-ssr-nuxt`.

## Task 11: Python (templates `content/python/py-iteration-types/py-stdlib-tour.mdx` and `content/python/py-functions/py-exceptions.mdx`)

Stage: `<Flow>` on every step. Python 3.12, standard library only.

**`content/python/py-iteration-types/py-regex.mdx`**: "Regular Expressions", order 4.5, group "Data & I/O", intermediate, 15 min.
Example: trail-camera file names such as `cam03_20250330-0612_fox.jpg`. Learn: patterns, the right function, groups,
greediness, when not to.
1. **Splitting stops working**: three separators and optional parts.
2. **Literals, classes, quantifiers**: read a pattern piece by piece.
3. **Raw strings**: keep backslashes for the regex engine.
4. **search, match, fullmatch**: anywhere, at the start, or the whole text.
5. **Groups with names**: from text to a dict.
6. **findall, finditer, sub**: many matches, and replacing.
7. **Greedy and lazy**: `.*` takes too much.
8. **Readable and safe patterns**: `re.VERBOSE`, and nested quantifiers that explode.
9. **When not to use one**: string methods, `pathlib`, and real parsers for HTML and JSON.
10. **Recap**.

Get right:
- `re.match` anchors only at the start; validate with `fullmatch`. `$` also matches before a final newline.
- A failed match returns `None`, so `.group()` on it raises `AttributeError`.
- `findall` returns the groups, not the whole match, when the pattern has groups.
- On `str`, `\d` and `\w` match Unicode digits and letters; use `[0-9]` or `re.ASCII` when you mean ASCII.
- `re` caches compiled patterns, so `re.compile` is mainly for a name and reuse, not a large speed-up.
- Lazy quantifiers change what matches, not the worst case. Atomic groups and possessive quantifiers exist since 3.11.

Links: `#/python/py-strings-text`, `#/python/py-stdlib-tour`, `#/python/py-files-bytes`, `#/python/py-pattern-matching`. Next:
`py-type-hints`.

**`content/python/py-ecosystem/py-debugging-logging.mdx`**: "Debugging with pdb & Logging in Depth", order 3.5, group
"Projects & Tools", intermediate, 16 min. Example: a bakery oven planner whose total minutes are wrong. Learn: pdb,
post-mortem, logger tree, handlers, configuration.
1. **print everywhere**: slow to add, easy to forget, no levels.
2. **breakpoint()**: stop on a line and look around.
3. **Moving in pdb**: `n`, `s`, `c`, `p`, `w`, `u`, `b`.
4. **After the crash**: post-mortem on the frame that failed.
5. **The logger tree**: names with dots, and records that travel up.
6. **Handlers, formatters, levels**: two filters, not one.
7. **Exceptions and context**: `log.exception`, and ids with `extra`.
8. **dictConfig once**: configure at the entry point, console and rotating file.
9. **Why nothing shows, or shows twice**: the common faults.
10. **Recap**.

Get right:
- A record passes the logger's effective level, then each handler's own level. Going up the tree it uses ancestors'
  **handlers** and does not re-check ancestors' logger levels.
- Handlers on both a child and the root print the line twice; fix it with one handler at the root or `propagate = False`.
- `basicConfig` does nothing if the root logger already has handlers, unless `force=True`.
- `dictConfig` disables existing loggers by default; set `disable_existing_loggers` to `False`.
- `log.exception` belongs in an `except` block; it logs at ERROR with the traceback.
- `PYTHONBREAKPOINT=0` turns `breakpoint()` off. `pytest --pdb` opens the debugger at a failure.

Links: `#/python/py-stdlib-tour` (owns basic logging), `#/python/py-exceptions`, `#/python/py-pytest`, `#/backend/logging`. Next:
`py-threads-gil`.

## Task 12: Go (templates `content/go/go-production/go-json.mdx` and `content/go/go-production/go-http-server.mdx`)

Stage: `<Flow>` on every step. Group "Data & Logging". Needs Task 1.

**`content/go/go-production/go-database-sql.mdx`**: "Databases with database/sql", order 5.3, intermediate, 16 min. Example: a
garden log, `garden.db`, with a `plantings` table; driver `modernc.org/sqlite`, registered as `"sqlite"`. Learn: DB and
driver, queries, no rows, transactions, pool and context.
1. **A notebook that must survive a restart**: and be searched.
2. **An interface and a driver**: `database/sql` plus a blank import.
3. **sql.Open opens nothing**: `PingContext` finds out.
4. **Exec with placeholders**: insert, never by joining strings.
5. **Many rows**: `Next`, `Scan`, `Close`, `Err`.
6. **One row or none**: `QueryRowContext` and `sql.ErrNoRows`.
7. **NULL**: `sql.Null[T]` or a pointer.
8. **Transactions**: `defer tx.Rollback()`, then `Commit`.
9. **The DB is a pool**: limits, lifetimes and context timeouts.
10. **Recap**.

Get right:
- `*sql.DB` is a pool, safe for many goroutines. Open one per program, not one per request.
- Always check `rows.Err()` after the loop: `Next` returns false for an error too. `defer rows.Close()` after the check.
- Placeholders depend on the driver: `?` for SQLite and MySQL, `$1` for Postgres.
- Open connections are unlimited by default, and idle ones are kept to 2.
- `Rollback` after a successful `Commit` returns `sql.ErrTxDone` and is harmless. Inside a transaction use `tx`, not `db`.
- With SQLite `:memory:`, each pooled connection gets its own empty database. Use a file. `sql.Null[T]` is since Go 1.22.

Links: `#/go/go-errors`, `#/go/go-error-wrapping`, `#/go/go-context`, `#/go/go-closures-defer`, `#/backend/connection-pooling`,
`#/backend/transactions`. Next: `go-slog-iterators`.

**`content/go/go-production/go-slog-iterators.mdx`**: "Structured Logs & Iterators: slog and range-over-func", order 5.6,
intermediate, 16 min. Example: a bike counter that logs `{"msg":"count","station":"bridge","bikes":42}` lines, then a
report that reads them back. Learn: structured logs, handlers, writing an iterator, stopping early, errors.
1. **A log you cannot query**: `log.Printf` sentences need text surgery.
2. **slog records**: a message plus keys and values (since Go 1.21).
3. **Handlers and levels**: text for people, JSON for programs, and a level that changes at run time.
4. **With and groups**: fields that every line should carry.
5. **Costs and mistakes**: missing values, `LogAttrs`, and hiding secrets with `LogValuer`.
6. **Reading it back, all at once**: a slice of a day's lines wastes memory.
7. **An iterator of entries**: `iter.Seq2[Entry, error]` and `yield` (since Go 1.23).
8. **break must work**: return as soon as `yield` says false, and close the file with `defer`.
9. **Combining iterators**: a filter, `slices.Collect`, and total bikes per station.
10. **Recap**: write structured, read lazily.

Get right:
- After `yield` returns false, calling it again panics. Check it every time.
- An odd number of key-value arguments logs under `!BADKEY`; `go vet` catches it.
- Arguments are evaluated even when the level is off. `Enabled` or a `LogValuer` avoids the expensive part.
- The default JSON keys are `time`, `level` and `msg`. Decoded into `any`, the count is a `float64`: use a struct.
- An iterator over a reader works once. Range over a function starts no goroutine.
- `maps.Keys` returns an iterator in random order; `iter.Pull` needs its `stop` called.

Links: `#/go/go-control-flow` (introduced iterators), `#/go/go-json`, `#/go/go-io-interfaces`, `#/go/go-functions`,
`#/devops/ops-logs`, `#/backend/logging`. Next: `go-profiling`.

## Task 13: Finding things (template `content/system-design/data/indexes.mdx`)

Stage: `<Flow>` on every step.

**`content/system-design/data/search-indexes.mdx`**: "Search Indexes", order 2.5, intermediate, 15 min. Example: a recipe site with
1 "tomato soup", 2 "roast tomato pasta", 3 "soup with pasta", 4 "chicken soup". Learn: the inverted index, analysis,
ranking, freshness, scaling.
1. **LIKE reads every recipe**: a B-tree cannot help with a word in the middle.
2. **Turn it inside out**: word to list of documents (tomato 1, 2; soup 1, 3, 4; pasta 2, 3).
3. **Text into terms**: lower-case, split, stem; the same for the query.
4. **Two words**: intersect sorted lists; "tomato soup" gives recipe 1.
5. **Best first**: rare words count more, long texts count less.
6. **Typos and prefixes**: edit distance, n-grams, and their price.
7. **Segments**: new files, merged later; why a new recipe shows up a moment late.
8. **Keeping it in step**: the database is the truth; events or change capture feed the index.
9. **Across shards**: ask every shard, merge the top results.
10. **Recap**: with when Postgres full-text search is enough.

Get right:
- Different analysis at index and query time silently finds nothing.
- BM25 is the usual ranking: it uses term frequency with diminishing returns, rarity and length.
- Segments do not change. A delete marks a document, and a merge removes it.
- A search engine is near real time: Elasticsearch refreshes about once a second by default for actively searched
  indexes. A search index is not a system of record.
- Writing to the database and the index from one request is a dual write and drifts; use an outbox or change capture.
- `LIKE 'tom%'` can use a suitable B-tree index; `LIKE '%tom%'` cannot (a trigram index can).

Links: `#/system-design/indexes`, `#/system-design/storage-engines`, `#/system-design/sharding`,
`#/system-design/outbox-in-practice`, `#/generic-cs/tries`, `#/generic-cs/edit-distance`. Next: `geo-proximity`.

**`content/system-design/data/geo-proximity.mdx`**: "Geo Search: Geohash & Quadtrees", order 2.7, intermediate, 15 min. Example:
scooters within 500 m of a rider. Learn: why two indexes fail, geohash, neighbours, quadtrees, moving objects. Compute
every geohash with code.
1. **Which scooters are near me?**: distance to all of 200,000 is wasted work.
2. **Two indexes, two long strips**: latitude and longitude alone each match far too much.
3. **Cut the map into cells**: near things share a cell.
4. **Geohash**: halve longitude, then latitude, and write the bits as text.
5. **A prefix is an area**: an ordinary B-tree can answer it.
6. **The edge problem**: search the cell and its 8 neighbours, then measure the real distance.
7. **Quadtree**: split only where it is crowded.
8. **Things that move**: update on cell change, expire silent ones, keep it in memory.
9. **Sharding and choosing**: hot city cells; PostGIS, S2 and H3 named.
10. **Recap**.

Get right:
- Geohash starts with a longitude bit, and each character holds 5 bits. Near the equator, 6 characters are about
  1.2 km × 0.6 km and 7 about 153 m × 153 m.
- A shared prefix means close; the reverse is false. Two points metres apart across a border may share nothing.
- The cell size must be at least the radius for the 3 × 3 block to be enough. For 500 m that means 6 characters, away
  from high latitudes.
- A degree of longitude shrinks with latitude, about 111 km at the equator and half that at 60°, so cells get narrower.
- The cell search returns candidates. The final step filters by true (great-circle) distance.
- A quadtree adapts to density; a fixed geohash length does not.

Links: `#/system-design/indexes`, `#/system-design/sharding`, `#/system-design/caching`, `#/generic-cs/binary-trees`. Next:
`storage-engines`.

## Task 14: Time and history (templates `content/system-design/data/consensus.mdx` and `content/system-design/architecture/sagas.mdx`)

Stage: `<Flow>` on every step.

**`content/system-design/data/clocks-ordering.mdx`**: "Clocks & Ordering", order 8.5, advanced, 15 min. Example: a shared
shopping note edited on nodes A, B and C. Learn: skew, happens-before, Lamport, vectors, choosing.
1. **The newer edit lost**: last write wins, and one clock ran ahead.
2. **Two kinds of clock**: time of day can jump; a monotonic clock only measures elapsed time.
3. **Skew never reaches zero**: synchronisation narrows it.
4. **Happens-before**: same node, message sent then received, and chains of those.
5. **Lamport clocks**: a counter that travels with messages.
6. **What Lamport cannot say**: a smaller number does not prove "earlier".
7. **Vector clocks**: one counter per node reveals concurrent edits.
8. **Now they conflict, then what?**: merge, ask, or drop knowingly.
9. **Real systems**: hybrid clocks, bounded uncertainty, or one log that orders everything.
10. **Recap**.

Get right:
- If a happened before b then L(a) < L(b). The converse is false.
- On receive: max(own, received) + 1. Node ids break ties and give a total order, which is not the real-time order.
- V(a) < V(b) needs every entry ≤ and at least one smaller. Otherwise, if they differ, the events are concurrent. Example:
  A writes [1,0,0], B receives it and gets [1,1,0], C writes [0,0,1]: C is concurrent with both.
- Vector clocks detect a conflict; they do not resolve it. They grow with the number of writers.
- Measure durations and timeouts with a monotonic clock, and never compare its values between machines.

Links: `#/system-design/unique-ids` (clock trouble in ids), `#/system-design/cap` (when copies disagree),
`#/system-design/replication`, `#/system-design/consensus`, `#/system-design/pubsub` (order in a partition). Next: `consensus`.

**`content/system-design/architecture/event-sourcing.mdx`**: "Event Sourcing", order 5, advanced, 16 min. Example: a prepaid
transit card: opened, topped up 2000, two rides of 280, balance 1440 cents. Learn: events as truth, safe appends,
projections, replays, costs.
1. **Why is the balance 1440?**: a stored number cannot explain itself.
2. **The events are the data**: 0 + 2000 − 280 − 280 = 1440 (one paragraph, then link `dp-cqrs`).
3. **One stream per card**: the unit of ordering and consistency.
4. **Two gates at once**: append only if the version is still what you read.
5. **Projections**: separate consumers with a saved position build the read tables.
6. **Late and repeated events**: lag, idempotent handlers and position saved with the write.
7. **Rebuilding a view**: replay into a new table next to the old one, then switch.
8. **Old events, new code, erased people**: versions, upcasters, and encrypted personal data.
9. **Is it the right tool?**: against an audit table, change capture and plain pub/sub.
10. **Recap**.

Get right:
- An event is a past fact and is never edited; a mistake is corrected by a new event.
- Event sourcing is not the same as publishing events, and CQRS does not require it.
- The version check must be atomic in the store, for example a unique key on (stream, version).
- Replays must not repeat side effects such as emails or charges.
- Kafka is a good event **transport**. As the store it lacks a cheap per-entity read and a per-entity version check.
- A snapshot is a cache and can always be rebuilt.

Links: `#/backend/dp-cqrs` (owns the fold and snapshots), `#/system-design/pubsub`, `#/system-design/kafka-event-streaming`,
`#/system-design/sagas`, `#/system-design/outbox-in-practice`, `#/system-design/clocks-ordering`. Next: `authentication`.

## Task 15: TypeScript, Rust and DevOps (one lesson each)

Stage: `<Flow>` on every step. Needs Task 1 for the serde exception.

**`content/typescript/types-in-practice/typing-iterators.mdx`**: "Typing Iterators & Generators", order 3.5, group "Reusable
Types", intermediate, 14 min. Template: `content/typescript/types-in-practice/generics.mdx`. Example: paging through shop
orders. Learn: `Iterable`, the result union, `Generator`, generics, async.
1. **A function that wants only arrays**: `Order[]` refuses a Set and a generator.
2. **Accept Iterable**: ask for the least you need.
3. **Iterable, Iterator, IteratorResult**: who has which method.
4. **Narrowing next()**: `done` tells the two results apart.
5. **Generator with three types**: yielded, returned, and passed in.
6. **Annotate the return**: what is inferred, and what is not.
7. **A generic helper**: `take<T>` and `filter` with a type predicate.
8. **Pages that arrive later**: `AsyncGenerator<Order>` and `for await`.
9. **Settings that matter**: `target`, `lib` and strict iterator returns.
10. **Recap**.

Get right:
- `Generator<T, TReturn, TNext>`: `for...of` gives only `T` and drops the return value.
- `yield` evaluates to `TNext`. Using it without a return annotation gives error TS7057 under strict settings.
- Accept `Iterable<T>` for parameters, and return `Generator<T>` or `IterableIterator<T>`.
- An `AsyncGenerator<Order>` yields `Order`, not `Promise<Order>`.
- `strictBuiltinIteratorReturn` (TypeScript 5.6, part of `strict`) types the end value of built-in iterators as undefined.
- Iterator helper types need a recent `lib` **[verify name for the current version]**.

Links: `#/frontend/iterables-destructuring` (owns the protocol), `#/typescript/generics`, `#/typescript/narrowing-control-flow`,
`#/typescript/errors-async`. Next: `modules-declarations`.

**`content/rust/rs-systems/rs-files-cli-serde.mdx`**: "Files, CLI Arguments & serde", order 8.5, group "Testing, Tooling &
Performance", intermediate, 16 min. Template: `content/rust/rs-data-errors/rs-error-design.mdx`. Example: `runlog`, a small
tool: `runlog add 5.2 1710` and `runlog summary`, stored in `runs.json`. Learn: arguments, files, buffering, serde, exit codes.
1. **A tool you can run tomorrow**: values must outlive the process.
2. **Arguments**: `env::args`, and where the first one comes from.
3. **From strings to a command**: `parse`, `match` and an enum.
4. **Reading a file**: the whole text, or line by line with `BufReader`.
5. **Writing**: truncate, append, and flush a `BufWriter`.
6. **serde derives**: a struct to JSON and back.
7. **When the JSON does not fit**: missing, unknown and optional fields.
8. **Errors and exit codes**: messages to stderr, `ExitCode`.
9. **The whole tool**: load, change, save through a temporary file.
10. **Recap**: with clap named for larger tools.

Get right:
- `env::args()` starts with the program name, and panics on arguments that are not valid Unicode (`args_os` does not).
- `File::create` empties an existing file. Use `OpenOptions` to append.
- Dropping a `BufWriter` flushes it but ignores errors: call `flush()`.
- `serde` needs the `derive` feature. `serde` is the framework and `serde_json` the format.
- Unknown JSON fields are ignored by default. A missing field is an error unless it is an `Option` or has a default.
- Returning `Err` from `main` prints the `Debug` form and exits with code 1.

Links: `#/rust/rs-question-mark`, `#/rust/rs-error-design`, `#/rust/rs-macros` (derive), `#/rust/rs-toolchain-cargo`,
`#/rust/rs-enums-match`. Next: `rs-performance`.

**`content/devops/kubernetes/k8s-gitops.mdx`**: "GitOps", order 23.5, group "Security & Operations", intermediate, 15 min.
Template: `content/devops/kubernetes/k8s-helm-kustomize.mdx`. Follow the Kubernetes style sheet in
`docs/superpowers/plans/2026-12-22-kubernetes-module.md`. Example: a `shop-deploy` repository with `k8s/overlays/prod`, Argo
CD as the one tool, Flux named. Learn: pull against push, the agent, a release, drift, limits.
1. **Who changed production?**: CI, Sam's laptop and a midnight `kubectl edit`.
2. **Push and pull**: a pipeline with cluster credentials, against an agent inside.
3. **Four principles**: declarative, versioned, pulled automatically, continuously reconciled.
4. **App repo and config repo**: CI builds the image and commits its digest.
5. **An Argo CD Application**: source, path, destination.
6. **Release and rollback**: merge a change, or `git revert` it.
7. **Drift**: out of sync, self-heal and prune.
8. **Secrets, migrations and the HPA**: three things that do not simply live in git.
9. **When it is worth it**: one small cluster against many teams.
10. **Recap**.

Get right:
- GitOps is more than keeping YAML in git: an agent keeps comparing and correcting.
- With automated sync in Argo CD, `prune` and `selfHeal` are both **off** by default. So a manual edit is only reported as
  drift until self-heal is on.
- Reverting a commit restores manifests, not data. Link expand and contract.
- CI needs write access to the config repository, not to the cluster. That repository becomes the thing to protect.
- Leave `replicas` out of git when an HPA owns it, or the two fight.
- An encrypted secret (Sealed Secrets, SOPS) or a reference (External Secrets) may be in git; a plain Secret may not.

Links: `#/devops/k8s-helm-kustomize`, `#/devops/ops-cd-environments`, `#/devops/ops-iac-state-drift`,
`#/devops/ops-rollbacks-migrations`, `#/devops/k8s-secrets`, `#/devops/k8s-autoscaling`. Next: `k8s-debugging-observability`.

## Task 16: Pointer edits in existing lessons (orchestrator; after Tasks 2-15 and the fact-checkers)

One or two sentences per file; search for the quoted words, because line numbers will have moved. No other change.

Required, because the text becomes wrong:
- `content/backend/auth/oauth-basics.mdx`: "That closes the Auth module. Next, the Server Runtime module…" → next is
  [Authorization in an App](#/backend/app-authorization).
- `content/frameworks/vue/vue-transitions.mdx`: "the next lesson, Server Rendering & Nuxt" → the next lesson is
  [Vue Router](#/frameworks/vue-router).
- `content/frontend/browser-apis/web-storage.mdx`, `content/backend/databases/transactions.mdx` and
  `content/frameworks/react/transitions.mdx`: check the last step for an unlinked "next" claim, and fix it if there is one.

Recommended, so that "Next" links follow the reader's order:
- `test-doubles` → `tdd`; `load-testing-k6` → `security-testing`; `classes-structural` → `typing-iterators`;
  `py-stdlib-tour` → `py-regex`; `py-pytest` → `py-debugging-logging`; `rs-workspaces-tooling` → `rs-files-cli-serde`;
  `k8s-helm-kustomize` → `k8s-gitops`.
- One link each where a topic is only named: `dijkstra` (Bellman-Ford), `storage-engines` (Bloom filters), `dp-cqrs`
  (event sourcing), `go-control-flow` ("Writing your own comes later").

**Test:** `npx vitest run src/content-index`, and `git diff --stat` shows only these files.

## Verification

One `tester`, after Task 16:

```bash
npm test
npx tsc -b --noEmit
npm run lint
npm run check:flows
npm run build      # only here, with no other agent running
```

Then: `git status` shows 32 new `.mdx` files; every `](#/track/slug)` in them resolves to a file; no new file lacks
`status: ready`.

In the browser (`npm run dev`), in light and dark, at 1280 px and 390 px: the new React, Vue and Go groups appear in the
right place; `css-positioning` and `css-transitions` demos work, with reduced motion too; both `native-forms` demos show
validation messages; the `browser-security` demo only affects its own frame; `text-encoding` shows its emoji;
`bellman-ford-floyd-warshall` labels do not overlap.

Then one `reviewer` per 8 lessons, starting with the "Get right" lists.

## Risks

- **Late build errors.** Vitest does not check real frontmatter, so a wrong group or `learn` step appears only in the final
  build. The MDX check catches syntax; writers must compare `module`, `group` and `step` values with this plan.
- **Security lessons.** `browser-security`, `web-vulnerabilities`, `app-authorization` and `security-testing` give advice
  people copy. Review those four first, and check that they agree on 404 against 403 and on where CSRF is taught.
- **Overlap.** The closest pairs are `event-sourcing` and `dp-cqrs`; `app-authorization` and `ex-authorization`;
  `connection-pooling` and `db-transactions-in-practice`; `portals-dialogs` and `keyboard-focus`.
- **Fast-moving APIs.** React Router and Vue Router versions, TypeScript `lib` names, new CSS and Argo CD defaults. Items
  marked **[verify]** are left out when they cannot be confirmed.
- **Samples that may not run locally.** Argo CD needs a cluster, `serde` and the SQLite driver need a download. Writers
  report what they did not run.
- **Concurrent edits.** Fact-checkers may change a term or a table that a new lesson relies on. Task 16 and the review come
  after they finish for that reason.
