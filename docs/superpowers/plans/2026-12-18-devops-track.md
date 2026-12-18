# DevOps Track Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an eleventh track, **DevOps** (`content/devops/`, `order: 11`, after Testing), that teaches DevOps
fundamentals end to end and tool-agnostically: culture and DORA metrics, Linux and the shell for operators,
networking for operators, Git workflows, versions and artifacts, CI, continuous delivery and release strategies,
configuration and secrets, cloud building blocks, virtualisation and container concepts, infrastructure as code,
observability, SLOs, incidents, backups and DevSecOps. It has 5 modules and 40 lessons rising from beginner to
advanced (11 beginner, 19 intermediate, 10 advanced = 25%). The running example is the **Express + `pg` shop API**
that the Backend track designs and the Frameworks Express module builds: DevOps versions, builds, tests, ships,
configures, runs and observes it. The track is wired like Go (`5bb70b8` and the Go commits): a colour, an icon, a
`<Flow>` on every step and code highlighting for the new config languages. Tool modules (Docker, Kubernetes,
Terraform, ...) are appended later as separate modules without renaming anything here.

**Out of scope:** a Docker, Kubernetes, Terraform or cloud-provider module (container and IaC *concepts* only; see
"Future modules"). Re-teaching what Backend, System Design, Frameworks and Testing already own (HTTPS basics, load
balancing algorithms, the overview of CI/CD and release strategies, RED/USE and percentiles, availability arithmetic,
envelope encryption, graceful shutdown and probes in Express, test sharding): DevOps lessons link those and teach the
operator's side. No changes to `Flow`, the reader, the content index or components beyond the wiring in Task 1. No
demos. No prices, benchmark numbers, market-share claims or claims about a vendor's current product line; no claim
whose truth depends on a release after 2025 (see the facts sheet). No change to any other track's colour or order.

**Tech stack:** MDX lessons with one `<Flow>` per step (`src/diagram/flow/Flow.tsx`), `_track.yaml` with module
`groups`, `src/content-index/lesson-limits.ts`, design tokens, `lucide-react` icons, Shiki via `src/mdx/rehype-code.ts`.

## Open questions (for the user)

Each has a default the plan uses if unanswered.

1. **Position.** Default: `order: 11`, last, after Testing (no other track moves). Alternative: right after System
   Design (`order: 5`), which shifts TypeScript, Python, Rust, Go, Frameworks and Testing by one.
2. **Colour.** Default: crimson, light `--track-devops: #c43c4a` / `--track-text-devops: #a32f3c`, dark both
   `#f08a92` (hue about 354°; 24° from Rust orange, 22° from Testing pink; hand-checked contrast on `--card`: light
   about 6.1:1, dark about 6.5:1). Alternative: a steel slate (`#4f6475` / `#e0e6ec`-ish, low saturation, clearly apart
   by saturation rather than hue). Every other free hue is within 20° of an existing track.
3. **Size.** Default: 40 lessons (5 × 8). A leaner 30-lesson version would drop the `ops-ci-security`,
   `ops-immutable-infra`, `ops-container-internals`, `ops-config-environments`, `ops-tracing`, `ops-commits-releases`,
   `ops-shell-scripting`, `ops-shared-responsibility`, `ops-canary` (folded into `ops-rolling-blue-green`) and
   `ops-dora-metrics` (folded into `ops-what-is-devops`) lessons.
4. **Running example.** Default: yes, the shop API (Express + `pg`, the Frameworks build). Alternative: a neutral
   example per lesson, as Python/Rust/Go do. The shop ties the course together; its cost is that a reader who skipped
   the Express module meets file names (`server.ts`, `/readyz`) they have not seen, so each lesson links where they
   come from.
5. **CLAUDE.md:** may Task 1 update it (line 4 "Eleven tracks (…, Testing, DevOps)"; the Flow-on-every-step rule adds
   DevOps; the running-examples sentence adds "DevOps ships, runs and observes the shop API")? Default: skip the
   `CLAUDE.md` edit and report it, as the Go plan did.

## Decisions

- **Track id `devops`; slug prefix `ops-`; fundamentals modules `ops-foundations`, `ops-build-ci`, `ops-delivery`,
  `ops-infrastructure`, `ops-operations`.** The prefix keeps slugs globally unique and greppable (as `go-`, `rs-`),
  and keeps the short tool prefixes free for later modules.
- **Future tool modules use the bare tool name as module id (`docker`, `kubernetes`, `terraform`) and their own
  slug prefix (`docker-`, `k8s-`, `tf-`), appended after `ops-operations` in `_track.yaml`.** This mirrors Frameworks
  (`react`, `express` with `ex-` slugs), and `MODULE_ICONS` in `src/app/accent.ts` is keyed by module id, so a later
  `docker: 'docker'` entry gives the sidebar the Docker logo (`siDocker` and `siKubernetes` are in `simple-icons`).
  Appending needs no renumbering: lesson `order` is per module. Nothing in this plan creates those modules.
- **Fundamentals stay tool-agnostic, one concrete tool per topic where code is needed:** GitHub Actions for CI YAML
  (the site already uses it in `tests-in-ci`, `cicd` and `frontend-builds`), systemd for services, `bash` for the
  shell, HCL with an **illustrative provider** (`example_server`, `example_database`, said so in prose) for IaC, and an
  OCI image built from a Dockerfile for images. Other tools are named in one clause with no claims. Reason: real
  provider schemas and product names change; the concepts do not.
- **Action versions match the site:** `actions/checkout@v4`, `actions/setup-node@v4`, `actions/cache@v4`,
  `actions/upload-artifact@v4`, as the Testing and System Design lessons already show; `ops-ci-security` teaches
  pinning by full commit SHA and says "check each action's README for its current major version".
- **Overlap is linked, not repeated.** System Design `cicd` is the one-lesson overview of release strategies;
  `observability` owns RED/USE, percentiles and the SLO idea; `redundancy` owns availability arithmetic, standbys and
  RTO/RPO definitions; `encryption` owns encryption at rest and envelope keys. Backend owns HTTP, TLS basics, logging
  and metrics code. Express `ex-production` owns probes, graceful shutdown and the multi-stage Dockerfile;
  `ex-configuration` owns the shop's validated config module. Testing `tests-in-ci` owns sharding and test artifacts.
  DevOps lessons start from those, link them in the intro or the step that needs them, and go one level deeper on the
  operating side. Every outline below has a **Scope** line and a **Links** line.
- **Code-track rules, like Go:** a `<Flow>` on every step (the `needsFlowOnEveryStep` regex gains `devops`). Code
  limits are already the same for every track. No demos: nothing here runs in the browser frame.
- **Highlighting: add `ini`, `hcl` and `dockerfile` to `CODE_LANGS`** (systemd units, IaC, images; all three grammars
  ship in `node_modules/@shikijs/langs/dist/`). `bash`, `yaml`, `json`, `toml`, `sql`, `http`, `ts` are already
  enabled. A fixture test proves the three highlight under the JavaScript regex engine. If one fails, drop it and use
  `text` for that language (report it; do not switch engines). The Dockerfile will also serve the future Docker
  module.
- **Icon: `infinity`** (the DevOps loop), imported as `InfinityIcon` from `lucide-react` (confirmed in
  `node_modules/lucide-react/dist/esm/icons/infinity.mjs` and the `.d.ts`). The bare `Infinity` import would shadow the
  global `Infinity` and trip lint. No track uses it.
- **Five modules, 8 lessons each, 3 groups each, levels rising** (exact list in "Lessons"). Order follows the delivery
  path of a change: foundations (culture, Linux, network) → source, build and CI → delivery, release and config →
  where it runs (cloud, containers, IaC) → operating it (observability, reliability, security).
- **Merges to stay at 40:** incidents and postmortems are one lesson; the twelve factors are one map lesson with
  config detail in its own lesson; firewalls and security groups are a step of `ops-proxies-tls` and
  `ops-cloud-basics`; chaos experiments and game days are a step of `ops-backups-dr`; OIDC federation is a step of
  `ops-ci-security` (and named in `ops-secrets`).
- **Template per task:** a shipped lesson close in shape: `frameworks/express/ex-production` (shop API, operational
  Flows), `system-design/shipping/cicd`, `testing/automation-testing/tests-in-ci`,
  `system-design/reliability/observability`, `go/go-foundations/go-toolchain` (commands and terminal output).
- **Docs are part of Task 1**, mirroring the Go wiring (`README.md`, `docs/authoring.md`); `CLAUDE.md` is gated on
  Open question 5.
- **Checking samples:** writers cannot provision servers. They run what is safe locally and check the rest by reading:
  `bash -n` on every `bash` block (and `shellcheck` if installed), every `yaml` block parses with the repo's `yaml`
  package (`node -e "require('yaml').parse(require('fs').readFileSync(0,'utf8'))" < file`), JSON with `JSON.parse`.
  `ini`, `hcl` and `dockerfile` blocks are checked against the facts sheet. Writers list unchecked snippets in their
  report.

## Shared reference for all writers

### Running example: the shop API in production (style sheet)

- **The app** is the Frameworks Express build of the Backend shop API: TypeScript, Node 22, `npm ci`, `npm run lint`,
  `npm test`, `npm run build` (writes `dist/`), started with `node dist/server.js`; listens on port `3000`; reads
  `NODE_ENV`, `PORT`, `DATABASE_URL`, `JWT_SECRET`, `LOG_LEVEL`; logs one JSON line per request with a request id;
  exposes `/healthz` (alive) and `/readyz` (`SELECT 1`, 503 while shutting down); drains on `SIGTERM`. Writers read
  `ex-production`, `ex-configuration` and `ex-logging` before writing and never contradict them. Shop data as
  everywhere: Mug (id 1, 800 cents), Cap (id 2, 1200), Tote (id 3, 2000), orders `pending → paid → shipped →
  delivered`, Ana as the customer.
- **The team and repo:** repository `shop-api`, default branch `main`, a small team (Ana is a customer, not a team
  member: name team members by role, "the on-call engineer", or use Sam and Priya). Versions `v1.4.0` → `v1.5.0`;
  commit SHAs shortened to 7 hex characters (`3f9c2a1`).
- **Where it runs:** environments `staging` and `production`. Two Linux VMs `api-1` (10.0.1.11) and `api-2`
  (10.0.1.12) behind a load balancer at `api.shop.example.com` (203.0.113.10, a documentation address), the web shop at
  `shop.example.com`, Postgres on `db-1` (10.0.2.21:5432). Service user `shop`, code in `/opt/shop-api`, settings in
  `/etc/shop-api/env` (mode `600`), unit `/etc/systemd/system/shop-api.service`. Images:
  `registry.example.com/shop/shop-api:3f9c2a1`, digests written `sha256:9b1e…` (shortened). Only `example.com`,
  `example.org`, `.internal` names and the documentation ranges 192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24 plus
  private ranges are used.
- **Lessons on containers, cloud and IaC** keep the same app: the shop API becomes a container, a VM in a subnet, a
  resource in HCL. The SLO, incident and backup lessons use `POST /orders` and the `orders` table.
- **Illustrative numbers** (lead time, deploys per week, error rates, durations) are the shop team's own and say so;
  never present them as industry benchmarks. Arithmetic (error budget minutes, CIDR sizes, canary percentages) is fine.
- **Naming:** files and commands as they are on disk (`.github/workflows/ci.yml`, `shop-api.service`); YAML keys in
  their tool's spelling; env vars `UPPER_SNAKE`. Never `foo`, `bar`, `my-app`.
- **Code fences:** `bash` (commands, scripts: prompt-free, one command per line, output in a following `text` block),
  `yaml` (CI workflows, compose-like config), `ini` (systemd units, `.env`-style files), `hcl` (IaC, illustrative
  provider), `dockerfile` (one per lesson at most, outside `ops-images-layers` only by link), `json` (SBOM excerpt,
  structured log line), `sql` (migrations), `http` (a request/response), `ts` (only the shop's own code, at most a few
  lines), `text` (terminal output, trees, `dig` and `ss` output, alerts).
- **Comparisons and tools:** name alternatives in one clause, no claims ("GitLab CI, Jenkins and others use the same
  ideas"). No vendor rankings.

### Facts to use (state them this way; leave out anything not listed or check it yourself)

| Topic | Facts |
|---|---|
| DevOps | A way of working where the people who build software also run it, joined by shared goals, automation and fast feedback. Term popularised around 2009 (the DevOpsDays conferences). The "wall of confusion" between development (wants change) and operations (wants stability). **CALMS**: Culture, Automation, Lean, Measurement, Sharing. **The Three Ways** (from *The DevOps Handbook*): flow (left to right, small batches), feedback (right to left, fast), continual learning and experimentation. "You build it, you run it" (attributed to Werner Vogels, 2006). Westrum's culture types (pathological, bureaucratic, generative) in one sentence. DevOps is not a job title or a tool |
| DORA | DORA (DevOps Research and Assessment, now part of Google Cloud) runs an annual State of DevOps survey. Its **four key metrics**: deployment frequency and lead time for changes (throughput), change failure rate and time to restore service (stability); the research finds throughput and stability move together rather than trade off. Say "DORA's reports have refined the names and added measures over the years; see dora.dev for the current set". Lead time for changes = commit to running in production. No performance-tier thresholds or percentages. Goodhart's law in one sentence (a measure that becomes a target stops measuring). Value stream map, batch size and work in progress as Lean ideas |
| Processes and signals | Every process has a PID and a parent (PPID); PID 1 is the init system (systemd on most current distributions) or, in a container, the container's main process. Signals: `SIGHUP` 1, `SIGINT` 2 (Ctrl-C), `SIGKILL` 9 (cannot be caught), `SIGTERM` 15 (polite stop, the default of `kill`), `SIGSTOP`/`SIGCONT`. Exit status 0 = success, non-zero = failure; a process killed by signal n is reported by shells as 128 + n (137 after `SIGKILL`, often the OOM killer; 143 after `SIGTERM`). PID 1 gets no default action for signals it does not handle, so an app running as PID 1 that ignores `SIGTERM` is only stopped by `SIGKILL` after a grace period; run it with a tiny init or handle signals. `stdout` (1) and `stderr` (2). Commands: `ps aux`, `ps -ef`, `top`/`htop`, `kill -TERM <pid>`, `pgrep`, `lsof -p` |
| Files and permissions | Everything-is-a-file in one sentence. Paths: `/etc` config, `/var/log` logs, `/var/lib` state, `/opt` add-on software, `/usr/bin`, `/home`, `/tmp`, `/proc` (kernel view of processes). Users and groups, UID 0 = root. `ls -l` shows type and `rwx` for owner, group, others; octal r=4 w=2 x=1 (`644` files, `755` dirs and scripts, `600` secrets). `chmod`, `chown`, `umask`; `x` on a directory means "may enter". `sudo` runs one command as root and is logged. Run services as a dedicated unprivileged user. Ports below 1024 need privilege (`CAP_NET_BIND_SERVICE`) |
| Shell | `#!/usr/bin/env bash`; variables and `export` (child processes inherit exported variables only); `env`, `printenv`; `PATH` lookup; quoting (`"$var"`, word splitting); `$?` exit status; `&&`, `\|\|`; pipes; redirection `>`, `>>`, `2>&1`, `/dev/null`; here-docs; `set -euo pipefail` (stop on error, unset variables, failed pipe stages) and its limits (not inside `if` conditions, not in every subshell); `trap 'cleanup' EXIT`; `curl -fsS`; `jq` named. Idempotent scripts: safe to run twice (`mkdir -p`, check before create). shellcheck named |
| systemd | A **unit** file has `[Unit]` (`Description`, `After=network-online.target`, `Wants=`), `[Service]` (`ExecStart=` absolute path, `User=`, `Group=`, `WorkingDirectory=`, `EnvironmentFile=`, `Restart=on-failure`, `RestartSec=`, `TimeoutStopSec=`), `[Install]` (`WantedBy=multi-user.target`). `systemctl daemon-reload`, `enable --now`, `status`, `restart`, `stop`; stop sends `SIGTERM`, then `SIGKILL` after `TimeoutStopSec` (default 90 s). Logs: the journal, `journalctl -u shop-api -f`, `--since "10 min ago"`. Hardening options named only (`NoNewPrivileges=`, `ProtectSystem=`). Other init systems and supervisors in one clause |
| DNS and addressing | Names resolve through a recursive resolver that asks root, TLD and authoritative servers and caches answers for the record's **TTL**; "propagation" is caches expiring. Records: A (IPv4), AAAA (IPv6), CNAME (alias, not at the zone apex), MX, TXT (verification, SPF), NS. `/etc/hosts` is checked first on most systems. `dig api.shop.example.com +short`, `dig … +trace` (shape only), `nslookup` named. Lower a TTL before a planned change. Private IPv4 ranges (RFC 1918): 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16. CIDR: /24 = 256 addresses, /16 = 65,536 (clouds reserve a few per subnet; say "a few"). NAT lets private hosts reach out. Ports 0-65535; well-known 22 SSH, 53 DNS, 80 HTTP, 443 HTTPS, 5432 Postgres. Binding `127.0.0.1` accepts only local connections, `0.0.0.0` every interface (the classic "works locally, unreachable in a container" bug). `ss -ltnp` lists listening TCP sockets; `curl -v`; `nc -zv host port` |
| Proxies, balancers, TLS | Layer 4 balancers forward TCP connections; layer 7 understand HTTP (paths, headers, cookies). A **reverse proxy** sits in front of servers: TLS termination, routing by host or path, compression, buffering, static files, rate limits. It adds `X-Forwarded-For` and `X-Forwarded-Proto`; the app must be told to trust them (Express `trust proxy`, link `ex-settings-proxies`). Health checks remove failing backends. Idle and keep-alive timeouts must agree (link `ex-production`). TLS certificates have a subject and SANs, an issuer chain and an expiry date; an expired certificate is an outage. Automate issuance and renewal with **ACME** (Let's Encrypt named); certificate lifetimes are getting shorter, so renewal must be automatic (no day counts). `openssl s_client -connect host:443 -servername host` and `curl -vI https://…` to inspect. nginx, HAProxy, Envoy and Caddy named only. Firewalls: allow 443 from the internet to the balancer, 3000 only from the balancer, 5432 only from the app hosts |
| Git workflows | **Trunk-based development**: everyone integrates into `main` at least daily through short-lived branches; unfinished work hides behind flags. **GitHub flow**: branch, pull request, review, merge to `main`, deploy. **Git flow** (Vincent Driessen, 2010): `develop`, `release/*`, `hotfix/*`; its author later noted it suits versioned software more than continuously delivered web apps. Merge commit vs squash vs rebase; protected branches with required reviews and checks; `CODEOWNERS`. Long-lived branches mean big, risky merges (integration hell) |
| Versions and releases | **Semantic Versioning** `MAJOR.MINOR.PATCH`: breaking, feature, fix; pre-releases `1.5.0-rc.1`; `0.y.z` promises nothing. npm ranges: `^1.4.0` allows below 2.0.0, `~1.4.0` below 1.5.0. **Conventional Commits**: `feat:`, `fix:`, `feat!:` or a `BREAKING CHANGE:` footer; tools can derive the next version and changelog (semantic-release, release-please named). Annotated tags `git tag -a v1.5.0 -m …`; `git describe`. A service deployed continuously may version by commit SHA or date instead; libraries and APIs need semver |
| Builds and artifacts | **Reproducible**: the same source and inputs give the same output; strict sense is bit-for-bit (reproducible-builds.org, `SOURCE_DATE_EPOCH` named). Lockfiles pin the whole dependency tree; `npm ci` installs exactly the lockfile and fails if it disagrees with `package.json`. Pin tool versions (`.nvmrc`, `engines`) and base images by digest. **Build once, deploy many**: one artifact promoted from staging to production, configured by environment. An **artifact** is the deployable output (a tarball, a package, a container image); an **artifact registry** stores versions; **tags** are movable names, **digests** (`sha256:…`) identify content and never change. Retention policies delete old artifacts. Checksums verify downloads |
| CI with GitHub Actions | Workflows are YAML files in `.github/workflows/`. `on:` `push`, `pull_request`, `workflow_dispatch`, `schedule`. `jobs:` run in parallel unless `needs:` orders them; each job has `runs-on: ubuntu-latest` (a fresh hosted runner VM) and `steps:` (`uses:` an action, or `run:` a shell command). `actions/checkout@v4`, `actions/setup-node@v4` with `node-version: 22` and `cache: npm` (caches npm's download cache, not `node_modules`). `actions/cache@v4` with `key:` from `hashFiles('package-lock.json')` and `restore-keys:`. `strategy.matrix` (`node: [22, 24]`). `services:` starts a Postgres container for integration tests. `concurrency:` with `cancel-in-progress: true`. `paths:` filters. `permissions:` sets the `GITHUB_TOKEN` scope (start from `contents: read`). Secrets as `${{ secrets.NAME }}`, masked in logs; not passed to workflows triggered from forks by `pull_request`. `pull_request_target` runs with secrets in the base repository context and must never check out and run untrusted PR code. `environment: production` with required reviewers gates a deploy job. OIDC: `permissions: id-token: write` lets a job get a short-lived token that a cloud trusts, so no long-lived cloud keys are stored. Pin third-party actions to a full commit SHA. GitLab CI, Jenkins, CircleCI and others named only |
| Quality gates | Order checks fastest first: format and lint, type check, unit tests, build, integration tests, then slower suites. Required status checks block merging. Coverage thresholds as a floor, not a goal (link `coverage-mutation`). Quarantine flaky tests with an owner and a deadline (link `locators-flakiness` and `tests-in-ci`). A red `main` is the team's first priority |
| Continuous delivery | **Continuous integration**: merge small changes to the mainline often, each verified by an automated build. **Continuous delivery**: every change that passes the pipeline *can* be released at the push of a button. **Continuous deployment**: every passing change *is* released automatically. A **deployment pipeline** promotes one artifact through environments (build → staging → production). Environment parity (dev/prod parity). Manual approval is a gate, not a test. Deploy ≠ release (flags separate them) |
| Release strategies | **Recreate** (stop all, start all: downtime). **Rolling**: replace instances in batches, gated by readiness; settings like max surge and max unavailable; both versions serve at once, so they must be compatible. **Blue/green**: two full environments, switch the router; instant switch back; double capacity during the switch; the database is shared, so schema must suit both. **Canary**: send a small share (1%, 5%, 25%, 100% as an illustration) to the new version, compare error rate and latency with the old, promote or roll back automatically (progressive delivery; Argo Rollouts and Flagger named only). Sticky sessions keep a user on one version. Shadow (mirrored) traffic in one sentence |
| Feature flags | Decouple deploy from release. Categories (Pete Hodgson, martinfowler.com): **release** toggles (short-lived), **experiment** toggles (A/B), **ops** toggles (kill switches), **permission** toggles (per plan or user). Evaluated in code against a context (user, region); percentage rollouts by hashing a user id. Flag debt: every release flag gets an owner and a removal date. OpenFeature (a CNCF vendor-neutral API) named; LaunchDarkly, Unleash named only |
| Rollbacks and migrations | Roll back = deploy the previous artifact (fast if artifacts are immutable and kept); roll forward = ship a fix. Code rolls back, data does not. **Expand and contract** (parallel change): expand (add the new column or table, write both), migrate (backfill), contract (stop using the old, then drop it) over several releases, so every step is compatible with the version before and after. Run migrations as their own pipeline step, before the code that needs them; make them idempotent and lock-aware (long locks on big tables). Link `backend/migrations` and the `cicd` migrations step |
| Twelve-factor and config | The Twelve-Factor App (Heroku engineers, 2011): codebase, dependencies, **config**, backing services, build-release-run, processes, port binding, concurrency, disposability, dev/prod parity, logs, admin processes. Config is everything that varies between deploys; store it in the environment, not in code. Layering: defaults in code → environment-specific values → secrets injected at run time. Validate at startup and fail fast (link `ex-configuration`). Config drift between environments; config as code in the repo except secrets. Env vars are visible to the process and its children (and to anyone who can read `/proc/<pid>/environ` as that user) |
| Secrets | A secret is config that grants access (DB password, `JWT_SECRET`, API keys, signing keys). Never in git: a leaked secret in history must be **rotated**, deleting the commit is not enough. Secret stores (HashiCorp Vault named; cloud secret managers described generically) keep them encrypted, access-controlled and audited; apps fetch at start or receive them as files or env vars injected at deploy. Files with mode `600` owned by the service user. **Rotation** and **short-lived, dynamic credentials** limit damage. Secret scanning in pre-commit hooks and CI (gitleaks named). In CI: masked secrets, least-privilege tokens, OIDC instead of stored cloud keys. Link `system-design/encryption` for encryption at rest and envelope keys |
| Cloud basics | A **region** is a geographic area; an **availability zone** is one or more isolated data centres in a region with independent power and networking and fast links to the others; spread instances across zones. Compute: virtual machines, managed container services, functions (serverless, billed per use, cold starts). Storage: **block** (a disk attached to one VM), **object** (buckets of objects over an HTTP API, for backups and assets), **file** (shared network file systems). Networking: a virtual private network per account (AWS and Google Cloud call it a VPC, Azure a virtual network), subnets (public with a route to the internet, private without), route tables, NAT gateway, firewall rules attached to instances (AWS security groups: stateful). Managed databases (backups and patching done for you). Pay for what you provision; data leaving the cloud (egress) costs; idle resources cost. Tags or labels to attribute cost. No prices |
| Shared responsibility | The provider secures the cloud itself (buildings, hardware, hypervisor); you secure what you put in it (data, identities, configuration, your code). The split moves with the service: IaaS (you patch the OS) → PaaS/managed services (provider patches the platform) → SaaS. **IAM**: principals (users, roles, service accounts), policies that allow actions on resources, deny by default, least privilege, roles with temporary credentials over long-lived keys, MFA for humans. Most cloud breaches are misconfiguration on the customer side (state as a pattern, no statistics) |
| VMs and containers | A **hypervisor** runs virtual machines, each with its own kernel (type 1 on hardware, type 2 on a host OS). A **container** is an ordinary process isolated by kernel features and sharing the host kernel: lighter and faster to start, weaker isolation than a VM (a kernel bug affects all containers). Containers on macOS and Windows run inside a Linux VM. Sandboxed runtimes and micro-VMs (gVisor, Firecracker) named only. No startup-time or density numbers |
| Container internals | **Namespaces** give a process its own view: `pid`, `net`, `mnt`, `uts` (hostname), `ipc`, `user`, `cgroup`, `time`. **cgroups** (v2: one unified hierarchy under `/sys/fs/cgroup`) limit and account resources: `memory.max` (over it, the kernel's OOM killer ends a process: exit 137), `cpu.max` (quota per period: throttling, not killing), `pids.max`. **Capabilities** split root's powers (`CAP_NET_BIND_SERVICE`); containers drop most. Seccomp filters system calls (named). Rootless containers map container root to an unprivileged host user via the user namespace. Tools: `unshare`, `nsenter`, `lsns`, `ls -l /proc/<pid>/ns`. Runtime layers named only: OCI runtime spec, runc, containerd |
| Images and layers | An **OCI image** is a manifest, a config and an ordered list of **layers** (tar archives of file changes), each addressed by its `sha256` digest; at run time the layers are stacked read-only with a thin writable layer on top (a union/overlay file system). Dockerfile instructions `FROM`, `WORKDIR`, `COPY`, `RUN`, `ENV`, `USER`, `EXPOSE` (documentation only), `CMD` in exec form; each `RUN`/`COPY`/`ADD` adds a layer; the build cache reuses layers until an instruction or its inputs change, so copy the lockfile and install before copying sources. Multi-stage builds (link `ex-production`). `.dockerignore`. Tags (`:1.5.0`, `:latest`) move; digests do not; deploy by digest. Small base images mean less to patch; scan images. Docker, Podman and Buildah named; Docker itself is the future `docker` module |
| Infrastructure as code | Describe infrastructure in versioned files and let a tool make reality match. **Imperative** scripts list steps; **declarative** files state the desired end state and the tool computes the steps. **Idempotent**: applying twice changes nothing the second time. Workflow: write → `plan` (a diff of what will change) → review → `apply`. **State** records which real resource (its provider id) each declaration manages; keep it remote, locked during an apply, and private (it can contain secrets). **Drift**: reality changed outside the tool (a console edit); a plan shows it. `import` adopts an existing resource. Modules reuse patterns; keep blast radius small by splitting state. Terraform, OpenTofu (an open-source fork of Terraform, 2023), Pulumi, AWS CloudFormation named; Ansible, Chef, Puppet as configuration-management tools named only. HCL syntax: `resource "type" "name" { … }`, `variable`, `output`, references `example_database.orders.host` |
| Immutable infrastructure | Pets (named, hand-patched servers) vs cattle (identical, replaceable). **Mutable**: configuration management updates servers in place, which drift apart over time (snowflakes). **Immutable**: bake a new image (a machine image or container image) for each change and replace instances; never patch in place; roll back by redeploying the old image. Needs automation, health checks and external state (databases, object storage). Packer named only |
| Logs | Structured (one JSON object per line) with timestamp, level, message, request id, route, status, duration. Levels: debug, info, warn, error. Apps write to `stdout`; the platform collects (journald, a container runtime's log driver) and an agent ships them to a central store (shipping pipeline: agent → buffer/queue → store → search). Retention and cost grow with volume; sample or drop noisy debug logs. Never log secrets or personal data; redact. Correlate with traces by putting the trace id in each line. Fluent Bit, Vector, Loki, Elasticsearch/OpenSearch named only. Link `backend/logging`, `ex-logging` |
| Metrics and alerting | Counters, gauges, histograms (link `backend/metrics-tracing`). Pull (a server scrapes `/metrics`, Prometheus named) vs push (OTLP to a collector). Labels and **cardinality**: every label value combination is a time series; never use user ids as labels. RED (rate, errors, duration) for services, USE (utilisation, saturation, errors) for resources (link `system-design/observability`). Dashboards answer "is it healthy?" at a glance. **Alert on symptoms** users feel (error rate, latency), not on causes (CPU 80%); every page must be actionable, urgent and real; route by severity (page vs ticket); alert fatigue makes people ignore pages. An alert rule has an expression, a duration (`for: 5m`) and labels for routing. Grafana and Alertmanager named only |
| Tracing and OpenTelemetry | A **trace** is the tree of **spans** for one request; a span has a name, start, duration, attributes and a parent. **Context propagation** carries the trace id across services in the W3C Trace Context `traceparent` header: `00-<32 hex trace id>-<16 hex span id>-<2 hex flags>`. **Sampling**: head sampling decides at the start (cheap, misses rare errors); tail sampling decides after the trace ends (keeps errors and slow traces, needs a buffer). **OpenTelemetry** (OTel, a CNCF project) gives vendor-neutral APIs, SDKs, auto-instrumentation and the **Collector** (receive → process → export) and the OTLP protocol for traces, metrics and logs. Jaeger, Zipkin, Tempo named only |
| SLIs, SLOs, error budgets | **SLI**: a measured ratio of good events to valid events (`POST /orders` that succeed in under 500 ms ÷ all `POST /orders`). **SLO**: a target for an SLI over a window (99.9% over 30 days). **SLA**: a contract with penalties, looser than the SLO. **Error budget** = 1 − SLO: 0.1% of requests, or 43.2 minutes of full outage in 30 days (99.95% → 21.6 min; 99.99% → 4.32 min). **Burn rate**: how fast the budget is used (1 = exactly used up at the window's end). The Google SRE Workbook's multiwindow, multi-burn-rate alerts: page when 2% of a 30-day budget burns in 1 hour (burn rate 14.4) or 5% in 6 hours (6); ticket for 10% in 3 days (1). An error-budget policy: when the budget is spent, reliability work comes before features. 100% is the wrong target |
| Incidents and postmortems | An **incident** is unplanned disruption or risk of it. Severity levels are defined by each organisation (SEV1 = customers broadly affected). Roles: **incident commander** (coordinates, does not debug), operations/subject-matter lead, communications lead, scribe. **Mitigate first** (roll back, flip a flag, fail over), find the root cause later. Communicate on a schedule (status page, stakeholders). **Runbooks**: steps for a known alert, linked from the alert. On-call: rotations, handoffs, escalation policies, sustainable load. **Blameless postmortem**: timeline, impact, contributing factors (several, not one root cause), what went well, action items with owners and dates; ask how the system let a reasonable person make the error. "Five whys" named with its limit (one linear chain). MTTD and MTTR as averages that hide spread (no numbers) |
| Backups and DR | **RPO** (how much data you may lose, measured back in time) and **RTO** (how long until service is back); link `system-design/redundancy` for definitions and standbys. **3-2-1**: 3 copies, on 2 different media, 1 off-site; add an immutable or offline copy against ransomware and deletion. Postgres: logical backups (`pg_dump`, portable, slow to restore at scale) vs physical base backups plus continuous WAL archiving for **point-in-time recovery** (PITR); managed databases offer automated snapshots and PITR. Replication is not a backup (a `DELETE` replicates). A backup you have not restored is a hope: schedule restore tests and time them against the RTO. DR strategies, cheapest to fastest: backup and restore, pilot light, warm standby, multi-site active/active. **Game days** and chaos experiments rehearse failure (Chaos Monkey named, one sentence) |
| Shift-left security | Find problems earlier, when they are cheaper to fix: **SAST** (static analysis of your code), **SCA** (known vulnerabilities in dependencies; `npm audit`; Dependabot and Renovate named for update PRs), **secret scanning**, **IaC and config scanning**, **container image scanning**, **DAST** (probing the running app). **CVE** ids name vulnerabilities; **CVSS** scores severity 0-10; reachability and exposure matter more than the score alone. Triage: fix, accept with a reason and expiry, or mark not affected. Do not block every build on every finding; block on new high-severity ones. Threat modelling (STRIDE named) at design time. OWASP named |
| Supply chain | Attacks on what you build *with*: compromised dependencies, typosquatting, dependency confusion, compromised build systems or maintainer accounts (the 2024 xz utils backdoor, CVE-2024-3094, as a one-sentence case). **SBOM** (software bill of materials): a list of every component and version in an artifact; formats **SPDX** and **CycloneDX**. **Provenance**: signed metadata saying which source and build produced an artifact. **SLSA** (Supply-chain Levels for Software Artifacts) defines increasing build-integrity levels (no level details beyond "higher levels need hosted, hardened builds and signed provenance"). **Signing** artifacts and images (Sigstore and cosign named; keyless signing via OIDC in one sentence); verify signatures before deploy. Pin dependencies (lockfiles) and actions (commit SHAs); least-privilege CI tokens; protected branches. Syft and Grype named only |

### Flow and MDX rules

- One `<Flow label w={24} h nodes hops />` right after each step's `<StepMeta>`; `h` 8-12; 4-8 hops; at most 6-8
  nodes; at least 2.5 units between boxes a message travels between; message labels of 20 characters or fewer. Each
  `note` says **why** and agrees with the prose and the code.
- **What a Flow shows in this track: a change, a request or a signal moving through people, tools and machines.**
  Node kinds: a developer, an on-call engineer, a user's browser (`client`); a repository, a file on disk, a unit
  file, a Dockerfile, a state file (`plain`, file name as `sub`); a CI runner, a job, a build stage, a cron, an agent,
  a collector (`worker`); a VM, the shop API, an instance or a container (`server`); Postgres, an artifact registry,
  a backup store, a log or metrics store (`db`); a load balancer, a DNS resolver, a cloud API, a third-party service,
  a secret store (`external`); a queue or log buffer (`queue`); the idea the lesson is about (the pipeline, the canary,
  the flag, the namespace, the SLO, the incident commander) is `pattern`; an interface or contract (`interface`).
  Zones for environments (`staging`, `production`), availability zones, subnets, namespaces.
- **Hops:** `request` = a command, a call, a `git push`, a deploy request; `response` = a result or a passing check;
  `data` = an artifact, an image layer, a log line, a metric scrape, a backup copy moving; `event` = a trigger, a
  webhook, a signal (`SIGTERM`), an alert, a flag flip, a timer; `error` = a failed check, a crash, an OOM kill, a
  page, drift, a leaked secret. `{ at }` = work inside one node. **Tags** hold state: versions (`v1.5.0`, `3f9c2a1`),
  traffic shares (`5%`), `healthy`, `draining`, `drift`, budget left (`62%`). Tones: `active` = acting now, `hot` =
  degraded or under load, `good` = passed or healthy, `down` = failed, stopped or rolled back.
- **MDX traps in this track.** Put these in backticks in prose and headings: anything with `{` or `}` (GitHub
  expressions such as `${{ secrets.JWT_SECRET }}`, HCL blocks, JSON); any `<` or `>` (redirections `2>&1`, `>`, `<pid>`
  placeholders: bare `<` is parsed as JSX and crashes the build); `*` (globs like `*.yml`, `release/*`: emphasis); `~`
  (`~1.4.0`: strikethrough); square brackets (`[Unit]`, `[Service]`, matrices: links); `$` variables; paths with `_`;
  `#` characters at the start of a line. Frontmatter `title` and `summary` avoid `<`, `>`, `{`, `}`, `[`, `]`, `*`
  and `~`. In a Flow prop (a single-quoted JS string) never use double quotes or back quotes; write `\'` for an
  apostrophe and keep `${{ }}` out of labels.
- **Inside code fences:** never start a line with `## ` (a `bash` or `yaml` comment is `# `, one hash). 2 blocks per
  step at most, 25 lines each, lines of 80 characters at most (`text` blocks are not measured). Long CI workflows are
  shown in parts across steps, each part named ("the `test` job").
- **Links:** within the track `#/devops/<slug>`. Other tracks (check each title in the linked file's frontmatter
  before using it as link text): Backend `#/backend/processes-threads`, `#/backend/request-response`,
  `#/backend/https-tls`, `#/backend/headers-cookies`, `#/backend/migrations`, `#/backend/logging`,
  `#/backend/metrics-tracing`, `#/backend/unit-integration-tests`, `#/backend/password-hashing`; System Design
  `#/system-design/request-lifecycle`, `#/system-design/latency-throughput`, `#/system-design/load-balancing`,
  `#/system-design/stateless`, `#/system-design/vertical-horizontal`, `#/system-design/cdn`,
  `#/system-design/service-discovery`, `#/system-design/microservices`, `#/system-design/observability`,
  `#/system-design/redundancy`, `#/system-design/timeouts-retries`, `#/system-design/replication`,
  `#/system-design/encryption`, `#/system-design/authorization`, `#/system-design/cicd`; Frameworks
  `#/frameworks/ex-project-setup`, `#/frameworks/ex-configuration`, `#/frameworks/ex-logging`,
  `#/frameworks/ex-settings-proxies`, `#/frameworks/ex-security`, `#/frameworks/ex-postgres`,
  `#/frameworks/ex-testing-routes`, `#/frameworks/ex-production`; Testing `#/testing/tests-in-ci`,
  `#/testing/coverage-mutation`, `#/testing/locators-flakiness`, `#/testing/test-levels-types`; Go
  `#/go/go-how-go-compiles` (static binaries, one sentence in `ops-artifacts`).
- **Frontmatter:** `title`, `order`, `group`, `summary`, `minutes`, `level`, `status: ready`, `learn` (4-6 items, each
  pointing at the step that first teaches it). Quote strings that contain `:` or `&`.

## Track file

`content/devops/_track.yaml`:

```yaml
title: DevOps
description: "Ship and run software: DevOps culture and DORA metrics, Linux and networking for operators, Git workflows, CI, release strategies, configuration and secrets, cloud, containers and infrastructure as code, observability, incidents and supply-chain security."
color: devops
order: 11
modules:
  - id: ops-foundations
    title: "Foundations"
    groups: ["Culture & Measurement", "Linux & the Shell", "Networking for Ops"]
  - id: ops-build-ci
    title: "Source, Builds & CI"
    groups: ["Version Control", "Builds & Artifacts", "Continuous Integration"]
  - id: ops-delivery
    title: "Delivery, Releases & Config"
    groups: ["Continuous Delivery", "Release Strategies", "Configuration & Secrets"]
  - id: ops-infrastructure
    title: "Cloud, Containers & IaC"
    groups: ["Cloud Basics", "Virtualisation & Containers", "Infrastructure as Code"]
  - id: ops-operations
    title: "Observability, Reliability & Security"
    groups: ["Observability", "Reliability & Incidents", "DevSecOps"]
```

### Future modules (not built here)

Later modules are appended under `modules:` after `ops-operations`, for example
`- id: docker` / `title: "Docker"` (slugs `docker-…`) and `- id: kubernetes` / `title: "Kubernetes"` (slugs `k8s-…`),
each with its own `groups`. Each adds `docker: 'docker'` (etc.) to `MODULE_ICONS` and the brand to `Icon.tsx`'s
`brands` plus a `--brand-docker` token, as Express did. Fundamentals lessons that a tool module will deepen end with
one sentence pointing forward only once the module exists; until then they say nothing about future modules.

## Lessons

Every step has one `<StepMeta short kind />` and one `<Flow>`. Each lesson has 9 steps (7-10 allowed): step 1 is a
`problem`, step 9 the `recap`; the outline lists steps 2-8 in order. **Code** marks a step with a code block (never
more than 2 per step). Writers may adjust step titles; slugs, titles, orders, groups, levels and summaries stay fixed
because other lessons link to them. **Scope** is the boundary.

Level totals: 11 beginner, 19 intermediate, 10 advanced (`ops-ci-security`, `ops-canary`, `ops-rollbacks-migrations`,
`ops-container-internals`, `ops-iac-state-drift`, `ops-immutable-infra`, `ops-tracing`, `ops-slos-error-budgets`,
`ops-backups-dr`, `ops-supply-chain`).

### Module `ops-foundations` (6 beginner, 2 intermediate)

#### Group "Culture & Measurement"

**F1. `ops-what-is-devops`: "What DevOps Is" (order 1, beginner, 13 min)**
Summary: "Why handing code over a wall to operations fails, what DevOps changes: shared ownership, CALMS, the three ways of flow, feedback and learning, and what DevOps is not."
Scope: culture and principles; metrics are F2; tooling appears only as examples. Links: `#/system-design/cicd`.
2. The wall of confusion: dev wants change, ops wants stability · 3. You build it, you run it · 4. CALMS · 5. The first way: flow and small batches · 6. The second way: fast feedback (a failing check in minutes, not a bug report in weeks) · 7. The third way: learning, blameless culture, Westrum in one sentence · 8. What DevOps is not (a team name, a tool, ops without devs); the track map. Intro: track opener (shop API as running example, Flow controls, where the earlier Express and System Design lessons fit). No code.

**F2. `ops-dora-metrics`: "Measuring Delivery: DORA Metrics" (order 2, beginner, 13 min)**
Summary: "Measure how well a team delivers with the four DORA metrics: deployment frequency, lead time for changes, change failure rate and time to restore, plus value streams and why metrics must not become targets."
Example: the shop team's last month of deploys (illustrative). Scope: measurement; SLOs are `ops-slos-error-budgets`.
2. What to measure and why speed and stability go together · 3. Deployment frequency · 4. Lead time for changes, traced commit to production **Code** (`bash`: `git log` timestamps) · 5. Change failure rate · 6. Time to restore · 7. Value stream map: where the waiting is (review queue, manual QA) · 8. Goodhart's law and using metrics for teams, not people.

#### Group "Linux & the Shell"

**F3. `ops-linux-processes`: "Processes, Signals & Exit Codes" (order 3, beginner, 14 min)**
Summary: "What runs on a server: processes and PIDs, parents and PID 1, signals such as SIGTERM and SIGKILL, exit codes that tell you why a process died, and the tools to inspect them."
Example: the shop API process on `api-1`. Links: `#/backend/processes-threads`, `#/frameworks/ex-production`.
Scope: processes and signals; services are F6.
2. A process, its PID and parent **Code** (`bash` + `text`: `ps -ef` trimmed) · 3. stdout, stderr and exit status · 4. Signals: TERM, INT, HUP, KILL · 5. Stop politely, then kill **Code** (`bash`) · 6. Exit codes 137 and 143 · 7. PID 1 and why signal handling matters in containers · 8. `top`, `lsof`, `/proc/<pid>`.

**F4. `ops-files-permissions`: "Files, Users & Permissions" (order 4, beginner, 13 min)**
Summary: "Find your way around a Linux server: where config, logs and state live, users and groups, read-write-execute permissions in octal, chmod and chown, and why services run as their own user."
Example: installing the shop API into `/opt/shop-api` with `/etc/shop-api/env`.
Scope: filesystem and permissions; the env file's content is `ops-config-environments`.
2. The directory map: `/etc`, `/var/log`, `/var/lib`, `/opt` · 3. Users, groups, root · 4. Reading `ls -l` **Code** (`text`) · 5. Octal modes: 644, 755, 600 **Code** (`bash`) · 6. `chown` and a service user **Code** (`bash`) · 7. `sudo` and least privilege · 8. Privileged ports and why the app listens on 3000.

**F5. `ops-shell-scripting`: "The Shell for Ops: Variables, Pipes & Scripts" (order 5, beginner, 15 min)**
Summary: "Use the shell like an operator: environment variables and export, PATH, pipes and redirection, exit status, and a deploy script that stops on the first error and can run twice safely."
Example: a `deploy.sh` that fetches a release, checks `/healthz` and restarts the service.
Scope: shell; CI YAML is `ops-ci-pipelines`.
2. Variables, `export` and what children inherit **Code** · 3. `PATH` and `which` · 4. Pipes and redirection (`2>&1`) **Code** · 5. Exit status, `&&` and `||` · 6. `set -euo pipefail` and its limits **Code** · 7. Quoting and `trap` for cleanup · 8. Idempotent scripts; when to stop writing bash (shellcheck named).

**F6. `ops-systemd-services`: "Services with systemd" (order 6, intermediate, 15 min)**
Summary: "Run the shop API as a service: a systemd unit file, restart policies, environment files, starting at boot, how stop sends SIGTERM then SIGKILL, and reading logs with journalctl."
Scope: one host's service manager; orchestrators are future modules. Links: `#/frameworks/ex-production`.
2. Why not `nohup node &` · 3. A unit file **Code** (`ini`) · 4. `daemon-reload`, `enable --now`, `status` **Code** (`bash` + `text`) · 5. `Restart=on-failure` and crash loops · 6. Stop: `SIGTERM`, `TimeoutStopSec`, `SIGKILL` · 7. `journalctl -u shop-api -f` **Code** (`bash`) · 8. Hardening options in one paragraph; one process per service.

#### Group "Networking for Ops"

**F7. `ops-dns-ports`: "DNS, IPs & Ports for Ops" (order 7, beginner, 15 min)**
Summary: "Debug the path to a server: how a name resolves, records and TTLs, private and public addresses, CIDR blocks, ports and listening sockets, and the 0.0.0.0 versus 127.0.0.1 trap."
Links: `#/system-design/request-lifecycle`. Scope: operator's view of DNS and addressing; HTTP is linked.
2. From name to address: resolver, caches, TTL · 3. Records: A, AAAA, CNAME, TXT **Code** (`bash` + `text`: `dig`) · 4. Lower the TTL before a move · 5. Private ranges and CIDR (`10.0.1.0/24`) · 6. Ports and `ss -ltnp` **Code** (`text`) · 7. Bound to localhost: unreachable from outside · 8. A debugging ladder: DNS → TCP (`nc -zv`) → HTTP (`curl -v`) **Code** (`bash`).

**F8. `ops-proxies-tls`: "Reverse Proxies, Load Balancers & TLS" (order 8, intermediate, 15 min)**
Summary: "Put the shop API behind a reverse proxy: layer 4 versus layer 7, TLS termination, certificates that expire and their automatic renewal, forwarded headers, health checks and firewall rules."
Links: `#/backend/https-tls`, `#/system-design/load-balancing`, `#/frameworks/ex-settings-proxies`, `#/frameworks/ex-production`.
Scope: operating the front door; balancing algorithms are System Design's.
2. Why the app does not face the internet · 3. L4 vs L7 · 4. TLS termination and the certificate chain **Code** (`bash` + `text`: `openssl s_client` trimmed) · 5. Expiry and ACME renewal · 6. `X-Forwarded-For` and trusting the proxy · 7. Health checks and draining · 8. Firewall rules: 443 in, 3000 from the balancer, 5432 from the app **Code** (`text` table).

### Module `ops-build-ci` (2 beginner, 5 intermediate, 1 advanced)

#### Group "Version Control"

**B1. `ops-git-workflows`: "Branching Strategies for Delivery" (order 1, beginner, 14 min)**
Summary: "Choose how a team integrates: trunk-based development, GitHub flow and Git flow, short-lived branches and pull requests, merge versus squash versus rebase, and protected main branches."
Scope: workflows; versions and tags are B2.
2. Integration hell from long branches · 3. Trunk-based development · 4. GitHub flow **Code** (`bash`) · 5. Git flow and when it fits · 6. Merge, squash, rebase · 7. Protected branches, required reviews, `CODEOWNERS` **Code** (`text`) · 8. Picking one for the shop API.

**B2. `ops-commits-releases`: "Versions, Tags & Changelogs" (order 2, intermediate, 14 min)**
Summary: "Name what you ship: semantic versioning, npm version ranges, Conventional Commits, annotated tags and release notes, and when a continuously deployed service versions by commit instead."
Scope: versioning; artifacts are B4.
2. Which build is in production? · 3. Semver rules · 4. Ranges `^` and `~` · 5. Conventional Commits **Code** (`text` log) · 6. From commits to the next version and a changelog · 7. Annotated tags **Code** (`bash`) · 8. Services vs libraries: SHA versions.

#### Group "Builds & Artifacts"

**B3. `ops-reproducible-builds`: "Reproducible Builds & Dependencies" (order 3, intermediate, 14 min)**
Summary: "Get the same build every time: lockfiles and npm ci, pinned tool and base image versions, hidden inputs like time and the network, and why a build that differs between machines cannot be trusted."
Links: `#/frameworks/ex-project-setup`.
2. Works on my machine, fails in CI · 3. Lockfiles and the whole tree · 4. `npm ci` vs `npm install` **Code** (`bash` + `text`) · 5. Pinning Node (`.nvmrc`, `engines`) **Code** (`json`) · 6. Hidden inputs: time, network, environment · 7. Bit-for-bit reproducibility in one step · 8. Clean builds vs caches.

**B4. `ops-artifacts`: "Artifacts & Registries" (order 4, intermediate, 14 min)**
Summary: "Build once and deploy the same thing everywhere: what an artifact is, registries, tags that move and digests that do not, promotion between environments, checksums and retention."
Links: `#/system-design/cicd` (build once step), `#/go/go-how-go-compiles` (one sentence on static binaries).
2. Rebuilding per environment ships a different thing · 3. Kinds of artifacts: tarball, package, image · 4. A registry **Code** (`bash`: push with a SHA tag) · 5. Tags vs digests **Code** (`text`) · 6. Promotion: the same digest to staging then production · 7. Checksums and provenance (forward link `ops-supply-chain`) · 8. Retention and rollbacks need old artifacts.

#### Group "Continuous Integration"

**B5. `ops-ci-pipelines`: "CI Pipelines" (order 5, beginner, 15 min)**
Summary: "Run every change through an automated pipeline: triggers, runners, jobs and steps, a GitHub Actions workflow for the shop API, stage order for fast feedback, and what a red build means."
Links: `#/testing/tests-in-ci`. Scope: pipeline basics; speed is B6, gates B7, security B8.
2. Integrate often, verify each time · 3. Triggers, runners, jobs, steps · 4. The `ci.yml` for the shop API **Code** (`yaml`) · 5. Jobs and `needs` **Code** (`yaml`) · 6. Fast checks first · 7. Integration tests with a Postgres service container **Code** (`yaml`) · 8. Red `main` is everyone's problem.

**B6. `ops-ci-caching`: "Fast Pipelines: Caching & Parallelism" (order 6, intermediate, 14 min)**
Summary: "Keep CI under ten minutes: dependency caches keyed by the lockfile, parallel jobs and matrices, path filters, cancelling superseded runs, and caches that go wrong."
Scope: speed; test sharding is linked to `tests-in-ci`.
2. Where pipeline minutes go · 3. Cache keys from `hashFiles` **Code** (`yaml`) · 4. Restore keys and stale caches · 5. Parallel jobs and a matrix **Code** (`yaml`) · 6. Path filters · 7. `concurrency` and `cancel-in-progress` **Code** (`yaml`) · 8. When caching makes builds non-reproducible.

**B7. `ops-quality-gates`: "Quality Gates & Required Checks" (order 7, intermediate, 14 min)**
Summary: "Decide what may merge: lint, types and tests as required checks, coverage floors, dependency and secret checks in the pipeline, handling flaky tests, and gates that people trust."
Links: `#/testing/coverage-mutation`, `#/testing/locators-flakiness`, `#/testing/tests-in-ci`.
2. A green build that shipped a bug · 3. The gate list · 4. Required checks on `main` **Code** (`text`) · 5. Coverage as a floor **Code** (`yaml`) · 6. `npm audit` and secret scanning as gates (forward link `ops-shift-left-security`) · 7. Flaky tests: quarantine with an owner · 8. Fast, reliable, meaningful: gate design.

**B8. `ops-ci-security`: "Securing the Pipeline" (order 8, advanced, 16 min)**
Summary: "Treat CI as production: least-privilege tokens, secrets that forks cannot read, the pull_request_target trap, OIDC instead of stored cloud keys, actions pinned by commit, and self-hosted runner risks."
Scope: the pipeline as an attack surface; supply chain of artifacts is `ops-supply-chain`.
2. A pipeline holds the keys to production · 3. `permissions:` and the `GITHUB_TOKEN` **Code** (`yaml`) · 4. Secrets and forked pull requests · 5. The `pull_request_target` trap · 6. OIDC: short-lived cloud credentials **Code** (`yaml`) · 7. Pin actions by commit SHA **Code** (`yaml`) · 8. Self-hosted runners and untrusted code.

### Module `ops-delivery` (1 beginner, 5 intermediate, 2 advanced)

#### Group "Continuous Delivery"

**D1. `ops-cd-environments`: "Continuous Delivery & Environments" (order 1, intermediate, 15 min)**
Summary: "From a passing build to production: continuous delivery versus continuous deployment, a deployment pipeline through staging, environment parity, approval gates, and deploying versus releasing."
Links: `#/system-design/cicd`.
2. The merge is done, now what? · 3. Delivery vs deployment · 4. A deployment pipeline **Code** (`yaml`: deploy job with `environment:`) · 5. Staging that resembles production · 6. Approval gates and who presses the button · 7. Smoke tests after deploy **Code** (`bash`) · 8. Deploy is not release.

**D2. `ops-rolling-blue-green`: "Rolling & Blue/Green Deployments" (order 2, intermediate, 15 min)**
Summary: "Replace a running version without downtime: recreate, rolling updates gated by readiness, blue/green switches, connection draining, and the compatibility rule that both versions must follow."
Links: `#/frameworks/ex-production` (probes, shutdown), `#/system-design/cicd`.
2. Recreate means downtime · 3. Rolling: one host at a time across `api-1`, `api-2` · 4. Readiness gates the next batch · 5. Draining in-flight requests · 6. Blue/green: switch the router · 7. Switching back · 8. Two versions live at once: compatibility.

#### Group "Release Strategies"

**D3. `ops-canary`: "Canary Releases & Progressive Delivery" (order 3, advanced, 16 min)**
Summary: "Expose a new version to a few users first: traffic splitting, comparing the canary's errors and latency with the baseline, automatic promotion and rollback, sticky users, and shadow traffic."
Example: `v1.5.0` canary raises `POST /orders` errors (illustrative). Links: `#/system-design/cicd`, `#/system-design/observability`.
2. Why tests cannot catch everything · 3. Split traffic: 5% · 4. Baseline vs canary metrics · 5. Promotion steps **Code** (`yaml`: generic rollout steps, labelled illustrative) · 6. Automatic rollback on a threshold · 7. Sticky sessions and user cohorts · 8. Shadow traffic and when canaries do not fit (tiny traffic).

**D4. `ops-feature-flags`: "Feature Flags" (order 4, intermediate, 14 min)**
Summary: "Separate deploying code from releasing features: release, experiment, ops and permission flags, percentage rollouts, kill switches, and removing flags before they rot."
Example: a `free-shipping` flag in checkout.
2. Shipping unfinished code safely · 3. A flag in code **Code** (`ts`) · 4. Four kinds of flags · 5. Percentage rollout by user-id hash · 6. Kill switches for incidents · 7. Where flags live (config vs a flag service; OpenFeature named) · 8. Flag debt and cleanup.

**D5. `ops-rollbacks-migrations`: "Rollbacks & Database Migrations" (order 5, advanced, 16 min)**
Summary: "Undo a bad release safely: rolling back versus rolling forward, why data does not roll back, expand-and-contract migrations across releases, and running migrations as their own pipeline step."
Links: `#/backend/migrations`, `#/system-design/cicd`. Example: a column change in the shop schema (writer reads `backend/migrations` and picks a rename that fits the shop's tables).
2. The rollback that broke checkout · 3. Roll back or roll forward · 4. Code rolls back, data does not · 5. Expand **Code** (`sql`) · 6. Migrate and backfill · 7. Contract, releases later **Code** (`sql`) · 8. Migrations as a pipeline step, before the code.

#### Group "Configuration & Secrets"

**D6. `ops-twelve-factor`: "The Twelve-Factor App" (order 6, beginner, 14 min)**
Summary: "A checklist for apps that run well on any platform: the twelve factors mapped onto the shop API, from config in the environment and stateless processes to disposability and logs as streams."
Links: `#/system-design/stateless`, `#/frameworks/ex-production`. Scope: the map; config detail is D7.
2. Apps that only run on one server · 3. Codebase, dependencies, build-release-run · 4. Config and backing services · 5. Processes, port binding, concurrency · 6. Disposability (`SIGTERM`, fast start) · 7. Dev/prod parity, logs, admin processes **Code** (`bash`: a one-off migration) · 8. Where the shop API already complies and where it does not.

**D7. `ops-config-environments`: "Configuration Across Environments" (order 7, intermediate, 14 min)**
Summary: "Run one artifact with different settings: layering defaults, environment values and injected secrets, validating at startup, env files on a server, config drift between environments, and dynamic config."
Links: `#/frameworks/ex-configuration`.
2. One image, three environments · 3. Layers of config · 4. An env file on `api-1` **Code** (`ini`) · 5. Fail fast at startup · 6. Config in the repo, values per environment **Code** (`yaml`) · 7. Drift between staging and production · 8. Dynamic config and its risks.

**D8. `ops-secrets`: "Secrets Management" (order 8, intermediate, 15 min)**
Summary: "Keep credentials out of code and logs: what counts as a secret, why a leaked secret must be rotated, secret stores, injecting secrets at deploy, short-lived credentials, and scanning for leaks."
Links: `#/system-design/encryption`, `#/frameworks/ex-configuration`.
2. `JWT_SECRET` in a commit · 3. Rotate, do not just delete **Code** (`text`: history) · 4. Secret stores: encrypted, audited, access-controlled · 5. Injecting at deploy (file or env) **Code** (`yaml`) · 6. Rotation without downtime (two valid keys) · 7. Short-lived and dynamic credentials · 8. Scanning in pre-commit and CI.

### Module `ops-infrastructure` (2 beginner, 3 intermediate, 3 advanced)

#### Group "Cloud Basics"

**I1. `ops-cloud-basics`: "Cloud Building Blocks" (order 1, beginner, 15 min)**
Summary: "The pieces every cloud offers: regions and availability zones, virtual machines, containers and functions, block, object and file storage, virtual networks with public and private subnets, and managed databases."
Links: `#/system-design/redundancy`, `#/system-design/cdn`.
2. Renting instead of racking · 3. Regions and zones · 4. Compute: VMs, managed containers, functions · 5. Storage: block, object, file · 6. A virtual network: public and private subnets **Code** (`text` diagram of CIDRs) · 7. Firewall rules on instances · 8. Managed services: what you stop doing.

**I2. `ops-shared-responsibility`: "Shared Responsibility, IAM & Cost" (order 2, intermediate, 15 min)**
Summary: "Know what the provider secures and what you must: responsibility by service type, identities, roles and least-privilege policies, temporary credentials, and the habits that keep cloud bills predictable."
Links: `#/system-design/authorization`.
2. A public bucket is your mistake · 3. The line moves: IaaS, PaaS, SaaS · 4. Principals and policies **Code** (`json`: a generic, labelled-illustrative policy) · 5. Least privilege and deny by default · 6. Roles and temporary credentials over keys · 7. What costs money: provisioned, egress, idle · 8. Tags, budgets and alerts.

#### Group "Virtualisation & Containers"

**I3. `ops-vms-containers`: "VMs vs Containers" (order 3, beginner, 14 min)**
Summary: "Two ways to isolate software: virtual machines with their own kernel on a hypervisor, containers as isolated processes sharing one kernel, and the trade-offs in isolation, start-up and packaging."
Scope: concepts; internals are I5, images I4; Docker itself is a future module.
2. Many apps, one machine · 3. Hypervisors and guest kernels · 4. A container is a process **Code** (`text`: host `ps` showing the container's process) · 5. Isolation trade-offs · 6. Packaging: the app plus its userland · 7. Containers on macOS and Windows run in a VM · 8. Choosing: VM, container, or both.

**I4. `ops-images-layers`: "Images, Layers & Registries" (order 4, intermediate, 15 min)**
Summary: "What a container image is: an OCI manifest and stacked layers addressed by digest, how instruction order decides cache hits, small base images, tags versus digests, and pushing to a registry."
Links: `#/frameworks/ex-production` (multi-stage Dockerfile), `#/devops/ops-artifacts`.
2. Shipping the app with its runtime · 3. Manifest, config, layers · 4. A Dockerfile for the shop API **Code** (`dockerfile`) · 5. Layer cache and instruction order · 6. Copy-on-write at run time · 7. Base images and size · 8. Deploy by digest **Code** (`text`).

**I5. `ops-container-internals`: "How Containers Work: Namespaces & cgroups" (order 5, advanced, 16 min)**
Summary: "Build a container from kernel features: namespaces for processes, network and mounts, cgroups for memory and CPU limits, the OOM kill behind exit code 137, capabilities, and rootless containers."
2. There is no container in the kernel · 3. Namespaces **Code** (`bash`: `unshare` + `text`) · 4. Seeing them in `/proc/<pid>/ns` · 5. cgroups v2: `memory.max`, `cpu.max` **Code** (`text`) · 6. OOM kill and exit 137 vs CPU throttling · 7. Capabilities and seccomp · 8. Rootless containers and the user namespace.

#### Group "Infrastructure as Code"

**I6. `ops-iac-basics`: "Infrastructure as Code" (order 6, intermediate, 15 min)**
Summary: "Describe servers, networks and databases in versioned files: imperative scripts versus declarative desired state, idempotency, the plan and apply loop, variables and outputs, and reviewing infrastructure like code."
2. The console-click server nobody can rebuild · 3. Imperative vs declarative · 4. A declaration **Code** (`hcl`, illustrative provider) · 5. Idempotency · 6. Plan, review, apply **Code** (`text`: plan output, illustrative) · 7. Variables and outputs per environment · 8. Tools named; IaC in the pipeline.

**I7. `ops-iac-state-drift`: "State, Drift & Blast Radius" (order 7, advanced, 16 min)**
Summary: "How an IaC tool knows what it manages: the state file, remote state and locking, drift from manual changes, importing existing resources, modules, and splitting state to limit the blast radius."
2. Two applies at once · 3. State maps declarations to real ids · 4. Remote state and locks · 5. Drift **Code** (`text`: plan showing drift) · 6. Import an existing database · 7. Modules **Code** (`hcl`) · 8. Split state by environment and layer.

**I8. `ops-immutable-infra`: "Immutable Infrastructure" (order 8, advanced, 15 min)**
Summary: "Stop patching servers in place: pets versus cattle, configuration drift and snowflake servers, baking images per release, replacing instances to deploy and roll back, and keeping state outside the instances."
Links: `#/system-design/stateless`.
2. The server that cannot be rebuilt · 3. Pets and cattle · 4. Configuration management and drift · 5. Bake an image per release · 6. Replace to deploy, replace to roll back · 7. State lives elsewhere · 8. When mutable is still fine.

### Module `ops-operations` (4 intermediate, 4 advanced)

#### Group "Observability"

**O1. `ops-logs`: "Logs in Production" (order 1, intermediate, 15 min)**
Summary: "Collect and use logs across servers: structured JSON lines, levels, request and trace ids, shipping logs from stdout to a central store, retention and cost, and keeping secrets and personal data out."
Links: `#/backend/logging`, `#/frameworks/ex-logging`.
2. `ssh` into each box to grep · 3. One JSON line per event **Code** (`json`) · 4. stdout to journald to an agent · 5. The shipping pipeline and its buffer · 6. Searching by request id **Code** (`text`) · 7. Volume, retention, sampling · 8. Redaction and personal data.

**O2. `ops-metrics-alerting`: "Metrics, Dashboards & Alerts" (order 2, intermediate, 16 min)**
Summary: "Watch a service with numbers: scraping metrics, labels and cardinality, RED and USE dashboards, alert rules on symptoms, routing pages and tickets, and avoiding alert fatigue."
Links: `#/backend/metrics-tracing`, `#/system-design/observability`.
2. Finding out from customers · 3. Pull vs push **Code** (`text`: a `/metrics` excerpt) · 4. Labels and cardinality · 5. A RED dashboard for the shop API · 6. An alert rule **Code** (`yaml`, Prometheus-style, labelled) · 7. Page or ticket: routing by severity · 8. Alert fatigue and pruning alerts.

**O3. `ops-tracing`: "Distributed Tracing & OpenTelemetry" (order 3, advanced, 16 min)**
Summary: "Follow one request across services: spans and traces, the traceparent header, head and tail sampling, the OpenTelemetry SDK and collector, and linking traces to logs and metrics."
Links: `#/backend/metrics-tracing`, `#/system-design/observability`.
2. Slow, but where? · 3. Traces and spans · 4. `traceparent` across a hop **Code** (`http`) · 5. Instrumenting the shop API **Code** (`ts`, a few lines) · 6. The collector: receive, process, export · 7. Head vs tail sampling · 8. Logs, metrics, traces joined by ids.

**O4. `ops-slos-error-budgets`: "SLOs, Error Budgets & Burn Rates" (order 4, advanced, 16 min)**
Summary: "Decide how reliable is reliable enough: SLIs as good-over-valid ratios, SLO targets and windows, the error budget and its policy, and multiwindow burn-rate alerts that page only when it matters."
Links: `#/system-design/observability`.
2. 100% is the wrong goal · 3. An SLI for `POST /orders` · 4. An SLO and its window · 5. The budget in minutes and requests · 6. Burn rate **Code** (`text`: the arithmetic) · 7. Multiwindow alerts **Code** (`yaml`) · 8. The error-budget policy.

#### Group "Reliability & Incidents"

**O5. `ops-incidents-postmortems`: "Incidents, On-Call & Postmortems" (order 5, intermediate, 16 min)**
Summary: "Handle an outage as a team: severities, the incident commander and other roles, mitigating before diagnosing, runbooks, communication, sustainable on-call, and blameless postmortems that lead to change."
Example: the `v1.5.0` checkout incident.
2. The page at 03:12 · 3. Severity and declaring an incident · 4. Roles: commander, ops, comms, scribe · 5. Mitigate first · 6. A runbook **Code** (`text`) · 7. Sustainable on-call · 8. The blameless postmortem **Code** (`text`: outline).

**O6. `ops-backups-dr`: "Backups & Disaster Recovery" (order 6, advanced, 16 min)**
Summary: "Prepare for losing data or a region: RPO and RTO targets, the 3-2-1 rule, logical and physical Postgres backups with point-in-time recovery, restore tests, DR strategies, and game days."
Links: `#/system-design/redundancy`, `#/system-design/replication`.
2. The `DELETE` without a `WHERE` · 3. RPO and RTO for the shop · 4. 3-2-1 and an immutable copy · 5. `pg_dump` vs base backup plus WAL **Code** (`bash`) · 6. Restore tests, timed · 7. DR strategies from backup-restore to active/active · 8. Game days.

#### Group "DevSecOps"

**O7. `ops-shift-left-security`: "Shift-Left Security" (order 7, intermediate, 15 min)**
Summary: "Build security into the pipeline: SAST, dependency and image scanning, secret and IaC checks, DAST, reading CVEs and CVSS scores, triage, and gates that block only what matters."
2. The audit before launch finds 400 issues · 3. Where each scanner sits in the pipeline · 4. SAST and SCA **Code** (`bash` + `text`: `npm audit` shape) · 5. Images and IaC scanning · 6. CVE, CVSS, reachability · 7. Triage and gate policy **Code** (`yaml`) · 8. Threat modelling at design time.

**O8. `ops-supply-chain`: "Software Supply Chain Security" (order 8, advanced, 16 min)**
Summary: "Protect what you build with and ship: dependency attacks, SBOMs in SPDX and CycloneDX, build provenance and SLSA, signing and verifying images, and a map of the whole DevOps track."
2. You ship code you never wrote · 3. Typosquatting, dependency confusion, compromised maintainers · 4. An SBOM **Code** (`json`: CycloneDX excerpt) · 5. Provenance and SLSA · 6. Sign and verify **Code** (`bash`, cosign shape) · 7. Pins and least privilege across the chain · 8. The track map: from commit to observed production.

## Tasks

Agents never run `npm run build`. Each task builds to `node_modules/.cache/devops-<task>`.

### Task 1: Wire the DevOps track (`implementer`, test-first; do first; blocks all others)

**Files:** `content/devops/_track.yaml` (new), `src/styles/tokens.css`, `src/styles/tokens.test.ts`, `src/ui/Icon.tsx`,
`src/ui/Icon.test.tsx`, `src/app/accent.ts`, `src/app/accent.test.ts`, `src/content-index/lesson-limits.ts`,
`src/content-index/content-lint.test.ts`, `src/mdx/rehype-code.ts`, `src/mdx/__fixtures__/devops-langs.mdx` (new),
`src/mdx/code-blocks.test.tsx`, `README.md`, `docs/authoring.md`, `CLAUDE.md` (only if Open question 5 is yes).
Read the Go wiring first (`git log --oneline -- content/go/_track.yaml` and `git show` of those commits). More than 4
files, but each change is one to five lines and they pass or fail together. If the user picked another colour or
position, use those values.

- [ ] **Failing tests first:**
  - `tokens.test.ts`: the `tracks` list in "track title colours" gains `'devops'`; add `describe('devops track
    colour')` expecting light `--track-devops` `#c43c4a`, `--track-text-devops` `#a32f3c`, dark both `#f08a92`.
  - `Icon.test.tsx`: `<Icon name="infinity" />` renders an `svg` (copy an existing lucide icon test).
  - `accent.test.ts`: `toBeGreaterThanOrEqual(10)` → `11`; leave `MODULE_ICONS` untouched.
  - `content-lint.test.ts`: add `'devops/ops-build-ci/x.mdx'` to the "allows 2 fences of 25 lines" `it.each`
    (line 101); in the Flow test add `devops/ops-foundations/x.mdx` flagged with `step 2 "Use state" has no <Flow>`
    (after line 213) and add DevOps to that test's name.
  - `code-blocks.test.tsx`: "ini, hcl and dockerfile fences are highlighted for the DevOps track", modelled on the Go
    test. Fixture `__fixtures__/devops-langs.mdx`: one `ini` fence (a short `shop-api.service`), one `hcl` fence (an
    `example_server` resource with a variable reference), one `dockerfile` fence (`FROM`, `COPY`, `RUN`, `USER`,
    exec-form `CMD`). Expect `pre.shiki[data-lang="ini"]`, `[data-lang="hcl"]`, `[data-lang="dockerfile"]`, each with
    more than 3 styled spans. (If Shiki reports the Dockerfile grammar as `docker`, assert the attribute the
    transformer really writes and note it for `docs/authoring.md`.)
- [ ] **Then make them pass:**
  - `tokens.css`: light `--track-devops: #c43c4a;` after `--track-go`, `--track-text-devops: #a32f3c;` after
    `--track-text-go`; dark `--track-devops: #f08a92;` and `--track-text-devops: #f08a92;` in the same places.
  - `Icon.tsx`: import `InfinityIcon` (not `Infinity`, which shadows the global), add `infinity: InfinityIcon` to
    `icons`.
  - `accent.ts`: `devops: 'infinity'` after `go` in `TRACK_ICONS`.
  - `lesson-limits.ts`: regex `/^(frameworks|system-design|testing|typescript|python|rust|go|devops)[\\/]|[\\/]design-patterns[\\/]/`;
    doc comment "… Python, Rust, Go and DevOps tracks …".
  - `rehype-code.ts`: `CODE_LANGS` gains `'ini'`, `'hcl'`, `'dockerfile'` (after `'toml'`). If one fails under the
    JavaScript regex engine, remove it, keep the others, and report.
  - `content/devops/_track.yaml` as in "Track file". No other track's `order` changes.
- [ ] **Docs:** `README.md` line 3 "ten tracks" → "eleven tracks", and after the Testing bullet:
  `- **DevOps**: shipping and running the shop API: culture and DORA metrics, Linux and networking, CI, release strategies, config and secrets, cloud, containers and IaC, observability, incidents and supply-chain security`.
  `docs/authoring.md`: line 12 adds `devops`; line 377 "The Testing, TypeScript, Python, Rust, Go and DevOps tracks";
  line 499 adds `ini`, `hcl`, `dockerfile`; line 524 adds "DevOps lessons use the shop API as it runs in production
  (see "DevOps example rules")"; the code-language table gains
  `| DevOps | bash, yaml, ini (systemd units, env files), hcl (illustrative provider), dockerfile, json, sql, http, ts (the shop's own code), text |`;
  line 550 adds "DevOps `bash` passes `bash -n`, `yaml` parses"; a new `## DevOps example rules` section after "Go
  example rules" (5 bullets condensed from this plan's style sheet: the shop API in production and its fixed names
  and addresses; documentation-only domains and IP ranges; one concrete tool per topic, others named in a clause,
  illustrative HCL provider; illustrative numbers labelled, no benchmarks or prices; `${{ }}`, `<`, `*`, `~` and
  square brackets in backticks); checklist line 673 adds DevOps. `CLAUDE.md` (only if confirmed): line 4 "Eleven
  tracks (Generic CS, Frontend, Backend, System Design, TypeScript, Python, Rust, Go, Frameworks & Libraries,
  Testing, DevOps)"; the Flow rule adds DevOps; the running-examples sentence adds "DevOps ships, runs and observes
  the shop API".
- [ ] **Test:** `npx vitest run src/styles src/ui src/app src/content-index src/mdx`; `npx tsc -b --noEmit`;
  `npm run lint`; `npx vite build --outDir node_modules/.cache/devops-1 --emptyOutDir` (DevOps shows five empty
  "coming soon" modules, last on the home page).

### Tasks 2-11: Lessons (`lesson-writer`; all depend on Task 1; independent of each other, no shared files)

Each writer reads `CLAUDE.md`, `docs/authoring.md`, this plan's shared reference (style sheet, facts sheet, Flow and
MDX rules), its lessons' outlines, its **template**, and `frameworks/express/ex-production`,
`ex-configuration` and `ex-logging` (the shop API's production facts). It writes each lesson to its outline: same
slug, title, order, group, level, minutes and summary; 9 steps; learn list of 4-6; a `<Flow>` in every step; code
only where the outline says **Code** (never more than 2 per step, 25 lines, 80 characters). Writers create only
their own `content/devops/<module>/<slug>.mdx` files (plus scratch files under `node_modules/.cache/devops-<task>/`);
they never edit `_track.yaml`, docs, tests or another task's lessons. Check samples as Decision "Checking samples"
says and list unchecked ones in the report. Do not invent flags, keys or API names; when unsure, use a form the facts
sheet states or describe it in prose.

| Task | Files (`content/devops/…`) | Template | Advanced |
|---|---|---|---|
| 2 | `ops-foundations/ops-what-is-devops`, `ops-dora-metrics`, `ops-linux-processes`, `ops-files-permissions` | `system-design/shipping/cicd` | 0 |
| 3 | `ops-foundations/ops-shell-scripting`, `ops-systemd-services`, `ops-dns-ports`, `ops-proxies-tls` | `go/go-foundations/go-toolchain` | 0 |
| 4 | `ops-build-ci/ops-git-workflows`, `ops-commits-releases`, `ops-reproducible-builds`, `ops-artifacts` | `testing/automation-testing/tests-in-ci` | 0 |
| 5 | `ops-build-ci/ops-ci-pipelines`, `ops-ci-caching`, `ops-quality-gates`, `ops-ci-security` | `testing/automation-testing/tests-in-ci` | 1 |
| 6 | `ops-delivery/ops-cd-environments`, `ops-rolling-blue-green`, `ops-canary`, `ops-feature-flags` | `frameworks/express/ex-production` | 1 |
| 7 | `ops-delivery/ops-rollbacks-migrations`, `ops-twelve-factor`, `ops-config-environments`, `ops-secrets` | `system-design/security/encryption` | 1 |
| 8 | `ops-infrastructure/ops-cloud-basics`, `ops-shared-responsibility`, `ops-vms-containers`, `ops-images-layers` | `frameworks/express/ex-production` | 0 |
| 9 | `ops-infrastructure/ops-container-internals`, `ops-iac-basics`, `ops-iac-state-drift`, `ops-immutable-infra` | `go/go-foundations/go-how-go-compiles` | 3 |
| 10 | `ops-operations/ops-logs`, `ops-metrics-alerting`, `ops-tracing`, `ops-slos-error-budgets` | `system-design/reliability/observability` | 2 |
| 11 | `ops-operations/ops-incidents-postmortems`, `ops-backups-dr`, `ops-shift-left-security`, `ops-supply-chain` | `system-design/reliability/redundancy` | 2 |

Links between tasks use the fixed slugs in this plan, so a lesson may link one another task is still writing.

**Test per task:**
- `npx vitest run src/content-index` (Flow on every step, code limits, StepMeta, learn steps, brace sets);
- `node scripts/check-flows.mjs <the task's files>` reports nothing;
- `npx vite build --outDir node_modules/.cache/devops-<task> --emptyOutDir`;
- in each file the number of `<Flow` equals the number of `^## ` lines;
- every `](#/…)` link points at an existing slug (`ls content/*/*/<slug>.mdx`) or a slug in this plan;
- bare syntax in prose: `grep -nE '\$\{\{|2>&1|<[a-z]+>|\*\.|~[0-9]|\[(Unit|Service|Install)\]' <files>` and check
  each hit is inside backticks, a code fence or a Flow prop;
- no real-looking domains or IPs: `grep -nE '[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+' <files>` hits only 10.x, 172.16-31.x,
  192.168.x, 127.0.0.1, 0.0.0.0 and the three documentation ranges; hostnames end in `example.com`, `example.org` or
  `.internal`.

**Waves (5 agents at most):** Task 1 first. Wave A: Tasks 2-6. Wave B: Tasks 7-11. Before Wave B, the orchestrator
reads `ops-ci-pipelines` (Task 5) and `ops-rolling-blue-green` (Task 6): Flow conventions for pipelines and
deployments, YAML split across steps within limits, `${{ }}` escaping, consistent shop host names and versions, and
the link-not-repeat discipline with System Design `cicd`. It passes fixes into the Wave B prompts. Then Verification
and the `reviewer`.

## Verification (after all tasks, one `tester` agent)

```bash
npm test
npx tsc -b --noEmit
npm run lint
npm run check:flows
npx vite build --outDir node_modules/.cache/devops-final --emptyOutDir   # never npm run build for agents
```

Plus: `ls content/devops/*/*.mdx | wc -l` gives 40; `grep -L "status: ready" content/devops/*/*.mdx` prints nothing;
`grep -l "level: advanced" content/devops/*/*.mdx | wc -l` gives 10; `grep -l "level: beginner" … | wc -l` gives 11;
`grep -c "<Flow" content/devops/*/*.mdx` equals each file's `^## ` count.

Manual check in `npm run dev` (orchestrator): the home page shows eleven cards ending with DevOps, and the grid lays
them out cleanly at 1280px and 390px. DevOps has the infinity icon and its crimson is clearly apart from Rust and
Testing in both themes. The 5 modules show their groups in order. Open `ops-what-is-devops`, `ops-systemd-services`,
`ops-ci-pipelines`, `ops-canary`, `ops-images-layers`, `ops-iac-basics` and `ops-slos-error-budgets`: every Flow plays
and steps; `bash`, `yaml`, `ini`, `hcl` and `dockerfile` blocks highlight; `text` blocks render plain; no `${{ }}`,
`<pid>`, `*.yml`, `~1.4.0` or `[Unit]` is swallowed or garbled in prose. Light and dark.

## Risks

- **Overlap with System Design, Backend, Express and Testing.** `cicd` already teaches rolling, blue/green, canary,
  flags and migrations in one step each; `observability` teaches SLOs and burn rates; `redundancy` teaches RTO/RPO and
  game days; `ex-production` teaches probes, shutdown and the Dockerfile. The reviewer reads each DevOps lesson's
  intro against its Scope line and flags any step that re-explains a linked lesson instead of building on it.
- **Staleness.** CI action versions, certificate lifetimes, DORA metric names, cloud product names and tool licences
  change. The facts sheet avoids numbers and current-product claims; the reviewer greps for years (`20[0-9]{2}`),
  `v[0-9]`, `days`, percentages and vendor names and checks each against the facts sheet.
- **Invented config.** systemd directives, GitHub Actions keys, HCL and Dockerfile syntax are easy to misremember.
  The YAML is parsed and `bash -n` runs per task; the reviewer reads every `ini`, `hcl` and `dockerfile` block and
  every Actions key against the facts sheet.
- **Security advice.** Wrong advice here causes real harm (secret handling, `pull_request_target`, permissions,
  firewall rules). The reviewer reads Tasks 5, 7 and 11 with that lens first.
- **Illustrative numbers mistaken for benchmarks.** DORA-style figures and canary error rates must be labelled as the
  shop team's own. The reviewer checks every number in Tasks 2, 6 and 10.
- **Highlighting.** A grammar may fail under Shiki's JavaScript regex engine, or `dockerfile` may resolve to the
  `docker` id; Task 1's fixture catches both. Fallback: `text`.
- **MDX traps.** `${{ secrets.X }}` in prose is a JSX expression (build crash or a brace-set test failure, caught);
  `*.yml` and `release/*` become italics and `~1.4.0` may strike through (not caught: per-task grep and manual check);
  `[Unit]` may become a link.
- **Running example drift.** Host names, ports, versions and env names must stay the same across 40 lessons and agree
  with the Express module. The style sheet fixes them; the reviewer greps for `api-[0-9]`, `:3000`, `v1\.[0-9]`,
  `DATABASE_URL` and stray names.
- **Colour.** Crimson sits between Rust orange and Testing pink; check both themes in the browser. A swap is a one-line
  `style(…)` follow-up in `tokens.css` and `tokens.test.ts`.
- **Eleven cards.** The home grid has been seen with ten; check the last row; fix in a separate `style(…)` change if
  needed (out of scope here).
- **Future modules.** If a later Docker module wants `ops-images-layers` or `ops-container-internals` to move into
  it, slugs stay and only links forward are added; do not move lessons between modules (URLs depend on the slug, not
  the module, but the lesson's place in the sidebar would change).
- **CLAUDE.md edits** wait for the user's answer to Open question 5.
