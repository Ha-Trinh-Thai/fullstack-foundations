# Practice: twelve scenarios in every story

Date: 2026-12-31. Branch: `feat/practice-interview-stories`. Builds on `2026-12-31-practice-interview-stories.md`.

## Goal

*Sale Day* has 12 scenarios; the other 19 stories have 6. Add 6 to each, so 114 scenarios and 456 flows. Practice
then has 20 stories and 240 scenarios, and every story is at the limit of 12.

## Out of scope

New lessons or lesson edits; changes to the player, types, progress store or tests; changes to existing scenarios
or their order (new ones go after the existing six); ids already in use.

## Decisions

- With 12 scenarios, one lesson may be linked up to **three** times in a story (it was two).
- The correct option is strictly the longest in at most 2 of the 6 new ones, so the whole story stays at half or less.
- The story file's `summary` and `intro` say "Six"/"six times": change to twelve, and widen the setting if the new
  scenarios need it. They must not give away an answer.
- The tables hold ideas, not wording. If a table and its lesson disagree, the lesson wins and the writer reports it.
- "Evidence" is what rules out the wrong options; it must appear in the situation or the problem flow.
- `Pos` is the position of the correct option (listed first in bold here, but placed at `Pos` in the file).

## Scenarios

Each row: id; problem and evidence; **correct** / wrong / wrong; lesson; Pos.

### release-day
| Id | Problem and evidence | Options | Lesson | Pos |
|---|---|---|---|---|
| `cut-off-payments` | Each deploy cuts customers off mid-payment; the old process exits the moment it is told to stop, with requests open | **Stop taking new requests, then finish the open ones** / Deploy only at night (sales run all night abroad) / Start more servers | `devops/k8s-probes-lifecycle` | 3 |
| `too-early-traffic` | Errors for 30 s after each deploy: a new copy gets traffic while still loading the catalogue | **Send traffic only after a readiness check passes** / Restart copies that answer slowly / Run more copies | `devops/k8s-rolling-updates` | 1 |
| `one-bad-feature` | One release holds three features; gift wrap breaks, and undoing the release removes the two good ones. Asked: how to ship the next such feature | **Put it behind a switch that can be turned off** / Release once a month / Keep it on its own branch longer | `devops/ops-feature-flags` | 2 |
| `everyone-at-once` | Bugs that only real traffic shows reach all customers; staging was green each time | **Give the release to 5% first and compare errors** / Test on staging for longer / Ask a second person to approve | `devops/ops-canary` | 1 |
| `hand-made-change` | A setting fixed by hand in the cloud console vanished when the infrastructure tool next ran | **Write the change in the code and check for drift** / Make it by hand again and note it in the wiki / Stop running the tool | `devops/ops-iac-state-drift` | 3 |
| `full-disk` | Server stops at 03:00, disk full of container logs that never rotate; growth 2 GB a day | **Limit log size and rotate** / Buy a bigger disk / Restart the containers (a restart keeps the log file) | `devops/docker-production-host` | 1 |

### order-mix-up
| Id | Problem and evidence | Options | Lesson | Pos |
|---|---|---|---|---|
| `paid-no-stock` | Payment service charged, then the stock service said no; the customer is charged for nothing | **Refund the payment as a planned undo step** / Wrap both calls in one database transaction / Keep retrying the stock call (the item is gone) | `backend/dp-saga` | 2 |
| `old-phones` | A response field was renamed; phone apps not yet updated crash | **Bring the old field back next to the new one** / Ask everyone to update / Undo it and never change names | `backend/api-versioning` | 3 |
| `minus-three` | An order for -3 mugs lowers the total; it was sent straight to the API, past the form | **Check the quantity in the API and refuse it** / Add a minimum to the form field / Hide orders with a negative total | `backend/validation-errors` | 1 |
| `fine-but-failed` | Failed orders answer 200 with an error text; partners and monitoring count them as sold | **Answer with a status code that says it failed** / Write clearer error texts / Ask partners to send again | `backend/methods-status-codes` | 1 |
| `lost-in-logs` | 400 log lines a second from two servers; nobody can follow one failed order | **Put the same request id on every line** / Log more detail / Keep the logs for longer | `backend/logging` | 3 |
| `two-midnights` | Two servers both run the nightly voucher job, and customers get two emails; both start in the same second | **Let the schedule insert one job per night under a unique key** / Check first whether the job already ran (both check at once) / Start the servers’ jobs an hour apart | `backend/background-jobs` | 2 |

### break-in
| Id | Problem and evidence | Options | Lesson | Pos |
|---|---|---|---|---|
| `foreign-form` | Another website submits a change-address form as the logged-in customer; the session cookie is sent from any site | **Require a secret token only the shop’s own page has** / Send the cookie only over HTTPS / End sessions sooner | `backend/web-vulnerabilities` | 1 |
| `self-made-admin` | A customer adds `role: admin` to the profile request and it is saved | **Accept only the fields a customer may change** / Remove the field from the form / Log each role change | `backend/web-vulnerabilities` | 3 |
| `helpful-fetch` | “Add a photo by link” is given an address inside the shop’s network and returns private data | **Refuse links that lead to internal addresses** / Allow only links that end in .jpg / Limit links per person | `backend/web-vulnerabilities` (move one of the three to `frameworks/ex-security` if it teaches it) | 2 |
| `poisoned-package` | A small library’s new version steals settings; the build picks up the newest version every time | **Install exactly the versions in the lockfile** / Update all libraries each night / Use only popular libraries (this one is popular) | `devops/ops-supply-chain` | 3 |
| `open-database` | Strangers try passwords on Postgres from the internet; its port is published on the host | **Stop publishing the port and use a private network** / Move it to an unusual port / Block it with ufw (Docker’s rules pass it) | `devops/docker-exposure-firewall` | 1 |
| `cafe-wifi` | In a café a session is read off the Wi-Fi; the first visit still goes over plain HTTP | **Redirect to HTTPS and tell browsers to stay there** / Hash the password in the browser / End sessions sooner | `backend/https-tls` | 2 |

### slow-page
| Id | Problem and evidence | Options | Lesson | Pos |
|---|---|---|---|---|
| `waiting-for-chat` | White page for 3 s: a script for a chat box in the head must load before the page is read | **Load the script with defer** / Move the server closer / Make the page’s own HTML smaller | `frontend/critical-rendering-path` | 2 |
| `stuttering-menu` | A side menu stutters as it opens because its `left` moves, so the page is laid out on each frame | **Move it with transform** / Make the animation longer / Animate its width | `frontend/css-transitions` | 1 |
| `silent-error` | A form refuses an order and only turns a border red; a screen reader user hears nothing | **Write the error in text, tie it to the field and announce it** / Use a stronger red / Shake the field | `frontend/aria-basics` | 1 |
| `lost-basket` | The basket is empty in a new tab; it is kept in `sessionStorage` | **Keep it in `localStorage`** / Save it more often / Keep it in a JavaScript variable (note: state exactly how the new tab is opened) | `frontend/web-storage` | 3 |
| `sideways-phone` | On phones the product page scrolls sideways; the grid has four fixed 300 px columns | **Let the grid fit as many columns as there is room for** / Hide what sticks out / Make the text smaller | `frontend/responsive-design` | 2 |
| `three-in-basket` | One click adds three mugs after opening the quick view three times; each opening adds a listener | **Remove the listener when the quick view closes** / Disable the button for a second / Subtract the extras at checkout | `frontend/events` | 3 |

### haunted-component
| Id | Problem and evidence | Options | Lesson | Pos |
|---|---|---|---|---|
| `double-updates` | Each visit to the order page adds one more subscription; updates arrive two, three, four times | **Return a cleanup that unsubscribes** / Add an empty dependency list (it is already there) / Ignore repeats by time | `frameworks/effects` | 1 |
| `missing-hook` | Cart page crashes when it becomes empty: an early return stands above a hook | **Call every hook before the early return** / Wrap the hook in the same if / Catch the error with a boundary | `frameworks/hooks-rules` | 3 |
| `half-dialog` | A dialog opened inside a card is cut off by the card’s hidden overflow | **Render the dialog outside the card with a portal** / Give it `z-index: 9999` / Make the card taller | `frameworks/portals-dialogs` | 2 |
| `forgetful-field` | The field empties and loses focus at every letter: its component is defined inside another component | **Define the inner component outside** / Give it a fixed key (type is still new) / Wrap it in `memo` | `frameworks/component-model` | 1 |
| `everyone-renders` | Theme, user and cart share one context; each cart change re-renders 300 components that only read the theme | **Split the cart into its own context** / Wrap those components in `memo` / Move the provider higher | `frameworks/state-management` | 3 |
| `no-focus` | Click “add a note”: the field appears but focus fails, since the ref is empty when the click runs | **Focus the field in an effect once it is shown** / Use optional chaining / Focus it before setting the state | `frameworks/refs-dom` | 1 |

### type-that-lied
| Id | Problem and evidence | Options | Lesson | Pos |
|---|---|---|---|---|
| `impossible-order` | All fields optional: an order is both “loading” and “failed”, and the page shows both | **Give each state its own type with only its fields** / Check the fields in the right order / Make all fields required | `typescript/unions-intersections` | 3 |
| `first-of-none` | `orders[0].id` crashes for new customers; the compiler said nothing although `strict` is on | **Turn on `noUncheckedIndexedAccess`** / Turn on `strictNullChecks` (already on) / Write the return type by hand | `typescript/tsconfig-strictness` | 2 |
| `widened-method` | A config object’s status became `string`; someone added a cast, and a typo got through | **Keep the exact values with `as const` and drop the cast** / Use `let` instead / Cast to the narrow type | `typescript/inference-widening` | 1 |
| `drifted-copy` | A hand-written copy of the product type missed a new field; edits drop it silently | **Build the edit type from the product type** / Add the field to the copy / Make the copy accept any field | `typescript/utility-types` | 3 |
| `any-column` | `sortBy(list, 'prcie')` compiles and sorts nothing; the column is typed `string` | **Accept only the keys of the item** / List the columns in a comment / Return early on unknown columns | `typescript/keyof-typeof-indexed` | 1 |
| `wrong-guest` | A function taking `Item[]` pushes a gift card into a list of mugs and shipping crashes | **Take a `readonly` list, so the push no longer compiles** / Check the list before the call / Cast the list at the call | `typescript/variance-assignability` | 2 |

### green-build
| Id | Problem and evidence | Options | Lesson | Pos |
|---|---|---|---|---|
| `friendly-fake` | Tests pass with a pretend database, yet the real query has a typo | **Run these tests against a real Postgres** / Make the fake return more rows / Check that the query was called | `testing/api-testing` | 2 |
| `combined-rules` | Member, voucher and sale rules each pass alone; together the price goes below zero | **List every combination in a table and test each row** / Add more tests per rule / Test with random prices only | `testing/decision-tables-state` | 1 |
| `ignored-red` | Broken code reached main because a red run can still be merged | **Make the test run a required check** / Send a message when tests fail / Run the tests twice | `testing/tests-in-ci` | 3 |
| `fine-for-one` | Every test passes, yet checkout dies at 300 customers at once | **Run a load test at the expected peak** / Add more end-to-end tests / Time one request | `testing/load-testing-k6` | 3 |
| `invisible-button` | A style change turned the Buy button white on white; it is still there and clickable for the tests | **Compare screenshots of the page** / Check that the button exists / Click it in one more browser | `testing/visual-a11y-testing` | 1 |
| `new-year-test` | A voucher test passes all year and fails on 1 January; it reads today’s date | **Give the test a fixed date** / Run it again when it fails / Move the voucher’s end date ten years on | `testing/unit-tests` | 2 |

### helpful-bot
| Id | Problem and evidence | Options | Lesson | Pos |
|---|---|---|---|---|
| `staff-notes` | The bot quotes an internal staff page to a customer; the search covers all pages | **Search only pages this reader may see** / Tell the bot not to share staff pages / Remove links from answers | `ai/rag-security-permissions` | 1 |
| `almost-json` | One answer in 50 has text around the JSON and the code breaks | **Give the request a schema the answer must follow** / Ask for “only JSON” in capitals / Cut out the text between the brackets | `ai/claude-structured-outputs` | 3 |
| `half-an-answer` | Long answers stop mid-sentence; the stop reason is `max_tokens` | **Check the stop reason and raise the limit** / Ask the bot for full sentences / Send the same request again | `ai/claude-content-stop-reasons` | 2 |
| `forgotten-number` | In long chats the bot asks again for the order number; the oldest messages are cut | **Replace old messages with a summary that keeps key facts** / Cut fewer messages / Ask customers to repeat it | `ai/claude-long-conversations` | 1 |
| `wrong-tool` | Asked about a refund, the bot looks up a delivery; two tools are described as “gets order info” | **Describe what each tool does and when to use it** / Let it call both every time / Give the tools longer names | `ai/claude-defining-tools` | 3 |
| `split-table` | The bot gives the wrong fee: pages are cut every 500 characters and the row lost its heading | **Cut pages at their headings and keep tables whole** / Fetch more pieces per question / Make the pieces smaller | `ai/rag-chunking` | 2 |

### analytics-dashboard
| Id | Problem and evidence | Options | Lesson | Pos |
|---|---|---|---|---|
| `counted-twice` | After network trouble the sales count is too high; the queue delivers some events again | **Store each event’s id and skip ones already counted** / Turn off redelivery (events get lost) / Subtract the usual extra | `system-design/idempotency-end-to-end` | 2 |
| `report-hurts-shop` | Each morning’s 5-minute report slows checkout; both use the one main database | **Run reports on a read copy** / Give the report more memory / Add an index for checkout | `system-design/replication` | 3 |
| `today-is-full` | Four event databases, split by day: today’s takes every write, three idle | **Split by shop id hash instead of by day** / Add a fifth database / Split by hour | `system-design/sharding` | 1 |
| `too-many-lines` | The metrics server runs out of memory after customer id became a label: 200,000 customers | **Drop the label and look customers up in the logs** / Collect less often / Give it more memory | `devops/ops-metrics-alerting` | 1 |
| `slow-total` | “Revenue so far this year” re-adds all earlier days for each day, 365 times | **Use one window query with a running total** / Add an index on the date / Draw fewer days | `backend/sql-window-functions` | 3 |
| `yesterdays-refund` | Refunds never lower the figures: daily totals are written once and refunds arrive days later | **Recalculate the days that a refund touches** / Wait an hour longer before the total / Show totals by hour | `system-design/design-analytics-dashboard` | 2 |

### search-system
| Id | Problem and evidence | Options | Lesson | Pos |
|---|---|---|---|---|
| `slow-suggestions` | Suggestions check 400,000 names at each letter | **Keep the names in a tree by their first letters** / Show fewer suggestions / Sort them by popularity first | `generic-cs/tries` | 3 |
| `other-words` | “keep coffee hot” finds nothing, though thermos pages exist; no word is shared | **Search by meaning, with embeddings** / Allow more typing mistakes / Search the long descriptions too (same words missing) | `ai/vdb-embeddings` | 1 |
| `empty-size` | “Red shoes, size 47” shows 1 result though 60 exist: the top 20 are found first, then filtered | **Filter by size as part of the search** / Show the top 20 without the filter / Sort the results by size | `ai/vdb-metadata-filtering` | 2 |
| `empty-hour` | Every Sunday search is empty for an hour while the index is deleted and rebuilt | **Build the new index beside the old one, then switch** / Rebuild at 4 in the morning / Show a “please wait” page | `system-design/search-indexes` or `ai/vdb-ingestion-updates` (whichever teaches the switch) | 1 |
| `same-hundred` | 100 searches make up 70% of the traffic, and each is worked out again | **Keep the results of popular searches for a minute** / Limit each visitor’s searches / Return fewer fields | `backend/app-caching` | 3 |
| `two-words` | “red mug” compares each of 50,000 red items with each of 40,000 mugs; both id lists are sorted | **Walk through both sorted lists once, side by side** / Compare only the first 1,000 / Compare on four servers | `generic-cs/two-pointers` | 2 |

### chat-app
| Id | Problem and evidence | Options | Lesson | Pos |
|---|---|---|---|---|
| `typing-storm` | “… is typing” is sent and saved for every key: 80% of database writes | **Send it at most every 3 seconds and never save it** / Save it in a smaller table / Add database servers | `system-design/design-chat` (Receipts and presence) | 1 |
| `ghost-online` | People whose phones died stay “online” for hours; a goodbye message never came | **Show online only while regular signs of life arrive** / Ask people to log out / Mark all offline at midnight | `system-design/realtime` | 3 |
| `big-group` | One message to a 20,000-person group keeps the sender waiting 40 s: it is delivered within the request | **Save the message, answer, and let workers deliver it** / Send to people in a random order / Raise the time limit | `system-design/queues` | 1 |
| `open-room` | Anyone who guesses a room number can read it; login is checked, membership is not | **Check membership each time someone joins a room** / Use longer room numbers only / Hide the room from the list | `backend/app-authorization` | 3 |
| `scattered-history` | Opening one chat asks all 8 databases, because messages are split by sender | **Keep all messages of one chat in one database** / Add more databases / Ask the 8 at the same time | `system-design/sharding` | 2 |
| `midnight-buzz` | A busy chat makes a phone buzz 60 times in a minute | **Join messages of one chat into a single notification** / Turn off notifications in busy chats / Send them faster | `system-design/design-notification-system` | 2 |

### big-table
| Id | Problem and evidence | Options | Lesson | Pos |
|---|---|---|---|---|
| `wrong-ticks` | Rows ticked, then sorted: other orders are ticked and cancelled; ticks are kept by row number | **Remember ticks by order id** / Clear the sort before cancelling / Ask “are you sure?” | `frameworks/component-model` | 2 |
| `slow-tick` | Ticking one box renders all 2,000 rows; rows get a new function each time and `memo` is already used | **Keep the function the same with `useCallback`** / Add `memo` to each cell too / Delay the tick | `frameworks/memoization` | 1 |
| `extra-cent` | A total shows 0.30000000000000004 and does not match the invoice | **Add whole cents, and divide only for display** / Round every price first / Hide the last digits | `generic-cs/floating-point` | 3 |
| `nameless-cells` | A screen reader reads “14” with no column name; the table is built from plain boxes | **Use a real table with header cells** / Make the headings bigger / Put a summary above it | `frontend/semantic-html` | 1 |
| `lost-headings` | The sticky heading row scrolls away since a wrapper got hidden overflow | **Remove the overflow from the wrapper** / Raise the heading’s `z-index` / Copy the headings halfway | `frontend/css-positioning` | 3 |
| `false-saved` | An edited price looks saved, but the server refused it; after a reload the old price is back | **Put the old price back and say why it failed** / Send it again and again / Reload the table each minute | `frontend/dp-optimistic-offline` | 2 |

### micro-frontend
| Id | Problem and evidence | Options | Lesson | Pos |
|---|---|---|---|---|
| `four-reacts` | Each of four parts brings its own React: 4 times the download, and the hooks crash where parts nest | **Share one copy between the parts** / Load the parts one after another / Compress the files more | `frontend/dp-micro-frontends` | 3 |
| `four-questions` | Each part asks the server who is logged in, and answers differ while a session ends | **Let the page shell ask once and hand the user down** / Keep each answer for longer / Ask again on every click | `frontend/dp-provider-di` | 1 |
| `shared-drawer` | Search and orders both save under the key `filters`; one breaks the other | **Start each part’s keys with its own name** / Clear the storage on every page / Save the filters more often | `frontend/web-storage` | 2 |
| `renamed-field` | The cart renames a field in its message; the header’s tests use an old sample and stay green | **Test the cart against what the header expects** / Announce changes in the team chat / Add more tests to the header | `testing/contract-testing` | 1 |
| `odd-back-button` | Back changes the address but not what is shown: parts write the address and only read it on load | **Let parts listen for the address changing** / Reload the page on each Back / Hide the browser’s Back | `frontend/url-history` | 3 |
| `slowest-part` | The page arrives after 4 s, since the server waits for the slow tips part; the other parts need 200 ms | **Send the page at once and stream the slow part later** / Load all parts at the same time (already so) / Keep tips lower on the page | `frontend/dp-streaming-islands` | 2 |

### short-link
| Id | Problem and evidence | Options | Lesson | Pos |
|---|---|---|---|---|
| `second-owner` | An expired link’s code is given out again, and printed old links open a stranger’s page | **Keep expired codes and never give them out again** / Wait a month before reuse / Make expired links last longer | `system-design/design-url-shortener` | 1 |
| `made-up-codes` | Bots try millions of codes that do not exist; each one misses Redis and asks Postgres | **Ask a small in-memory filter whether a code can exist** / Keep real links in Redis longer / Add an index (there is one) | `generic-cs/bloom-filters` | 2 |
| `fifth-cache` | Adding a fifth cache server loses 80% of the hits, because the server is chosen by hash modulo count | **Place links and servers on a hash ring** / Add the server at night / Add two servers at once | `system-design/consistent-hashing` | 3 |
| `counter-down` | The one shared counter machine dies: old links work, no new ones can be made for 2 hours | **Keep a standby ready to take over** / Restart it from a nightly backup (would repeat numbers) / Let each server count for itself | `system-design/redundancy` | 1 |
| `same-name` | Two shops ask for the name `summer` in the same second; both checks say free, both are told yes | **Let a unique rule in the database decide** / Check twice before saving / Ask for longer names | `backend/schema-design` | 3 |
| `used-up` | Codes of 4 letters and digits: 62^4 is 14.8 million, 100,000 made a day, so they run out in five months | **Use 7 characters, after working out how many are needed** / Delete unused links each week / Use capital letters too (already counted) | `system-design/napkin-math` | 2 |

### empty-feed
| Id | Problem and evidence | Options | Lesson | Pos |
|---|---|---|---|---|
| `three-hundred-lists` | A page of 20 joins 300 sorted lists of posts and sorts all 60,000 | **Take the newest from the tops of the lists, using a heap** / Sort on a faster machine / Sort each list again first | `generic-cs/priority-queues` | 3 |
| `lost-store` | The only feed store restarts empty; every feed is rebuilt at once and the site is down 50 minutes | **Keep a second copy ready to take over** / Give the store more memory / Rebuild with more workers | `system-design/redundancy` | 1 |
| `old-name` | An author changed their name, old posts still show the old one: it was copied into each post | **Store the author’s id and look the name up** / Run a nightly job that corrects names / Forbid name changes | `backend/schema-design` | 2 |
| `photo-rush` | Opening the feed loads 50 photos though 3 are visible | **Load photos as they come near the screen** / Show a spinner until all are there / Load the last photos first | `frontend/lazy-loading` | 1 |
| `twice-in-feed` | A worker dies after writing half the feeds, its job runs again, and some people see the post twice | **Make adding the same post twice change nothing** / Run each job only once, without retry / Give the worker more time | `system-design/queues` | 3 |
| `slow-suggested` | The “people you may know” service hangs and takes the whole feed with it | **Stop asking it for a while and show the feed without it** / Ask it again three times / Wait longer for it | `system-design/circuit-breaker-in-practice` | 2 |

### lost-upload
| Id | Problem and evidence | Options | Lesson | Pos |
|---|---|---|---|---|
| `same-manual` | 4,000 sellers upload the same 50 MB manual; the shop stores 200 GB | **Name files by a hash of their content and store each once** / Compress each manual / Compare file names | `generic-cs/hash-tables` (or a files lesson that teaches content hashes) | 2 |
| `giant-body` | One request with a huge JSON body fills the API’s memory and it restarts | **Refuse bodies above a set size** / Give the API more memory / Read the body on another server | `frameworks/ex-body-parsing` | 1 |
| `old-photo-stays` | A replaced photo still shows the old one for days; both use one address, cached for a year | **Give each new photo its own address** / Ask people to clear their browser / Upload it twice | `frontend/frontend-builds` or `frameworks/ex-http-caching` (whichever teaches it) | 3 |
| `same-filename` | Two customers send `photo.jpg` and one replaces the other | **Save each file under a new unique id** / Refuse names already taken / Add today’s date to the name | `system-design/unique-ids` | 1 |
| `heavy-thumbnails` | A list of 40 small pictures loads 40 originals of 6 MB each | **Offer several sizes and let the browser pick** / Show the pictures smaller with CSS / Load them all in the background | `frontend/responsive-design` | 3 |
| `deleted-folder` | A clean-up script deleted 30,000 photos; the second live copy deleted them too | **Keep dated copies that nobody can delete** / Keep a third live copy / Ask before the script runs | `devops/ops-backups-dr` | 2 |

### tricky-script
| Id | Problem and evidence | Options | Lesson | Pos |
|---|---|---|---|---|
| `strange-sizes` | `['10', '10', '10'].map(parseInt)` gives 10, NaN, 2 | **Pass a function that hands over only the text** / Remove spaces first / Use `parseFloat`-style rounding afterwards (check: `parseFloat` itself would work, so do not offer it) | `frontend/js-values-types` (or `typescript/typing-functions` if it teaches extra callback arguments) | 2 |
| `one-by-one` | 20 stock checks of 200 ms take 4 s: each `await` in the loop waits for the one before | **Start them all, then wait for all** / Move the loop into its own async function / Take out the word `await` | `frontend/promises-async` | 3 |
| `penny-off` | `0.1 + 0.2 === 0.3` is false, so a fully paid order stays “unpaid” | **Keep amounts in whole cents** / Compare with `==` / Turn both into text first | `generic-cs/floating-point` | 1 |
| `empty-note` | A default in destructuring is ignored and “null” is printed: the server sends `null`, not a missing field | **Use `??` to fill in for `null`** / Give the default twice / Check that the field exists | `frontend/iterables-destructuring` | 1 |
| `card-opens` | Clicking Delete on a card also opens the card: the click travels up | **Stop the click at the button** / Call `preventDefault` / Put Delete’s listener on first | `frontend/events` | 3 |
| `frozen-spinner` | A spinner set just before a 4 s loop never shows: the page cannot draw while the loop runs | **Cut the loop into small pieces with pauses between** / Make the loop an `async` function / Show the spinner twice | `frontend/event-loop` | 2 |

### slow-answer
| Id | Problem and evidence | Options | Lesson | Pos |
|---|---|---|---|---|
| `fewest-stops` | Find the route with the fewest stops; following each road to its end tries millions of routes | **Look at all places one stop away, then two, and so on** / Follow roads in alphabetical order / Stop at the first route found | `generic-cs/bfs` | 1 |
| `build-order` | Packing steps depend on each other; trying every order of 12 steps means 479 million | **Do whatever waits for nothing, then update the rest** / Try orders at random / Sort the steps by how long they take | `generic-cs/topological-sort` | 1 |
| `any-two-dates` | 50,000 questions like “sales from day 40 to 900”, each adding up the days again | **Store running totals and subtract two of them** / Sort the days by sales / Remember each answered question (few repeat) | `generic-cs/prefix-sums` | 3 |
| `gift-card-pair` | Find two of 200,000 sorted prices that add up to a gift card exactly; all pairs are tried | **Move in from both ends of the sorted list** / Try the dearest item with each other one only / Start the pairs from the middle | `generic-cs/two-pointers` | 2 |
| `next-higher-price` | For each of 500,000 days find the next day with a higher price; each day scans ahead, and prices mostly fall | **Keep waiting days on a stack until a higher price comes** / Sort the days by price / Scan backwards instead | `generic-cs/monotonic-stack` | 2 |
| `most-deliveries` | One van, 40 overlapping delivery slots, fit as many as possible; every selection is tried | **Take the slot that ends first, again and again** / Take the shortest first / Take the one that starts first | `generic-cs/interval-scheduling` | 3 |

### tangled-tables
| Id | Problem and evidence | Options | Lesson | Pos |
|---|---|---|---|---|
| `nobody-found` | “Customers who never ordered” with `NOT IN` is suddenly empty after one order was saved without a customer | **Ask with `NOT EXISTS`** / Add `DISTINCT` / Add an index | `backend/sql-basics` or `backend/joins` (whichever is closer; report what goes beyond it) | 3 |
| `missing-customers` | A list of customers with order counts leaves out all who have none | **Use a `LEFT JOIN` and count order ids** / Sort by count, smallest first / Add `HAVING count(*) >= 0` | `backend/joins` | 2 |
| `frozen-by-index` | Adding an index at noon blocks all new orders for 6 minutes | **Build it with `CONCURRENTLY`** / Build it inside a transaction / Give Postgres more memory | `backend/migrations` | 1 |
| `ignored-index` | Login search by `lower(email)` is slow though `email` has an index | **Index `lower(email)` itself** / Rebuild the index / Add a second index on `email` and name | `backend/indexes` | 1 |
| `ninety-columns` | Shoes, mugs and lamps share a table with 90 columns, mostly empty, and a new one each week | **Keep the odd details in one JSON column** / One table with 90 more spare columns / Make every column text | `system-design/sql-nosql` | 3 |
| `half-import` | A price import of 5,000 rows stops at row 3,100; nobody knows which prices are new | **Run the whole import in one transaction** / Start it again from the top (prices are raised by 5%) / Import more slowly | `backend/transactions` or `system-design/db-transactions-in-practice` | 1 |

## Tasks

1. One writer per story (19), about 5 at a time. Each owns `stories/<id>/<new>.ts` and `stories/<id>.ts` only.
2. Coordinator: README counts, `docs/authoring.md` if a rule changed.
3. Review: one independent reviewer per 2-3 stories; writers fix. Then one check for repeats across stories.
4. Verification: the complete list below, run after the last edit.

## Verification (after the last edit, all of it)

`npm test`, `npx tsc -b --noEmit`, `npm run lint`, `npm run check:flows`, `npm run build`; then every new scenario
in the browser: all 342 answers and 114 problem flows at desktop width and at 375/320 px, no console errors, lesson
link present, drawings looked at in both themes.
