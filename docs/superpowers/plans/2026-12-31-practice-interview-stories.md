# Practice: six interview-topic stories

Date: 2026-12-31. Branch: `feat/practice-interview-stories`. Pattern: `2026-12-31-practice-app-stories.md`.

## Goal

Add six Practice stories on topics interviewers often ask about: a URL shortener, a news feed, file uploads,
JavaScript traps, algorithms, and SQL with data modelling. Each has 6 scenarios with 4 flows, so 36 scenarios and
144 flows. Practice then has 20 stories and 126 scenarios.

## Out of scope

- New lessons or lesson edits, changes to the player, the types, the progress store or the tests.
- An "interview" label, filter or mode. The stories stay outages and bugs in the shop, not quizzes.

## Decisions

- **All six stories and all 36 topics stay.** Every fix has a lesson that teaches it, so nothing was replaced.
- **No lesson is linked more than twice in a story.** This moves some links away from the obvious design lesson: the
  permanent redirect goes to `methods-status-codes`, the viral link to `cdn`, the slow feed to `dp-cqrs`, the
  disguised file to `ex-uploads-streaming`.
- **Six angles changed to avoid repeats.** Viral link: the servers are full, not the store. Own post: the entry does
  not exist yet, so a fresh read does not help. Repeating posts: wrong results, not speed. Thumbnails: workers
  already exist, the request still waits for them. Lost update: minutes between read and save. Equality: a zero
  taken for "empty", not joined text.
- **Partial fixes are not offered as wrong options.** Those a learner may think of go in `costs` or the writer notes.
- **Colours are second uses.** No colour passes the limit of two and no neighbours match, so no test changes.

## Stories, order and colours

Appended after `micro-frontend` (`rust`).

| # | Id | Title | Topic | Colour | Also used by | Setting |
|---|---|---|---|---|---|---|
| 15 | `short-link` | The Short Link | URL shortener | `system-design` | `sale-day` | The shop makes its own short links for adverts and gift lists. |
| 16 | `empty-feed` | The Empty Feed | News feed | `go` | `search-system` | The shop's community page shows posts from people you follow. |
| 17 | `lost-upload` | The Lost Upload | File uploads | `devops` | `release-day` | Customers and sellers send photos, videos and documents. |
| 18 | `tricky-script` | The Tricky Script | JavaScript traps | `typescript` | `type-that-lied` | Small scripts on the shop's pages do surprising things. |
| 19 | `slow-answer` | The Slow Answer | Algorithms | `generic-cs` | `chat-app` | Shop code gives right answers, far too slowly. |
| 20 | `tangled-tables` | The Tangled Tables | SQL & data modelling | `backend` | `order-mix-up` | The shop's tables grew quickly and now hurt. |

Target positions of the correct option, scenarios 1 to 6:

| Story | Positions |
|---|---|
| `short-link` | 3, 1, 1, 2, 3, 1 |
| `empty-feed` | 1, 3, 2, 2, 1, 2 |
| `lost-upload` | 3, 2, 3, 1, 3, 2 |
| `tricky-script` | 1, 1, 3, 2, 3, 3 |
| `slow-answer` | 1, 3, 3, 2, 1, 3 |
| `tangled-tables` | 3, 2, 1, 1, 3, 1 |

## Scenarios

The correct option is **bold** and the options are listed in their target order. They are ideas, not final wording.
If a table and its lesson disagree, the lesson wins and the writer reports it. "Must state" facts appear in the
situation or the problem flow, because they are what rules out the wrong options. Figures are suggestions, but the
sums must hold. "Closest" names the existing scenario the new one must not feel like.

### 1. `short-link`

Boxes: visitor, API servers, Redis, Postgres; plus counter, queue and worker, or CDN where the fix needs them.

| Id | Problem | Options | Lesson (step) |
|---|---|---|---|
| `same-code` | Two new links get the same code, and the first link now opens the second page | Longer codes / Start each server's count from the number of stored links / **Hand each server its own block of numbers from one shared counter** | `system-design/unique-ids` (Ticket server) |
| `guessed-codes` | Strangers open private gift lists by trying the next code | **A long random code for each list** / Start the numbers at a high value / Write the number with letters and digits | `system-design/unique-ids` (Public IDs) |
| `slow-clicks` | Counting clicks makes every redirect slow | **Put each click on a queue; a worker writes one total per link each minute** / Answer first, then write each click to the table / Add an index to the clicks table | `system-design/design-url-shortener` (Analytics) |
| `stuck-redirect` | A link was corrected, yet earlier visitors still land on the old page | Clear the link from Redis / **Answer with a temporary redirect** / Answer with 308, the newer permanent redirect | `backend/methods-status-codes` (3xx redirect) |
| `scam-links` | Scammers hide fake bank pages behind the shop's links | Allow each account ten new links a minute / Ask for a confirmed email address first / **Check each target when it is made and again later, and switch off bad links** | `system-design/design-url-shortener` (Abuse) |
| `viral-link` | One famous link slows down all the others | **Let the CDN keep this redirect for one minute** / Keep the link in Redis for longer / Add a read copy of Postgres | `system-design/cdn` (Hit or miss, Origin offload) |

| Id | Why the wrong options fail | Must state | Closest |
|---|---|---|---|
| `same-code` | A longer form of the same number is still the same; both servers find the same total | Each server counts in its own memory; both started from 5,000,000 stored links and both made number 5,000,001; saving an existing code replaces it | `order-mix-up/last-item-twice` |
| `guessed-codes` | The next number is still the next code, wherever counting starts and however it is written | Codes are made from 1, 2, 3 and so on; lists must open without login for anyone who was sent the link | `break-in/other-orders` |
| `slow-clicks` | The table still gets 3,000 rows a second; an index adds work to each write | Finding the target in Redis takes 2 ms, saving the click 60 ms; 3,000 clicks/s arrive, the table takes 2,000 rows/s | `analytics-dashboard/raw-count` |
| `stuck-redirect` | Redis already has the new target; 308 is remembered just like 301 | The shop answers 301; new visitors land correctly; no second request from earlier visitors reaches the servers | `micro-frontend/old-entry` |
| `scam-links` | 5 links per account stays far below the limit; the accounts already confirmed an address | 80 accounts with confirmed addresses made 5 links each, 400 in total; many targets are on a public list of scam sites | `sale-day/noisy-client` |
| `viral-link` | Redis already answers every lookup; Postgres is hardly asked | 40,000 opens/s; 8 servers at 4,000 each manage 32,000; their CPU is full, Redis is at 40%, Postgres is quiet | `sale-day/hot-product` |

Writer notes:
- `same-code`: a unique rule plus a retry also works. Do not offer it; name the unique rule in `costs` as a backstop.
  Unused numbers in a block leave harmless gaps.
- `guessed-codes`: the opposite of `break-in/other-orders`, where a login existed and an ownership check was right.
  Here nobody logs in. Say in `costs` that anyone who receives the link can still open it.
- `slow-clicks`: totals lag by about a minute. The batching matters as much as the queue; say so in the `why`.
- `stuck-redirect`: ask how to answer so that the **next** correction reaches everyone. Browsers that already hold
  the 301 may keep it; `costs` must say so. It also means more requests to the shop.
- `scam-links`: a list misses brand-new scam pages, hence the second check. Limits and confirmed addresses still help.
- `viral-link`: this is a copy the shop controls for one minute, not a permanent one in browsers, and the text must
  not contradict `stuck-redirect`. In `costs`: clicks answered by the CDN must be counted from its logs, and a
  switched-off link can live up to a minute. A CDN keeps a temporary redirect only if the answer says so
  (`Cache-Control`), so mention that. "More servers" also helps; do not offer it.

### 2. `empty-feed`

Boxes: reader or author, feed API, posts table, feed store; plus queue and workers where posts are delivered.

| Id | Problem | Options | Lesson (step) |
|---|---|---|---|
| `slow-feed` | Opening the feed takes seconds | **Add each new post to its followers' ready-made feeds** / Rebuild the index on the author / Keep each built feed for one minute | `backend/dp-cqrs` (Read model, Projections) |
| `famous-author` | One famous author posts and everyone's new posts arrive late | Add more delivery workers / Give the queue more room / **Keep famous authors' posts once and add them when a feed is read** | `system-design/design-news-feed` (Hybrid) |
| `repeated-posts` | Scrolling down shows the same posts again | Load 50 posts per page / **Ask for posts older than the last one shown** / Hide repeated posts in the browser | `backend/pagination` (Drift, Cursor) |
| `deleted-post` | A deleted post still shows in many feeds | Run a job that removes it from every feed / **Check for deleted posts each time a feed is read** / Rebuild every feed once an hour | `system-design/design-news-feed` (Recap) |
| `missing-own-post` | You post, the feed opens, and your post is not there | **Add the reader's own recent posts from the posts table** / Read the feed from the main database, not its copy / Reload the feed every five seconds | `backend/dp-cqrs` (Consistency) |
| `stuck-likes` | Likes on one popular post time out | Add an index on the post id / **Spread the count over 20 rows and add them up** / Allow more database connections | `system-design/db-transactions-in-practice` (Bucket rows) |

| Id | Why the wrong options fail | Must state | Closest |
|---|---|---|---|
| `slow-feed` | The index exists; a copy has expired before the reader returns | 500 opens/s × 200 followed authors = 100,000 lookups/s; 25 posts/s × 200 followers = 5,000 feed entries/s; the author index exists; readers return about every 20 minutes | `analytics-dashboard/raw-count` |
| `famous-author` | The feed store, not the workers, is the limit; more room only holds a longer line | 2,000,000 followers; the feed store takes 20,000 entries/s and is full, so one post takes 100 s and all later posts wait | `chat-app/two-servers` |
| `repeated-posts` | 20 new posts still push every page down; hiding all 20 repeats leaves an empty page | Pages are "skip 20, take 20"; 20 new posts arrive while page one is read, so page two is page one again | `big-table/slow-deep-pages` |
| `deleted-post` | The clean-up takes 5 minutes; an hourly rebuild is later still | The post is in 90,000 feeds; removing 300 a second takes 300 s; it must vanish at the next feed load | `search-system/old-price-returns` |
| `missing-own-post` | The main database has no such feed entry yet either; reloading shows nothing for 40 s | The post is in the posts table at once; its feed entries are made by workers that are 40 s behind this evening; feeds are read from a copy of the database that is less than 1 s behind | `sale-day/vanishing-order` |
| `stuck-likes` | The row is found instantly; more connections only wait for the same row | 1,500 likes/s on one post; each holds the row for 2 ms, so 500/s at most; the change is already one short `UPDATE` by primary key | `order-mix-up/last-item-twice` |

Writer notes:
- `slow-feed` comes first and must not mention famous authors; `famous-author` is the exception to it.
- `famous-author`: a separate queue would protect other authors. Do not offer it.
- `repeated-posts`: ask about correct pages, not speed. Order by id, or by time plus id, so ties are safe.
- `deleted-post`: the clean-up job is still useful afterwards; say so in `costs`. The reading check costs one batch
  lookup per page.
- `missing-own-post`: "main database" is the trap for learners who did `vanishing-order`. Both delays, 40 s and
  under 1 s, must be visible. Read the own posts from the main posts table, and remove the double when the delivered
  entry arrives.
- `stuck-likes`: 1,500 ÷ 20 = 75 a second per row. Reading the count adds 20 rows. One person's double like is a
  different problem; do not raise it.

### 3. `lost-upload`

Boxes: phone or browser, API, file store, database; plus workers where they matter.

| Id | Problem | Options | Lesson (step) |
|---|---|---|---|
| `choked-api` | While sellers send videos, the whole shop crawls | Give the API servers more memory / Allow uploads to take longer / **Let the browser send the file straight to the file store** | `system-design/files` (Pre-signed URL) |
| `restart-from-zero` | An upload breaks part-way and starts from zero | Start the upload again automatically / **Send the file in parts and resend only the missing ones** / Raise the store's time limit | `system-design/design-file-upload` (Chunks, resume) |
| `open-invoices` | An invoice opens for someone who is not logged in | Show the link only to its owner / Give each file a long random name / **Close the store; check the owner, then give a link for five minutes** | `system-design/design-file-upload` (Serving safely) |
| `fake-photo` | A "photo" on the shop's address is really a harmful program | **Open each file as an image and save a fresh copy** / Accept only names ending in .jpg or .png / Accept only files the browser calls an image | `frameworks/ex-uploads-streaming` (Limits) |
| `waiting-photo` | After sending a photo, the page hangs and then fails | Add more workers / Raise the gateway's limit to 60 seconds / **Answer once the photo is saved; let the page ask when the sizes are ready** | `backend/background-jobs` (202 Accepted) |
| `forgotten-parts` | The storage bill grows although the file list does not | Clean up when the page is closed / **Have the store remove unfinished uploads after seven days** / Delete the oldest files at a size limit | `system-design/files` (Multipart) |

| Id | Why the wrong options fail | Must state | Closest |
|---|---|---|---|
| `choked-api` | Memory is mostly free; a longer limit keeps the line full for longer | The API only passes files on to the store; 50 uploads × 20 Mbit/s fill the 1 Gbit/s network line; memory is at 30%, CPU is low | `big-table/export-crash` |
| `restart-from-zero` | 25 minutes never fit between two drops; nothing timed out | 2 GB in one request takes about 25 minutes; the phone loses its network about every 10 minutes; the store reports a lost connection, not a time limit | `chat-app/gap-after-wifi` |
| `open-invoices` | A known address keeps working for anyone; so does a random one once it is forwarded | The invoice page already checks the owner; the file's address opens for everybody, forever; the stranger used a forwarded address | `break-in/other-orders` |
| `fake-photo` | The name and the type both come from the sender, and both look right | The file is `cat.jpg`, sent as `image/jpeg`, and its contents are a program; a virus on other computers downloads it from the shop's address | `break-in/review-script` |
| `waiting-photo` | More workers do not shorten one photo's work; a longer limit still means a wait of about 19 s | The photo is saved after 1 s; most workers are idle; one worker makes six sizes, each from the one before, 3 s each, 18 s; the API waits for it; the gateway stops at 15 s | `sale-day/email-backlog` |
| `forgotten-parts` | A phone that loses power sends no message; the oldest files are customers' finished ones | 300 abandoned uploads a day × 400 MB = 120 GB a day, 3.6 TB in 30 days; the parts are not in the normal file list; most stop because the phone went away | none is close |

Writer notes:
- `choked-api`: more servers would help for a while; do not offer them. The API still decides who may upload and
  gives a short-lived link. `restart-from-zero` already uses the direct upload, so it gives nothing away.
- `open-invoices`: the opposite of `short-link/guessed-codes`. There the link is the key by design; here an owner
  exists. In `costs`: a link can still be forwarded during its five minutes.
- `fake-photo`: only decoding and saving anew is the full fix; reading the first bytes alone can be fooled. Decode
  with limits on size and time, in a worker. A virus scan is a good extra, not an option. Do not use an HTML page as
  the harmful file: checking the declared type could then really help.
- `waiting-photo`: the workers exist, so this is neither "add a queue" nor "add senders", which was right in
  `email-backlog` and is wrong here. The page shows the original meanwhile.
- `forgotten-parts`: with seven days, about 7 × 120 = 840 GB remains. An upload paused for over a week restarts.

### 4. `tricky-script`

Boxes: the script, the variable or object, the timer or promise line, the page. Tags show values as they change.
Short code goes in labels and hop notes only where it fits.

| Id | Problem | Options | Lesson (step) |
|---|---|---|---|
| `same-reminder` | Three product reminders all come up without a product | **Declare the loop counter with `let`** / Copy the product into a `var` inside the loop / Leave ten seconds between the timers | `frontend/closures-scope` (Loop bug) |
| `lost-cart` | Saving works from the button but fails from the timer | **Pass `() => cart.save()` to the timer** / Pass `cart.save()` to the timer / Write `save` as an arrow function in the object | `frontend/this-prototypes` (Lost this, Pinning) |
| `late-discount` | The page shows the total without the discount | Move the timer line above the promise / Set the timer's delay to zero / **Show the total in the step after the discount** | `frontend/event-loop` (C before B) |
| `changed-original` | Editing a copied order also changes the original | Copy with `Object.assign({}, order)` / **Copy with `structuredClone(order)`** / Freeze the copy with `Object.freeze` | `frontend/js-values-types` (Copying) |
| `zero-is-empty` | A product with stock 0 is refused as "not filled in" | Test with `!stock` / Test with `Number(stock) == ''` / **Test with `stock === ''`** | `frontend/js-values-types` (Equality) |
| `all-or-nothing` | One broken panel leaves the whole dashboard empty | Try all three again, up to three times / Load them one after another in one `try` / **Use `Promise.allSettled` and show what arrived** | `frontend/promises-async` (Combinators) |

| Id | Why the wrong options fail | Must state | Closest |
|---|---|---|---|
| `same-reminder` | One `var` is shared by all passes, so all show the last product; timers run after the loop however far apart they are | The loop uses `var i`; the three timers run after the loop, when `i` is 3; the list has places 0, 1 and 2 | `haunted-component/old-timer` |
| `lost-cart` | `cart.save()` runs now and hands the timer its result; an arrow in the object does not get the cart as `this` | The code is `setTimeout(cart.save, 2000)`; `save` reads `this.items.length`; `cart.save()` works from the button; the save must happen after 2 s | `haunted-component/old-timer` |
| `late-discount` | A ready promise's step runs before any timer, wherever the lines stand | The discount runs in a 10 ms timer; the total is shown in the `then` of a promise that is already done | `type-that-lied/forgotten-await` |
| `changed-original` | Both copy or freeze only the outer level; the address inside stays shared | The copy is `{ ...order }`; the changed value is `order.address.city`; an order is plain data | `haunted-component/unchanged-cart` |
| `zero-is-empty` | `!0` is true; `0 == ''` is true | `stock` is the number 0 or an empty text; the code tests `stock == ''` | `type-that-lied/string-price` |
| `all-or-nothing` | The broken service stays down for an hour; the first error leaves the `try` before the rest | Sales and stock answer in 200 ms, reviews is down for an hour; the code uses `Promise.all`; panels are independent; reviews is loaded first | `micro-frontend/blank-page` |

Writer notes:
- `same-reminder`: a `const` copy inside the loop also works. Do not offer it; mention it in `costs`.
- `lost-cart`: `bind` works too; mention it, do not offer it. In a browser the timer calls `save` with `this` set to
  the window, so `this.items` is undefined and reading `length` fails. Do not write that `this` is undefined there.
  If the lesson describes a different caller, follow the exact code shown in the scenario and report it.
- `late-discount`: with the delay already small, "zero" is a real temptation. Zero still means a later turn.
- `changed-original`: `structuredClone` refuses functions and drops class behaviour; say so in `costs`.
- `zero-is-empty`: text made only of spaces needs its own check; mention it in `costs`.
- `all-or-nothing`: a `catch` on each promise also works. Do not offer it. Each panel must show its own error.

### 5. `slow-answer`

Boxes: the shop job, the list or file, the helper structure (map, heap, cache, window), the result.

| Id | Problem | Options | Lesson (step) |
|---|---|---|---|
| `price-match` | Matching a supplier's price list takes 17 minutes, and the night job has 5 | **Put the products in a map by code first** / Stop searching at the first match / Move the matching to a worker thread | `generic-cs/hash-tables` (Get, delete) |
| `log-search` | A report looks up 20,000 times in a sorted log and takes minutes | Keep the log in a map by exact time / Search from the end / **Look in the middle and drop half each time** | `generic-cs/binary-search` (First match) |
| `top-ten` | Finding the ten largest orders runs out of memory | Use a faster sorting method / Sort two halves at the same time / **Keep only the ten largest seen so far** | `generic-cs/top-k` (Min-heap of K) |
| `full-memory` | The product cache grows until the server stops | Empty the cache whenever it is full / **Drop the product nobody has used for longest** / Drop the product that was added first | `generic-cs/lru-cache` (Both together, put: evict) |
| `best-day` | Finding each product's busiest 24 hours of the year takes 25 minutes | **Slide the window: add the new minute, subtract the old one** / Compare whole calendar days / Try only every 60th start | `generic-cs/sliding-window` (Slide) |
| `packing-ways` | Counting ways to pack 40 mugs is painfully slow | Use a stack of our own instead of recursion / Save the final answer for each order size / **Save the answer for every smaller number of mugs** | `generic-cs/memoization-tabulation` (Add a cache) |

| Id | Why the wrong options fail | Must state | Closest |
|---|---|---|---|
| `price-match` | Stopping early saves about half at best; another thread does the same 100 billion steps | 200,000 prices × 500,000 products = 100 billion comparisons; at 100 million a second that is about 17 minutes; the job may take 5; it runs at night in its own process, so no page waits for it | `order-mix-up/frozen-api` |
| `log-search` | No entry may exist at exactly that time; from the end is as slow for early hours | 1,000,000 entries in memory, sorted by time; the first entry at or after 14:00:00 is wanted, and none may have that exact time; the report looks up 20,000 different times spread over the whole log, about 500,000 steps each = 10 billion steps, 100 s at 100 million a second | none is close |
| `top-ten` | Any sort of the whole list, in one piece or two, first holds all of it | 30,000,000 orders in an export file, 80 bytes each = 2.4 GB; the job loads them all and may use 1 GB; only ten are needed | `big-table/export-crash` |
| `full-memory` | Emptying makes every product slow at once; the first added is the shop's bestseller | Each entry is 50 KB; room for 4,000 is 200 MB; the bestseller was added first and is read every second; entries never leave today | `sale-day/cache-stampede` |
| `best-day` | The busiest 24 hours may run from noon to noon or start at any minute | 525,600 minutes; 524,161 windows × 1,440 ≈ 755,000,000 additions for one product; × 200 products ≈ 151 billion, about 25 minutes at 100 million a second; the exact starting minute is needed | `analytics-dashboard/raw-count` |
| `packing-ways` | The same smaller questions are still asked again; the first order of 40 is still slow | Boxes hold one or two mugs, order matters; 331,160,281 calls for 40 mugs; no stack error; most order sizes are new | `sale-day/cache-stampede` |

Writer notes:
- `price-match`: about 200,000 + 500,000 = 700,000 steps with the map. The map needs memory; say so in `costs`.
- `log-search`: at most 20 looks for a million entries, so 20,000 × 20 = 400,000 in all. It needs sorted data.
- `top-ten`: read the file line by line and compare each order with the smallest of the ten. Reading the file ten
  times would also work; do not offer it. A database could sort for us, so keep the source a file.
- `full-memory`: a crawler that reads every product once can still push out good entries. A time limit is separate.
- `best-day`: 1,440 + 2 × 524,160 = 1,049,760 additions and subtractions for one product, about 210 million for 200.
- `packing-ways`: with saved answers 2 × 40 − 1 = 79 calls. The slow count takes a few seconds, not hours: the
  page that suggests boxes freezes for about 3 seconds. Say it in those terms.
- All speeds assume about 100 million simple steps a second; say so once, in the intro or the first scenario.

### 6. `tangled-tables`

Boxes: the page or person, API, Postgres; tables or rows get their own box where the rows matter.

| Id | Problem | Options | Lesson (step) |
|---|---|---|---|
| `index-order` | "My orders" is slow although an index covers both columns | Add an index on the date alone / Rebuild the index / **Put the customer first in the index, then the date** | `backend/indexes` (Composite) |
| `crossed-locks` | Two checkouts wait for each other until one fails | Let the database wait longer before it steps in / **Always change the products in id order** / Allow more database connections | `backend/transactions` (Retry, deadlock) |
| `overwritten-edit` | One colleague's change silently removes another's | **Save only if the row still has the version we opened** / Put the save in a transaction / Lock the row while the form is open | `system-design/transactions` (Fix lost update) |
| `latest-order` | The "last order" list mixes figures from different orders | **Number each customer's orders by date and keep number one** / Group by customer and total / Sort by date and take one row | `backend/sql-window-functions` (Top per group) |
| `comma-list` | The page for category 7 also shows category 17 | Add three category columns / Add an index on the text column / **Give each product and category pair its own row** | `backend/schema-design` (Many to many) |
| `rewritten-orders` | A price change also changes last year's orders | **Save the price paid on each order line** / Save only the total on the order / Keep a finished copy of each invoice | `backend/schema-design` (Copying) |

| Id | Why the wrong options fail | Must state | Closest |
|---|---|---|---|
| `index-order` | A date index has the same walk past everyone's orders; the index is healthy | The index is `(created_at, user_id)`; the page asks for one customer's newest 20; this customer last ordered eight months ago, and 4,000,000 newer orders come first; the index was rebuilt last night | `sale-day/slow-orders` |
| `crossed-locks` | A longer wait ends the same way; more connections do not free either row | One basket is mug then pen, the other pen then mug; each has changed its first product and waits for the other's; the database stops one after 1 s | `order-mix-up/last-item-twice` |
| `overwritten-edit` | Each save is already one complete statement; a forgotten form would block sales of that product | Ben opens the form at 10:00 and Ana at 10:01; Ana saves a new price; at 10:05 Ben saves a new text together with the old price; forms stay open for up to 30 minutes; sales change the same row | `order-mix-up/last-item-twice` |
| `latest-order` | Grouping by both gives Mia one row for each different total; one row covers only one customer | Mia ordered for 90 in May and for 20 in June; the list shows June and 90; every customer must appear once | `order-mix-up/query-per-row` |
| `comma-list` | Some products have nine categories; an index does not change what matches | The column holds text such as `3,17`; the page searches for text containing `7`; some products are in nine categories | `search-system/word-in-the-middle` |
| `rewritten-orders` | A total does not show what one returned mug cost; other pages still work it out from today's price | An order of 3 mugs at 8.00 was 24.00; the mug now costs 10.00 and the page says 30.00; order page, returns and reports all use the product's price | `type-that-lied/string-price` |

Writer notes:
- `index-order`: same columns, different order; that is what separates it from the missing index in `slow-orders`.
  Build the new index without blocking writes, then drop the old one. Do not claim Postgres can never use a second
  column; a skip scan in version 18 helps only when the first column has few different values.
- `crossed-locks`: trying the failed transaction again is a good safety net. Do not offer it; name it in `costs`.
- `overwritten-edit`: the version goes up with form saves only, or every sale would refuse the form. The second
  person gets a message and must look again. Unlike `last-item-twice`, minutes pass between reading and saving.
- `latest-order`: the query today groups by customer and takes `max()` of the date and of the total, so the two
  highest values can come from different orders. Say that in the problem flow. Add the id to the sort so that two
  orders at the same time have a clear winner.
- `comma-list`: searching for `,7,` with commas around the text, or an array column, would work. Do not offer either.
- `rewritten-orders`: a price history also works; do not offer it. Existing lines must be filled once, and old prices
  that were never recorded cannot be recovered. This copy is a fact about the past, not a duplicate to avoid.

## Tasks

Nobody commits. Reports go to `.superpowers/sdd/2026-12-31-practice-interview-stories/<story-id>-report.md`.

**Task 1. README text.** Executor: `implementer` (or the coordinator, it is a small edit). Independent. File:
`README.md`, the Practice paragraph near the top: "Fourteen" becomes "Twenty", and the six titles with their topics
follow *One Page, Four Teams*. No other document counts stories. Proof: a search for "Fourteen stories" finds nothing.

**Tasks 2-7. One story each.** Executor: `implementer`. Independent of each other and of Task 1; at most five at once.

| Task | Story | File to export from | Export |
|---|---|---|---|
| 2 | `short-link` | `src/practice/stories/short-link.ts` | `shortLink` |
| 3 | `empty-feed` | `src/practice/stories/empty-feed.ts` | `emptyFeed` |
| 4 | `lost-upload` | `src/practice/stories/lost-upload.ts` | `lostUpload` |
| 5 | `tricky-script` | `src/practice/stories/tricky-script.ts` | `trickyScript` |
| 6 | `slow-answer` | `src/practice/stories/slow-answer.ts` | `slowAnswer` |
| 7 | `tangled-tables` | `src/practice/stories/tangled-tables.ts` | `tangledTables` |

Each writer reads the writer brief, the Decisions, the note above the tables, its own section and every linked
lesson. It writes six files in `src/practice/stories/<story-id>/`, then the story file last. It does not touch
`index.ts`. Proof: `npx vitest run src/practice/stories -t "<story-id>"`, `npx tsc -b --noEmit` and
`npx eslint src/practice/stories/<story-id>*`. The test "registers every story file" fails until Task 8; that is
expected.

**Task 8. Registration.** Executor: coordinator. Depends on 2-7. File: `src/practice/stories/index.ts`: import the
six and append `shortLink, emptyFeed, lostUpload, trickyScript, slowAnswer, tangledTables` after `microFrontend`.
Proof: `npx vitest run src/practice`.

**Task 9. Review, one `reviewer` per story.** Depends on 8. Independent, read-only, following `review-brief.md`.

**Task 10. Fixes.** Executor: the story's writer. Depends on that story's review; independent between stories. Proof:
`npx vitest run src/practice/stories -t "<story-id>"`. Critical and Important issues get a second look.

**Task 11. Full check and final review.** Depends on 10. `tester` runs the commands below; the coordinator does the
browser check; one `reviewer` reads across all six stories for repeats, contradictions and answer patterns.

## Verification

```bash
npm test
npx tsc -b --noEmit
npm run lint
npm run check:flows
npm run build      # coordinator only, with no other agent running
```

In the browser at `/practice`:
- 20 cards, the six new ones last and in order, no two neighbours with the same colour.
- One full scenario per new story: problem flow, a wrong option, the right one, and the lesson link.
- `tricky-script` labels with code stay inside their boxes. Check light and dark themes and phone width.
- Progress saved before the change is still there.

## Risks

- **Overlap with older stories.** `viral-link`, `missing-own-post` and `waiting-photo` differ from Sale Day only
  through their facts. If a "Must state" fact is lost, the scenario becomes a repeat or a wrong option starts to work.
- **Two stories give opposite answers on random addresses.** `short-link/guessed-codes` and `lost-upload/open-invoices`
  are both right; each must say whether an owner exists.
- **Exact JavaScript claims.** `this` in a timer, promise order and `==` results must match the code shown. Run each
  snippet in Node where possible, and remember that a timer's `this` differs between Node and a browser.
- **Absolute claims.** Watch "never", "always" and "everyone", above all in `stuck-redirect` (old 301s stay),
  `scam-links` (lists miss new pages) and `fake-photo` (no check is complete).
- **Guessable answers.** Many correct options here describe two actions. Shorten them, or lengthen the wrong ones,
  to stay within the brief's length limits.

## Open questions

None.
