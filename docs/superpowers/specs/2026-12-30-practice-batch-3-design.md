# Practice, third batch: three stories and a second day for Sale Day

Date: 2026-12-30. The user picked these from a table: stories 1 (Testing), 2 (React) and 4 (TypeScript), and
story 6 (harder System Design) added to the existing Sale Day. Builds on `2026-12-30-practice-section-design.md`
and `2026-12-30-practice-more-stories-design.md`, whose rules all still apply.

## Intent

No story practises Testing, Frameworks or TypeScript yet, and Sale Day stops before the harder scaling problems.
Add 24 scenarios (96 flows) in the same outage format.

## Shared changes

- A story has 6 to 12 scenarios (was exactly 6). Sale Day has 12; the first six keep their ids and order, so saved progress still counts.
- Each story has its own colour. Break-in moves from `testing` to `rust`, so The Green Build can use `testing`.
- Sale Day's summary and intro speak of two days: the sale, then the second day.
- Order: Sale Day, Release Day, The Order Mix-up, Break-in, The Slow Page, The Haunted Component, The Type That
  Lied, The Green Build, The Helpful Bot.
- Text that says "six stories" or "six scenarios" (README, authoring guide) is updated.
- Code words in backticks are shown as inline code in prose and in hop notes, including lesson Flows (`src/ui/InlineCode.tsx`).
- The correct option is the longest in at most half of a story's scenarios.

## Scenarios

The correct option is in bold. Writers may improve wording, not the point. When a lesson disagrees with this table, the
lesson wins and the writer reports it. When a wrong option could work, the situation must rule it out, or the option changes.

### Sale Day, second day (`sale-day`, scenarios 7 to 12)

| Id | Problem | Options | Lesson |
|---|---|---|---|
| `vanishing-order` | Reads now go to a copy of the database that lags; a shopper pays and "My orders" is empty | **For a short time after a shopper writes, read that shopper's data from the main database** / add another copy / tell shoppers to refresh | `system-design/replication` |
| `cache-stampede` | The deal's cached entry expires and thousands of requests go to Postgres at the same moment | **Let one request refresh the entry while the others get the old copy** / a longer lifetime / a bigger cache | `system-design/redis-cache-and-locks` |
| `hot-product` | The cache is split over several nodes, and the node that holds the one famous product is overloaded | **Keep a very short-lived copy of the hottest product in each API server** / add cache nodes / move that product to another node | `system-design/redis-cache-and-locks` |
| `email-backlog` | Confirmation emails run through a queue that fills faster than it empties | **Add consumers** / allow a longer queue / restart the consumer | `system-design/queues` |
| `image-flood` | Product photos fill the shop's own network connection, while CPU and Postgres are calm | **Serve photos from a CDN** / add API servers behind the same connection / cache database results | `system-design/cdn` |
| `sick-server` | One API server answers every request with an error at once, and the load balancer keeps sending it traffic | **Health checks that take a failing server out** / add another server / have the balancer choose the server with the fewest connections | `system-design/load-balancing` |

### The Haunted Component (`haunted-component`, topic React, color `frameworks`)

Boxes are the parts of React and the browser: shopper, component, state, effect, screen, API.

| Id | Problem | Options | Lesson |
|---|---|---|---|
| `old-timer` | A countdown sticks at 9 because its timer always sees the first render's value | **Pass a function that gets the latest value** / a shorter interval / set the state twice | `frameworks/state-props` |
| `endless-fetch` | An effect depends on an object made new on every render, so it fetches forever | **Depend on the plain id inside it** / remove the dependency list / wait a second before each fetch | `frameworks/effects` |
| `jumping-input` | Rows use their position as key; after a delete, typed text sits in the wrong row | **Use the product id as key** / a random key on each render / memoise the row | `frameworks/component-model` |
| `slow-keys` | One key press in a small field re-renders the whole heavy page | **Move the field and its state into a small component of its own** / put the text in a context at the top / wrap the change handler in `useCallback` | `frameworks/memoization` or `frameworks/rendering` |
| `unchanged-cart` | A handler pushes into the cart array and the screen does not change | **Set a new array with the extra item** / call the setter twice with the same array / push inside an effect | `frameworks/state-props` |
| `copied-total` | The total is kept in its own state, and one of the handlers forgets to update it | **Work the total out while rendering** / correct the forgotten handler only / recalculate every few seconds | `frameworks/state-props` |

### The Type That Lied (`type-that-lied`, topic TypeScript, color `typescript`)

Boxes: editor, compiler, the running app, API, shopper. The compiler is not there at run time; every scenario leans on that.

| Id | Problem | Options | Lesson |
|---|---|---|---|
| `any-typo` | A value typed `any` hides a misspelt property, and the total shows NaN | **Give it its real type and switch on `strict`** / fall back to 0 when the value is missing / log the total | `typescript/tsconfig-strictness` |
| `string-price` | The API sends the price as text, though the type says number | **Check the data against a schema where it arrives** / write `as Order` / change only the declared type of the function | `typescript/runtime-validation` |
| `new-status` | A new order status shows an empty label | **A switch that fails to compile until every status is handled** / a default label "Unknown" / type the status as `string` | `typescript/exhaustiveness-satisfies` |
| `silenced-missing` | A lookup may find nothing, and a `!` hid that until it crashed | **Handle the missing case before using the value** / replace `!` with `as` / switch off `strictNullChecks` | `typescript/narrowing-control-flow` |
| `swapped-ids` | A refund got the customer id where the order id belongs; both are strings | **Give each id its own branded type** / a type alias `OrderId = string` / clearer parameter names | `typescript/branded-types` |
| `forgotten-await` | A save is not awaited, so its failure is lost and the page says "Saved" | **Await it, and let a lint rule catch the next one** / put `try`/`catch` round the call without `await` / add a return type to the function | `typescript/errors-async` |

### The Green Build (`green-build`, topic Testing, color `testing`)

Boxes: developer, tests, build, shop, and what each test talks to. Every scenario starts from tests one should be able to trust.

| Id | Problem | Options | Lesson |
|---|---|---|---|
| `outdated-fake` | The payment service changed its answer; the tests use a hand-written fake of the old one and stay green | **Check the fake and the real service against one shared contract** / write more tests with the same fake / raise the coverage target | `testing/contract-testing` |
| `flaky-test` | A browser test fails one run in ten, because it reads the list after a fixed pause | **Wait until the expected result is on screen** / a longer pause / rerun failed tests until they pass | `testing/locators-flakiness` |
| `full-coverage` | Coverage is 100% and a broken discount still ships, because the tests run the code and check almost nothing | **Run mutation tests and add the checks they show are missing** / demand 100% on every file / add more tests that call the same code | `testing/coverage-mutation` |
| `free-shipping` | Shipping is free from 50 euros, but an order of exactly 50.00 pays. Tests use 20 and 80 | **Test just below, on and just above the limit** / test many more ordinary amounts / test one very large order | `testing/equivalence-boundaries` |
| `shared-customer` | Tests pass alone and fail together, because all of them change the same customer. The suite must stay fast | **Each test creates its own data** / run tests one at a time / retry failed tests | `testing/page-objects-data` |
| `slow-suite` | 300 browser tests take 50 minutes, so people merge without waiting | **Check most rules with unit and API tests, keep a few full journeys in the browser** / run the suite only at night / delete the slowest tests | `testing/what-to-automate` |

## Work

1. Shared changes, then a check.
2. Four writers in parallel (three stories, and Sale Day's second day), then registration in `index.ts`.
3. An accuracy review of each (opus), fixes and a scoped re-review.
4. Whole check: tests, types, lint, build, every new option in the browser in both themes and at phone width; a final review across stories.

Nothing is committed until the user asks.
