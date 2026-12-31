# Practice, fourth batch: five app stories

Date: 2026-12-31. Branch: `feat/practice-app-stories`. Builds on
`docs/superpowers/specs/2026-12-30-practice-batch-3-design.md`; its rules still apply unless changed here.

## Goal

Add five Practice stories, each about one kind of app: an analytics dashboard, a search system, a chat, a large data
table and a micro-frontend shop. Six scenarios each, so 30 scenarios and 120 flows, in the existing outage format.
Practice then has 14 stories and 90 scenarios.

**Out of scope:** new UI, new flow features, new or changed lessons, changes to the nine existing stories.

## Decisions

- **Stories stay in the shop's world**, so the learner meets a familiar setting.
- **New stories go at the end of the list**, so existing learners find everything where it was.
- **A colour is used by at most two stories, and neighbours never share one**: 14 stories, 12 track colours.
- **The linked lesson must teach the fix itself**, not only the topic. I checked each one; the step is named in the tables.
- **A lesson is used at most twice per story.**
- **Some obvious topics are left out because they repeat a fix.** Virtualization (`slow-typing`), merging keyword and
  meaning search (`missing-page`), retry keys (`double-orders`), saving the search update with the product (`lost-emails`).
- **The table story is a plain-JavaScript staff page**, because delegation and forced layout are not React problems.
- **The micro-frontend story is React, joined at run time after its first scenario.**

## Stories, order and colours

After the nine existing stories (the last is The Helpful Bot, `ai`):

| # | Id | Title | Topic | Colour | Also used by | One-line setting |
|---|---|---|---|---|---|---|
| 10 | `analytics-dashboard` | The Wrong Numbers | Analytics | `python` | nobody | The owner runs the shop from one sales dashboard, and it is slow, late or wrong |
| 11 | `search-system` | Nothing Found | Search | `go` | nobody | Shoppers type what they want, and the shop's search does not give it to them |
| 12 | `chat-app` | The Quiet Chat | Real-time | `generic-cs` | nobody | Shoppers and support staff talk in a chat window, and messages go missing |
| 13 | `big-table` | The Endless Table | Data Tables | `frontend` | The Slow Page | Staff work all day in one table of 900,000 orders |
| 14 | `micro-frontend` | One Page, Four Teams | Micro-frontends | `rust` | Break-in | Four teams build one storefront, and their parts get in each other's way |

## Scenarios

The correct option is in bold. Writers may improve wording, not the point. When a lesson disagrees with a table, the
lesson wins and the writer reports it. **"Must state" lists facts the situation or problem flow has to give, or a wrong
option would work.** Figures are suggestions; if a writer changes one, the sums must still hold.

### The Wrong Numbers (`analytics-dashboard`)

Boxes: owner, dashboard, API, Postgres, and one extra per scenario (tablet, summary table). Order as listed.

| Id | Problem | Options | Lesson (step) |
|---|---|---|---|
| `raw-count` | Checkout slows down each minute, while the sales chart adds up every order again | **Keep running totals in a small table, and draw the chart from it** / index the order date / give the dashboard its own API server | `system-design/design-analytics-dashboard` (Raw rows, Aggregate) |
| `charts-in-line` | Six charts appear one after another, and the last takes 3 seconds | **Ask for all six at the same moment** / show grey placeholders / add API servers | `frameworks/data-fetching` (Waterfalls, Start requests together) |
| `doubled-revenue` | Items sold and money received come from one joined query, and either can be too high | **Add up items and payments separately, then join the totals** / count each different amount once / halve the total | `backend/joins` (Aggregates: fan-out) |
| `visitor-sum` | "Visitors this month" says 12 million; about 5 million people came | **Store a small visitor summary (a sketch) per day, and merge them** / average the days / divide by last month's return rate | `system-design/design-analytics-dashboard` (Unique visitors) |
| `late-sales` | The chart shows no market-stall sales all morning, then a false peak at 14:00 | **File each sale under the time it was made, and correct earlier hours** / have the tablet send more often / spread the peak over the morning | `system-design/batch-stream` (Windows and event time, Late events) |
| `calm-average` | The panel says checkout takes 0.9 s on average, and shoppers complain of long waits | **Show the time that 95 in 100 checkouts stay under (p95)** / average over one minute, not an hour / leave out the slowest tenth | `system-design/latency-throughput` (The average hides the pain) |

| Id | Why the wrong options fail | Must state | Closest existing |
|---|---|---|---|
| `raw-count` | Index: the chart covers all orders, so every row is still read. Own server: the same Postgres does the same work | The chart covers all 6 million orders; one count takes 40 s and runs once a minute, already shared by all viewers; the owner needs figures under a minute old | `slow-orders`: there an index narrows the read; here nothing can |
| `charts-in-line` | Placeholders: same wait, nicer look. Servers: only one request runs at a time | Each answer takes 0.5 s; each chart starts only when the one before is drawn; no chart needs another's data; API and Postgres are calm | `query-per-row`: many queries inside the API, not requests from the page |
| `doubled-revenue` | Different amounts once: two equal payments of €20 count as one. Halving: orders with one item and one payment are already right | One €40 order with 2 items, paid with two payments of €20, shows as €80 (4 joined rows) | none (`query-per-row` shares the lesson only) |
| `visitor-sum` | Average: gives a usual day (400,000), not a month. Return rate: it changes from month to month | The chart adds 30 daily counts of about 400,000; visitor ids are deleted every night, so an exact count is impossible; regulars come on many days; the return rate moved a lot in the sale month | none |
| `late-sales` | More often: there is no signal to send with. Spreading: invents sales | The tablet has no signal in the hall until 14:00; each sale carries the time it was made; the chart files by arrival time | none |
| `calm-average` | One minute: the slow few are still mixed with the fast many. Leaving out the slowest: hides the very people who complain | Of 100 checkouts 90 take 0.3 s and 10 take 6 s, every minute of the day (mean 0.87 s) | `ignored-alerts` is about who is woken, not what is measured |

Writer notes:
- `raw-count`: a read copy of the database would also protect checkout. Say so in `costs` or `why`; it is not an option.
- `visitor-sum`: the sketch is about 1% off. Say it is wrong for billing.
- `late-sales`: this trusts the tablet's clock. Say so, because `swapped-replies` in the chat story is about wrong clocks.
- `calm-average`: p95 makes the slowness visible; it does not make checkout faster.

### Nothing Found (`search-system`)

Boxes: shopper, search box, API, Postgres, search engine (from the second scenario; the intro says the shop adds one
along the way). Order as listed.

| Id | Problem | Options | Lesson (step) |
|---|---|---|---|
| `word-in-the-middle` | Searching for a word inside product texts reads the whole table | **Build an index of words, each with the products that contain it** / add an ordinary index on the text / cache the results of each search | `system-design/search-indexes` (LIKE, Inverted index) |
| `lost-plural` | "mug" finds 400 products, "mugs" finds none | **Treat the shopper's words with the same rules as the product texts** / add "mugs" to each mug's text / rebuild the index overnight | `system-design/search-indexes` (Analysis) |
| `buried-match` | "travel mug" lists 400 products, newest first; the travel mug is on page 7 | **Score each match, and let rare words count for more** / put best sellers first / rank by how often the words appear | `ai/vdb-hybrid-search` (Rare words weigh more) |
| `one-letter-off` | "termos" finds nothing; the shop sells eleven thermos flasks | **When nothing matches, try words one letter away** / keep a list of known misspellings / match parts of words too | `generic-cs/edit-distance` (Uses; also Typos in `search-indexes`) |
| `every-letter` | The search engine is flooded, and most of its answers are never shown | **Search once the shopper pauses for 0.3 seconds** / start at the third letter / remember past answers in the browser | `frameworks/next-search-pagination` (Search while typing) |
| `old-price-returns` | Search shows €24 again after the price dropped to €18; the product page is right | **Send a version with each update, and ignore older ones** / retry failed updates sooner / rebuild the whole index each night | `backend/dp-outbox` (Ordering; also Sync in `search-indexes`) |

| Id | Why the wrong options fail | Must state | Closest existing |
|---|---|---|---|
| `word-in-the-middle` | Ordinary index: sorted by the first letters, useless for a word in the middle. Cache: most searches are new | The query is `LIKE '%mug%'` over 1 million texts; 9 in 10 search texts are seen once that day | `slow-orders`: there an ordinary index is the fix, here it is the trap |
| `lost-plural` | Adding "mugs": the indexer shortens it to "mug" again. Rebuild: same rules, same words | Product texts are stored in shortened form ("mugs" becomes "mug") since last week; the search box's words are looked up as typed | none |
| `buried-match` | Best sellers: ordinary mugs sell more. Counting words: a text that says "mug" nine times wins | Any one word is enough to match; "mug" is in 400 products, "travel" in 12; the travel mug sells little and names each word once | none |
| `one-letter-off` | List: most mistakes are new. Parts of words: "termos" is not a part of "thermos" | Last month had 1,900 different misspellings, 7 in 10 seen once | none |
| `every-letter` | Third letter: 10 searches instead of 12, still over the limit. Remembering: each shopper types new words | A search is about 12 letters; load 2,400/s, limit 1,000/s; the page already cancels the older request, but the engine finishes its work anyway | `stale-results`: a pause was wrong there because the fault was order; here the fault is load. Say this in `why` |
| `old-price-returns` | Sooner: quick retries fail too while the engine is down, and a later one can still land last. Nightly: wrong all day | Every update does arrive, some late after a retry; the €24 message landed after the €18 one; prices change many times a day | `lost-emails`: there the message is lost, here it arrives late |

Writer notes:
- `word-in-the-middle`: write "ordinary (B-tree) index". A trigram index does serve this query; the lesson says so. Mention it in `why`.
- `lost-plural`: changing the rules means rebuilding the index. It was rebuilt here; say so, or the second wrong option looks right.
- `buried-match`: do not offer "require every word"; it would work here. Postgres's own ranking does not weigh rare words.
- `every-letter`: about 2 searches per word remain, so 400/s.
- `old-price-returns`: the version must come from the product's row in Postgres, not from a clock.

### The Quiet Chat (`chat-app`)

Boxes: shopper, staff, API (one or two servers), Postgres, Redis when needed. Order as listed. Messages are saved in
Postgres from the start.

| Id | Problem | Options | Lesson (step) |
|---|---|---|---|
| `always-asking` | Every chat window asks "anything new?" every 3 seconds; the API is full and replies still come late | **Keep one connection open per window, and push messages down it** / ask every 10 seconds / add API servers | `system-design/realtime` (Short polling, WebSockets) |
| `two-servers` | With a second API server, about half of the chats go silent | **Pass each message to all servers through Redis** / keep each person on the same server / add a third server | `frameworks/ex-realtime` (Many instances) |
| `swapped-replies` | The shopper's answers appear above the questions | **Let the server number the messages in each chat, and sort by that** / send all times in UTC / set the staff computers' clocks automatically | `system-design/design-chat` (API and data model, Retries and order) |
| `gap-after-wifi` | After 20 seconds without Wi-Fi the chat works again, but what was said meanwhile is missing | **On reconnecting, ask for everything after the last message seen** / reconnect faster / check the connection more often | `system-design/design-chat` (Send path and offline) |
| `sent-but-not` | The page shows a message at once; the request failed, and nobody is told | **Mark it "sending", then "not sent" with a retry button** / try five more times in the background / keep it in the browser so it survives a reload | `frontend/dp-optimistic-offline` (Rollback, When optimism is a lie) |
| `all-at-once` | After a deploy, every window reconnects in the same second and the servers fall over again | **Have each window wait a random time, up to 30 seconds** / have each wait exactly 10 seconds / double the servers | `system-design/realtime` (The reconnect storm) |

| Id | Why the wrong options fail | Must state | Closest existing |
|---|---|---|---|
| `always-asking` | 10 seconds: less load, later replies. Servers: more capacity for empty answers, and still up to 3 s late | 3,000 windows make 1,000 requests/s; 97 in 100 answers are empty; replies must show within a second | `noisy-client`: one bad client there, every client here |
| `two-servers` | Same server: the shopper and the staff member can still be on different ones. Third server: more chats are split | Each server knows only its own connections; the message is in Postgres and shows after a reload | `random-logouts`: shared sessions; here a shared channel for messages |
| `swapped-replies` | UTC: that fixes time zones, not a wrong clock. Staff clocks: they are already right | The page sorts by the sender's own clock; the shopper's laptop is 4 minutes slow; both already send UTC or are in one time zone | none |
| `gap-after-wifi` | Faster: a shorter gap is still a gap. Checking more often: notices the break sooner, fetches nothing | The page already reconnects by itself within a second of Wi-Fi returning; the missing messages are in Postgres; the server only pushes new ones | `lost-emails`: never saved there, saved but not fetched here |
| `sent-but-not` | Five tries: they are over in 10 seconds. Keeping it: it still looks sent, and staff never get it | The shopper is on a train with no signal for 3 minutes; the page ignores the failed request | `forgotten-await`: the code misses the error there; here the page must tell the person |
| `all-at-once` | Exactly 10 seconds: the same rush, 10 s later. Double: 1,000/s is far below 6,000 at once | 6,000 windows, 2 servers, 250 new connections/s each; every window retries after exactly 1 second | `cache-stampede`: one shared refresh there, spreading out here |

Writer notes:
- `always-asking`: open connections cost memory and need reconnecting, which the later scenarios show. Do not give them away.
- `two-servers`: Redis pub/sub does not keep messages for a server that is away. Postgres does.
- `sent-but-not`: a retry can arrive twice, so it needs a message id made by the page. One sentence in `costs`; see `double-orders`.
- `all-at-once`: 6,000 over 30 s is 200/s. Also say that servers should be replaced one at a time. Shoppers wait up to 30 s.

### The Endless Table (`big-table`)

Boxes: staff, table (the page), API, Postgres. The intro says the page is plain JavaScript and holds 900,000 orders.
Order as listed.

| Id | Problem | Options | Lesson (step) |
|---|---|---|---|
| `slow-deep-pages` | Page 1 opens in 20 ms, page 4,000 takes 3 seconds | **Ask for the 50 orders after the last one shown** / show 200 orders a page / cache each page for a minute | `backend/pagination` (The cost of skipping, Cursor) |
| `half-sorted` | "Largest total first" shows €310 at the top; an order of €4,900 exists | **Send the sort to the API, so Postgres sorts before it cuts the page** / sort again whenever more rows load / load every order, then sort | `frameworks/next-search-pagination` (The URL is the state, Page links) |
| `dead-buttons` | "Ship" works on the first 50 rows and does nothing on rows loaded later | **Put one click listener on the table itself** / add listeners to all buttons after each load / look for new buttons every 2 seconds | `frontend/events` (One listener for every item) |
| `stuttering-rows` | Lining up 400 row heights freezes the page for 1.2 seconds | **Measure all the rows first, then set all the heights** / run the same loop just before the next frame / handle 200 rows at a time | `frontend/reflow-repaint` (Thrashing, Read all then write all) |
| `lost-filters` | Refresh clears the filters, and a link sent to a colleague shows every order | **Keep the filters in the page's address** / keep them in `localStorage` / keep them in the login session | `frontend/url-history` (Search parameters, pushState) |
| `export-crash` | "Export all" makes the API run out of memory and restart | **Send the file row by row while reading the orders** / give the API twice the memory / compress the file | `frameworks/ex-uploads-streaming` (Streaming a CSV) |

| Id | Why the wrong options fail | Must state | Closest existing |
|---|---|---|---|
| `slow-deep-pages` | 200 a page: row 200,000 still costs 200,000 skipped rows. Cache: each deep page is opened about once | The query uses `OFFSET`; an index on the sort order is already there; staff only press "Next" | `slow-orders`: index missing there, present here |
| `half-sorted` | Again on each load: still only the loaded rows. Load all: about 270 MB, and the tab dies | The page has 50 of 900,000 rows and sorts those; an order is about 300 bytes | none |
| `dead-buttons` | Listeners on all again: old buttons ship twice. Every 2 seconds: dead until the next look, and old buttons collect listeners too | Listeners are added once when the page opens, each a new function; more rows arrive while scrolling | none (`mouse-only-menu` is about the keyboard) |
| `stuttering-rows` | Before the next frame: same loop, same 400 layouts. 200 at a time: two freezes of 0.6 s | The loop sets one row's height, then measures the next; each measurement forces a 3 ms layout; the API is quick | `slow-typing`: too many rows drawn there, too many measurements here |
| `lost-filters` | `localStorage`: survives a refresh, but a colleague's browser does not have it. Session: also per person, and two tabs overwrite each other | The two complaints together: refresh and shared link | `stolen-session` shares only the storage idea |
| `export-crash` | Double: two exports at once fill it again, and orders keep growing. Compress: the whole text is built first | One export needs about 270 MB of text plus the rows; limit 512 MB; at month end four people export at once | `frozen-api`: CPU there, memory here |

Writer notes:
- `slow-deep-pages`: you can no longer jump to page 3,000. The sort needs a unique tie-breaker (the id).
- `half-sorted`: allow only known column names in the sort, and sorting 900,000 rows fast needs an index.
- `stuttering-rows`: staff print and search the page, so all 400 rows must stay on it. Say it, or drawing fewer rows is the better fix.
- `lost-filters`: addresses end up in logs and chats, so no customer names in filters.
- `export-crash`: the rows must also be read in small batches (a cursor); streaming the answer alone does not help. An error half-way leaves a cut file.

### One Page, Four Teams (`micro-frontend`)

Boxes: shopper's browser (or shell), cart part, search part, team, server. Teams: shell and header, search, product,
cart. Order as listed; the first fix sets up the rest.

| Id | Problem | Options | Lesson (step) |
|---|---|---|---|
| `stuck-fix` | The cart team published a price fix on Monday; shoppers get it ten days later | **Load the cart from the cart team's own server when the page opens** / let the shell accept any newer cart package / publish the package on every change | `frontend/dp-micro-frontends` (Build time, Module Federation) |
| `old-entry` | The cart team deployed a fix, and returning shoppers run the old cart until the next day | **Have browsers check the cart's entry file with the server on each visit** / clear the CDN's copies / put a version in the entry file's name | `frontend/frontend-builds` (Hashes and caching) |
| `blank-page` | One error in the "You may also like" part turns the whole product page white | **Wrap each part so that an error shows a small message in its place** / show a loading placeholder around it / put `try`/`catch` around the tag | `frameworks/suspense-errors` (Error boundaries) |
| `stale-badge` | "Add to cart" works, but the header still says 0 items | **Announce the change as a browser event that the header listens for** / save the count in `localStorage` and listen for `storage` / import the header's code and call it | `frontend/dp-observer-pubsub` (EventTarget and CustomEvent) |
| `leaking-card` | A search release breaks the layout of the checkout page | **Give each part its own shadow DOM, so styles stay inside** / mark checkout's styles `!important` / load checkout's styles last | `frontend/dp-micro-frontends` (iframes and web components) |
| `half-rebrand` | The shop's colour changed, and half of the page still has the old one | **Give the colour one name in the shell, and use the name everywhere** / find and replace the colour in all four projects / publish the colour in a package that each team installs | `frontend/dp-design-systems` (Design tokens) |

| Id | Why the wrong options fail | Must state | Closest existing |
|---|---|---|---|
| `stuck-fix` | Newer package: it is picked when the shell is built, not when the page opens. Every change: it was published on Monday already | The shell bundles all parts and ships every second Thursday; the package was ready on Monday | `bad-deploy` is about undoing a release |
| `old-entry` | CDN: the old copy is in shoppers' browsers. Version in the name: the shell holds the address and ships every second Thursday | The entry file is stored for 24 hours; its name never changes; affected browsers send no request for it; other files have a hash in the name | `same-pages` adds a cache; here a cache is too trusted |
| `blank-page` | Placeholder: covers waiting, not errors. `try`/`catch`: the part runs later, when React draws it | The code loaded and the API answered; one product without a photo makes the part throw while drawing | `silenced-missing` fixes the cause in one place; here one team must not take down the others |
| `stale-badge` | `storage`: never fires in the tab that made the change. Import: the product team gets its own copy of that code, with its own count | One tab; each part is built separately and only React is shared; the header reads the count once, at the start | `copied-total`: one component there, two separately built parts here |
| `leaking-card` | `!important` and last: both only win for properties checkout sets, and it does not set this one | Search ships `.card { display: flex }`; checkout also uses `.card` and never sets `display`; the search box is on every page | none |
| `half-rebrand` | Replace: shows up on four release days, and the next change starts again. Package: each team bundles the version it installed | The colour code is typed 140 times in four projects; teams release on different days; the question asks for the next change to reach the page at once | none |

Writer notes:
- `stuck-fix`: now a missing or broken cart is found in the browser, not by the build. Do not mention fallbacks; `blank-page` teaches them.
- `old-entry`: `no-cache` means "store, but check first". Browsers that hold the old copy keep it until its 24 hours end. Say so.
- `blank-page`: it does not catch errors in click handlers, and the bug itself still needs fixing.
- `stale-badge`: a header that starts late misses earlier events, so it also reads the count when it starts.
- `leaking-card`: the part must bring its own styles inside. Named colours (custom properties) still pass through, which `half-rebrand` relies on.
- `half-rebrand`: each team still has one last round of edits.

## Tasks

`<dir>` is `.superpowers/sdd/2026-12-31-practice-app-stories/`. Nobody commits until the user asks.

### Task 1: Shared changes (executor: `implementer`)

Files: `src/practice/stories/stories.test.ts`, `docs/authoring.md`, `README.md`.

- Replace "gives every story its own colour" with two checks:
  - `uses a colour for at most two stories`: count `story.color` over `files`, so unregistered stories count too.
  - `gives neighbours in the list different colours`: compare each entry of `stories` with the next.
- `docs/authoring.md`, "Practice stories": the `color` rule becomes "the colour of one of the tracks; at most two stories
  use it, and stories next to each other in `stories/index.ts` differ".
- `README.md`: "Fourteen stories", with the five new titles and topics.
- Proof: `npx vitest run src/practice`. Then set `releaseDay`'s colour to `system-design` for a moment: the neighbour check fails;
  revert. Set two more stories to one colour: the count check fails; revert.

The coordinator also updates `<dir>/writer-brief.md` and `review-brief.md`, which still point to the batch 3 spec. They must name this
plan, `<dir>/<story-id>-report.md` for reports, and four other writers.

### Tasks 2 to 6: One story each (executor: `implementer`, five in parallel, after Task 1)

| Task | Story | Files it owns |
|---|---|---|
| 2 | `analytics-dashboard` | `src/practice/stories/analytics-dashboard.ts` and `analytics-dashboard/*.ts` |
| 3 | `search-system` | `src/practice/stories/search-system.ts` and `search-system/*.ts` |
| 4 | `chat-app` | `src/practice/stories/chat-app.ts` and `chat-app/*.ts` |
| 5 | `big-table` | `src/practice/stories/big-table.ts` and `big-table/*.ts` |
| 6 | `micro-frontend` | `src/practice/stories/micro-frontend.ts` and `micro-frontend/*.ts` |

- Independent: no shared files. Seven files per task, but one story needs one author so its figures and boxes agree.
- Each writer reads `<dir>/writer-brief.md`, its two tables and notes here, and every linked lesson in full.
- Scenario files first, the story file last. Export names: `analyticsDashboard`, `searchSystem`, `chatApp`, `bigTable`, `microFrontend`.
- Option order in the tables is not the order to ship. Spread the correct one over positions 1 to 3.
- Proof: `npx vitest run src/practice/stories -t "<story-id>"`, `npx tsc -b --noEmit`, `npx eslint src/practice/stories/<story-id>*`.
  "Registers every story file" fails until Task 7.

### Task 7: Registration (executor: `implementer` or the coordinator; after 2 to 6)

File: `src/practice/stories/index.ts`. Import the five and append them in the order above. Proof: `npx vitest run src/practice`.

### Task 8: Review per story (executor: `reviewer`, five in parallel, after 7)

One reviewer per story, following `<dir>/review-brief.md`. Ask each to check every "Must state" fact and to try to make
both wrong options work.

### Task 9: Fixes (executor: `implementer`, one per story with findings, in parallel)

Each fixer owns the same files as the story's writer. The same reviewer then checks only the changes.

### Task 10: Whole check and final review (executors: `tester`, then `reviewer`)

The commands below, then one review across the 14 stories for repeats, contradictions and titles that give away a later answer.

## Verification

```bash
npm test
npx tsc -b --noEmit
npm run lint
npm run check:flows
npm run build      # coordinator only, when no other agent is running
```

`check:flows` covers lessons; the practice flows are checked by `stories.test.ts`.

In the browser (`npm run dev`, `/practice`): 14 cards and sidebar entries in order; every new problem and option flow played once, in both
themes and at phone width; one lesson link per scenario opens the right lesson; progress on the old stories is unchanged.

## Risks

- **Wrong options that work.** The main weakness of earlier batches. Most fragile: `raw-count` (a cached result),
  `buried-match` (requiring every word), `stuttering-rows` (drawing fewer rows), `old-entry` (a new file name).
- **Near repeats.** `every-letter` reuses an option that `stale-results` calls wrong. Its evidence must be load, and its `why` must explain the difference.
- **Claims beyond the lesson.** The edit-distance lesson only says that spell checkers rank by distance, and the pagination step of
  `next-search-pagination` shows sorting in the query rather than this exact fault. Writers claim only what they are certain of.
- **Clocks.** `late-sales` trusts a device clock and `swapped-replies` does not. Both are right for their case; each must say why.
- **Colours.** `frontend` and `rust` now appear twice. Check that the last five cards are easy to tell apart in both themes.

## Open questions

None that change what is built. Titles, order and colours are proposals and cheap to change before Task 7.
