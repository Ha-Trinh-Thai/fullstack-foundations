# Docker Module Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a hands-on **Docker** module (`id: docker`, folder `content/devops/docker/`, slugs `docker-…`, 24 lessons
in 6 groups of 4) to the DevOps track, appended after `ops-operations`. Where the fundamentals lessons explain what a
container and an image *are*, this module is about *doing it* with Docker: the CLI, writing Dockerfiles, volumes and
networks, Compose, BuildKit and registries, hardening, debugging and running containers on a production host. Every
lesson ships, runs or fixes the **shop API (Express + `pg`) and its Postgres**. It is wired like Express: a sidebar
brand logo (`siDocker`) and a `--brand-docker` token.

**Out of scope:** re-teaching what `ops-vms-containers`, `ops-images-layers`, `ops-container-internals` (DevOps) and
`ex-production` (Express: multi-stage Dockerfile, probes, graceful shutdown) already own. Docker lessons link those
lessons in one sentence and go hands-on. Also out of scope: Kubernetes, Swarm, Nomad (named only, in the last lesson),
Podman/nerdctl beyond one clause, Docker Desktop extensions, paid Docker features, licence terms or pricing, and
`docker scout` beyond naming it. No new highlight languages, no track colour or order change, no change to `Flow`, the
reader, the content index or `lesson-limits.ts` (DevOps already needs a `<Flow>` on every step). No edits to lessons in
other tracks (an `ex-production` forward link is a follow-up). No `CLAUDE.md` edit (nothing in it changes).

**Tech stack:** MDX lessons with one `<Flow>` per step (`src/diagram/flow/Flow.tsx`); `content/devops/_track.yaml`
module `groups`; a simple-icons brand logo (`siDocker`, present in the installed `simple-icons`), as Express did in
`f9be0e2`; Shiki via `src/mdx/rehype-code.ts` (`bash`, `yaml`, `dockerfile`, `json`, `ini`, `ts` already enabled).

## Open questions

None that change what gets built. The user fixed the size (about 24 lessons, 6 groups) and the overlap rule (link and
go hands-on). Ids, slugs, placement and icon wiring follow `2026-12-18-devops-track.md` ("Future tool modules").

## Decisions

- **Module `docker`, title "Docker", appended after `ops-operations`; slugs `docker-<topic>`; links
  `#/devops/docker-<topic>`.** Fixed by the DevOps track plan; no `docker-` slug exists yet (checked: no
  `content/**/docker-*.mdx`).
- **24 lessons, 6 groups of 4, in learning order:** Containers & the CLI → Writing Dockerfiles → Data & Networking →
  Docker Compose → BuildKit, Registries & CI → Security & Production. Reason: Compose needs volumes and networks first;
  advanced builds, CI, hardening and production come last. Four per group gives one writer task per group with no
  shared files.
- **The user's 8 topic areas folded into 6 groups:** BuildKit/multi-platform joins registries & CI (all are "the
  build leaves the laptop"); security hardening joins debugging/production (all are "running it for real"). Build
  secrets sit with BuildKit (they are a BuildKit mount); runtime secrets sit with Compose.
- **`order` runs 1-24 across the module** (Express precedent: unique numbers keep the sidebar order unambiguous).
- **Levels:** 6 beginner (`docker-engine-first-run`, `docker-container-lifecycle`, `docker-ports-env`,
  `docker-logs-exec-inspect`, `docker-dockerfile-instructions`, `docker-compose-basics`), 12 intermediate, 6 advanced
  (`docker-exposure-firewall`, `docker-multi-platform`, `docker-runtime-hardening`, `docker-image-security`,
  `docker-debugging`, `docker-production-host`) = 25%, like the fundamentals.
- **Overlap: link, then go hands-on.** Concepts owned elsewhere (see the Scope line of every outline): OCI manifest,
  layers, copy-on-write, tags vs digests, base-image size → `ops-images-layers`; namespaces, cgroups, OOM and 137,
  capabilities, rootless *concept* → `ops-container-internals`; VM vs container, Desktop's Linux VM →
  `ops-vms-containers`; the two-stage Dockerfile, `/healthz` vs `/readyz`, the `SIGTERM` drain → `ex-production`;
  signals and exit codes → `ops-linux-processes`; CI basics and caching → `ops-ci-pipelines`, `ops-ci-caching`;
  secrets policy → `ops-secrets`; scanning, SBOM, signing → `ops-shift-left-security`, `ops-supply-chain`. A Docker
  lesson may restate such a fact in **one sentence** with the link, never a step.
- **Highlighting: no new languages.** Commands in `bash` (prompt-free, one command per line, `\` continuations to stay
  under 80 characters), output in `text`. `console` is not highlighted (it would render plain, like `text`, and the
  DevOps track already uses the `bash` + `text` pair), so no reason to add it. `.dockerignore` content is `text`;
  `compose.yaml` is `yaml`; `daemon.json` is `json`; Dockerfiles are `dockerfile` (fixture-tested in
  `src/mdx/__fixtures__/devops-langs.mdx`); env files `ini`; the shop's own code `ts`. This lifts the DevOps plan's
  "one `dockerfile` per lesson outside `ops-images-layers`" limit for this module only: up to 2 blocks per step as
  everywhere.
- **Brand colour: `--brand-docker` light `#1d63ed`, dark `#2496ed`.** `#2496ed` is the simple-icons colour for
  Docker; it reaches about 4.9:1 on the dark `--sheet` but only about 2.6:1 on the light `--paper`, so light uses
  Docker's deeper brand blue `#1d63ed` (about 4.6:1 on `--paper`, hand-computed). The existing "reach 3:1" test proves
  both; if `#1d63ed` fails it, darken in steps of the same hue until it passes and report the value. Same pattern as
  React (`#0a7ea4` light, `#61dafb` dark).
- **One canonical shop Dockerfile for the whole module** (style sheet below), built up across Group 2 and reused
  unchanged by later groups. Reason: 24 lessons must not show 24 slightly different Dockerfiles.
- **Health check without curl:** `node:22-slim` ships no `curl` or `wget`, so the image's `HEALTHCHECK` runs a 4-line
  `src/healthcheck.ts` (compiled to `dist/healthcheck.js`) that calls `/healthz` with Node's global `fetch`. Reason: a
  long `node -e` string breaks the 80-character limit, and installing curl adds a package to patch.
- **Runtime secrets from files:** Compose `secrets` mount at `/run/secrets/<name>`; the shop reads
  `JWT_SECRET_FILE` when set (a short addition to `ex-configuration`'s `loadConfig`, shown once in
  `docker-compose-config-secrets`) and Postgres uses its documented `POSTGRES_PASSWORD_FILE`. Reason: env vars show
  in `docker inspect`; files do not.
- **Postgres image pinned to `postgres:17`, data at `/var/lib/postgresql/data`.** Reason: the official image changed
  its data-directory layout from major 18 (see facts sheet); pinning 17 keeps the classic path that most docs show.
  One sentence in `docker-postgres` says "newer majors change the path; read the image's docs before upgrading".
- **Migration command: `node dist/migrate.js` (illustrative path, said so).** The Express module never fixed a
  migration runner; `ops-twelve-factor` already uses an illustrative `dist/scripts/…` path.
- **Template per task** (table in Tasks): `devops/ops-infrastructure/ops-images-layers` (Dockerfiles with Flows),
  `go/go-foundations/go-toolchain` (commands and terminal output), `devops/ops-build-ci/ops-ci-pipelines` (YAML split
  across steps), `devops/ops-infrastructure/ops-container-internals` (bash + text, kernel-level advanced),
  `frameworks/express/ex-production` (the shop API's runtime facts).
- **Link edits in the fundamentals** (Task 8) run after the lessons exist, per the DevOps plan's rule ("end with one
  sentence pointing forward only once the module exists"). Three intros currently say "a later module" and become
  stale the moment this ships.
- **Checking samples.** Writers may not have Docker. They always run `bash -n` on every `bash` block and parse every
  `yaml`/`json` block with the repo's `yaml` package / `JSON.parse`. If `docker` is on `PATH` they also run
  `docker compose -f <scratch>/compose.yaml config -q` on Compose files and `docker build --check` on Dockerfiles in a
  scratch dir (no image pulls required for `--check` beyond the frontend; skip if it fails for network reasons).
  Everything else is checked against the facts sheet; unchecked snippets are listed in the report.

## Shared reference for all writers

The DevOps plan's style sheet, Flow and MDX rules apply unchanged (`docs/superpowers/plans/2026-12-18-devops-track.md`,
"Shared reference for all writers"): the shop API in production (`api-1` 10.0.1.11, `api-2` 10.0.1.12, `db-1`
10.0.2.21, `api.shop.example.com`, `registry.example.com/shop/shop-api:3f9c2a1`, digests `sha256:9b1e…`, Sam and
Priya as engineers, Ana as the customer), documentation-only names and IP ranges, illustrative numbers labelled, tools
named in a clause. Writers read it and `docs/authoring.md` "DevOps example rules". Additions for this module:

### Docker style sheet

- **Local names:** project folder and Compose project `shop-api`; services `api`, `db`, `migrate` (and in
  `docker-compose-dev` the profile `tools` with a `psql` service); hand-run containers `shop-api` and `shop-db`; network
  `shop-net` (hand-made) and `shop-api_default` (Compose's default); volume `pgdata`; local image tag `shop-api:dev`;
  registry image `registry.example.com/shop/shop-api` with tags `3f9c2a1`, `1.5.0`, `1.5`. Host port `3000:3000`; the
  container listens on `3000` on all interfaces.
- **Local database:** user `shop`, database `shop`, dev password `shop-dev-password` (dev only, said so),
  `DATABASE_URL=postgres://shop:shop-dev-password@db:5432/shop` inside Compose (`@shop-db:5432` on `shop-net`,
  `@localhost:5432` from the host when the port is published). Env file `.env` (git-ignored, also in `.dockerignore`)
  with `NODE_ENV`, `PORT`, `DATABASE_URL`, `JWT_SECRET`, `LOG_LEVEL`; `.env.example` is committed.
- **The canonical Dockerfile** (writers show it in parts, each block 25 lines or fewer, and never contradict it):

  ```dockerfile
  # syntax=docker/dockerfile:1
  FROM node:22-slim AS base
  WORKDIR /app
  COPY package.json package-lock.json ./

  FROM base AS deps
  RUN --mount=type=cache,target=/root/.npm npm ci

  FROM deps AS build
  COPY tsconfig.json ./
  COPY src ./src
  RUN npm run build

  FROM build AS test
  RUN npm run lint && npm test

  FROM base AS runtime
  ENV NODE_ENV=production
  RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev
  COPY --from=build /app/dist ./dist
  USER node
  EXPOSE 3000
  HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --retries=3 \
    CMD ["node", "dist/healthcheck.js"]
  CMD ["node", "dist/server.js"]
  ```

  Group 2 builds it up: `docker-dockerfile-instructions` uses the packaging Dockerfile from `ops-images-layers`
  (linked, not repeated) plus the `syntax` line and `LABEL`s; `docker-multi-stage` introduces `base`/`deps`/`build`/
  `test`/`runtime` (cache mounts appear there as plain `RUN npm ci` and gain `--mount=type=cache` in
  `docker-buildkit-cache`); `docker-pid1-healthcheck` adds `HEALTHCHECK`. `docker-multi-platform` adds
  `--platform=$BUILDPLATFORM` to `build` only; `docker-image-security` shows a distroless runtime stage as an
  alternative. `src/healthcheck.ts`:

  ```ts
  const port = process.env.PORT ?? '3000';
  fetch(`http://127.0.0.1:${port}/healthz`)
    .then((res) => process.exit(res.ok ? 0 : 1))
    .catch(() => process.exit(1));
  ```

- **The canonical `.dockerignore`** (`text` fence): `node_modules`, `dist`, `.git`, `.env`, `.env.*` with
  `!.env.example`, `coverage`, `*.log`, `Dockerfile`, `compose*.yaml`, `.github`.
- **The canonical `compose.yaml`** (base file): services `db` (`postgres:17`, env `POSTGRES_USER`, `POSTGRES_DB`,
  `POSTGRES_PASSWORD_FILE` or a dev password, volume `pgdata:/var/lib/postgresql/data`, healthcheck
  `["CMD-SHELL", "pg_isready -U shop -d shop"]`), `migrate` (same image as `api`, `command: ["node",
  "dist/migrate.js"]`, `depends_on: db: condition: service_healthy`), `api` (`build: { context: ., target: runtime }`
  plus `image: shop-api:dev`, `ports: ["3000:3000"]`, `env_file: .env`, `depends_on` `db` healthy and `migrate`
  `service_completed_successfully`, `restart: unless-stopped`); top-level `volumes: { pgdata: {} }`. Each lesson
  shows only the part it teaches.
- **Flow node kinds for Docker:** you, Sam or Priya, a laptop (`client`); the `docker` CLI (`client`, sub `CLI`);
  `dockerd`, BuildKit, containerd/runc, a CI job (`worker`); a container (`server`, container name as label, image as
  `sub`); an image, a registry, a volume, the build cache, Postgres (`db`); a Dockerfile, `compose.yaml`,
  `.dockerignore`, `daemon.json` (`plain`, file name as label); a host firewall, Docker Hub, the internet, a secret
  file (`external`); the idea of the lesson (the cache mount, the healthcheck, the image index, `--read-only`) is
  `pattern`. Zones: a host (`api-1`), a Docker network (`shop-net`), the Desktop VM, a build stage.
- **Docker MDX traps (in addition to the DevOps list):** Go templates (`--format '{{.State.ExitCode}}'`) and Compose
  interpolation (`${TAG:-dev}`) contain braces: backticks in prose, never in Flow labels or notes. Placeholders like
  `<container>` go in backticks. `$BUILDPLATFORM`, `$HOME` in backticks. In Flow strings write `docker stop`, never
  quotes inside quotes.

### Docker facts (state them this way; leave out anything not listed, or check it yourself; **[verify]** = uncertain, describe in prose rather than asserting specifics if you cannot confirm)

| Topic | Facts |
|---|---|
| Engine architecture | The `docker` CLI talks to the **Docker daemon** `dockerd` over a REST API, by default on the Unix socket `/var/run/docker.sock`. `dockerd` manages images, networks and volumes and hands containers to **containerd**, which uses **runc** (an OCI runtime) through a shim to create the process. `docker version` shows a Client and a Server section; `docker info` shows the storage driver, cgroup version, root dir `/var/lib/docker`. Docker Engine on Linux is open source (the Moby project). **Docker Desktop** on macOS and Windows runs the engine in a Linux VM (link `ops-vms-containers`). Podman and nerdctl offer a largely compatible CLI (one clause). No licence or pricing statements |
| Daemon access | The daemon runs as root by default; anyone who can reach the socket (members of the `docker` group, a container with the socket mounted) can start a privileged container and so is **root-equivalent on the host** |
| Image references | `node:22-slim` is short for `docker.io/library/node:22-slim` (Docker Hub, official images under `library/`). Full form `registry/namespace/repository:tag@sha256:…`. No tag means `:latest`. Docker Hub limits anonymous and free pulls: say "Docker Hub rate-limits pulls; check its current limits", no numbers. Mirrors and pull-through caches named |
| Running | `docker run [opts] image [command]`: pull if missing, create, start. `--rm` (delete on exit), `-d` (detached), `--name`, `-it` (interactive TTY), `-e KEY=value`, `--env-file .env`, `-p host:container` (`-p 3000:3000`, `-p 8080:3000`, `-p 127.0.0.1:3000:3000`), `-P` publishes every `EXPOSE`d port on a random host port (the one thing `EXPOSE` changes), `-v`/`--mount`, `--network`, `--user`, `--entrypoint`. `docker port shop-api`. Management form `docker container run` = `docker run`; `docker image ls` = `docker images`. `docker ps` (running), `docker ps -a` (all) |
| Lifecycle | States: created, running, paused, restarting, exited (and dead, rare). `docker stop` sends the image's stop signal (default `SIGTERM`), waits **10 s** by default (`-t`/`--time`, or `--stop-timeout` on `run`), then `SIGKILL`. `docker kill` sends `SIGKILL` (or `-s`). `docker rm` (`-f` kills first), `docker container prune`. `docker ps -a` shows `Exited (143) 5 seconds ago`. Exit codes: 0 ok, 1 app error, **125** `docker run` itself failed, **126** command cannot be invoked, **127** command not found, **137** = 128+9 `SIGKILL` (often the OOM killer; `docker inspect` `.State.OOMKilled` is `true` then), **143** = 128+15 `SIGTERM` |
| Restart policies | `--restart no` (default), `on-failure[:max-retries]`, `always`, `unless-stopped` (like `always`, but a container you stopped by hand stays stopped after a daemon restart). Restarts back off: the delay doubles from 100 ms, and resets once the container has run for 10 s. `docker inspect` `.RestartCount`. A restart policy reacts to the process exiting, not to a failing health check |
| Logs, exec, inspect | `docker logs shop-api` (`-f`, `--since 10m`, `--tail 50`, `-t`): the container's stdout and stderr, kept by the logging driver; works for stopped containers until they are removed. `docker exec -it shop-api sh` starts a **new process** in the running container's namespaces (it fails if the image has no shell). `docker inspect` prints JSON; `--format '{{.State.Status}}'`, `'{{json .State.Health}}'`, `'{{.Config.Env}}'`. `docker stats` (`--no-stream`), `docker top`, `docker cp`, `docker diff` (A/C/D of the writable layer), `docker events`, `docker system df`. `node:22-slim` (Debian slim) has `sh` and `bash` but **no `curl` or `wget`**, and do not rely on `ps` being present **[verify ps]** |
| Dockerfile | Parser directive `# syntax=docker/dockerfile:1` as the first line pins the Dockerfile frontend to the latest 1.x (optional, recommended). `FROM image AS name`; `ARG` before `FROM` only parameterises `FROM`. `COPY` (local files; `--chown=node:node`, `--from=stage`, `--chmod`); `ADD` also fetches URLs and unpacks local tar files, so prefer `COPY`. `RUN` shell form runs `/bin/sh -c`; one layer per `RUN`; for apt: `apt-get update && apt-get install -y --no-install-recommends … && rm -rf /var/lib/apt/lists/*` in one `RUN`. `ENV` persists into the image and containers; `ARG` exists only at build time but its value is recorded in `docker history` when used by a `RUN` (never for secrets). `USER`, `WORKDIR`, `EXPOSE` (documentation plus `-P`), `LABEL org.opencontainers.image.source=…` / `.revision=…` (OCI annotation keys), `STOPSIGNAL`, `HEALTHCHECK`. **`CMD` vs `ENTRYPOINT`**: with both in exec form, `CMD` supplies default arguments to `ENTRYPOINT`; `docker run image args` replaces `CMD`; `--entrypoint` replaces `ENTRYPOINT`. Shell form (`CMD node dist/server.js`) wraps in `/bin/sh -c`, so the shell is PID 1 and signals may not reach the app. Entrypoint scripts end with `exec "$@"`. `docker build --check` runs build checks without building **[verify availability: recent buildx]**; hadolint named |
| Build context and cache | `docker build -t shop-api:dev .`: the last argument is the **build context**, sent to the builder; `.dockerignore` (in the context root) excludes paths, `!` re-includes. `--progress=plain` prints every step and `CACHED` lines. The cache key of a step is its instruction plus its inputs: for `COPY`/`ADD` the content (checksums) of the copied files; a changed `ARG` value used by later steps; any change invalidates that step and every later one in the stage. `--no-cache` rebuilds all; `--pull` fetches a newer base for the tag. `docker history shop-api:dev` lists layers with the creating instruction and size (`--no-trunc` for full commands). Context, ordering theory and layers: link `ops-images-layers` |
| Multi-stage | Several `FROM … AS name` stages; `COPY --from=build /app/dist ./dist`; `COPY --from=<image>` also works. `docker build --target test .` builds up to that stage. With BuildKit, stages the target does not depend on are **skipped** and independent stages build **in parallel**. Only the final (or targeted) stage becomes the image |
| PID 1 and health | The container's main process is PID 1 in its PID namespace (link `ops-linux-processes`, `ops-container-internals`). `docker run --init` (Compose `init: true`) runs a tiny init (tini, shipped as `docker-init`) as PID 1, which forwards signals and reaps zombies. `HEALTHCHECK [--interval=30s --timeout=30s --start-period=0s --retries=3] CMD …` (those are the defaults; `--start-interval` exists on newer engines **[verify]**); `HEALTHCHECK NONE` disables an inherited one. Exit 0 = healthy, 1 = unhealthy. Status shows in `docker ps` (`Up 2 minutes (healthy)`) and `docker inspect` `.State.Health` (status `starting`, `healthy`, `unhealthy`, plus the last results). **Plain Docker does not restart an unhealthy container**; Compose `depends_on` conditions, Swarm and orchestrators act on it. Link `ex-production` for `/healthz` vs `/readyz` |
| BuildKit and buildx | BuildKit is the default builder for `docker build` since **Docker Engine 23.0** (2023) on Linux (Desktop earlier); `docker build` is then an alias for `docker buildx build`. Builds are a graph: parallel stages, skipped unused stages. `docker buildx ls` lists builders; the default `docker` driver uses the engine's image store; `docker buildx create --name ci --driver docker-container --use` starts BuildKit in a container, needed for multi-platform builds with the classic image store and for exporting cache to a registry or GitHub Actions. `docker buildx bake` (builds from a file) named only. `docker builder prune` clears build cache |
| Cache mounts and remote cache | `RUN --mount=type=cache,target=/root/.npm npm ci`: a persistent directory reused across builds on that builder, **not** stored in the image and not a layer (`/root/.npm` because the stage runs as root; the `node` user's cache is `/home/node/.npm`). Remote layer cache: `--cache-to type=registry,ref=registry.example.com/shop/shop-api:buildcache,mode=max` and `--cache-from type=registry,ref=…` (`mode=max` also caches intermediate stages); `type=inline` embeds cache metadata in the image; `type=gha` uses the GitHub Actions cache. Link `ops-ci-caching` for why runners start clean |
| Build secrets | `ARG` and `ENV` values and anything written to a layer stay in the image or its history, even if a later `RUN rm` deletes the file (layers are immutable). Secret mount: `RUN --mount=type=secret,id=npmrc,target=/root/.npmrc npm ci`, built with `docker build --secret id=npmrc,src=$HOME/.npmrc .`; the file exists only during that `RUN` and is not in any layer. An env source `--secret id=npm_token,env=NPM_TOKEN` exists in recent buildx **[verify]**. SSH: `RUN --mount=type=ssh …` with `docker build --ssh default .` for private Git dependencies. In GitHub Actions, `docker/build-push-action` has a `secrets:` input **[verify input name in its README]**. Link `ops-secrets` |
| Multi-platform | Platform strings `linux/amd64`, `linux/arm64`. A multi-platform image is an **image index** (manifest list) pointing to one manifest per platform; the runtime picks the host's. Running a wrong-arch image fails with `exec format error`. `docker run --platform linux/amd64` forces one (emulated if possible). Build: `docker buildx build --platform linux/amd64,linux/arm64 -t … --push .`; the classic image store cannot hold a multi-platform image locally, so push it, or use the containerd image store **[verify wording]**. Two ways: **emulation** with QEMU via binfmt (works for any Dockerfile, slow for heavy steps; Desktop has it set up; on Linux runners `docker/setup-qemu-action`) or **cross-building**: `FROM --platform=$BUILDPLATFORM node:22-slim AS build` runs on the builder's native platform, with automatic args `BUILDPLATFORM`, `TARGETPLATFORM`, `TARGETOS`, `TARGETARCH` (declare `ARG TARGETARCH` in the stage to use it). Native addons (the shop's `argon2`) must be installed for the **target** platform, so `npm ci --omit=dev` stays in the target-platform runtime stage; `tsc` output is plain JavaScript, so the build stage can run natively. `argon2` ships prebuilt binaries for common platforms and otherwise compiles from source **[verify]**. `docker buildx imagetools inspect <ref>` lists the platforms |
| Volumes and mounts | Named volume: `docker volume create pgdata`, `-v pgdata:/var/lib/postgresql/data` or `--mount type=volume,src=pgdata,dst=/var/lib/postgresql/data` (stored under `/var/lib/docker/volumes`). Bind mount: `--mount type=bind,src="$PWD"/src,dst=/app/src` or `-v "$PWD"/src:/app/src`; `-v` creates a missing host path as a directory, `--mount` errors instead. `:ro` / `readonly`. tmpfs: `--tmpfs /tmp` or `--mount type=tmpfs,dst=/tmp` (memory only, gone on stop). A new empty named volume is populated from the image's files at that path; a bind mount hides them. Ownership: files keep numeric UIDs (the `node` user is UID 1000 in the official image), so a root-owned bind mount is not writable by `node`. `docker volume ls`, `inspect`, `rm`, `prune` (removes unused volumes: data loss); `docker rm -v` removes anonymous volumes. A `VOLUME` instruction creates anonymous volumes |
| Postgres image | Official `postgres` image. Env: `POSTGRES_PASSWORD` (required unless trust auth), `POSTGRES_USER`, `POSTGRES_DB`; `_FILE` variants (`POSTGRES_PASSWORD_FILE=/run/secrets/db_password`). Scripts (`*.sql`, `*.sh`) in `/docker-entrypoint-initdb.d` run **only when the data directory is empty** (first start). Data in `/var/lib/postgresql/data` for majors up to 17; **the image changed the data path layout from major 18** (it recommends mounting `/var/lib/postgresql`) **[verify; say "newer majors change the path, read the image docs"]**. Major upgrades are not automatic: a new major cannot read an old data dir (dump and restore, or `pg_upgrade`). `docker exec shop-db pg_isready -U shop -d shop`; `docker exec -it shop-db psql -U shop -d shop`; `docker exec shop-db pg_dump -U shop -d shop > shop.sql`; restore with `docker exec -i shop-db psql -U shop -d shop < shop.sql`. Link `ops-backups-dr` |
| Networks | Drivers `bridge` (default), `host`, `none` (and overlay, macvlan named only). Containers on the **default bridge** reach each other only by IP; a **user-defined bridge** (`docker network create shop-net`) gives built-in DNS: containers resolve each other by name and network alias via the embedded DNS server at `127.0.0.11`. `docker network connect`, `--network-alias`, one container on several networks. Inside a container `localhost` is the container itself. `--network host`: shares the host's network stack (no `-p` needed or used); a Linux feature, limited on Desktop **[verify, say "Linux"]**. `--network none`: loopback only. `--network container:shop-api` joins another container's network namespace. From a container to the host: `host.docker.internal` (Desktop built in; on Linux add `--add-host=host.docker.internal:host-gateway`). `getent hosts shop-db` works in Debian-based images |
| Published ports and firewalls | `-p 5432:5432` publishes on **all host interfaces** (0.0.0.0 and `::`) unless an IP is given (`-p 127.0.0.1:5432:5432`, `-p 10.0.1.11:3000:3000`). Docker implements publishing with its own packet-filter rules (iptables; nftables support is newer **[verify]**) and a `docker-proxy` process; those rules are evaluated before rules that front-ends such as ufw add to the INPUT chain, so **a published port can be reachable even though ufw "denies" it**. Docker's documented place for your own filtering is the `DOCKER-USER` chain. `docker network create --internal backend` makes a network with no route outside. Publish only the reverse proxy; keep the API and Postgres unpublished on internal networks. Link `ops-proxies-tls`, `ops-dns-ports` |
| Compose basics | Compose v2 is the `docker compose` CLI plugin (space, not hyphen). The Python `docker-compose` v1 is end-of-life and unsupported (2023). Default file `compose.yaml` (also reads `compose.yml`, and `docker-compose.yaml/.yml` for compatibility). Follows the **Compose Specification**; the top-level `version:` key is obsolete and only triggers a warning. Project name = folder name unless `-p` or top-level `name:`. Compose creates a network `<project>_default`; each **service name is a DNS name** on it (`db`). Keys: `services.<name>.image`, `build` (`context`, `dockerfile`, `target`, `args`), `ports`, `environment` (map or list), `env_file`, `volumes`, `networks`, `command`, `entrypoint`, `restart`, `healthcheck` (`test`, `interval`, `timeout`, `retries`, `start_period`), `depends_on`, `init`, `user`, `read_only`, `cap_drop`, `cap_add`, `security_opt`, `tmpfs`, `stop_grace_period` (default 10 s), `profiles`, `secrets`, `deploy.resources.limits` (`memory`, `cpus`; applied by `docker compose` outside Swarm **[verify]**; `mem_limit`/`cpus` also exist). Top-level `volumes`, `networks`, `secrets`, `configs`. Commands: `up -d`, `up --build`, `down` (`-v` also removes named volumes), `ps`, `logs -f api`, `exec db psql -U shop`, `run --rm api …` (one-off container), `build`, `pull`, `restart`, `config` (prints the merged, interpolated file) |
| Compose startup | Short `depends_on: [db]` only orders **start**, it does not wait for readiness. Long form: `depends_on: { db: { condition: service_healthy } }`; conditions `service_started`, `service_healthy`, `service_completed_successfully` (for a one-off job such as migrations); optional `restart: true` on a dependency **[verify]**. `pg_isready` healthcheck: `test: ["CMD-SHELL", "pg_isready -U shop -d shop"]`. Apps should still retry: a dependency can restart later |
| Compose files and dev loop | `compose.override.yaml` is merged automatically on top of `compose.yaml` when present; `-f a.yaml -f b.yaml` merges explicitly (later wins for single values; lists like `ports` are combined). Top-level `include:` pulls in other Compose files (recent Compose v2). `profiles: [tools]` services start only with `--profile tools` or when named. `docker compose watch` with `develop.watch` entries `{ action: sync, path: ./src, target: /app/src }`, `action: rebuild` (for `package.json`), `action: sync+restart`; needs a recent Compose v2 **[verify; say "a recent Compose v2", no version numbers]**. With a bind-mounted source folder, mask `node_modules` with an anonymous volume (`/app/node_modules`) so host modules do not hide the image's |
| Compose config and secrets | **Interpolation**: `${TAG:-dev}` (default if unset or empty), `${TAG?error}` in the Compose file, filled from the shell environment and the project's `.env` file (shell wins). This `.env` configures **Compose**; `env_file:` passes variables **into the container**; they are different mechanisms that both often use a file called `.env`. Container env precedence: `docker compose run -e` > `environment` > `env_file` > image `ENV`. Secrets: top-level `secrets: { jwt_secret: { file: ./secrets/jwt_secret.txt } }` (or `environment: VAR`), granted per service with `secrets: [jwt_secret]`, mounted read-only at `/run/secrets/jwt_secret`. Values in `environment` appear in `docker inspect`; files in `/run/secrets` do not |
| Runtime hardening | Run as non-root (`USER node`, `--user 1000:1000`). `--read-only` root file system plus `--tmpfs /tmp` for scratch. `--cap-drop ALL` then `--cap-add` only what is proven necessary (the API on port 3000 needs none). `--security-opt no-new-privileges:true` blocks gaining privileges via setuid binaries. Docker applies a default **seccomp** profile and an AppArmor/SELinux profile where available; do not disable them. Limits: `--memory 512m`, `--cpus 1.0`, `--pids-limit 200` (values illustrative). `--privileged` gives the container almost all host capabilities and devices: never for an app. Never mount `/var/run/docker.sock` into an app container. **Rootless mode** runs the daemon and containers as an unprivileged user (`dockerd-rootless-setuptool.sh install`) with some limits (for example binding ports below 1024 needs extra setup); `userns-remap` maps container root to a high host UID. Link `ops-container-internals` for capabilities, seccomp and user namespaces |
| Image security | Base choices: `node:22-slim` (Debian, the course default), `node:22-alpine` (musl libc; native addons and some tools differ), **distroless** `gcr.io/distroless/nodejs22-debian12` (no shell, no package manager; its entrypoint is node, so `CMD ["dist/server.js"]`; a `:nonroot` tag exists) **[verify current tag in the distroless README]**. Pin the base by digest (`FROM node:22-slim@sha256:…`) and update through PRs (Dependabot `package-ecosystem: "docker"`, Renovate). Rebuild on a schedule so base patches arrive even without code changes. Scanners: `docker scout` (named only), Trivy (`trivy image --severity HIGH,CRITICAL --exit-code 1 <ref>`), Grype named. BuildKit can attach **attestations**: `--sbom=true` and `--provenance=mode=max` (buildx adds a minimal provenance attestation by default when pushing **[verify]**). Signing: link `ops-supply-chain` (cosign) |
| Registries and CI | `docker login registry.example.com --username … --password-stdin` (never `-p` on the command line: shell history); credentials stored in `~/.docker/config.json` or a credential helper. `docker tag`, `docker push`; the push output ends with `digest: sha256:…`. `docker buildx imagetools create -t new-tag existing-ref` re-tags in the registry without pulling **[verify]**. Tag scheme for the shop: the commit SHA `3f9c2a1` on every build, `1.5.0` and `1.5` on release tags; never deploy `latest`. GitHub Actions: `docker/setup-buildx-action`, `docker/login-action`, `docker/metadata-action` (computes tags and OCI labels), `docker/build-push-action` (inputs `context`, `target`, `push`, `tags`, `labels`, `cache-from`, `cache-to`, `platforms`; output `digest`), `docker/setup-qemu-action`. Use `@v3` for setup-buildx, login and setup-qemu, `@v5` for metadata, `@v6` for build-push, and say "check each action's README for its current major version" **[verify majors]**; pin to commit SHAs per `ops-ci-security`. For GHCR, `GITHUB_TOKEN` with `packages: write` logs in; other registries via OIDC or a scoped token. Record the digest and promote it (link `ops-artifacts`, `ops-images-layers`) |
| Debugging | Order: `docker ps -a` (status, exit code) → `docker logs` (also of exited containers) → `docker inspect` (`.State.ExitCode`, `.State.OOMKilled`, `.State.Error`, `.RestartCount`, `.State.Health`) → `docker events` → look inside. Crash loops show `Restarting (1) 3 seconds ago`. Look inside a crashing image with `docker run --rm -it --entrypoint sh shop-api:dev`. Images without a shell: a **debug container** sharing namespaces, `docker run --rm -it --pid container:shop-api --network container:shop-api busybox` (sees the processes and network of `shop-api`). `docker debug` exists in Docker Desktop (named only) **[verify]**. Network checks from inside the namespace: `getent hosts db`, `nc -zv db 5432` (busybox has `nc`) |
| Production host | Default logging driver `json-file` **does not rotate by default**: set `"log-opts": { "max-size": "10m", "max-file": "3" }` (values illustrative) in `/etc/docker/daemon.json`, or use the `local` driver (rotates by default); `journald` also works; daemon-level changes apply to new containers only. `"live-restore": true` keeps containers running while `dockerd` restarts or upgrades (not with Swarm). Production Compose file: `image:` by digest, no `build:`, `restart: unless-stopped`, limits, healthcheck, hardening keys. Deploy per host: take it out of the balancer, `docker compose pull` then `docker compose up -d` (recreates changed services only), wait for healthy, put it back (link `ops-rolling-blue-green`). Rollback: the previous digest. Disk: `docker system df`, `docker image prune` (`-a` for all unused), `docker builder prune`. Docker on a host is started by systemd (`systemctl status docker`, link `ops-systemd-services`). When you need scheduling across hosts, self-healing on health, and rolling updates as a feature, you are looking at an orchestrator: Kubernetes, Nomad, Docker Swarm named only |
| `docker init` | `docker init` asks a few questions and writes a starter `Dockerfile`, `compose.yaml`, `.dockerignore` and a README for a project (named in one sentence in `docker-dockerfile-instructions`; available in Docker Desktop, availability on plain Engine installs **[verify]**). Review its output; it is a starting point |

## Track file change

Append to `modules:` in `content/devops/_track.yaml` (no other line changes except the `description`, which gains
", plus a hands-on Docker module" before the closing quote):

```yaml
  - id: docker
    title: "Docker"
    groups: ["Containers & the CLI", "Writing Dockerfiles", "Data & Networking", "Docker Compose", "BuildKit, Registries & CI", "Security & Production"]
```

## Lessons

Every step has one `<StepMeta short kind />` and one `<Flow>`. Each lesson has 9 steps: step 1 is a `problem`, step 9
the `recap`; the outline lists steps 2-8. **Code** marks a step with code (at most 2 blocks per step, 25 lines, 80
characters; `text` output is exempt from the width rule). Writers may adjust step titles; slugs, titles, orders,
groups, levels and summaries stay fixed. **Scope** is the boundary; **Links** must appear in the intro or the step that
needs them. Every lesson's recap ends with a "Next" link to the following lesson (the last one to the module map in its
own step 8).

### Group "Containers & the CLI" (Task 2)

**1. `docker-engine-first-run`: "Docker Engine & Your First Container" (order 1, beginner, 14 min)**
Summary: "What happens when you type docker run: the CLI talks to the dockerd daemon over its API, the daemon pulls an image and asks containerd and runc to start a process, Docker Desktop's Linux VM, and the shop API's first container."
Scope: the engine's parts and one run; lifecycle is 2, ports and env 3. Links: `#/devops/ops-vms-containers`,
`#/devops/ops-images-layers`, `#/devops/ops-container-internals`, `#/frameworks/ex-production`.
Intro: module opener (what the module assumes, the three fundamentals lessons and `ex-production` as prerequisites,
the shop API and Postgres as the running example, the six groups).
2. A README with twelve setup steps vs one command · 3. The parts: CLI → socket → `dockerd` → containerd → runc **Code**
(`bash` + `text`: `docker version` trimmed to Client/Server) · 4. Desktop vs Engine: the Linux VM · 5. What `docker run`
does: resolve `docker.io/library/…`, pull, create, start **Code** (`bash` + `text`: `docker run --rm node:22-slim node
--version`, output `v22.…`) · 6. Images on the host: `docker image ls`, `docker pull` **Code** (`bash` + `text`) · 7. The
shop API's first run: `-p 3000:3000 --env-file .env`, `/healthz` 200 but `/readyz` 503 because no Postgres yet
**Code** (`bash`) · 8. The socket is root: who may run `docker` (forward link `docker-runtime-hardening`).

**2. `docker-container-lifecycle`: "The Container Lifecycle" (order 2, beginner, 14 min)**
Summary: "Run, stop and remove containers on purpose: detached and named containers, the created, running and exited states, how docker stop sends SIGTERM then SIGKILL, exit codes, restart policies and cleaning up."
Scope: lifecycle commands; PID 1 and signal forwarding are 8. Links: `#/devops/ops-linux-processes`,
`#/frameworks/ex-production`, `#/devops/ops-immutable-infra`.
2. A terminal tied to a container · 3. `-d`, `--name shop-api` **Code** (`bash`) · 4. States and `docker ps -a`
**Code** (`text`) · 5. `docker stop`: `SIGTERM`, 10 s, `SIGKILL`; `-t 30` to cover the app's 10 s drain **Code**
(`bash`) · 6. Reading exit codes 0, 1, 137, 143 · 7. Restart policies and back-off **Code** (`bash`) · 8. `--rm`,
`docker rm`, `container prune`; replace, don't repair.

**3. `docker-ports-env`: "Ports & Environment Variables" (order 3, beginner, 14 min)**
Summary: "Reach the shop API in its container and configure it: publishing ports from host to container, why the app must listen on all interfaces, environment variables and env files, failing fast on missing config, and what docker inspect reveals."
Scope: `-p` and env basics; firewall exposure is 12, secrets 16 and 18. Links: `#/devops/ops-dns-ports`,
`#/frameworks/ex-configuration`, `#/devops/ops-config-environments`.
2. `curl localhost:3000` from the host fails · 3. The container has its own network namespace and `localhost` · 4. `-p
3000:3000`, `-p 8080:3000`, `docker port` **Code** (`bash` + `text`) · 5. Listening on 127.0.0.1 inside: unreachable
(Node's `listen(3000)` already binds all interfaces) · 6. `-e` and `--env-file` **Code** (`bash` + `ini`) · 7. A missing
`DATABASE_URL`: exit 1 and the log line (link `ex-configuration`) · 8. Env vars are visible in `docker inspect` **Code**
(`bash` + `text`, value shown as `…`) (forward links 16, 18).

**4. `docker-logs-exec-inspect`: "Logs, exec & inspect" (order 4, beginner, 14 min)**
Summary: "The everyday toolkit for a running container: docker logs with follow, since and tail, exec into a shell, inspect with format templates, stats and top for resources, and cp, diff and events."
Scope: everyday inspection of a healthy container; failure diagnosis is 23. Links: `#/frameworks/ex-logging`,
`#/devops/ops-logs`, `#/devops/ops-images-layers` (writable layer).
2. Where did the log file go? · 3. `docker logs -f --since 10m --tail 50` **Code** (`bash`) · 4. JSON lines and `jq`
**Code** (`bash` + `text`) · 5. `docker exec -it shop-api sh`: a new process in the same namespaces; slim images lack
tools · 6. `docker inspect --format` **Code** (`bash` + `text`) · 7. `docker stats --no-stream`, `docker top` **Code**
(`text`) · 8. `docker cp`, `docker diff`, `docker events`, `docker system df`.

### Group "Writing Dockerfiles" (Task 3)

**5. `docker-dockerfile-instructions`: "Dockerfile Instructions in Practice" (order 5, beginner, 15 min)**
Summary: "Write a Dockerfile instruction by instruction: FROM and the syntax line, COPY versus ADD, RUN in shell form, ENV versus ARG, USER, EXPOSE and LABEL, and how CMD and ENTRYPOINT combine."
Scope: instruction semantics; manifest, layers and cache order are `ops-images-layers` (link, do not repeat its
Dockerfile, show only changed lines). Links: `#/devops/ops-images-layers`, `#/frameworks/ex-production`.
2. The packaging Dockerfile from the fundamentals, line by line questions · 3. `FROM`, tags and the `syntax` directive
**Code** (`dockerfile`) · 4. `COPY` vs `ADD`, `--chown` · 5. `RUN`: shell form, `&&`, the apt pattern **Code**
(`dockerfile`) · 6. `ENV` vs `ARG` (and why neither holds secrets, forward link 18) · 7. `CMD` vs `ENTRYPOINT`, exec vs
shell form **Code** (`text` table of four combinations and what runs) · 8. `USER`, `EXPOSE` and `-P`, OCI `LABEL`s,
`docker init` in one sentence **Code** (`dockerfile`).

**6. `docker-build-context-cache`: "Build Context, .dockerignore & the Cache" (order 6, intermediate, 15 min)**
Summary: "Make builds small and quick: what the build context is, a .dockerignore for the shop API, reading build output and docker history, what busts the cache, and when to use no-cache and pull."
Scope: hands-on cache practice; the ordering rule itself is `ops-images-layers`. Links: `#/devops/ops-images-layers`,
`#/devops/ops-secrets`, `#/devops/ops-reproducible-builds`.
2. A 600 MB context for a 2 MB app (illustrative) **Code** (`text`: build output) · 3. The context and `.dockerignore`
**Code** (`text`) · 4. `docker build -t shop-api:dev .` with `--progress=plain` **Code** (`bash` + `text`: `CACHED`
lines) · 5. What invalidates a step · 6. `docker history` **Code** (`text`) · 7. `--no-cache`, `--pull` and stale bases ·
8. `COPY . .` that baked `.env` into an image: rotate, then ignore (link `ops-secrets`).

**7. `docker-multi-stage`: "Multi-Stage Builds" (order 7, intermediate, 15 min)**
Summary: "Build and ship in separate stages: the shop API's base, deps, build, test and runtime stages, copying files between stages, building one stage with target, keeping dev dependencies out, and comparing sizes."
Scope: extends `ex-production`'s two stages (link, restate in one sentence). Links: `#/frameworks/ex-production`,
`#/devops/ops-ci-pipelines`.
2. One stage carries the compiler into production · 3. Named stages, recap of the two-stage file · 4. `base`, `deps`,
`build` **Code** (`dockerfile`) · 5. A `test` stage: `docker build --target test .` in CI **Code** (`bash`) · 6. `COPY
--from` a stage or an image · 7. The `runtime` stage **Code** (`dockerfile`) · 8. Sizes from `docker image ls`
(illustrative) and what stayed behind **Code** (`text`).

**8. `docker-pid1-healthcheck`: "PID 1, Signals & HEALTHCHECK" (order 8, intermediate, 15 min)**
Summary: "Make the container stop cleanly and report its health: exec form versus a shell wrapper, entrypoint scripts that exec, --init as PID 1, matching grace periods, a HEALTHCHECK for /healthz without curl, and what unhealthy does not do."
Scope: Docker mechanics; signals and PID 1 theory are `ops-linux-processes`, probe design `ex-production`. Links:
`#/devops/ops-linux-processes`, `#/frameworks/ex-production`, `#/devops/ops-container-internals`.
2. `docker stop` always takes 10 s · 3. Exec form, and `exec "$@"` in an entrypoint script **Code** (`bash`) · 4. `--init`
and zombies · 5. Grace periods: 10 s drain vs 10 s default, `--stop-timeout`, `STOPSIGNAL` · 6. `HEALTHCHECK` with
`dist/healthcheck.js` **Code** (`ts` + `dockerfile`) · 7. Health states in `ps` and `inspect` **Code** (`bash` + `text`)
· 8. Docker does not restart unhealthy containers: who acts (forward link 14).

### Group "Data & Networking" (Task 4)

**9. `docker-volumes-mounts`: "Volumes, Bind Mounts & tmpfs" (order 9, intermediate, 15 min)**
Summary: "Keep data beyond a container's life: named volumes managed by Docker, bind mounts of host folders, tmpfs for scratch space, the --mount syntax, file ownership between host and container, and removing volumes safely."
Scope: mount types; Postgres specifics are 10. Links: `#/devops/ops-images-layers` (copy-on-write),
`#/devops/ops-files-permissions`.
2. The data vanished with the container · 3. Named volumes **Code** (`bash` + `text`) · 4. Bind mounts; `-v` vs
`--mount` **Code** (`bash`) · 5. tmpfs for `/tmp` · 6. UIDs: `node` is 1000, the folder is root's · 7. Volume
lifecycle: anonymous volumes, `rm -v`, `prune` deletes data · 8. Backing up a volume with a throwaway container, and
why a database wants its own tool **Code** (`bash`).

**10. `docker-postgres`: "Running Postgres in a Container" (order 10, intermediate, 15 min)**
Summary: "Run the shop's Postgres with Docker: the official image and its environment variables, a named volume for the data directory, init scripts that run only once, pg_isready and psql through exec, dump and restore, and where production data belongs."
Scope: the image and operating it; Compose wiring is 13-14. Links: `#/frameworks/ex-postgres`,
`#/devops/ops-backups-dr`, `#/devops/ops-cloud-basics` (managed databases).
2. Installing Postgres on every laptop · 3. One command: `postgres:17`, env, `pgdata` **Code** (`bash`) · 4. Pin the
major; no automatic upgrades · 5. Init scripts run only on an empty data dir · 6. `pg_isready` and `psql` via exec
**Code** (`bash` + `text`) · 7. `pg_dump` out, restore in **Code** (`bash`) · 8. Containers for dev and CI; managed or
dedicated Postgres for production (`db-1`).

**11. `docker-networks`: "Container Networks & DNS" (order 11, intermediate, 15 min)**
Summary: "Connect the shop API to Postgres by name: the default bridge, user-defined networks with built-in DNS, why localhost fails between containers, aliases, host and none networks, and reaching the host from a container."
Scope: container-to-container networking; exposure to the outside is 12. Links: `#/devops/ops-dns-ports`,
`#/system-design/service-discovery`.
2. `ECONNREFUSED` to `localhost:5432` · 3. The default bridge: IPs, no names · 4. `docker network create shop-net`
**Code** (`bash`) · 5. Embedded DNS at 127.0.0.11 **Code** (`bash` + `text`: `getent hosts shop-db`) · 6. Aliases and
several networks per container · 7. `host`, `none`, `container:` · 8. `host.docker.internal` **Code** (`bash`).

**12. `docker-exposure-firewall`: "Published Ports, Firewalls & Proxies" (order 12, advanced, 16 min)**
Summary: "Decide what the internet can reach: how published ports become packet-filter rules, why they can bypass a firewall front-end like ufw, binding to one address, internal-only networks, and a reverse proxy container as the only public port."
Scope: exposure on a server; proxy and TLS design are `ops-proxies-tls`. Links: `#/devops/ops-proxies-tls`,
`#/devops/ops-dns-ports`.
2. Postgres on `api-1`, reachable from anywhere · 3. How `-p` works: rules and `docker-proxy` **Code** (`text`,
trimmed, labelled illustrative) · 4. ufw says deny, the port answers; the `DOCKER-USER` chain · 5. Bind to one
address **Code** (`bash`) · 6. `--internal` networks · 7. A proxy container on 443, the API on an internal network
**Code** (`text` table: container, networks, published) · 8. Check from outside: `ss -ltnp` and `nc -zv` from another
host.

### Group "Docker Compose" (Task 5)

**13. `docker-compose-basics`: "Compose: The Shop Stack in One File" (order 13, beginner, 15 min)**
Summary: "Describe the shop API and Postgres in one compose.yaml: services, images and builds, ports, environment, named volumes, the default project network, and the up, ps, logs and down commands."
Scope: the file and core commands; startup order is 14. Links: `#/devops/docker-networks`, `#/devops/docker-volumes-mounts`.
2. Five `docker run` lines in a README · 3. `compose.yaml` for `api` and `db` **Code** (`yaml`) · 4. Compose v2:
`docker compose`, `compose.yaml`, no `version:` · 5. `up -d`, `ps`, `logs -f api` **Code** (`bash` + `text`) · 6. Project
name, `shop-api_default`, `db` as a hostname · 7. Volumes; `down` vs `down -v` **Code** (`bash`) · 8. `build:` vs
`image:`, `build` and `pull`.

**14. `docker-compose-startup`: "Startup Order, Healthchecks & Migrations" (order 14, intermediate, 15 min)**
Summary: "Start the stack in the right order: what depends_on really waits for, a pg_isready healthcheck, waiting for healthy services, a one-off migration service, docker compose run for admin tasks, and retrying anyway."
Scope: startup and one-off tasks; migration design is `ops-rollbacks-migrations`. Links:
`#/devops/ops-rollbacks-migrations`, `#/devops/ops-twelve-factor` (admin processes), `#/frameworks/ex-production`.
2. The API crashes before Postgres accepts connections · 3. Short `depends_on` orders starts only · 4. A healthcheck
for `db` **Code** (`yaml`) · 5. `condition: service_healthy` · 6. A `migrate` service and
`service_completed_successfully` **Code** (`yaml`) · 7. `docker compose run --rm` and `exec` **Code** (`bash`) · 8. Still
retry, and `restart: unless-stopped`.

**15. `docker-compose-dev`: "Compose for Development: Watch, Overrides & Profiles" (order 15, intermediate, 15 min)**
Summary: "Use Compose for a fast inner loop: compose.override.yaml merged on top, bind mounts versus compose watch with sync and rebuild, profiles for optional tools, several files, and docker compose config to see the result."
Scope: local development. Links: `#/frameworks/ex-project-setup`.
2. Rebuilding the image for every edit · 3. `compose.override.yaml` and merge rules **Code** (`yaml`) · 4. Bind mount +
`tsx watch`, and the `node_modules` mask · 5. `develop.watch`: `sync`, `rebuild`, `sync+restart` **Code** (`yaml`) ·
6. A `tools` profile with a `psql` service · 7. `-f` files and `include`; production without the override · 8. `docker
compose config` **Code** (`bash` + `text`).

**16. `docker-compose-config-secrets`: "Compose Configuration & Secrets" (order 16, intermediate, 15 min)**
Summary: "Configure the stack per environment without leaking credentials: interpolation from the project .env, env_file versus environment and their precedence, Compose secrets mounted as files, and reading JWT_SECRET from a file."
Scope: config and runtime secrets in Compose; build secrets are 18, secret policy `ops-secrets`. Links:
`#/devops/ops-config-environments`, `#/devops/ops-secrets`, `#/frameworks/ex-configuration`.
2. `POSTGRES_PASSWORD` committed in `compose.yaml` · 3. Interpolation and the project `.env` vs `env_file` **Code**
(`yaml`) · 4. Precedence · 5. Top-level `secrets`, `/run/secrets` **Code** (`yaml`) · 6. `POSTGRES_PASSWORD_FILE` and the
shop's `JWT_SECRET_FILE` **Code** (`ts`, at most 8 lines, labelled an addition to `loadConfig`) · 7. Why files beat env
vars · 8. `.env.example`, `.gitignore`, production values from the secret store.

### Group "BuildKit, Registries & CI" (Task 6)

**17. `docker-buildkit-cache`: "BuildKit, Buildx & Build Caches" (order 17, intermediate, 16 min)**
Summary: "Use the modern builder well: BuildKit as the default since Engine 23, buildx builders and drivers, parallel and skipped stages, cache mounts for npm, and exporting the build cache to a registry or to CI."
Scope: builder and caches; CI wiring is 20. Links: `#/devops/ops-ci-caching`, `#/devops/ops-images-layers`.
2. A clean CI runner rebuilds everything · 3. A graph, not a list: parallel and skipped stages · 4. `docker buildx ls`,
a `docker-container` builder **Code** (`bash` + `text`) · 5. Cache mounts for npm **Code** (`dockerfile`) · 6. Layer
cache vs cache mount · 7. Registry cache `mode=max` **Code** (`bash`) · 8. `type=gha`, `docker builder prune`, bake
named.

**18. `docker-build-secrets`: "Build Secrets & Private Dependencies" (order 18, intermediate, 15 min)**
Summary: "Install private packages without baking tokens into the image: why ARG and ENV leak into history and config, why deleting a file later does not help, secret and SSH mounts, passing secrets in CI, and checking an image for leaks."
Scope: build-time secrets; runtime secrets are 16. Links: `#/devops/ops-secrets`, `#/devops/ops-images-layers`.
2. `ARG NPM_TOKEN` in `docker history` **Code** (`text`) · 3. A later `rm` does not remove a layer · 4. The secret mount
**Code** (`dockerfile`) · 5. `docker build --secret` **Code** (`bash`) · 6. Secrets in CI (prose plus the facts sheet's
action input, marked "see the action's README") · 7. SSH mounts for private Git dependencies · 8. Checking an image:
`history --no-trunc`, the config, scanners.

**19. `docker-multi-platform`: "Multi-Platform Images" (order 19, advanced, 16 min)**
Summary: "Build one image name for amd64 servers and arm64 laptops: platforms and image indexes, exec format errors, emulation with QEMU versus cross-building with BUILDPLATFORM, native modules like argon2, and inspecting the result."
Scope: platforms; the canonical Dockerfile changes only in its `build` stage. Links: `#/devops/docker-buildkit-cache`,
`#/devops/ops-images-layers`.
2. `exec format error` on `api-1` · 3. Platforms and the image index **Code** (`bash` + `text`: `imagetools inspect`
trimmed) · 4. `--platform` on run and build · 5. Emulation: works, slow · 6. Cross-building the `build` stage **Code**
(`dockerfile`) · 7. Native addons: `argon2` installs in the target stage · 8. Build and push both platforms **Code**
(`bash`).

**20. `docker-registries-ci`: "Registries & CI: Build, Tag, Push" (order 20, intermediate, 16 min)**
Summary: "Ship the shop image from CI: image names and registries, logging in without long-lived passwords, a tagging scheme of commit SHA and version, a GitHub Actions job with the Docker actions, and recording and promoting the digest."
Scope: Docker-specific CI; pipeline basics `ops-ci-pipelines`, security `ops-ci-security`, promotion `ops-artifacts`.
Links: those three plus `#/devops/ops-images-layers`.
2. `docker push` from Sam's laptop · 3. Image names and Docker Hub limits **Code** (`text`) · 4. `docker login
--password-stdin`, helpers, tokens · 5. Tagging: SHA, `1.5.0`, `1.5`, never `latest` · 6. The `image` job, part 1:
buildx, login, metadata **Code** (`yaml`) · 7. Part 2: build-push with `gha` cache and the `digest` output **Code**
(`yaml`) · 8. Promote the digest, retention, re-tag without rebuilding.

### Group "Security & Production" (Task 7)

**21. `docker-runtime-hardening`: "Hardening Containers at Run Time" (order 21, advanced, 16 min)**
Summary: "Shrink what a broken-into container can do: a non-root user, a read-only file system with tmpfs, dropping all capabilities, no-new-privileges, memory, CPU and process limits, never privileged or the Docker socket, and rootless Docker."
Scope: the flags and Compose keys; kernel mechanisms are `ops-container-internals` (link, one sentence each). Links:
`#/devops/ops-container-internals`, `#/devops/ops-files-permissions`.
2. A dependency with remote code execution: what the attacker gets · 3. Non-root · 4. `--read-only` + `--tmpfs` **Code**
(`bash`) · 5. `--cap-drop ALL`, `no-new-privileges`, default seccomp **Code** (`bash`) · 6. Limits and exit 137 · 7. Never
`--privileged`, never the socket · 8. Rootless mode and `userns-remap`; the same in Compose **Code** (`yaml`).

**22. `docker-image-security`: "Secure Images: Bases, Scanning & Pinning" (order 22, advanced, 16 min)**
Summary: "Ship images with less to attack: slim, Alpine and distroless bases, pinning the base by digest and updating it on purpose, scheduled rebuilds, scanning with Trivy or Docker Scout, and SBOM and provenance attestations."
Scope: Docker practice; scanner theory and triage are `ops-shift-left-security`, signing `ops-supply-chain`. Links:
`#/devops/ops-shift-left-security`, `#/devops/ops-supply-chain`, `#/devops/ops-reproducible-builds`,
`#/devops/ops-images-layers`.
2. A CVE in a package the app never uses · 3. Slim, Alpine, distroless; a distroless runtime stage **Code**
(`dockerfile`) · 4. Pin by digest, update by PR **Code** (`dockerfile` line + `yaml` Dependabot) · 5. Scheduled rebuilds
· 6. Scanning in CI **Code** (`bash`) · 7. `--sbom` and `--provenance` attestations · 8. Signing and gates (links).

**23. `docker-debugging`: "Debugging Containers" (order 23, advanced, 16 min)**
Summary: "Find out why a container will not start, keeps restarting or cannot connect: exit codes and OOMKilled, crash loops and restart counts, logs of dead containers, overriding the entrypoint, debug containers that share namespaces, and network checks from inside."
Scope: diagnosis; the everyday commands are 4 (link, do not re-teach). Links: `#/devops/docker-logs-exec-inspect`,
`#/devops/ops-container-internals`, `#/devops/ops-linux-processes`.
2. `shop-api` restarting every few seconds · 3. Exit codes 125, 126, 127, 137, 143 **Code** (`text` table) · 4. `inspect`:
`OOMKilled`, `RestartCount`, `Health` **Code** (`bash` + `text`) · 5. Logs of a dead container; `--entrypoint sh` **Code**
(`bash`) · 6. No shell: a debug container sharing namespaces **Code** (`bash`) · 7. DNS and TCP from inside the API's
network namespace · 8. A debugging ladder.

**24. `docker-production-host`: "Docker in Production on One Host" (order 24, advanced, 16 min)**
Summary: "Run the shop API with Docker on api-1 and api-2: a production Compose file with pinned digests, restart policies and live-restore, log rotation, rolling one host at a time behind the balancer, rollbacks, disk hygiene, and where orchestrators begin."
Scope: single-host operations; release strategies are `ops-rolling-blue-green`. Links:
`#/devops/ops-rolling-blue-green`, `#/devops/ops-systemd-services`, `#/devops/ops-logs`, `#/devops/ops-immutable-infra`.
2. A disk full of logs at 03:00 · 3. The production Compose file **Code** (`yaml`) · 4. `daemon.json`: log rotation,
`live-restore` **Code** (`json`) · 5. Deploy one host at a time **Code** (`bash`) · 6. Rollback = the previous digest ·
7. Disk hygiene and updates · 8. When one host is not enough (orchestrators named) and the module map.

## Tasks

Agents never run `npm run build` (it writes `dist/`). Each task builds with
`npx vite build --outDir node_modules/.cache/docker-<task> --emptyOutDir`.

### Task 1: Wire the Docker module (`implementer`, test-first; do first; blocks all others)

**Files:** `content/devops/_track.yaml`, `src/app/accent.ts`, `src/app/accent.test.ts`, `src/ui/Icon.tsx`,
`src/ui/Icon.test.tsx`, `src/styles/tokens.css`, `src/styles/tokens.test.ts`, `README.md`, `docs/authoring.md`. More
than 4 files, but each change is one to four lines and they pass or fail together, as in the Express wiring
(`git show f9be0e2 --stat`; DevOps wiring `3da36a2`).

- [ ] **Failing tests first:**
  - `accent.test.ts`: the `MODULE_ICONS` `toEqual` gains `docker: 'docker'`; rename the test "framework and tool
    modules use their logo".
  - `Icon.test.tsx`: add `'docker'` to the brand `it.each` list.
  - `tokens.test.ts`: add `'docker'` to `brands` in "brand logo colours"; add
    `it('Docker is #1d63ed in light and #2496ed in dark')`.
- [ ] **Then make them pass:**
  - `Icon.tsx`: add `siDocker` to the `simple-icons` import (alphabetical) and `docker: siDocker` to `brands`.
  - `accent.ts`: `docker: 'docker'` after `nestjs` in `MODULE_ICONS`; doc comment "Modules that show their
    language, framework or tool logo …".
  - `tokens.css`: light `--brand-docker: #1d63ed;` after `--brand-nestjs`; dark `--brand-docker: #2496ed;` after the
    dark `--brand-nestjs`; extend the comment ("Docker: simple-icons blue in dark, its deeper brand blue in light").
    If the 3:1 test fails, darken the light value in the same hue until it passes and report it.
  - `content/devops/_track.yaml`: the module entry and description change in "Track file change".
- [ ] **Docs:** `README.md` DevOps bullet ends "…, incidents and supply-chain security, plus a hands-on Docker module".
  `docs/authoring.md` "DevOps example rules" gains one bullet: "The Docker module (`content/devops/docker/`, slugs
  `docker-`) is hands-on and links the container fundamentals instead of repeating them; commands in `bash`, output
  in `text`, `.dockerignore` in `text`, Compose in `yaml`, `daemon.json` in `json`."
- [ ] **Test:** `npx vitest run src/styles src/ui src/app src/content-index`; `npx tsc -b --noEmit`; `npm run lint`;
  `npx vite build --outDir node_modules/.cache/docker-1 --emptyOutDir` (the DevOps sidebar shows a sixth module
  "Docker" with the whale logo, "coming soon").

### Tasks 2-7: Lessons (`lesson-writer`; all depend on Task 1; independent of each other, no shared files)

Each writer reads `CLAUDE.md`, `docs/authoring.md`, the DevOps plan's shared reference, this plan's style sheet and
facts sheet, its lessons' outlines, its **template**, and `frameworks/express/ex-production`, `ex-configuration`,
`ex-logging` plus the fundamentals lessons its Scope lines link (to avoid repeating them). Each lesson: same slug,
title, order, group, level, minutes, summary; 9 steps; learn list of 4-6 items each pointing at the step that first
teaches it; a `<Flow>` in every step; code only where the outline says **Code**. Writers create only
`content/devops/docker/<slug>.mdx` for their own lessons (scratch files under `node_modules/.cache/docker-<task>/`);
they never edit `_track.yaml`, docs, tests or another task's lessons. Do not invent flags, keys or API names; anything
marked **[verify]** is described in prose or checked against the tool's docs, and listed in the report.

| Task | Lessons (`content/devops/docker/…`) | Template | Advanced |
|---|---|---|---|
| 2 | `docker-engine-first-run`, `docker-container-lifecycle`, `docker-ports-env`, `docker-logs-exec-inspect` | `go/go-foundations/go-toolchain` | 0 |
| 3 | `docker-dockerfile-instructions`, `docker-build-context-cache`, `docker-multi-stage`, `docker-pid1-healthcheck` | `devops/ops-infrastructure/ops-images-layers` | 0 |
| 4 | `docker-volumes-mounts`, `docker-postgres`, `docker-networks`, `docker-exposure-firewall` | `devops/ops-infrastructure/ops-container-internals` | 1 |
| 5 | `docker-compose-basics`, `docker-compose-startup`, `docker-compose-dev`, `docker-compose-config-secrets` | `devops/ops-build-ci/ops-ci-pipelines` | 0 |
| 6 | `docker-buildkit-cache`, `docker-build-secrets`, `docker-multi-platform`, `docker-registries-ci` | `devops/ops-build-ci/ops-ci-pipelines` | 1 |
| 7 | `docker-runtime-hardening`, `docker-image-security`, `docker-debugging`, `docker-production-host` | `devops/ops-infrastructure/ops-container-internals` | 4 |

Links between tasks use the fixed slugs above, so a lesson may link one that another task is still writing.

**Test per task:**
- `npx vitest run src/content-index` (Flow on every step, code limits, StepMeta, learn steps, brace sets);
- `node scripts/check-flows.mjs <the task's files>` reports nothing;
- `npx vite build --outDir node_modules/.cache/docker-<task> --emptyOutDir`;
- per file, the count of `<Flow` equals the count of `^## ` lines (outside fences);
- every `](#/…)` link points at an existing slug (`ls content/*/*/<slug>.mdx content/devops/docker/<slug>.mdx`) or a
  slug in this plan;
- bare syntax in prose: `grep -nE '\{\{|\$\{|2>&1|<[a-z-]+>|\*\.|~[0-9]' <files>` and check each hit is inside
  backticks, a code fence or a Flow prop (and never `{{` or `${` inside a Flow prop);
- addresses and names: `grep -nE '[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+' <files>` hits only private ranges, 127.0.0.1,
  127.0.0.11, 0.0.0.0 and the documentation ranges; hostnames end in `example.com`, `example.org` or `.internal`
  (container and service names such as `db` and `shop-db` are fine);
- samples: `bash -n` per `bash` block, `yaml` and `json` blocks parse, and (if Docker is installed) the Compose and
  Dockerfile checks from Decision "Checking samples".

### Task 8: Forward links from the fundamentals (`lesson-writer`; depends on Tasks 2-7 being merged)

**Files:** `content/devops/ops-infrastructure/ops-vms-containers.mdx`, `ops-images-layers.mdx`,
`ops-container-internals.mdx`, `content/devops/ops-build-ci/ops-artifacts.mdx`. Prose only; no step, Flow, code or
frontmatter change.

- `ops-vms-containers` line 33: replace "Tools such as Docker get their own treatment later; here the ideas are
  tool-agnostic." with a sentence linking [Docker Engine & Your First Container](#/devops/docker-engine-first-run); and
  after its final "Next" paragraph add one sentence: hands-on, the Docker module starts there.
- `ops-images-layers` line 31: replace "The tools themselves get their own module later." with a link to
  [Dockerfile Instructions in Practice](#/devops/docker-dockerfile-instructions); after the closing "Next" paragraph
  add one sentence linking [Multi-Stage Builds](#/devops/docker-multi-stage) and
  [BuildKit, Buildx & Build Caches](#/devops/docker-buildkit-cache).
- `ops-container-internals` line 31: replace "A later module on Docker covers the tooling itself." with a link to
  [Hardening Containers at Run Time](#/devops/docker-runtime-hardening) (the flags that use these features); add one
  closing sentence linking [Debugging Containers](#/devops/docker-debugging).
- `ops-artifacts` line 153 ("Docker is shown here;"): append a link to
  [Registries & CI: Build, Tag, Push](#/devops/docker-registries-ci).

**Test:** `npx vitest run src/content-index`; `git diff --stat` shows only these 4 files with a few lines each; each
new link's slug exists in `content/devops/docker/`; `npx vite build --outDir node_modules/.cache/docker-8 --emptyOutDir`.

**Waves (5 agents at most):** Task 1 first. Wave A: Tasks 2, 3, 4, 5. Before Wave B the orchestrator reads
`docker-multi-stage` (Task 3) and `docker-compose-basics` (Task 5): the canonical Dockerfile and `compose.yaml` shown
in parts within limits, Flow conventions for the CLI, daemon and containers, `{{ }}`/`${ }` escaping, and the
link-not-repeat discipline against `ops-images-layers` and `ex-production`. It passes fixes into the Wave B prompts.
Wave B: Tasks 6, 7. Then Task 8, then Verification and the `reviewer`.

## Verification (after all tasks, one `tester` agent)

```bash
npm test
npx tsc -b --noEmit
npm run lint
npm run check:flows
npx vite build --outDir node_modules/.cache/docker-final --emptyOutDir   # agents never run npm run build
```

Plus: `ls content/devops/docker/*.mdx | wc -l` gives 24; `grep -L "status: ready" content/devops/docker/*.mdx` prints
nothing; `grep -l "level: advanced" content/devops/docker/*.mdx | wc -l` gives 6 and `level: beginner` gives 6; the
`order` values are 1-24 with no gaps or repeats; per file `grep -c "<Flow"` equals its `^## ` count; `grep -rn "later
module\|own module later\|treatment later" content/devops/ops-*` prints nothing. The orchestrator (not an agent) may
run `npm run build` once at the end.

Manual check in `npm run dev` (orchestrator): the DevOps track page lists six modules, Docker last, with the Docker
whale in the sidebar in light and dark (blue, readable on both papers). Docker's groups appear in the order above.
Open `docker-engine-first-run`, `docker-multi-stage`, `docker-networks`, `docker-compose-startup`,
`docker-multi-platform`, `docker-registries-ci` and `docker-runtime-hardening`: every Flow plays and steps; `bash`,
`dockerfile`, `yaml`, `json` and `ts` blocks highlight; `text` renders plain; no `{{.State.ExitCode}}`,
`${TAG:-dev}`, `<container>` or `*.log` is swallowed or garbled in prose; long commands wrap with `\` instead of
scrolling far. Follow the four new links from Task 8. Light and dark, 1280px and 390px.

## Risks

- **Overlap with the fundamentals and Express.** Three DevOps lessons and `ex-production` already teach layers, cache
  order, internals, the two-stage Dockerfile, probes and shutdown. The reviewer reads each Docker lesson against its
  Scope line and flags any step that re-explains instead of linking (most likely in `docker-dockerfile-instructions`,
  `docker-build-context-cache`, `docker-multi-stage`, `docker-pid1-healthcheck`, `docker-runtime-hardening`).
- **Docker facts drift fast.** Compose features (`watch`, `include`, `restart: true` on dependencies), buildx secret
  sources, `docker debug`/`docker init` availability, Docker action majors, the distroless tag, the Postgres 18 data
  path and nftables support are all marked **[verify]**. The reviewer greps for version numbers (`v[0-9]`,
  `[0-9]+\.[0-9]+`), "Desktop", action `@v` tags and each **[verify]** item, and checks them against the facts sheet's
  wording. No licence, pricing or rate-limit numbers anywhere.
- **Security advice with real consequences.** The ufw bypass and `DOCKER-USER`, `docker.sock`, `--privileged`,
  `docker` group, secrets in `ARG`/`ENV`, and `--password-stdin` must be stated exactly. The reviewer reads Tasks 4
  (`docker-exposure-firewall`), 6 (`docker-build-secrets`, `docker-registries-ci`) and 7 with that lens first.
- **Untestable samples.** Writers may have no Docker daemon; Dockerfiles and Compose files are checked by reading. The
  canonical Dockerfile and `compose.yaml` in this plan are the reference; deviations are bugs. If the orchestrator has
  Docker, it should run `docker build --target runtime` and `docker compose config` on the canonical files once.
- **Running-example consistency.** Container, service, volume and network names, the dev password, `DATABASE_URL`
  variants and image tags must match across 24 lessons and the fundamentals. The reviewer greps for `shop-db`,
  `shop-net`, `pgdata`, `DATABASE_URL=`, `registry.example.com` and `postgres:` and checks each against the style
  sheet.
- **New shop code.** `src/healthcheck.ts` and the `JWT_SECRET_FILE` branch are additions the Express module never
  showed. Each lesson that shows them says so in one sentence; neither contradicts `ex-configuration`'s zod schema
  (the file value still passes `JWT_SECRET: z.string().min(32)`).
- **Line width.** Docker commands with image references and flags easily pass 80 characters; the content test catches
  it, writers use `\` continuations.
- **MDX traps.** Go templates and Compose interpolation contain braces: in prose they crash the build or fail the
  brace-set test (caught); inside a Flow string they render literally but look wrong (not caught: per-task grep).
- **Brand colour.** `#1d63ed` is hand-computed at about 4.6:1 on the light paper; the existing contrast test is the
  arbiter. A swap is a one-line `style(…)` follow-up.
- **Stale fundamentals sentences.** Until Task 8 lands, three lessons say Docker comes "later"; ship Tasks 2-8
  together in one branch.
