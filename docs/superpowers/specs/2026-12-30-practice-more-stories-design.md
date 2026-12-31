# Five more Practice stories: design

Date: 2026-12-30. The user picked all five proposed stories. Builds on `2026-12-30-practice-section-design.md`,
whose rules for scenarios, options, flows and tone all still apply.

## Intent

Practice has one story. Add five so that learners can practise DevOps, Backend, security, Frontend and AI
decisions, in the same shop and the same outage format. 30 new scenarios, 120 flows.

## Approach

More stories as data, each in its own files and backed by lessons that already exist. Rejected: a new exercise type per
topic (much more code, and the user likes the current format), and mixing topics inside one story (harder to
find what you want to practise).

## Shared changes

- `Story.topic: string` ("System Design", "DevOps"…), shown on the story card and above the story title.
- `Scenario.bottleneck: string`: the id of the box that must recover. It exists so the "wrong fix leaves it
  struggling, right fix heals it" check covers every story; the page does not use it.
- With six stories the sidebar would list 36 scenarios. Each story becomes an expandable group, like tracks in
  the course sidebar; the current story is open.
- `stories.test.ts` runs its checks per story file, so one story can be tested while others are being written,
  and fails if a story file is not registered in `stories/index.ts`.
- Order: Sale Day, Release Day, The Order Mix-up, Break-in, The Slow Page, The Helpful Bot.

## Stories

The correct option is in bold. Writers may improve wording, not the point. Vary option order. When a lesson
disagrees with this table, the lesson wins and the writer reports it. When the obvious first move during the
outage differs from the lasting fix, the question must ask for the one the table marks correct.

### Release Day (`release-day`, topic DevOps, color `devops`)

| Id | Problem | Options | Lesson |
|---|---|---|---|
| `bad-deploy` | Checkout errors began minutes after a deploy | **Roll back to the previous version** / find the bug and ship a fix / restart the servers | `devops/ops-rollbacks-migrations` |
| `breaking-migration` | A column rename breaks the old version while both versions run during a rolling deploy | **Add the new column, move code over, drop the old one later** / deploy faster / deploy the code before the migration | `backend/migrations` |
| `leaked-secret` | The payment key was pushed to a public repository | **Issue a new key, deploy it, then revoke the leaked one** / delete it in a new commit / make the repository private | `devops/ops-secrets` |
| `works-on-my-machine` | The build passes on a laptop and crashes in production, where versions differ | **Build once with pinned versions and ship that same artifact** / install the missing version on the server by hand / reinstall dependencies on every server at deploy | `devops/ops-reproducible-builds` |
| `ignored-alerts` | 200 alerts a night, and the real outage was missed | **Alert the phone only on symptoms shoppers feel** / put more people on call / raise every threshold | `devops/ops-metrics-alerting` |
| `failed-restore` | The nightly backup reported success for months but cannot be restored. What stops this next time? | **Restore a backup automatically on a schedule and check it** / back up every hour / add a replica | `devops/ops-backups-dr` |

### The Order Mix-up (`order-mix-up`, topic Backend, color `backend`)

| Id | Problem | Options | Lesson |
|---|---|---|---|
| `double-orders` | A slow reply makes the app resend an order, and two are created | **Idempotency key per order** / disable the button after a click / longer timeout | `backend/idempotency` |
| `last-item-twice` | Two shoppers read "1 left" at the same time and both buy | **Lower the stock in one conditional update** / check the stock again just before saving / hide the item when stock is low | `backend/transactions` |
| `no-connections` | Every request opens its own connection and Postgres refuses more | **One shared, limited pool per server** / raise the connection limit / restart Postgres | `backend/connection-pooling` |
| `query-per-row` | A list of 100 orders runs 101 queries | **Fetch the related rows in one joined query** / add more API servers / a bigger connection pool | `backend/joins` |
| `lost-emails` | A crash after saving the order loses the confirmation email | **Save the email job in the same transaction, a worker sends it** / send the email before saving / retry in memory | `backend/dp-outbox` |
| `frozen-api` | One large report freezes every request on the server | **Move the computation off the event loop** / make the function `async` / give the report a longer timeout | `backend/node-event-loop` |

### Break-in (`break-in`, topic Security, color `testing`)

Defensive throughout: describe an attack only as far as the fix needs, with no working payloads.

| Id | Problem | Options | Lesson |
|---|---|---|---|
| `search-box` | Text typed in the search box changes the SQL that runs | **Parameterised queries** / strip quotes from the input / hide database errors | `backend/web-vulnerabilities` |
| `review-script` | A product review runs code in other shoppers' browsers | **Escape reviews when they are shown** / block the word "script" / limit review length | `frontend/browser-security` |
| `other-orders` | Changing the number in the URL shows someone else's order | **Check on the server that the order belongs to the user** / use long random ids / remove the link from the page | `backend/app-authorization` |
| `leaked-passwords` | The users table leaked and its fast hashes are being cracked. How should passwords be stored? | **A slow, salted password hash** / encrypt them with a key on the server / hash twice with the fast hash | `backend/password-hashing` |
| `stolen-session` | Injected code can read the login token from the page | **Keep the session in an HttpOnly cookie** / move the token to another storage key / make the token longer | `backend/sessions-tokens` |
| `password-guessing` | One source tries thousands of logins a minute across many accounts | **Limit login attempts by source and by account** / lock an account for good after 3 failures / demand longer passwords | `system-design/authentication` |

### The Slow Page (`slow-page`, topic Frontend, color `frontend`)

The boxes are parts of the browser and the network (shopper, main thread, script, network, API).

| Id | Problem | Options | Lesson |
|---|---|---|---|
| `huge-script` | The home page downloads the code of every page first | **Split the code and load each page's part when needed** / add API servers / show a spinner | `frontend/lazy-loading` |
| `jumping-page` | Images push the Buy button away as they arrive | **Reserve each image's space with width and height** / compress the images / load the images later | `frontend/core-web-vitals` |
| `slow-typing` | Filtering re-renders 5,000 rows on every key | **Render only the visible rows** / wait a second after each key / wrap the filter in a promise | `frontend/dp-virtualization` |
| `stale-results` | Results for "sh" arrive after "shoes" and replace them | **Cancel the older request** / wait longer before each search / cache every result | `frontend/fetch-cors` |
| `blocked-api` | The browser refuses the API's answer from another origin | **The API allows the shop's origin** / send the allow header with the request / use `no-cors` mode | `frontend/fetch-cors` |
| `mouse-only-menu` | A menu made of `div`s cannot be used with a keyboard | **Use real buttons and manage focus** / add only an ARIA role / give every item a positive `tabindex` | `frontend/keyboard-focus` |

### The Helpful Bot (`helpful-bot`, topic AI, color `ai`)

The shop's support assistant. Facts come from the linked lessons, not from memory.

| Id | Problem | Options | Lesson |
|---|---|---|---|
| `made-up-policy` | The bot invents a 90-day return policy | **Answer only from retrieved help pages, cite them, and allow "I don't know"** / a larger model / fine-tune it on the help pages | `ai/rag-grounded-answers` |
| `missing-page` | Searching by meaning misses the page with an exact error code | **Combine keyword and vector search** / return more results / a larger embedding model | `ai/rag-hybrid-reranking` |
| `sneaky-review` | Text in a product review tells the bot to act for the attacker | **Treat it as data and limit in code what the bot can do** / tell the bot to ignore such text / filter known phrases | `ai/claude-prompt-injection` |
| `rising-bill` | The same long instructions are paid for in full on every message | **Cache the unchanging start of the prompt** / shorten the answers / send less of the help pages | `ai/claude-prompt-caching` |
| `surprise-refund` | The bot issued a large refund nobody approved | **Require a person's approval in code before the refund runs** / ask for care in the instructions / take all tools away | `ai/claude-tool-runner-approval` |
| `quiet-drop` | A small prompt edit made answers worse and nobody noticed for a week. What stops this next time? | **Run a fixed set of test questions before each release** / read a few chats by hand / never change the prompt | `ai/claude-evals` |

## Work

1. **Shared changes** (implementer), then a review.
2. **Five stories** (one lesson-writer each, in parallel), each touching only `stories/<id>.ts` and
   `stories/<id>/`. Register all five in `index.ts` afterwards.
3. **Accuracy review** of every story (opus), then fixes and a scoped re-review.
4. **Whole check**: tests, types, lint, build; every option played in the browser in both themes; docs updated.

Nothing is committed until the user asks.
