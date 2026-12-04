# Testing Track Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a sixth track, **Testing** (`content/testing/`, `order: 6`, after Frameworks & Libraries), with
two modules: **Manual Testing** (12 lessons) and **Automation Testing** (13 lessons) covering the fundamentals
of each, on the shop (web UI plus the Express + `pg` shop API). The track is wired like `frameworks`: a
colour, an icon, code-block limits of a code track, and a `<Flow>` on every step.

**Out of scope:** changing the lessons this track overlaps (`backend/unit-integration-tests`,
`frameworks/testing-components`, `vue-testing`, `ng-testing`, `system-design/testing`): they are linked,
not edited. No changes to components, `Flow`, the reader or the content index beyond the two lint rules.
No new code-highlight languages (Gherkin renders as plain text). No certification-style exam content.

**Tech stack:** MDX lessons with one `<Flow>` per step (`src/diagram/flow/Flow.tsx`), `_track.yaml` with
module `groups`, `src/content-index/lesson-limits.ts`, design tokens, `lucide-react` icons.

## Decisions

- **Track id `testing`, modules `manual-testing` and `automation-testing`.** These are short and readable in URLs
  (`#/testing/<slug>`). Slugs are unique across the track.
- **The track follows the Frameworks rules: 3 code blocks of up to 15 lines, 2 in-text demos, a `<Flow>` on every
  step.** Automation lessons are about code, and the caller asked for this. Manual lessons may use 0-1 blocks (a
  bug report or test case as plain text). Markdown tables are allowed (`remark-gfm` is on).
- **Colour: raspberry.** Light `--track-testing: #b8457a`, `--track-text-testing: #9a3563` (about 6:1 on
  `--card`); dark `#e48ab3` for both (about 6.4:1 on the dark `--card`). It is clearly apart from the green,
  orange, teal, violet and blue tracks. The contrast test proves it.
- **Icon: `flask-conical`** (lucide `FlaskConical`), added to the curated set in `src/ui/Icon.tsx`. No existing
  icon reads as "testing".
- **New guard test `src/app/accent.test.ts`.** Every `content/<track>/_track.yaml` folder needs a
  `TRACK_ICONS` entry and a `--track-text-<color>` token. The next new track then cannot ship without them.
- **The tokens contrast test covers all six tracks.** `frameworks` was missing from its list; this adds it.
- **Manual first, then Automation,** in the module order of the request. Automation lessons link back to the
  manual techniques (for example, `it.each` tables built from boundary values) and do not teach them again.
- **Terminology follows ISTQB CTFL v4.0** (error/defect/failure, the seven principles, test levels and
  types, the technique names). It is the most widely shared vocabulary. Lessons are original writing; they do
  not quote the syllabus.
- **Overlap rule.** The Backend lesson already teaches stubs/fakes/mocks (one step), a real Postgres for tests,
  supertest and flaky tests. The React, Vue and Angular lessons teach component testing. System Design teaches
  the distributed pyramid, contract tests, load "knee" and chaos. Each Testing lesson that touches these
  links them in one sentence in its intro and goes deeper or broader. It never repeats one of their steps.
  Writers read the overlap lessons' `##` headings (listed below) before writing.
- **Templates.** Manual lessons use `content/backend/design-patterns/dp-singleton-factory.mdx` (Flows of ideas
  and roles, prose-led). Automation lessons use `content/frameworks/react/testing-components.mdx` (Flow on every
  step plus code, on a testing subject).
- **Shop facts and tool facts are fixed below** so 7 writers agree, and the reviewer checks against one sheet.
- **CLAUDE.md wording ("Five tracks" → six, the Flow rule) is changed in Task 1.** The user asked for the track;
  the orchestrator confirms with the user before an agent edits CLAUDE.md (see Open questions).

## Open questions

1. **Lesson count.** The request said "about 10-12 per module". This plan has 12 manual and **13 automation**
   lessons, because BDD, coverage/mutation and CI each earn a lesson. To get 12, merge `coverage-and-mutation`
   into `tests-in-ci`. Default if there is no answer: 13.
2. **CLAUDE.md edit.** The orchestrator asks the user to confirm before Task 1 edits `CLAUDE.md` (two lines). If
   the user says no, skip that file; everything else stands.

## Shared reference for all writers

### The shop under test (use these facts; introduce any other figure in the lesson's own prose)

- Products: **Mug $8**, **Cap $12**, **Tote $20**. Cart quantity per line: whole number **1-10**.
- Subtotal of **$50 or more** ships free (standard). Express costs **$9**; members pay **$4** for express.
- Discount code **`SAVE10`**: 10% off, one code per order, only when the subtotal is **$20 or more**.
- Sign-up password: **12-64 characters**.
- Order states: `PENDING → PAID → SHIPPED → DELIVERED`; `CANCELLED` from `PENDING` or `PAID`; `REFUNDED`
  from `DELIVERED`. Every other move is invalid.
- Checkout matrix: browsers Chrome, Firefox, Safari × payment card, PayPal, gift card × country US, UK, DE
  = 27 combinations; **9** cover every pair.
- API: `GET /products`, `GET /products/:id`, `POST /cart/items`, `POST /orders` (201 Created, `Idempotency-Key`),
  `GET /orders/:id`, Postgres via `pg`. Web UI: product page, cart, checkout, sign-in.
- Flow node names (use these labels and kinds): `shopper` (client), `tester` (client), `web shop` (client),
  `shop API` (server), `orders db` (db), `payment provider` (external), `CI` (worker), `test runner` (worker),
  `browser` (client). The lesson's subject (a technique, a test double, Pact, k6) is `kind: 'pattern'`.

### Tool facts (state tools this way; no versions in prose unless given here)

| Tool | Facts to use |
|---|---|
| Vitest | `describe`, `it`/`test`, `expect`, `it.each`, `vi.fn`, `vi.spyOn`, `vi.mock`, `vi.useFakeTimers`, `vi.setSystemTime`; coverage via `@vitest/coverage-v8` (default) or istanbul; thresholds under `test.coverage.thresholds` |
| MSW (v2) | `http.get(...)`, `HttpResponse.json(...)`, `setupServer` in Node; mocks at the network boundary |
| supertest | `request(app).post('/orders').send(body).expect(201)` |
| Playwright Test | `@playwright/test`; `page.getByRole` / `getByLabel` / `getByText` / `getByTestId` (`data-testid`); actions auto-wait for actionability (visible, stable, enabled, receives events); web-first assertions such as `await expect(locator).toBeVisible()` retry until the expect timeout (5 s by default); test timeout 30 s by default; projects for chromium, firefox, webkit; `test.extend` fixtures; `storageState` with a setup project; `page.route` to mock the network; `request` fixture for API calls; `trace: 'on-first-retry'` and the trace viewer; `retries`; `--shard=1/4` plus blob reports and `npx playwright merge-reports`; `npx playwright codegen`; `npx playwright install --with-deps` in CI; `forbidOnly: !!process.env.CI` |
| Visual | `await expect(page).toHaveScreenshot()`: the first run fails and writes the baseline; baselines are per browser and platform, so run them in one fixed environment (a Docker image); `mask`, `maxDiffPixels`/`maxDiffPixelRatio`; update with `--update-snapshots` |
| Accessibility | `@axe-core/playwright`: `new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()`; automated rules find only part of WCAG problems, so manual checks remain. WCAG 2.2 (2023) AA: contrast 4.5:1 for body text, resize to 200%, reflow at 320 CSS px, focus visible, focus not obscured, target size at least 24 × 24 px |
| Pact (pact-js) | consumer-driven; the consumer test runs against a Pact mock server (`PactV3`: `given`, `uponReceiving`, `withRequest`, `willRespondWith`, `executeTest`) and writes a pact JSON file; the provider replays it with `Verifier` and `stateHandlers`; a Pact Broker (or PactFlow) shares pacts and results; `can-i-deploy` gates a release |
| k6 (Grafana) | JavaScript scripts: `import http from 'k6/http'`, `check`, `sleep`, `export const options` with `stages` or `scenarios` (executors `ramping-vus`, `constant-arrival-rate`), `thresholds` such as `http_req_duration: ['p(95)<300']`, `http_req_failed: ['rate<0.01']`; a failed threshold makes `k6 run` exit non-zero. Test types: smoke, average load, stress, spike, soak, breakpoint. Open model (arrival rate) vs closed model (VUs) |
| StrykerJS | mutation testing for JS/TS; `@stryker-mutator/vitest-runner`; mutants killed, survived, no coverage, timeout; mutation score |
| Cucumber / Gherkin | `.feature` files: `Feature`, `Scenario`, `Given`/`When`/`Then`/`And`/`But`, `Background`, `Scenario Outline` + `Examples`; step definitions in code (Cucumber.js; `playwright-bdd` for Playwright) |
| Ideas and names | test pyramid (Mike Cohn), testing trophy (Kent C. Dodds), honeycomb (Spotify); test-double names from Gerard Meszaros (dummy, stub, spy, mock, fake); session-based test management (Jonathan and James Bach); charter template "Explore *target* with *resources* to discover *information*" (Elisabeth Hendrickson); Nielsen's 10 usability heuristics; PICT (Microsoft) for pairwise |

### Flow and MDX rules

- One `<Flow label w={24} h nodes hops />` right after each step's `<StepMeta>`; `h` 8-12; 4-8 hops; at most
  6-8 nodes; at least 2.5 units between boxes a message travels between; message labels of 20 characters or
  fewer. Each `note` says **why** and agrees with the prose.
- For technique lessons the flow is the technique at work: nodes are the input or rule, the partitions or
  states, and the system; hops are the test values travelling and the results coming back (`response` for a
  pass, `error` for a defect found). Tags hold counts ("4 tests", "9 pairs").
- `{` and `<` in prose go in backticks (`p(95)<300`, `{ quantity: 0 }`); never a bare set like `{A, B}`; no
  double quotes inside attribute values; `\'` inside `'…'` strings; no `//` comment line directly above an
  `export`.
- Link forms: `[Unit & Integration Tests](#/backend/unit-integration-tests)`,
  `[Testing Components](#/frameworks/testing-components)`, `[Testing Vue Components](#/frameworks/vue-testing)`,
  `[Testing Angular Components](#/frameworks/ng-testing)`, `[Testing Distributed Systems](#/system-design/testing)`,
  and within the track `#/testing/<slug>`.
- Frontmatter: `title`, `order`, `group`, `summary`, `minutes`, `level`, `status: ready`, `learn` (4-6 items,
  each pointing at the step that first teaches it). Quote strings that contain `:` or `&`.

### Overlap headings (read before writing; do not repeat these steps)

- `backend/unit-integration-tests`: What a test buys; Unit tests for pure logic; Test behaviour, not
  implementation; Stubs, fakes and mocks; Don't mock the database; A real Postgres for tests; Testing through
  HTTP; The Mug race as a test; Flaky tests; How many of each.
- `frameworks/testing-components`: Tests that test the wrong thing; Render, find, act, assert; Find it by role;
  get, query, find; Interact like a user; Fake the server, not fetch; Test hooks through components; What not to test.
- `system-design/testing`: A bug no unit test sees; The pyramid, adapted; Integration tests with real parts;
  Contract tests; Test the failure paths; Load tests find the knee; Chaos with a small blast radius; Watch
  production like a test; Case: the renamed field.

## Track file

`content/testing/_track.yaml`:

```yaml
title: Testing
description: "Manual and automated testing: principles, test design, bug reports, and automated tests from unit to end-to-end, load and CI."
color: testing
order: 6
modules:
  - id: manual-testing
    title: "Manual Testing"
    groups: ["Foundations", "Test Design", "Running Tests"]
  - id: automation-testing
    title: "Automation Testing"
    groups: ["Foundations", "APIs & Services", "End-to-End", "Beyond Functional", "Pipeline & Practice"]
```

## Lessons

Every step has one `<StepMeta short kind />` and one `<Flow>`. Step lines give **title** (kind): content.
Writers may adjust titles slightly, but slugs, orders, groups and summaries stay fixed (other lessons link to them).

### Module `manual-testing`

#### Group "Foundations"

**M1. `why-test` — "Why We Test" (order 1, beginner, 12 min)**
Summary: "What testing can and cannot prove, where bugs come from, and the seven principles every tester works by."
Intro: the track opener; explain the Flow controls as `dp-singleton-factory` does.
1. **A bug in production** (problem): `SAVE10` applied twice on a $60 cart; the cost of finding it at each stage.
2. **Error, defect, failure** (idea): a developer's mistake → a defect in code → a failure a shopper sees; not every defect fails.
3. **Testing vs QA vs QC** (idea): testing finds information; QC checks the product; QA improves the process.
4. **Testing shows defects, not their absence** (idea): principles 1-2, exhaustive testing is impossible (quantity × code × country already explodes).
5. **Early testing and defect clusters** (technique): principles 3-4; most defects sit in a few modules (checkout).
6. **The pesticide paradox** (idea): principle 5; the same tests stop finding new bugs; refresh them.
7. **Context and the absence-of-errors fallacy** (idea): principles 6-7; a bug-free checkout nobody can use still fails.
8. **What a tester does all day** (case): read stories, design tests, explore, report, retest, talk to the team.
9. **Recap** (recap).

**M2. `testing-lifecycle` — "Testing in the Lifecycle" (order 2, beginner, 13 min)**
Summary: "Where testing fits in the SDLC, the phases of the STLC, entry and exit criteria, and testing a story before any code exists."
1. **Testing only at the end** (problem): a two-week QA phase finds a design flaw too late.
2. **SDLC models** (idea): waterfall, the V-model (each build level paired with a test level), iterative and agile.
3. **The STLC phases** (technique): requirement analysis, planning, design, environment, execution, closure.
4. **Static testing: reviewing requirements** (technique): ambiguity in "free shipping on big orders"; the question that fixes it ($50, before or after discount?).
5. **Acceptance criteria and three amigos** (solution): product, developer and tester agree examples before coding; Given/When/Then as plain sentences (link `bdd-gherkin`).
6. **Entry and exit criteria** (technique): when testing can start (build deployed, data ready) and stop (no open critical defects, planned tests run).
7. **Testing in a sprint** (case): a story from refinement to done; the Definition of Done includes tests.
8. **Shift left, shift right** (idea): test earlier (reviews, unit tests) and watch production (monitoring, feature flags).
9. **Recap** (recap).

**M3. `test-levels-types` — "Test Levels & Test Types" (order 3, beginner, 13 min)**
Summary: "Component, integration, system and acceptance testing, functional and non-functional checks, and black-, white- and grey-box views."
Overlap: `backend/unit-integration-tests` "How many of each" (link; this lesson names the levels, it does not size them).
1. **One bug, many places to catch it** (problem): the free-shipping rule wrong in code, in the API, on the page.
2. **Component tests** (idea): one function or component alone.
3. **Integration tests** (idea): component integration (API + db) and system integration (shop + payment provider).
4. **System tests** (idea): the whole shop end to end in a test environment.
5. **Acceptance tests** (idea): user acceptance, operational, contractual; who signs off (link `uat-signoff`).
6. **Functional vs non-functional** (technique): what it does vs how well: performance, security, usability, compatibility.
7. **Black, white and grey box** (technique): from the spec, from the code (statement and branch coverage), and mixed.
8. **Confirmation vs regression** (technique): retest the fix vs check nothing else broke.
9. **Recap** (recap).

#### Group "Test Design"

**M4. `equivalence-boundaries` — "Equivalence Partitions & Boundary Values" (order 4, beginner, 14 min)**
Summary: "Cut an input into classes that behave alike, then test the edges where bugs live, with the cart quantity and the discount threshold."
1. **Too many values** (problem): quantity could be anything; which few do you test?
2. **Equivalence partitions** (idea): valid 1-10; invalid below, above, non-numeric, empty, decimal.
3. **One value per partition** (technique): each partition covered once; invalid partitions tested one at a time.
4. **Boundary values** (idea): off-by-one bugs sit at edges; `<` vs `<=` in the code.
5. **Two-value BVA** (technique): 0, 1, 10, 11.
6. **Three-value BVA** (technique): 0, 1, 2, 9, 10, 11; when the extra values pay off.
7. **Money boundaries** (case): `SAVE10` at $19.99 / $20.00 and free shipping at $49.99 / $50.00; cents matter.
8. **Output and hidden partitions** (technique): partitions of the result (free vs paid shipping), and the 64-character password limit in the db column.
9. **Recap** (recap).
Code (optional): the resulting test-value table as a markdown table (not a code block).

**M5. `decision-tables-state` — "Decision Tables & State Transitions" (order 5, intermediate, 14 min)**
Summary: "Test rules that combine conditions with a decision table, and workflows with a state model, using shop shipping and the order lifecycle."
1. **Rules that combine** (problem): member? subtotal ≥ $50? express? Which price applies?
2. **Build the decision table** (technique): 3 conditions → 8 rules; each column is a test.
3. **Collapse and check** (technique): merge columns whose result does not depend on a condition; find the missing or contradictory rule.
4. **From table to test cases** (solution): one test per remaining rule with concrete values.
5. **States and events** (idea): the order lifecycle as a state diagram.
6. **Valid transitions** (technique): cover every valid transition at least once (0-switch).
7. **Invalid transitions** (technique): ship a `CANCELLED` order, refund a `PENDING` one; the API must refuse.
8. **A real defect** (case): a late payment webhook moves `CANCELLED` back to `PAID`.
9. **Recap** (recap).

**M6. `combinations-experience` — "Combinations & Experience-Based Testing" (order 6, intermediate, 13 min)**
Summary: "Cover 27 browser, payment and country combinations with 9 pairwise tests, then add what experience knows: error guessing and checklists."
1. **27 checkouts** (problem): the full matrix is too slow to run every release.
2. **Most bugs need two factors** (idea): why pairs catch most interaction bugs.
3. **Pairwise: 9 tests** (technique): the 9-row table covering every pair; tools such as PICT generate it.
4. **Constraints** (technique): impossible pairs (a payment not offered in one country) removed before generating.
5. **Use cases and user journeys** (technique): the main and alternative flows of checkout as tests.
6. **Error guessing** (technique): empty cart, double click on Pay, back button after paying, emoji in the name, expired session.
7. **Checklists** (solution): a short, living checklist for every form; when it helps and when it goes stale.
8. **Choosing a technique** (case): which technique fits which shop feature.
9. **Recap** (recap).

**M7. `test-cases-plans` — "Test Cases, Suites & the Test Plan" (order 7, beginner, 14 min)**
Summary: "Write test cases someone else can run, group them into suites, trace them to requirements, and plan a release's testing on one page."
1. **A test nobody can repeat** (problem): "check checkout works".
2. **Anatomy of a test case** (technique): id, title, preconditions, data, steps, expected result, priority.
3. **Expected results that decide** (technique): exact amounts and messages, not "works correctly".
4. **High-level vs low-level cases** (idea): when a scenario plus a checklist beats 40 scripted steps.
5. **Suites and traceability** (technique): suites by feature; a traceability matrix from story to case to result.
6. **Test data** (technique): accounts, products and codes per case; data that does not collide between testers.
7. **The test plan** (solution): scope, approach, environments, roles, schedule, risks, entry/exit criteria.
8. **Estimating** (case): count cases × minutes plus retest time; past releases as a guide.
9. **Recap** (recap).
Code (optional): one test case in plain text (fence language `text`).

#### Group "Running Tests"

**M8. `exploratory-testing` — "Exploratory Testing" (order 8, intermediate, 13 min)**
Summary: "Learn, design and run tests at the same time: charters, timeboxed sessions, heuristics, notes and a debrief."
1. **What scripts miss** (problem): every scripted case passes, yet a shopper loses the cart on sign-in.
2. **Explore, don't wander** (idea): simultaneous learning, design and execution, with a goal.
3. **Charters** (technique): "Explore the cart with a slow network to discover lost updates".
4. **Sessions** (technique): session-based test management; a 60-90 minute timebox; one charter per session.
5. **Heuristics** (technique): vary inputs, interrupt (refresh, back, two tabs), states, timing, platforms.
6. **Notes as you go** (technique): what was tested, bugs, questions, ideas for the next charter.
7. **The debrief** (solution): coverage, bugs and new charters, reported to the team.
8. **A session in the shop** (case): the cart-on-sign-in bug found and described.
9. **Recap** (recap).

**M9. `bug-reports` — "Bug Reports & the Defect Lifecycle" (order 9, beginner, 13 min)**
Summary: "Write a bug report a developer can act on in one read, set severity and priority, and follow the defect from new to closed."
1. **"Checkout is broken"** (problem): a report nobody can reproduce.
2. **Isolate and reproduce** (technique): minimal steps, which data, how often, which environment.
3. **The report** (solution): title, steps, expected vs actual, environment, evidence (screenshot, HAR, console, request id).
4. **Severity vs priority** (idea): a typo on the home page (low severity, high priority) vs a crash in a rare admin page.
5. **The defect lifecycle** (technique): new, triaged, in progress, fixed, ready for retest, closed; reopened, rejected, duplicate, deferred.
6. **Retest and regression** (technique): confirm the fix, then check around it.
7. **Talking about bugs** (idea): describe behaviour, not people; one bug per report.
8. **Defect data** (case): clusters, escape rate, reopen rate; what they say about the process.
9. **Recap** (recap).
Code (optional): one bug report in plain text.

**M10. `risk-regression` — "Risk-Based Testing, Smoke & Regression" (order 10, intermediate, 13 min)**
Summary: "Decide what to test first by risk, and pick the right check after each change: smoke, sanity or a regression run."
1. **No time to test everything** (problem): a release tomorrow, 400 cases, one day.
2. **Risk = likelihood × impact** (technique): score checkout, search, profile, reviews.
3. **Product vs project risk** (idea): a feature that can fail vs a deadline or a missing environment.
4. **Test by risk** (solution): depth and order follow the score; the low-risk rest gets a checklist.
5. **Smoke tests** (technique): is the build alive at all: open, sign in, add to cart, pay with a test card.
6. **Sanity checks** (technique): a narrow check of one fixed area.
7. **Regression suites** (technique): what goes in, how it is chosen per change, why it grows and must be pruned; the automation candidate (link `what-to-automate`).
8. **Release day** (case): smoke → risk-ordered tests → sign-off with known open bugs.
9. **Recap** (recap).

**M11. `usability-accessibility` — "Usability & Accessibility Checks" (order 11, intermediate, 14 min)**
Summary: "Check that shoppers can actually use the shop: usability heuristics, a keyboard-only pass, a screen reader pass, zoom, contrast and other devices."
1. **It works, but nobody can use it** (problem): the checkout passes every functional test and loses shoppers.
2. **Usability heuristics** (technique): a few of Nielsen's heuristics applied to checkout (status, errors, recognition).
3. **Keyboard only** (technique): tab order, visible focus, no traps, the Pay button reachable.
4. **Screen reader pass** (technique): names, roles, headings, announced errors (VoiceOver or NVDA).
5. **Zoom, reflow and contrast** (technique): 200% text, 320 px reflow, 4.5:1 contrast, 24 × 24 px targets (WCAG 2.2 AA).
6. **Forms and errors** (case): a quantity error shown only in red, fixed.
7. **Browsers and devices** (technique): a compatibility matrix by real traffic; pairwise from `combinations-experience`.
8. **What tools can't see** (idea): automated checks find only part of the problems (link `visual-a11y-testing`).
9. **Recap** (recap).

**M12. `uat-signoff` — "Acceptance Testing & Sign-off" (order 12, beginner, 12 min)**
Summary: "Let the business and real users accept the shop: UAT, alpha and beta tests, exit criteria, and a test summary report that supports a go or no-go."
1. **Built right, but the wrong thing** (problem): the gift-card flow works, but staff can't refund one.
2. **Who accepts** (idea): user, operational, contractual and regulatory acceptance.
3. **Planning UAT** (technique): business scenarios, real roles, a production-like environment, data.
4. **Alpha and beta** (technique): staff first, then a small group of real shoppers; collecting feedback.
5. **Exit criteria check** (technique): planned vs run, open defects by severity, risks left.
6. **The test summary report** (solution): what was tested, results, open risks, recommendation.
7. **Go or no-go** (case): a release with one known medium bug and a workaround.
8. **After release** (idea): monitoring, support tickets and feedback feed the next cycle.
9. **Recap of the module** (recap): the whole manual module on one flow, linking to Automation.

### Module `automation-testing`

#### Group "Foundations"

**A1. `what-to-automate` — "What to Automate" (order 1, beginner, 13 min)**
Summary: "Choose which checks a machine should run, shape the suite as a pyramid or trophy, and know what stays manual."
Overlap: `system-design/testing` "The pyramid, adapted" (link for services at scale).
1. **The regression run takes three days** (problem): 400 manual cases each release.
2. **What automation is good at** (idea): fast, repeatable checks; not judgement, exploration or usability.
3. **Good candidates** (technique): stable, high-risk, repeated, data-heavy; bad: one-off, changing UI, visual taste.
4. **The cost of a test** (technique): write, run, maintain, flaky-fix; a rough payback count.
5. **The test pyramid** (idea): many unit, fewer integration, few E2E; why.
6. **Trophy and honeycomb** (idea): static checks and integration-heavy shapes; pick by architecture.
7. **The toolbox** (solution): TypeScript and ESLint (static), Vitest (unit/integration), supertest and Pact (API), Playwright (E2E), k6 (load).
8. **Anatomy of an automated check** (technique): arrange, act, assert, report; a runner, an assertion, a reporter.
9. **Recap** (recap).

**A2. `unit-tests` — "Unit Tests with Vitest" (order 2, beginner, 14 min)**
Summary: "Write fast, readable unit tests for the shop's price rules: arrange-act-assert, good names, table tests from boundary values, and fake time."
Overlap: `backend/unit-integration-tests` "Unit tests for pure logic", "Test behaviour, not implementation" (link; here the focus is the craft of one test and the runner).
1. **A rule with no test** (problem): `shippingCost()` changes and nobody notices.
2. **describe, it, expect** (technique): the first test and how the runner finds it. **Code:** `ts`.
3. **Arrange, act, assert** (technique): one behaviour per test; names that read as sentences.
4. **Matchers** (technique): `toBe` vs `toEqual`, `toThrow`, `toBeCloseTo` for money.
5. **Table tests from BVA** (solution): `it.each` with 0, 1, 10, 11 from `equivalence-boundaries`. **Code:** `ts`.
6. **Fake time** (technique): a sale that ends at midnight; `vi.useFakeTimers`, `vi.setSystemTime`.
7. **Good unit tests** (idea): fast, isolated, repeatable, self-checking, timely.
8. **Watch mode and failures** (case): read a failure diff; run one file, one test.
9. **Recap** (recap).

**A3. `test-doubles` — "Test Doubles" (order 3, intermediate, 14 min)**
Summary: "Replace slow or unpredictable parts in tests with the right double: dummy, stub, spy, mock or fake, and know when not to."
Overlap: backend "Stubs, fakes and mocks", "Don't mock the database"; React "Fake the server, not fetch" (link; this lesson is the full taxonomy and the Vitest API).
1. **A test that charges a card** (problem): the checkout test calls the real payment provider.
2. **Five kinds of double** (idea): dummy, stub, spy, mock, fake.
3. **Stubs with `vi.fn`** (technique): fixed answers; a declined card.
4. **Spies with `vi.spyOn`** (technique): check a call happened (the email was sent) without replacing behaviour.
5. **Module mocks** (technique): `vi.mock` for the provider client. **Code:** `ts`.
6. **Fakes** (solution): an in-memory repository; when a fake beats a mock.
7. **Mock at the network** (technique): MSW for HTTP calls; links to the React lesson.
8. **Over-mocking** (case): a test that passes while production fails; mock only what you don't own or can't control.
9. **Recap** (recap).

#### Group "APIs & Services"

**A4. `api-testing` — "API Testing" (order 4, intermediate, 14 min)**
Summary: "Test the shop API from the outside: status codes, bodies and schemas, auth, negative cases and idempotency, with supertest and Playwright's request fixture."
Overlap: backend "A real Postgres for tests", "Testing through HTTP" (link for the db setup; do not redo Testcontainers).
1. **The UI hides API bugs** (problem): the page validates quantity, the API does not.
2. **What to check** (technique): status, headers, body, schema, side effects in the db.
3. **Happy path with supertest** (technique): `POST /orders` → 201 and a Location. **Code:** `ts`.
4. **Schemas** (technique): validate the response shape (for example with zod or a JSON Schema from OpenAPI).
5. **Negative cases** (technique): 400 for quantity 0 or 11, 401 without a token, 404 for an unknown product, 409 for a used code; from EP/BVA.
6. **Auth and roles** (technique): a shopper cannot read another shopper's order (403/404).
7. **Idempotency and retries** (case): the same `Idempotency-Key` twice gives one order.
8. **API tests in Playwright** (technique): the `request` fixture against a deployed environment. **Code:** `ts`.
9. **Recap** (recap).

**A5. `contract-testing` — "Contract Testing with Pact" (order 5, advanced, 14 min)**
Summary: "Catch breaking API changes between the web shop and the shop API before deploy, with consumer-driven contracts, provider verification and can-i-deploy."
Overlap: `system-design/testing` "Contract tests", "Case: the renamed field" (link; here the hands-on workflow).
1. **Green on both sides, broken together** (problem): the API renames `price` to `unitPrice`.
2. **Consumer-driven contracts** (idea): the consumer states what it uses; the provider proves it delivers.
3. **The consumer test** (technique): `PactV3` interaction for `GET /products/:id`. **Code:** `ts`.
4. **The pact file** (idea): what is recorded; matchers instead of exact values.
5. **Provider verification** (technique): `Verifier` replays the pact; provider states seed data. **Code:** `ts`.
6. **The broker** (technique): publish pacts and results; versions and branches.
7. **can-i-deploy** (solution): the release gate in CI.
8. **Contracts vs schemas vs E2E** (case): what each catches; when Pact is not worth it (one team, one repo).
9. **Recap** (recap).

#### Group "End-to-End"

**A6. `e2e-playwright` — "End-to-End Tests with Playwright" (order 6, intermediate, 15 min)**
Summary: "Drive a real browser through the shop's checkout with Playwright: the test runner, actions, web-first assertions, browsers and the trace viewer."
Overlap: the React/Vue/Angular component testing lessons (link; this is the whole app in a browser).
1. **The journey no unit test covers** (problem): add to cart, sign in, pay, see the confirmation.
2. **How Playwright drives a browser** (idea): the runner, browser contexts, isolation per test.
3. **The first test** (technique): `page.goto`, `getByRole`, `click`, `fill`. **Code:** `ts`.
4. **Web-first assertions** (technique): `await expect(locator).toHaveText(...)` retries until the 5 s expect timeout.
5. **Three browsers** (technique): projects for chromium, firefox, webkit; a `baseURL` in the config. **Code:** `ts` config.
6. **Codegen** (technique): record a first draft; then clean it up.
7. **Traces** (solution): `trace: 'on-first-retry'`; the timeline, DOM snapshots and network of a failure.
8. **What E2E should cover** (case): a few critical journeys, not every rule (the rules live in unit tests).
9. **Recap** (recap).

**A7. `locators-flakiness` — "Locators, Waiting & Flaky Tests" (order 7, intermediate, 14 min)**
Summary: "Find elements the way users do, let Playwright do the waiting, control the network, and hunt down the causes of flaky tests."
Overlap: React "Find it by role", "get, query, find"; backend "Flaky tests" (link; this is the browser side).
1. **A test that fails one run in ten** (problem): the Pay button test.
2. **Locator priority** (technique): role, label, text, then `data-testid`; never CSS chains.
3. **Auto-waiting** (idea): actionability checks before each action.
4. **Never sleep** (technique): replace `waitForTimeout` with an assertion on the state you need. **Code:** `ts` before/after.
5. **Control the network** (technique): `page.route` to return a slow or failing payment response.
6. **Causes of flakiness** (idea): timing, shared data, test order, animations, third parties, environment.
7. **Retries and quarantine** (solution): retries reveal flakiness, they do not fix it; track and fix or remove.
8. **A flake hunt** (case): the trace shows a second click on a re-rendered button.
9. **Recap** (recap).

**A8. `page-objects-data` — "Page Objects, Fixtures & Test Data" (order 8, intermediate, 15 min)**
Summary: "Keep a growing E2E suite readable and independent: page objects, Playwright fixtures, a signed-in state saved once, and test data made per test."
1. **Selectors everywhere** (problem): a renamed button breaks 30 tests.
2. **Page objects** (technique): `CartPage` with intent methods; assertions stay in tests. **Code:** `ts`.
3. **Fixtures** (technique): `test.extend` gives each test a ready page object. **Code:** `ts`.
4. **Sign in once** (technique): a setup project saves `storageState`; tests start signed in.
5. **Data per test** (solution): create products and users through the API with unique names; never share mutable data.
6. **Factories and builders** (technique): `anOrder().withItems(3).build()` for unit and API tests too.
7. **Seeding and cleanup** (technique): seed via API or SQL, clean up or use throwaway environments.
8. **Parallel runs** (case): tests that pass alone and fail together, and the fix.
9. **Recap** (recap).

#### Group "Beyond Functional"

**A9. `visual-a11y-testing` — "Visual & Accessibility Testing" (order 9, intermediate, 13 min)**
Summary: "Catch layout regressions with screenshot comparisons and common accessibility failures with axe, and know the limits of both."
Overlap: `usability-accessibility` (the manual checks; link, don't repeat).
1. **The CSS change nobody saw** (problem): the Pay button pushed off-screen on mobile.
2. **Screenshot comparison** (technique): `toHaveScreenshot`; the first run writes the baseline. **Code:** `ts`.
3. **Stable screenshots** (technique): fixed fonts and environment (Docker), `mask` for prices and dates, animations off.
4. **Thresholds and updates** (technique): `maxDiffPixels`; reviewing and updating baselines in a PR.
5. **Component vs page snapshots** (idea): where visual tests pay off.
6. **axe in Playwright** (technique): `AxeBuilder` with WCAG A/AA tags. **Code:** `ts`.
7. **Handling findings** (solution): fail on new violations; track known ones; fix at the component.
8. **What still needs a person** (case): focus order, sensible alt text, screen-reader flow.
9. **Recap** (recap).

**A10. `load-testing-k6` — "Performance & Load Testing with k6" (order 10, advanced, 15 min)**
Summary: "Find out how the shop API behaves under load with k6: test types, virtual users vs arrival rate, checks, thresholds as pass/fail, and reading results."
Overlap: `system-design/testing` "Load tests find the knee" (link; here how to write and run one).
1. **Fast for one user** (problem): checkout is fine in tests and times out on sale day.
2. **Kinds of performance test** (idea): smoke, average load, stress, spike, soak, breakpoint.
3. **A first k6 script** (technique): `http.get`, `check`, `sleep`. **Code:** `js`.
4. **VUs vs arrival rate** (idea): closed vs open model; why a slow server hides behind VUs.
5. **Stages and scenarios** (technique): ramp up, hold, ramp down; `constant-arrival-rate`.
6. **Thresholds** (solution): `p(95)` latency and error rate as pass/fail. **Code:** `js` options.
7. **Reading results** (technique): percentiles not averages, errors, throughput; correlate with server metrics.
8. **A realistic test** (case): test data, think time, a production-like environment, never a shared payment sandbox at full load.
9. **Recap** (recap).

#### Group "Pipeline & Practice"

**A11. `bdd-gherkin` — "BDD & Gherkin" (order 11, intermediate, 13 min)**
Summary: "Turn acceptance criteria into executable examples: Given/When/Then, scenario outlines, step definitions, and when BDD tooling is worth it."
Overlap: `testing-lifecycle` step 5 (three amigos; link).
1. **Spec and tests drift apart** (problem): the free-shipping rule says one thing, the tests another.
2. **BDD is a conversation** (idea): examples first; tooling second.
3. **Gherkin** (technique): Feature, Scenario, Given/When/Then. **Code:** fence `gherkin` (plain text).
4. **Scenario outlines** (technique): `Examples` tables from boundary values.
5. **Step definitions** (technique): Cucumber.js glue code; `playwright-bdd` for browser steps. **Code:** `ts`.
6. **Writing good scenarios** (technique): declarative business language, not click-by-click.
7. **Living documentation** (solution): the feature files as the readable spec.
8. **When BDD tooling isn't worth it** (case): no business readers, so plain tests with good names.
9. **Recap** (recap).

**A12. `coverage-mutation` — "Coverage & Mutation Testing" (order 12, advanced, 13 min)**
Summary: "Measure what your tests execute with coverage, measure what they would catch with mutation testing, and use both without gaming them."
1. **100% coverage, bug shipped** (problem): a test that runs the code and asserts nothing.
2. **Kinds of coverage** (idea): statement, branch, function, line.
3. **Coverage in Vitest** (technique): the v8 provider, reports, thresholds. **Code:** `ts` config.
4. **Reading a report** (technique): the uncovered branch in `shippingCost()`.
5. **Coverage targets** (idea): a floor for new code, not a goal; why 100% is a bad target.
6. **Mutation testing** (idea): change the code, expect a test to fail.
7. **StrykerJS** (technique): mutants killed, survived, no coverage; the mutation score.
8. **Fixing a survivor** (case): `>=` mutated to `>` survives until a $50.00 test exists.
9. **Recap** (recap).

**A13. `tests-in-ci` — "Tests in CI" (order 13, intermediate, 14 min)**
Summary: "Run the whole suite on every pull request: stage order for fast feedback, sharding, artifacts, required checks, and keeping the pipeline trusted."
Overlap: Backend/System Design CI lessons if any exist (writer greps `content/` for `ci` slugs and links them).
1. **Works on my machine** (problem): tests not run before merge.
2. **Stage order** (technique): lint and types → unit → API → E2E; fail fast.
3. **A GitHub Actions job** (technique): install, `npx playwright install --with-deps`, run. **Code:** `yaml`.
4. **Sharding and parallelism** (technique): `--shard`, blob reports, `merge-reports`.
5. **Artifacts** (technique): HTML report and traces uploaded on failure.
6. **Required checks** (solution): branch protection, `forbidOnly`, coverage and `can-i-deploy` gates.
7. **Keeping it trusted** (idea): flaky tests tracked and fixed; slow suites trimmed; nightly runs for the heavy tests (load, full browser matrix).
8. **From commit to production** (case): the shop's pipeline end to end, with smoke tests after deploy.
9. **Recap of the module** (recap): the automation suite on one flow, linking back to Manual.

## Tasks

`SCRATCH` = `node_modules/.cache`. Agents never run `npm run build`; each task builds to
`node_modules/.cache/tt-<task>`.

### Task 1: Wire the Testing track (`implementer`, test-first; do first)

**Files:** `content/testing/_track.yaml` (new), `src/styles/tokens.css`, `src/styles/tokens.test.ts`,
`src/ui/Icon.tsx`, `src/ui/Icon.test.tsx`, `src/app/accent.ts`, `src/app/accent.test.ts` (new),
`src/content-index/lesson-limits.ts`, `src/content-index/content-lint.test.ts`, `README.md`,
`docs/authoring.md`, `CLAUDE.md` (only after the user confirms, Open question 2).

This is more than 4 files, but every change is one to three lines and they all fail or pass together.

- [ ] **Failing tests first:**
  - `tokens.test.ts`: the track list becomes `['generic-cs', 'frontend', 'backend', 'system-design', 'frameworks', 'testing']`; add a check that `--track-testing` exists in both themes.
  - `Icon.test.tsx`: `<Icon name="flask-conical" />` renders an `svg`.
  - `accent.test.ts` (new): for every folder in `content/` that has `_track.yaml`, read its `color` and folder name; expect `TRACK_ICONS[folder]` to be defined and `--track-text-<color>` to be in `tokens.css`.
  - `content-lint.test.ts`: `testing/automation-testing/x.mdx` allows 3 fences of 15 lines and flags a 4th; `testing/manual-testing/x.mdx` with a step without `<Flow>` is flagged (`step 2 "…" has no <Flow>`).
- [ ] **Then make them pass:**
  - `tokens.css`: light `--track-testing: #b8457a;` and `--track-text-testing: #9a3563;`; dark both `#e48ab3` (next to the frameworks lines).
  - `Icon.tsx`: import `FlaskConical`, add `'flask-conical': FlaskConical`.
  - `accent.ts`: `testing: 'flask-conical'`.
  - `lesson-limits.ts`: `CODE_TRACKS` adds `'testing'`; `needsFlowOnEveryStep` regex becomes `/^(frameworks|system-design|testing)[\\/]|[\\/]design-patterns[\\/]/`; update both doc comments.
  - `content/testing/_track.yaml` as in "Track file" above.
- [ ] **Docs:** `README.md` "five tracks" → "six tracks" plus a bullet `**Testing**: manual testing and test design, then automated tests from unit to end-to-end, load and CI`. `docs/authoring.md`: line 12 track list adds `testing`; the code-block limits line (about 506) and the checklist lines (about 539 and 547) add Testing; the Flows section notes that Testing uses a Flow on every step. `CLAUDE.md` (if confirmed): "Five tracks (…, Frameworks & Libraries)" → "Six tracks (…, Frameworks & Libraries, Testing)"; the Rules lines add Testing to the code-block group and the Flow-on-every-step list.
- [ ] **Test:** `npx vitest run src/styles src/ui src/app src/content-index`; `npx tsc -b --noEmit`;
  `npx vite build --outDir node_modules/.cache/tt-1 --emptyOutDir` (a track with two empty modules builds and
  shows "coming soon").

### Tasks 2-8: Lessons (`lesson-writer`; all depend on Task 1; independent of each other, no shared files)

Each writer reads `CLAUDE.md`, `docs/authoring.md`, this plan's shared reference, its template (Manual:
`content/backend/design-patterns/dp-singleton-factory.mdx`; Automation:
`content/frameworks/react/testing-components.mdx`) and the overlap headings for its lessons. It writes each
lesson to its outline: same slug, title, order, group and summary; 9 steps as listed (7-10 allowed); learn
list of 4-6 items; a `<Flow>` in every step; code blocks only where the outline says **Code** (at most 3, at
most 15 lines each).

| Task | Files (`content/testing/…`) | Template |
|---|---|---|
| 2 | `manual-testing/why-test`, `testing-lifecycle`, `test-levels-types` | dp-singleton-factory |
| 3 | `manual-testing/equivalence-boundaries`, `decision-tables-state`, `combinations-experience`, `test-cases-plans` | dp-singleton-factory |
| 4 | `manual-testing/exploratory-testing`, `bug-reports`, `risk-regression` | dp-singleton-factory |
| 5 | `manual-testing/usability-accessibility`, `uat-signoff`; `automation-testing/what-to-automate` | dp-singleton-factory |
| 6 | `automation-testing/unit-tests`, `test-doubles`, `api-testing`, `contract-testing` | testing-components |
| 7 | `automation-testing/e2e-playwright`, `locators-flakiness`, `page-objects-data`, `visual-a11y-testing` | testing-components |
| 8 | `automation-testing/load-testing-k6`, `bdd-gherkin`, `coverage-mutation`, `tests-in-ci` | testing-components |

**Test per task:**
- `npx vitest run src/content-index` (Flow on every step, code limits, StepMeta, learn step numbers, groups);
- `node scripts/check-flows.mjs <the task's files>` reports nothing;
- `npx vite build --outDir node_modules/.cache/tt-<task> --emptyOutDir`;
- in each file the number of `<Flow` equals the number of `^## ` lines, and there is no `<Scene`;
- every `](#/…)` link points at an existing slug (`ls content/*/*/<slug>.mdx`), or at a slug in this plan.

**Waves (5 agents at most):** Task 1 first. Wave A: Tasks 2-6. Wave B: Tasks 7-8. Before Wave B, the orchestrator
skims one lesson from Task 6 (code plus Flows) and passes any style fixes into the Task 7 and 8 prompts. Then
Verification and the `reviewer`.

## Verification (after all tasks, one `tester` agent)

```bash
npm test
npx tsc -b --noEmit
npm run lint
npm run check:flows
npx vite build --outDir node_modules/.cache/tt-final --emptyOutDir   # never npm run build for agents
```

Plus: `grep -c "^group:" content/testing/*/*.mdx` gives 1 for each of the 25 files, and
`grep -L "status: ready" content/testing/*/*.mdx` prints nothing.

Manual check in `npm run dev` (orchestrator): the home page shows six track cards with Testing last, in raspberry
with the flask icon; the sidebar header icon and the track page; Manual Testing shows 3 group headings and
Automation Testing 5, in the order above. Open `why-test`, `equivalence-boundaries`, `e2e-playwright` and
`load-testing-k6`: every step's Flow plays, loops and steps; code blocks highlight (Gherkin is plain).
Light and dark themes, 1280px and 390px wide (the home grid with six cards).

## Risks

- **Duplication with existing testing lessons.** Backend, React and System Design already teach doubles,
  real-db tests, flakiness, contracts and load. The reviewer compares `test-doubles`, `api-testing`,
  `contract-testing`, `locators-flakiness` and `load-testing-k6` against the overlap headings. A step that
  restates one of them should be cut or turned into a link.
- **Tool accuracy.** Playwright, Pact, k6, Stryker and axe APIs change. Writers stick to the tool-facts table.
  The reviewer checks every API name in code blocks against it (for example `PactV3` methods, `toHaveScreenshot`
  options, k6 executor names, `@axe-core/playwright` import).
- **Flows for abstract ideas.** Principles, severity or UAT do not have natural "messages". Weak flows (a node
  pulsing with a note) would be filler. Writers follow the technique-flow rule; the reviewer skims Task 2's
  lessons for Flows that carry no information.
- **MDX traps.** Thresholds such as `p(95)<300`, `{ quantity: 0 }`, `<=` in boundary prose and Gherkin `<placeholder>`
  in scenario outlines all start JSX outside code. They must sit in backticks or fences. The content tests and
  the build catch most of them.
- **Number drift.** The shop facts (quantity 1-10, $20 and $50 thresholds, 27 → 9 combinations, order states)
  recur in many lessons and Flow notes. The reviewer greps for them.
- **Home layout with six cards.** The home grid was built for five; the manual check at 390px and 1280px covers
  it. If it wraps badly, that is a follow-up `style(…)` fix, not part of this plan.
- **CLAUDE.md edits.** They need the user's confirmation (Open question 2).
