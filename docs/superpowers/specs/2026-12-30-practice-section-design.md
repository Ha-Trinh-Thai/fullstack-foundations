# Practice section: design

Date: 2026-12-30. Status: approved by the user, 2026-12-30.

## Intent

Foundations explains; nothing in the site lets people try what they learned. Add a **Practice** section at
the same level as the whole of Foundations, reachable from the top navigation. The learner meets an outage in
a running story, picks a fix, watches what that fix does on a 2D model, and learns why.
The idea comes from learn.ryanlt.com; stories, text and drawings here are original.

## Decided with the user

- A section beside Foundations, not a thirteenth track, with navigation to it.
- Outage scenarios (approach A below).
- 2D models, not 3D.

Everything else here is the author's proposal.

## Goals

- Move between Foundations and Practice from any page, on desktop and phone.
- One complete story, "Sale Day", with six System Design scenarios.
- Adding a story later means adding data, with no component changes.

## Non-goals (first version)

Quizzes per lesson, a code editor, 3D, accounts, scores or timers, stories for other tracks, practice results
in search, links from lessons to scenarios.

## Anti-goals

- Reading like another lesson: the learner must decide before anything is explained.
- Punishing wrong answers. A wrong choice shows a believable consequence, and the learner tries again.
- Joke options. Every option is something a reasonable engineer might try.

## Approaches

| | What | Trade-off |
|---|---|---|
| **A. Outage scenarios (picked)** | Guess the fix, see the consequence | Trains judgement; each choice needs its own flow |
| B. Quizzes per lesson | 3-5 questions per lesson | Cheapest coverage of all tracks; tests recall and has no story |
| C. Coding exercises | Editor and tests in the browser | Most hands-on; largest build, hard for Python, Rust and Go |

The user picked A and asked for 2D.

## Navigation and routes

Top bar: `Foundations` and `Practice` links in a `<nav aria-label="Sections">`; the current one has
`aria-current`. "Current" is Practice for `/practice` and everything under it, otherwise Foundations. The
breadcrumb no longer repeats the brand; it shows only track › lesson, or story › scenario.
Below 600px both section links stay visible and the rest of the breadcrumb hides, as it does today.

The home page also gets one Practice link under its intro, so newcomers notice it.

| Route | Page |
|---|---|
| `/practice` | Story cards: title, summary, "n / 6 solved" and a progress bar |
| `/practice/:story` | Story intro and its scenario list, with solved marks |
| `/practice/:story/:scenario` | Scenario player |

Existing URLs do not change. These static `/practice` routes win over `/:track`; a test asserts that no track
has the id `practice`. Unknown story or scenario ids show `NotFound`.

On Practice routes the sidebar lists stories and scenarios instead of tracks, with the same drawer and
collapse behaviour. `Layout` resets scroll per page using two path segments; Practice needs three, so that
moving to the next scenario starts at the top.

## The scenario player

```
Sale Day · Scenario 3 of 6
Order history takes 9 seconds
<situation: 2-3 sentences>
[ Flow: the problem, looping ]
What do you do first?
( ) option   ( ) option   ( ) option        [Try it]
--- after Try it ---
[ Flow: the consequence of that option, plays once ]
Verdict (Fixed it / Not fixed) + why
Not fixed → [Try another fix]
Fixed     → Explain it simply [Show] · What it costs · Learn more: <lesson> · [Next scenario]
```

- Options are a radio group in a `<fieldset>` with a legend. `Try it` is disabled until one is chosen.
- There is one drawing area. The consequence flow replaces the problem flow in place, using `loop={false}`.
- The verdict appears as soon as `Try it` is pressed, while the consequence flow plays; nothing waits for the
  animation, so `Flow` needs no change and reduced motion behaves the same.
- On `Try it`, focus moves to the verdict heading. The verdict uses words and an icon, never colour alone.
- `Try another fix` restores the problem flow, clears the choice and returns focus to the options. Options
  already tried are marked "tried" and stay selectable.
- Each scenario has exactly one correct option. Other options may help partly; their explanation says so.
- "Explain it simply" asks the learner to say it in their own words, then shows a sample answer on click.
  Nothing is typed or graded.
- Opening a solved scenario starts it fresh; its solved mark stays.
- Every scenario is open from the start: no locking. The last one's `Next` returns to the story page.
- Reduced motion works as it already does in `Flow`: it starts paused and Step advances it.

## Content model

Typed data in `src/practice/stories/<story>.ts`, listed in order by `src/practice/stories/index.ts`.
It stays out of `content/`, whose validation requires tracks, modules and 7-10 step lessons. TypeScript rather
than MDX because a scenario is structured data and its flows are plain `Flow` props.

```ts
type FlowSpec = Omit<ComponentProps<typeof Flow>, 'loop'> & { label: string };
interface Option { id: string; text: string; correct: boolean; why: string; flow: FlowSpec }
interface Scenario {
  id: string; title: string; situation: string; question: string;
  problem: FlowSpec; options: Option[];
  explainSimply: string; costs: string;
  lesson: { track: string; slug: string };
}
interface Story { id: string; title: string; summary: string; intro: string; color: string; scenarios: Scenario[] }
```

Stories load with the page component through a lazy route, so lesson readers do not download them. The sidebar
and story cards need titles only while on Practice routes, so they can share that chunk.

## Progress

New storage key `foundations:practice`: `{ "<story>/<scenario>": { solved: boolean, tried: string[] } }`.
`solved` becomes true on the first correct answer and never reverts. `tried` lists option ids and is used only
for the "tried" marks; it is cleared when a solved scenario is opened again. It follows the pattern in
`src/lesson/progress.ts`: malformed entries are dropped, and memory is used if storage is unavailable. It is
separate from lesson progress because `lastVisited` treats every key there as a lesson.

## The first story: "Sale Day"

The shop from the lessons runs a big sale. Three options each; the correct one is in bold. Figures are
invented for the story and the page says so.

| # | Problem | Options | Lesson |
|---|---|---|---|
| 1 | The only API server is at 100% CPU; the database is idle | **Add API servers behind a load balancer** / add a database replica / restart the server | `vertical-horizontal` |
| 2 | With two servers, customers are logged out at random: sessions sit in each server's memory | **Move sessions to a shared store** / add a third server / make sessions last longer | `stateless` |
| 3 | Order history takes 9 s: the query scans the whole orders table | **Add an index on customer id** / add API servers / raise the request timeout | `indexes` |
| 4 | The same few product pages flood the database with identical reads | **Cache product data with a short expiry** / shard the database / add API servers | `caching` |
| 5 | The payment provider hangs, and waiting requests use up every API connection | **Set a short timeout and fail fast** / retry immediately / add API servers | `timeouts-retries` |
| 6 | One client sends thousands of requests a second and slows everyone | **Rate limit per client with 429** / cache every response / add API servers | `rate-limiting` |

Lessons are all in the `system-design` track. "Add API servers" is right once and wrong later on purpose: the
story's lesson is to find the bottleneck first. Claims must agree with the linked lesson. Option order varies,
so the correct one is not always first.

## Checks

- **Content test:** unique ids; three options with exactly one correct; the linked lesson exists and is not a
  stub; no empty text; 3-6 hops per flow.
- **Flow layout:** `scripts/check-flows.mjs` reads only MDX. Move its geometry rules into a shared module used
  by both the script and the practice content test, so the rules exist once. Its output for lessons is unchanged.
- **Component tests:** section links and their current state, routes, right and wrong paths, focus moves,
  try again, saved progress, unknown ids, sidebar per section.
- Existing tests that look for the brand in the breadcrumb are updated on purpose.
- Full suite: tests, types, lint, `check:flows`, build. Then check in a browser: both themes, phone width.

## Project rules and documentation

CSS modules and design tokens, accessible names, a test next to the code. Update `README.md`, `CLAUDE.md` and
`docs/authoring.md` (how to write a story). Work on a branch; commit only when the user asks.

## Left to the builder

Component split, class names, icons from the existing set, exact story wording and flow layouts within the
rules above, and the name of the shared layout module.
