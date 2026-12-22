# Kubernetes Module Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a hands-on **Kubernetes** module (`id: kubernetes`, folder `content/devops/kubernetes/`, slugs `k8s-…`,
24 lessons in 6 groups of 4) to the DevOps track, appended after `docker`. The Docker module ends where one host stops
being enough ("where orchestrators begin"); this module picks up there and teaches the fundamentals of running the
**shop API (Express + `pg`) and its Postgres** on a cluster: architecture and `kubectl`, workloads, Services and
networking, configuration and storage, scheduling and reliability, security and day-2 operations. Every lesson runs the
same image the Docker module builds. It is wired like Docker: a sidebar brand logo (`siKubernetes`) and a
`--brand-kubernetes` token.

**Out of scope:** re-teaching what the fundamentals, Express and Docker lessons own (containers, images, namespaces and
cgroups, the Dockerfile, `/healthz` vs `/readyz`, the `SIGTERM` drain, release-strategy theory, secret policy,
observability theory): Kubernetes lessons link those in one sentence and go hands-on. Also out of scope: installing a
cluster by hand (kubeadm, control-plane HA, etcd operations), cluster upgrades beyond draining a node, writing
operators or CRDs (named only), service meshes (named only), GitOps tools (Argo CD, Flux: named only), multi-cluster,
Windows nodes, cloud-vendor-specific resources (EKS, GKE, AKS named only), and any pricing or market claim. No new
highlight languages, no track colour or order change, no change to `Flow`, the reader, the content index or
`lesson-limits.ts`. No `CLAUDE.md` edit. Edits to other lessons are limited to the one-sentence forward links of Task 8.

**Tech stack:** MDX lessons with one `<Flow>` per step (`src/diagram/flow/Flow.tsx`); `content/devops/_track.yaml`
module `groups`; a simple-icons brand logo (`siKubernetes`, present in the installed `simple-icons`, hex `#326CE5`), as
Docker did in `d6843a9`; Shiki via `src/mdx/rehype-code.ts` (`bash`, `yaml`, `json`, `ts`, `dockerfile`, `ini` already
enabled; checked `CODE_LANGS`).

## Open questions

None that change what gets built. The user asked for "all the fundamentals"; size (24 lessons, 6 groups), ids, slug
prefix, placement and icon wiring follow the Docker module and `2026-12-18-devops-track.md` ("Future tool modules").

## Decisions

- **Module `kubernetes`, title "Kubernetes", appended after `docker`; slugs `k8s-<topic>`; links
  `#/devops/k8s-<topic>`.** Fixed by the DevOps track plan; no `k8s-` slug exists yet (checked).
- **24 lessons, 6 groups of 4, in learning order:** Cluster & kubectl → Workloads → Services & Networking →
  Configuration & Storage → Scheduling & Reliability → Security & Operations. Reason: objects and `kubectl` come before
  any workload; Services need running Pods; StatefulSets need PVCs, so they sit in the storage group, not with the
  other workloads; scheduling needs requests; RBAC, Pod Security, packaging and debugging assume everything before.
- **StatefulSets live in "Configuration & Storage", DaemonSets in "Workloads"** (with init containers and sidecars:
  "helpers before, beside and under your app"). Reason: a StatefulSet without `volumeClaimTemplates` teaches nothing,
  and DaemonSets need no storage.
- **`order` runs 1-24 across the module** (Docker and Express precedent).
- **Levels:** 6 beginner (`k8s-cluster-architecture`, `k8s-local-cluster-kubectl`, `k8s-objects-manifests`,
  `k8s-pods`, `k8s-deployments`, `k8s-services`), 12 intermediate, 6 advanced (`k8s-network-policies`,
  `k8s-statefulsets`, `k8s-scheduling-disruptions`, `k8s-rbac-serviceaccounts`, `k8s-pod-security-namespaces`,
  `k8s-debugging-observability`) = 25%, like Docker.
- **One concrete local cluster: kind** (Kubernetes in Docker). Reason: the reader has Docker from the previous module,
  kind runs multi-node clusters in containers, loads local images without a registry (`kind load docker-image`) and is
  what CI often uses. minikube, k3d and Docker Desktop's built-in Kubernetes are named in one clause. Production is a
  **managed cluster** `shop-prod` (provider unnamed; EKS, GKE, AKS named once in `k8s-cluster-architecture`).
- **Production Postgres stays outside the cluster** (`db-1.internal`, as in the fundamentals and
  `docker-production-host`); the in-cluster Postgres StatefulSet is for the kind cluster, dev and CI. Reason: consistency
  with `docker-postgres` ("managed or dedicated Postgres for production") and with every DevOps lesson that names
  `db-1`. `k8s-statefulsets` says why (backups, replication, upgrades) and names operators (CloudNativePG) in a clause.
- **Same names as Compose where possible:** the in-cluster Postgres is a StatefulSet and headless Service named `db`, so
  `DATABASE_URL=postgres://shop:shop-dev-password@db:5432/shop` is identical in Compose and kind. The JWT secret is
  mounted at `/run/secrets/jwt_secret` and read through `JWT_SECRET_FILE`, exactly as in
  `docker-compose-config-secrets`, so the shop's code does not change.
- **Graceful shutdown: no `preStop` hook for the shop.** `ex-production` already marks `/readyz` 503 and waits 5 s
  after `SIGTERM` before `server.close()`, with a 10 s hard timer; Kubernetes' default 30 s grace period covers it.
  `k8s-probes-lifecycle` explains the endpoint-removal race and shows a `preStop` sleep as the fix for apps that do not
  drain themselves.
- **Routing: Gateway API first, Ingress second.** Reason: Gateway API is GA and is where new work happens; the
  Ingress API is stable but frozen, and the community ingress-nginx controller was retired **[verify]**. The lesson
  still shows one Ingress, because readers will meet them in existing clusters.
- **Packaging: Kustomize for the shop's own manifests, Helm for installing third-party software.** Reason: Kustomize
  is built into `kubectl` (`-k`) and keeps plain YAML; Helm is how most off-the-shelf components ship. Until
  `k8s-helm-kustomize`, manifests live flat in `k8s/` and are applied with `kubectl apply -f k8s/`; that lesson moves them
  into `k8s/base` and `k8s/overlays/{dev,prod}` (a `kustomization.yaml` in a folder applied with `-f` fails, so the
  restructure happens only there).
- **Labels: `app: shop-api` as the selector** (short, keeps lines under 80 characters); the recommended
  `app.kubernetes.io/*` labels are explained once in `k8s-objects-manifests` and not used in selectors.
- **Resources (illustrative, the shop team's own):** requests `cpu: 250m`, `memory: 256Mi`; limit `memory: 512Mi`; no
  CPU limit (Burstable QoS). `k8s-resources-qos` shows the alternatives (CPU limit, Guaranteed) and their trade-offs
  rather than declaring one right.
- **Highlighting: no new languages.** Commands in `bash` (prompt-free, `\` continuations), output in `text`,
  manifests, kubeconfig, kind config, `kustomization.yaml` and Helm `values.yaml` in `yaml`; Helm templates in `yaml`
  (they highlight imperfectly but legibly; at most one template block in the module), `ts` only for the shop's code
  (none is new in this module).
- **Brand colour: `--brand-kubernetes` light `#326ce5` (official), dark `#5b8def`.** Hand-computed: `#326ce5` is
  about 4.0:1 on the light `--paper` (passes 3:1) but only about 3.2:1 on the dark `--sheet`, too close to the limit;
  `#5b8def` is the same hue (about 220°), about 4.8:1 on the dark `--sheet`. The existing "reach 3:1" test is the
  arbiter; if a value fails, adjust lightness in the same hue and report it. Inverse of Docker (official in dark,
  deeper in light), same pattern.
- **Template per task** (table in Tasks): the closest Docker lesson, since all 24 now exist and match this module's
  shape (hands-on, `bash` + `text` + `yaml`, link-not-repeat).
- **Link edits elsewhere** (Task 8) run after the lessons exist, per the DevOps plan's rule.
- **Checking samples.** Writers may not have a cluster. They always run `bash -n` on every `bash` block and parse
  every `yaml` block with the repo's `yaml` package (`parseAllDocuments` for multi-document blocks). If `kubeconform` is
  on `PATH`, they run `kubeconform -strict -summary` on each complete manifest saved in their scratch dir; if `kubectl`
  is on `PATH`, `kubectl kustomize <scratch>/overlays/dev` for Kustomize samples (no cluster needed). Helm templates
  are checked by reading. Unchecked snippets are listed in the report.

## Shared reference for all writers

The DevOps plan's style sheet, Flow and MDX rules apply unchanged (`docs/superpowers/plans/2026-12-18-devops-track.md`,
"Shared reference for all writers"), and so does the Docker plan's style sheet for everything image- and
Compose-related (`docs/superpowers/plans/2026-12-19-docker-module.md`: the canonical Dockerfile, `shop-api:dev`,
`registry.example.com/shop/shop-api:3f9c2a1`, digests `sha256:9b1e…`, the dev password, `JWT_SECRET_FILE`). Sam and
Priya are the engineers, Ana the customer. Writers read both and `docs/authoring.md` "DevOps example rules". Additions
for this module:

### Kubernetes style sheet

- **Clusters:** local kind cluster `shop` (context `kind-shop`; nodes `shop-control-plane`, `shop-worker`,
  `shop-worker2`; config file `kind.yaml` with one control-plane and two worker nodes). Production managed cluster
  `shop-prod` (context `shop-prod`; nodes `node-1`, `node-2`, `node-3` at 10.0.3.11-13, zones `zone-a`, `zone-b`,
  `zone-c` as illustrative `topology.kubernetes.io/zone` values). The API server is
  `https://k8s.shop.example.com:6443` when a URL is needed.
- **Namespace `shop`** in both clusters. Others when needed: `kube-system` (built-in), `gateway-system` (the gateway
  controller and the shared `Gateway`), `logging` (the log agent DaemonSet), `monitoring` (Prometheus, named only).
- **Workloads and objects:** Deployment `shop-api` (container `api`, label `app: shop-api`, 2 replicas in kind, 3 in
  prod, HPA min 3 max 10 in prod); Service `shop-api` (ClusterIP, port 80 → `targetPort: http`, the container port
  `3000` named `http`); ConfigMap `shop-api-config` (`NODE_ENV`, `PORT`, `LOG_LEVEL`); Secret `shop-api-secrets` (keys
  `database-url`, `jwt_secret`); ServiceAccount `shop-api`; StatefulSet and headless Service `db` (pod `db-0`,
  `volumeClaimTemplates` named `pgdata`, so PVC `pgdata-db-0`; Secret `db-credentials` with key `password`); migration
  Job `shop-migrate-3f9c2a1` (`node dist/migrate.js`, illustrative path as in Docker); CronJob `shop-cleanup` (nightly
  `node dist/cleanup-carts.js` deleting expired carts, illustrative path, said so); init container `wait-for-db`
  (`postgres:17`, `pg_isready -h db -U shop -d shop`); native sidecar `otel-collector` (illustrative, receives traces on
  `localhost:4318`; link `ops-tracing`); DaemonSet `log-agent` in `logging` (Fluent Bit named as the agent, image tag
  not given); Gateway `shop-gateway` in `gateway-system`, HTTPRoute `shop-api` for `api.shop.example.com`, TLS Secret
  `shop-tls` (cert-manager named); NetworkPolicies `default-deny`, `allow-gateway-to-api`, `allow-api-to-db`,
  `allow-dns`; HPA `shop-api` (target CPU 70%, illustrative); PDB `shop-api` (`maxUnavailable: 1`); Role
  `shop-deployer` bound to the CI ServiceAccount `ci-deployer`; ResourceQuota `shop-quota`, LimitRange `shop-defaults`.
- **Images:** kind uses `shop-api:dev` loaded with `kind load docker-image shop-api:dev --name shop` and
  `imagePullPolicy: IfNotPresent`; prod uses `registry.example.com/shop/shop-api@sha256:9b1e…` (by digest, link
  `docker-registries-ci`, `ops-artifacts`).
- **Repository layout:** `k8s/` with one file per object (`deployment.yaml`, `service.yaml`, `configmap.yaml`, …) until
  lesson 23; then `k8s/base/` and `k8s/overlays/dev/`, `k8s/overlays/prod/`.
- **Canonical Deployment** (reference only; writers show it in parts of 25 lines or fewer and never contradict it). The
  base, as `k8s-deployments` first shows it:

  ```yaml
  apiVersion: apps/v1
  kind: Deployment
  metadata:
    name: shop-api
    namespace: shop
    labels:
      app: shop-api
  spec:
    replicas: 2
    selector:
      matchLabels:
        app: shop-api
    template:
      metadata:
        labels:
          app: shop-api
      spec:
        containers:
          - name: api
            image: shop-api:dev
            ports:
              - name: http
                containerPort: 3000
            envFrom:
              - configMapRef:
                  name: shop-api-config
  ```

  What later lessons add to the pod spec, in this order: `env` with `DATABASE_URL` from `secretKeyRef`
  (`shop-api-secrets`/`database-url`) and `JWT_SECRET_FILE=/run/secrets/jwt_secret`, a `secret` volume with
  `items: [{key: jwt_secret, path: jwt_secret}]` mounted read-only at `/run/secrets` (`k8s-secrets`); `resources`
  (requests `cpu: 250m`, `memory: 256Mi`; limits `memory: 512Mi`) (`k8s-resources-qos`); `startupProbe` `httpGet
  /healthz port http` `periodSeconds: 2` `failureThreshold: 30`, `livenessProbe` `/healthz` `periodSeconds: 10`,
  `readinessProbe` `/readyz` `periodSeconds: 5` (`k8s-probes-lifecycle`); `topologySpreadConstraints` on
  `topology.kubernetes.io/zone`, `maxSkew: 1`, `whenUnsatisfiable: ScheduleAnyway` (`k8s-scheduling-disruptions`);
  `serviceAccountName: shop-api`, `automountServiceAccountToken: false` (`k8s-rbac-serviceaccounts`); pod
  `securityContext` `runAsNonRoot: true`, `runAsUser: 1000`, `runAsGroup: 1000`, `seccompProfile: {type:
  RuntimeDefault}` and container `securityContext` `allowPrivilegeEscalation: false`, `readOnlyRootFilesystem: true`,
  `capabilities: {drop: ["ALL"]}` plus an `emptyDir` at `/tmp` (`k8s-pod-security-namespaces`). The prod overlay
  removes `replicas` (the HPA owns it) and sets the image by digest.
- **Flow node kinds for Kubernetes:** you, Sam, Priya, a laptop, a CI job (`client`); `kubectl`, `helm` (`client`, sub
  `CLI`); the API server, scheduler, controller manager, a controller, kubelet, kube-proxy, CoreDNS, the HPA controller,
  a gateway controller (`worker`); a Pod (`server`, pod name as label, node or image as `sub`; short pod names such as
  `shop-api-7d9f…-x2k`); etcd, a PVC or PV, Postgres, the registry (`db`); a manifest or `kustomization.yaml`
  (`plain`, file name as label); the internet, a cloud load balancer, `db-1`, a secret store (`external`); the object
  the lesson is about (Deployment, Service, HPA, PDB, NetworkPolicy…) is `pattern`. Zones: a node (`shop-worker`,
  `node-2`), a namespace (`shop`), the control plane, a zone (`zone-a`).
- **Kubernetes MDX traps (in addition to the DevOps and Docker lists):** JSONPath (`-o jsonpath='{.status.phase}'`),
  Helm templates (`{{ .Values.image.tag }}`) and Go templates contain braces: backticks in prose, never in Flow labels
  or notes. Cron schedules (`0 3 * * *`, `*/15 * * * *`) in backticks (bare `*` becomes italics). Placeholders
  (`<pod>`, `<node>`) in backticks. Quantities such as `250m` and `256Mi` in backticks in prose. Multi-document YAML
  (`---` lines) is fine inside a fence but counts toward the 25-line limit. A YAML line starting with `#` is fine; never
  start a fence line with `## `.

### Kubernetes facts (state them this way; leave out anything not listed, or check it yourself; **[verify]** = uncertain, describe in prose rather than asserting specifics if you cannot confirm)

Version baseline: "Kubernetes 1.33 or newer" where a version matters. Do not quote the current release number. Label
newer features in prose ("stable since 1.33").

| Topic | Facts |
|---|---|
| Why orchestration | Kubernetes keeps a **desired state** (stored objects) and runs **controllers** in **reconciliation loops** that compare desired with actual and act on the difference: replace failed Pods, place Pods on nodes, roll out new versions, scale. You declare what you want; you do not script the steps. Originates from Google's Borg experience (one clause), a CNCF project. Link `docker-production-host` for where one host stops being enough |
| Control plane | **kube-apiserver**: the only component that talks to **etcd** (a consistent key-value store holding all objects); every client, controller and kubelet goes through it (REST over HTTPS, authn → authz → admission → stored). **kube-scheduler** assigns unscheduled Pods to nodes (filter, then score). **kube-controller-manager** runs the built-in controllers (Deployment, ReplicaSet, Job, node, EndpointSlice…). **cloud-controller-manager** talks to a cloud (load balancers, node lifecycle). Managed offerings (EKS, GKE, AKS, named only) run the control plane for you; you see nodes and the API |
| Nodes | **kubelet** (the node agent: watches the API for Pods bound to its node, starts them through the container runtime via the **CRI**, runs probes, reports status); a **container runtime** (containerd or CRI-O); **kube-proxy** (programs Service routing on the node; some CNI plugins such as Cilium replace it); a **CNI plugin** gives each Pod an IP (one flat Pod network: every Pod can reach every Pod unless a NetworkPolicy says otherwise). **CoreDNS** is the cluster DNS add-on. **dockershim was removed in 1.24**: Kubernetes no longer uses Docker Engine as a runtime, and images built with Docker run unchanged because they are OCI images (link `ops-images-layers`). `crictl` inspects containers on a node (named) |
| kind | `kind create cluster --name shop --config kind.yaml` (config `kind: Cluster`, `apiVersion: kind.x-k8s.io/v1alpha4`, `nodes: [{role: control-plane}, {role: worker}, {role: worker}]`); each node is a Docker container running the `kindest/node` image; kubeconfig context `kind-shop` is added and selected. `kind load docker-image shop-api:dev --name shop` copies a local image onto the nodes. `kind get clusters`, `kind delete cluster --name shop`. Default CNI kindnet; default StorageClass `standard` (local-path provisioner, node-local, `ReadWriteOnce`). LoadBalancer Services need an extra tool (cloud-provider-kind) **[verify]**; use `kubectl port-forward` locally instead. kindnet enforces NetworkPolicy in recent kind releases **[verify; otherwise say "use a CNI that enforces policies, such as Calico or Cilium"]**. metrics-server is not installed by default |
| kubectl and kubeconfig | Config in `~/.kube/config` or `$KUBECONFIG`: **clusters** (API URL, CA), **users** (credentials), **contexts** (cluster + user + default namespace). `kubectl config get-contexts`, `use-context kind-shop`, `set-context --current --namespace=shop`, `current-context`. Verbs: `get` (`-o wide`, `-o yaml`, `-w`, `-l app=shop-api`, `-n shop`, `-A`), `describe` (includes **Events**), `apply -f`, `delete`, `logs`, `exec -it … -- sh`, `port-forward svc/shop-api 8080:80`, `explain deployment.spec.strategy`, `api-resources`, `diff -f`, `edit`, `scale`, `rollout`, `set image`, `label`, `annotate`, `patch`, `wait`, `top`, `debug`, `auth can-i`, `cp`, `run`, `create`, `events`. kubectl supports one minor version of skew either way with the API server. Short names: `po`, `deploy`, `svc`, `cm`, `ns`, `pvc`, `sts`, `ds`. kubectx/kubens and k9s named only. Production contexts are a footgun: show the context in the prompt (named) |
| Objects and manifests | Every object has `apiVersion` (`v1`, `apps/v1`, `batch/v1`, `networking.k8s.io/v1`, `policy/v1`, `autoscaling/v2`, `rbac.authorization.k8s.io/v1`, `gateway.networking.k8s.io/v1`), `kind`, `metadata` (`name`, `namespace`, `labels`, `annotations`), `spec` (desired) and `status` (actual, written by controllers). **Labels** are identifying key-value pairs used by **selectors** (`app=shop-api`, set-based `env in (dev,prod)`); **annotations** hold non-identifying data (tools, change cause). Recommended labels `app.kubernetes.io/name`, `/instance`, `/version`, `/component`, `/part-of`, `/managed-by`. Names are unique per kind per namespace. **Declarative** `kubectl apply -f` (stores what you applied; repeated apply converges) vs **imperative** `kubectl create`/`run`/`scale` (fine for experiments, not for the record). `kubectl apply --server-side` (server-side apply, field managers, conflicts) stable since 1.22. `kubectl create deployment … --dry-run=client -o yaml` generates a starting manifest. `kubectl diff -f k8s/` shows what apply would change. **Owner references**: a ReplicaSet owns its Pods; deleting the owner garbage-collects them |
| Pods | The smallest deployable unit: one or more containers that share a **network namespace** (one IP, `localhost` between them), can share volumes, are scheduled together on one node. Pods are **ephemeral**: a deleted or evicted Pod is not resurrected; a controller makes a new one with a new name and IP. `restartPolicy`: `Always` (default), `OnFailure`, `Never`; the kubelet restarts containers in place on the same node. **Phases**: `Pending`, `Running`, `Succeeded`, `Failed`, `Unknown`. Container states `Waiting` (reasons `ContainerCreating`, `CrashLoopBackOff`, `ImagePullBackOff`, `ErrImagePull`, `CreateContainerConfigError`), `Running`, `Terminated` (reason `Completed`, `Error`, `OOMKilled`; exit codes as in Docker). Restart back-off starts at 10 s, doubles, caps at 5 minutes, resets after 10 minutes of running **[verify; a newer feature tunes it]**. `kubectl get pods` columns NAME READY STATUS RESTARTS AGE (`READY 1/1`). Bare Pods are for experiments; run apps with a controller. `kubectl run tmp --rm -it --image=busybox:1.36 --restart=Never -- sh` for a throwaway shell |
| Init containers and sidecars | `initContainers` run **one after another, each to completion**, before app containers start; a failing one is retried per the Pod's `restartPolicy`. **Native sidecars**: an init container with `restartPolicy: Always` starts before the app containers (in order), keeps running beside them, is restarted if it exits, and stops **after** the app containers at termination; stable since **1.33** (on by default since 1.29) **[verify]**. Before that, sidecars were ordinary extra containers with no start or stop ordering. Do not run database migrations in an init container of a multi-replica Deployment: every replica runs them, concurrently |
| DaemonSets | One Pod per (matching) node, added as nodes join and removed as they leave: log agents, node metrics exporters, CNI and storage node plugins. To run on control-plane nodes too, tolerate `node-role.kubernetes.io/control-plane:NoSchedule`. Rolling updates with `maxUnavailable` (default 1). Log agents read `/var/log/pods` (or `/var/log/containers`) through a `hostPath` volume, which Pod Security `baseline` forbids, so they run in their own namespace with a privileged-labelled policy |
| Deployments and ReplicaSets | A **Deployment** manages **ReplicaSets**; a ReplicaSet keeps N Pods matching its selector alive (each Pod gets a `pod-template-hash` label). Changing the Pod **template** creates a new ReplicaSet; changing only `replicas` does not. `spec.selector` is immutable after creation and must match the template labels. `kubectl scale deployment shop-api --replicas=3`; `kubectl get deploy,rs,pods -l app=shop-api`. Deleting a Pod: the ReplicaSet makes a replacement within seconds (self-healing). A Pod's name is `<replicaset>-<random>` |
| Rolling updates | `strategy.type`: `RollingUpdate` (default) or `Recreate` (all old Pods stop first: downtime; for apps that cannot run two versions). `maxSurge` and `maxUnavailable` default **25%** each (rounded up and down respectively). A new Pod counts as available once **Ready** for `minReadySeconds` (default 0). `progressDeadlineSeconds` default **600**: then the Deployment reports `Progressing=False` (reason `ProgressDeadlineExceeded`) but does **not** roll back by itself. `revisionHistoryLimit` default **10** old ReplicaSets. `kubectl set image deployment/shop-api api=registry.example.com/shop/shop-api:4a7d0e2` (or apply a changed manifest); `kubectl rollout status`, `history`, `undo` (`--to-revision=2`), `restart` (new Pods, same spec), `pause`/`resume`. `kubernetes.io/change-cause` annotation shows in `history`. Readiness gates the rollout: a new Pod that never becomes Ready stalls it while old Pods keep serving. Canary and blue-green theory: link `ops-rolling-blue-green`, `ops-canary`; Argo Rollouts and Flagger named |
| Jobs and CronJobs | **Job** (`batch/v1`): runs Pods to successful completion; `completions`, `parallelism`, `backoffLimit` (default **6**), `activeDeadlineSeconds`, `ttlSecondsAfterFinished` (cleanup); Pod `restartPolicy` must be `Never` or `OnFailure`. A Job's Pod template is immutable, so each release creates a new Job (`shop-migrate-3f9c2a1`). `kubectl wait --for=condition=complete job/shop-migrate-3f9c2a1 --timeout=120s`. **CronJob**: `schedule` in cron syntax, `timeZone: "Etc/UTC"` (stable since 1.27; without it the controller manager's zone applies), `concurrencyPolicy` `Allow` (default) / `Forbid` / `Replace`, `startingDeadlineSeconds`, `successfulJobsHistoryLimit` (default 3), `failedJobsHistoryLimit` (default 1), `suspend`. `kubectl create job manual-cleanup --from=cronjob/shop-cleanup` runs one now. A CronJob may occasionally start a Job twice or skip one: make jobs idempotent. Migration discipline: link `ops-rollbacks-migrations` (expand/contract) |
| Services | A **Service** gives a set of Pods (chosen by `selector`) one stable virtual IP and DNS name; traffic is spread across **Ready** Pods only. `port` (the Service's), `targetPort` (the container's; a name such as `http` or a number), `protocol` TCP default. Types: **ClusterIP** (default, in-cluster only), **NodePort** (also a port on every node, default range 30000-32767), **LoadBalancer** (also asks the cloud for an external load balancer through the cloud controller), **ExternalName** (a DNS CNAME to an outside name, no proxying). Backends are tracked in **EndpointSlices** (`discovery.k8s.io/v1`; `kubectl get endpointslices -l kubernetes.io/service-name=shop-api`); the old `Endpoints` API is deprecated (since 1.33) **[verify]**. **kube-proxy** programs the routing (iptables mode by default; nftables mode stable in recent releases **[verify]**; ipvs named, deprecated **[verify]**). A Service with a wrong selector has **no endpoints** and connections fail. `kubectl port-forward svc/shop-api 8080:80` for local access. `externalTrafficPolicy: Local` and session affinity named only |
| DNS | CoreDNS serves `<service>.<namespace>.svc.cluster.local` (cluster domain `cluster.local` by default). A Pod's `/etc/resolv.conf` has `search shop.svc.cluster.local svc.cluster.local cluster.local` and `options ndots:5`, so `db` resolves within the same namespace and `shop-api.shop` from another; names with fewer than 5 dots try the search list first (extra lookups for external names; a trailing dot avoids it). **Headless** Service (`clusterIP: None`): DNS returns the Pod IPs; with a StatefulSet each Pod gets `db-0.db.shop.svc.cluster.local`. ExternalName `db` → `db-1.internal` lets code use one name in every environment. Link `#/system-design/service-discovery`, `ops-dns-ports` |
| Ingress | `networking.k8s.io/v1` **Ingress**: host and path rules (`pathType` `Prefix`, `Exact`, `ImplementationSpecific`) to Services, `tls` with a Secret of type `kubernetes.io/tls`, `ingressClassName`. Does nothing without an **Ingress controller**. The API is GA and **frozen** (no new features); controller-specific behaviour lives in annotations. The community **ingress-nginx** controller was retired (maintenance ended in 2026) **[verify; if unsure say "check your controller's support status"]**. Traefik, HAProxy and others implement Ingress (named only) |
| Gateway API | CRDs installed separately (not built into the cluster), `gateway.networking.k8s.io/v1`, GA since Gateway API v1.0 (2023). **GatewayClass** (which controller, set by the platform team), **Gateway** (listeners: port, protocol, hostname, TLS; owned by the cluster operator), **HTTPRoute** (`parentRefs` to a Gateway, `hostnames`, `rules` with `matches` and `backendRefs` to Services, weights for traffic splitting; owned by the app team). Cross-namespace references need the Gateway's `allowedRoutes` (and `ReferenceGrant` for backends in another namespace). GRPCRoute is GA too **[verify]**. Implementations: Envoy Gateway, Cilium, Istio, NGINX Gateway Fabric, Traefik and others (named only, no ranking). cert-manager issues certificates into Secrets (named, one clause) |
| NetworkPolicy | `networking.k8s.io/v1`, **namespaced**, enforced only by a CNI plugin that supports it (Calico, Cilium; otherwise silently ignored). `podSelector` picks Pods (`{}` = all in the namespace); `policyTypes: [Ingress, Egress]`. Pods not selected by any policy allow everything; once a policy selects a Pod for a direction, only traffic some policy allows passes (policies are additive allow-lists; there is no "deny" rule). Peers: `podSelector`, `namespaceSelector` (`kubernetes.io/metadata.name: gateway-system` is set automatically on every namespace), `ipBlock`. A default-deny egress also blocks **DNS**: allow UDP and TCP 53 to `kube-system` Pods labelled `k8s-app: kube-dns`. NetworkPolicy is L3/L4 only; L7 rules are CNI-specific (named) |
| ConfigMaps | Non-secret key-value config, up to 1 MiB. Consumed as `env` (`valueFrom.configMapKeyRef`), `envFrom` (all keys), or a **volume** (one file per key). Mounted volumes update in running Pods after a delay (the kubelet's sync period plus cache, up to about a minute or more); **environment variables never update** in a running container, and `subPath` mounts never update. `immutable: true` blocks edits (and saves API load). Rolling out a config change: `kubectl rollout restart`, or a name with a content hash (Kustomize `configMapGenerator` does this). `kubectl create configmap shop-api-config --from-env-file=config.env --dry-run=client -o yaml` |
| Secrets | Same shapes as ConfigMaps, up to 1 MiB; values in `data` are **base64-encoded, not encrypted** (`stringData` accepts plain text on write). Types `Opaque`, `kubernetes.io/tls`, `kubernetes.io/dockerconfigjson` (for `imagePullSecrets`). Stored in etcd unencrypted unless **encryption at rest** is configured (`EncryptionConfiguration`, KMS v2 provider); managed providers differ, "check your provider" **[verify per provider]**. Anyone who can `get` Secrets, or **create Pods** in the namespace, can read them: protect with RBAC. Prefer volume mounts (files) over env vars (env leaks into crash dumps and child processes; link `docker-compose-config-secrets`). `kubectl create secret generic shop-api-secrets --from-literal=database-url=… --from-file=jwt_secret=./jwt_secret.txt`. Never commit Secret manifests with real values; External Secrets Operator, Sealed Secrets, the Secrets Store CSI driver named (link `ops-secrets`) |
| Volumes and storage | `emptyDir` lives as long as the Pod (`medium: Memory` for tmpfs); `hostPath` mounts a node path (avoid; Pod Security `baseline` forbids it); `configMap`, `secret`, `projected`. **PersistentVolume** (PV, a piece of storage, cluster-scoped), **PersistentVolumeClaim** (PVC, a namespaced request: size, `accessModes`, `storageClassName`), **StorageClass** (a provisioner plus parameters; **dynamic provisioning** creates the PV when a PVC appears). Access modes `ReadWriteOnce` (one node), `ReadOnlyMany`, `ReadWriteMany`, `ReadWriteOncePod` (one Pod; stable since 1.29). `reclaimPolicy` `Delete` (default for dynamic PVs: deleting the PVC deletes the data) or `Retain`. `volumeBindingMode: WaitForFirstConsumer` waits for the Pod's node (zones). `allowVolumeExpansion: true` lets a PVC grow. CSI drivers provide most storage (named). VolumeSnapshots named. A PVC stays `Pending` if no class can provision it |
| StatefulSets | Stable Pod names `db-0`, `db-1`; stable per-Pod storage via `volumeClaimTemplates` (PVC `pgdata-db-0`); a required **headless** Service in `serviceName`; ordered create and delete (`podManagementPolicy: OrderedReady` default, `Parallel`); rolling updates in **reverse ordinal** order. Scaling down or deleting the StatefulSet keeps the PVCs by default (`persistentVolumeClaimRetentionPolicy` controls it, stable since 1.32 **[verify]**). A StatefulSet does **not** make Postgres replicate: `replicas: 2` gives two independent empty databases. Operators (CloudNativePG, named) or a managed database handle replication, failover and backups (link `ops-backups-dr`, `#/system-design/replication`). The `postgres:17` image's data path and env from the Docker module apply unchanged (link `docker-postgres`); set `PGDATA` to a subdirectory of the mount, since a fresh volume can contain `lost+found` **[verify; describe in prose]** |
| Requests, limits and QoS | Units: CPU in cores or millicores (`250m` = a quarter core), memory in bytes with `Mi`/`Gi`. **Requests** are what the scheduler reserves (a Pod fits a node only if the sum of requests fits its allocatable capacity); **limits** are enforced at run time: CPU over the limit is **throttled**, memory over the limit gets the container **OOM-killed** (reason `OOMKilled`, exit 137; link `ops-container-internals`). QoS classes: **Guaranteed** (every container's requests equal limits for CPU and memory), **Burstable** (some request or limit), **BestEffort** (none; first to be evicted under node pressure). A Pod with no requests can be packed onto a busy node. `kubectl top pods` needs metrics-server. **LimitRange** sets per-namespace defaults; **ResourceQuota** caps totals (lesson 22). In-place resize of a running Pod's resources is a newer feature (named only) **[verify status]**. Node's heap and container memory: one sentence, the heap must fit under the limit (no flags asserted) |
| Probes and termination | `livenessProbe` (fail → kubelet restarts the container), `readinessProbe` (fail → Pod removed from Service endpoints, not restarted), `startupProbe` (until it succeeds, liveness and readiness are not run; for slow starts). Handlers `httpGet` (2xx-3xx = success), `tcpSocket`, `exec`, `grpc`. Defaults: `periodSeconds` 10, `timeoutSeconds` 1, `failureThreshold` 3, `successThreshold` 1, `initialDelaySeconds` 0. Liveness must not depend on other services (a database outage would restart every Pod); link `ex-production` for `/healthz` vs `/readyz`. A readiness check on a shared dependency can mark every replica unready at once: name the trade-off in one sentence. **Termination**: the Pod is marked terminating and removed from EndpointSlices **while, in parallel,** the kubelet runs the `preStop` hook, then sends `SIGTERM` to PID 1; after `terminationGracePeriodSeconds` (default **30**, counting the hook) it sends `SIGKILL`. Because the two run in parallel, a load balancer can still send traffic for a few seconds: the shop's 5 s drain in `ex-production` covers it; other apps use `lifecycle.preStop` with a short sleep (`exec` `sleep 5`, or the built-in `sleep` action, stable in recent releases **[verify]**). Signal and PID 1 rules from Docker apply (link `docker-pid1-healthcheck`) |
| Autoscaling | **HorizontalPodAutoscaler** `autoscaling/v2`: `scaleTargetRef`, `minReplicas`, `maxReplicas`, `metrics` (type `Resource`, `cpu`, `target.type: Utilization`, `averageUtilization: 70`). Utilization is measured **against requests**, so a Pod without CPU requests cannot be scaled on CPU. Needs **metrics-server** (resource metrics API); custom and external metrics need an adapter (Prometheus Adapter, KEDA named). Formula `desired = ceil(current × currentMetric / target)` (3 Pods at 140% of a 70% target → 6); a ~10% tolerance avoids flapping; `behavior` tunes speed; scale-down stabilization window default **300 s**. Remove `replicas` from the Deployment manifest once an HPA owns it, or every apply resets it. **VPA** (requests, not replicas) and the **cluster autoscaler** / Karpenter (nodes) named only. Link `#/system-design/vertical-horizontal`, `#/system-design/stateless` |
| Scheduling | `nodeSelector` (exact labels); **node affinity** `requiredDuringSchedulingIgnoredDuringExecution` and `preferredDuringScheduling…` (with weights); **pod affinity / anti-affinity** with a `topologyKey`; **topologySpreadConstraints** (`maxSkew`, `topologyKey: topology.kubernetes.io/zone` or `kubernetes.io/hostname`, `whenUnsatisfiable: DoNotSchedule` or `ScheduleAnyway`, `labelSelector`). **Taints** on nodes (`kubectl taint nodes node-3 dedicated=batch:NoSchedule`; effects `NoSchedule`, `PreferNoSchedule`, `NoExecute` which also evicts running Pods) repel Pods without a matching **toleration** (`key`, `operator: Equal`/`Exists`, `value`, `effect`); a toleration allows, it does not attract (pair with affinity to dedicate nodes). Nodes get `node.kubernetes.io/not-ready` and `unreachable` taints; Pods tolerate them for 300 s by default, then are evicted. Pending reasons in Events: `0/3 nodes are available: 3 Insufficient cpu`, untolerated taint, volume node affinity. PriorityClass and preemption named only |
| Disruptions | **Voluntary** disruptions (drain, upgrade, autoscaler scale-down) go through the **Eviction API**, which respects a **PodDisruptionBudget** (`policy/v1`, `minAvailable` or `maxUnavailable`, `selector`); **involuntary** ones (node crash, kernel panic, OOM) ignore it. `kubectl delete pod` bypasses PDBs. `kubectl cordon node-2` (no new Pods), `kubectl drain node-2 --ignore-daemonsets --delete-emptydir-data` (cordon plus evict), `kubectl uncordon node-2`. A PDB that allows zero disruptions (`minAvailable` equal to replicas) blocks drains forever. Replicas spread across zones plus a PDB are what keep the shop up during node maintenance. Link `#/system-design/redundancy` |
| Namespaces, quotas and limits | Namespaces scope names, RBAC, quotas, policies and NetworkPolicies; not a security boundary on their own (nodes and the network are shared unless policies say otherwise). Built-in `default`, `kube-system`, `kube-public`, `kube-node-lease`. Some objects are cluster-scoped (Nodes, PVs, StorageClasses, ClusterRoles, Namespaces). **ResourceQuota** (`requests.cpu`, `requests.memory`, `limits.memory`, `pods`, `count/deployments.apps`, `persistentvolumeclaims`): once a compute quota exists, Pods must declare those values (or get them from a **LimitRange** `default`, `defaultRequest`, `max`). `kubectl describe quota shop-quota -n shop` shows used vs hard. Deleting a namespace deletes everything in it |
| Pod Security | **PodSecurityPolicy was removed in 1.25**; **Pod Security Admission** (built in, stable since 1.25) applies the **Pod Security Standards**: `privileged` (no restrictions), `baseline` (blocks known escalations: `hostNetwork`, `hostPID`, `privileged`, `hostPath`, added dangerous capabilities), `restricted` (also requires `runAsNonRoot: true`, `allowPrivilegeEscalation: false`, `capabilities.drop: ["ALL"]` (only `NET_BIND_SERVICE` may be added), `seccompProfile.type` `RuntimeDefault` or `Localhost`, restricted volume types). Per-namespace labels `pod-security.kubernetes.io/enforce: restricted`, plus `audit` and `warn` modes and `-version` labels. **Trap**: the image's `USER node` is a name; with `runAsNonRoot: true` the kubelet cannot verify a non-numeric user and refuses to start the container (`CreateContainerConfigError`), so set `runAsUser: 1000`. `readOnlyRootFilesystem: true` needs an `emptyDir` at `/tmp`. Policy engines for custom rules: built-in **ValidatingAdmissionPolicy** (CEL, stable since 1.30), Kyverno and OPA Gatekeeper named. Link `docker-runtime-hardening`, `ops-container-internals` |
| RBAC | `rbac.authorization.k8s.io/v1`: **Role** (namespaced) and **ClusterRole** (cluster-wide or reusable) list `rules` (`apiGroups`, `resources`, `verbs`: `get`, `list`, `watch`, `create`, `update`, `patch`, `delete`, `deletecollection`); **RoleBinding** / **ClusterRoleBinding** grant a role to **subjects** (`User`, `Group`, `ServiceAccount`). Permissions are **additive only** (no deny); default is deny. Kubernetes has no User objects: humans authenticate with client certificates or OIDC from your identity provider (managed clusters map cloud IAM, named). Built-in ClusterRoles `view`, `edit`, `admin`, `cluster-admin` (bind `view`/`edit` with a RoleBinding to scope them to `shop`). `list` on Secrets returns their values; `create` on Pods implies reading any Secret the namespace has. `kubectl auth can-i list secrets -n shop --as=system:serviceaccount:shop:ci-deployer`, `kubectl auth can-i --list`. Link `#/system-design/authorization` |
| ServiceAccounts | The identity of a Pod's processes against the API. Every namespace has `default`; Pods use it unless `serviceAccountName` is set. Tokens are **projected, audience-bound and time-limited**, mounted at `/var/run/secrets/kubernetes.io/serviceaccount/` and rotated by the kubelet; long-lived token Secrets are no longer created automatically (since 1.24). The shop API never calls the Kubernetes API, so `automountServiceAccountToken: false`. CI deploys as ServiceAccount `ci-deployer` with Role `shop-deployer`; prefer short-lived tokens via OIDC federation from the CI provider over a stored kubeconfig (link `ops-ci-security`). Cloud workload identity (mapping a ServiceAccount to cloud IAM) named only |
| Kustomize | Built into kubectl: `kubectl apply -k k8s/overlays/prod`, `kubectl kustomize k8s/overlays/prod` prints the result. `kustomization.yaml` (`apiVersion: kustomize.config.k8s.io/v1beta1`, `kind: Kustomization`): `resources` (files or a base folder), `namespace`, `labels`, `images` (`name`, `newName`, `newTag` or `digest`), `patches` (strategic merge or JSON 6902, with an optional `target`), `configMapGenerator` / `secretGenerator` (appends a content hash to the name and rewrites references, so a config change rolls the Pods). Base + overlays: no templates, plain YAML. The standalone `kustomize` CLI is newer than the one in kubectl (named) |
| Helm | A **chart** (`Chart.yaml`, `values.yaml`, `templates/` with Go templates), a **release** (an installed instance with a revision history stored in the cluster). `helm repo add`, `helm install <release> <chart> -n <ns> --create-namespace -f values.yaml`, `helm upgrade --install` (idempotent), `helm list`, `helm history`, `helm rollback <release> <revision>`, `helm uninstall`, `helm template` (render locally), `helm lint`, charts from OCI registries (`oci://registry.example.com/charts/…`). `--set key=value` overrides. Helm 4 was released in late 2025 and renamed some flags (for example `--atomic`) **[verify; show only the commands listed here]**. CRDs and hooks (`pre-install`, `pre-upgrade`) named only. Use Helm to install third-party software (the gateway controller, metrics-server, kube-prometheus-stack named); review the values you set. GitOps (Argo CD, Flux) named: the cluster pulls from git |
| Logs, events, metrics | `kubectl logs deploy/shop-api` (one Pod), `-l app=shop-api --prefix`, `-c api`, `-f`, `--since=10m`, `--tail=50`, `--previous` (the last crashed container), `--all-containers`. The kubelet keeps container logs on the node under `/var/log/pods` and rotates them; when the Pod is deleted they go: ship them with a DaemonSet agent (link `ops-logs`, `ex-logging`). **Events** (`kubectl get events -n shop --sort-by=.lastTimestamp`, `kubectl events -n shop`, and at the bottom of `describe`) are kept only a short time (one hour by default **[verify]**). `kubectl top nodes`, `kubectl top pods` from metrics-server. Prometheus (kube-prometheus-stack via Helm, ServiceMonitor CRD), kube-state-metrics (object state as metrics), Grafana and the OpenTelemetry Collector named; link `ops-metrics-alerting`, `ops-tracing`, `ops-slos-error-budgets` |
| Debugging | Ladder: `kubectl get pods` (STATUS, RESTARTS) → `kubectl describe pod` (Events, `Last State: Terminated, Reason: OOMKilled, Exit Code: 137`) → `kubectl logs --previous` → `kubectl get endpointslices` for the Service → `kubectl exec` or an **ephemeral debug container** (`kubectl debug -it <pod> --image=busybox:1.36 --target=api`, shares the target container's process namespace; ephemeral containers stable since 1.25) → `kubectl debug node/<node> -it --image=busybox:1.36` (host file system at `/host`) → `kubectl port-forward`. Typical causes: `ImagePullBackOff` (wrong tag, private registry without `imagePullSecrets`), `CrashLoopBackOff` (app exits: missing env, bad `DATABASE_URL`), `CreateContainerConfigError` (missing ConfigMap or Secret key, non-numeric user), `Pending` (insufficient requests, untolerated taint, unbound PVC), Running but `0/1` Ready (readiness failing), Service with no endpoints (selector or `targetPort` mismatch), `OOMKilled`. DNS from inside: `kubectl run tmp --rm -it --image=busybox:1.36 --restart=Never -- nslookup db.shop` |

## Track file change

Append to `modules:` in `content/devops/_track.yaml` (no other line changes except the `description`, which changes
"plus a hands-on Docker module." to "plus hands-on Docker and Kubernetes modules."):

```yaml
  - id: kubernetes
    title: "Kubernetes"
    groups: ["Cluster & kubectl", "Workloads", "Services & Networking", "Configuration & Storage", "Scheduling & Reliability", "Security & Operations"]
```

## Lessons

Every step has one `<StepMeta short kind />` and one `<Flow>`. Each lesson has 9 steps: step 1 is a `problem`, step 9
the `recap`; the outline lists steps 2-8. **Code** marks a step with code (at most 2 blocks per step, 25 lines, 80
characters; `text` output is exempt from the width rule). Writers may adjust step titles; slugs, titles, orders,
groups, levels and summaries stay fixed. **Scope** is the boundary; **Links** must appear in the intro or the step that
needs them. Every lesson's recap ends with a "Next" link to the following lesson (the last one with the module map in
its own step 8).

### Group "Cluster & kubectl" (Task 2)

**1. `k8s-cluster-architecture`: "Cluster Architecture: Control Plane & Nodes" (order 1, beginner, 15 min)**
Summary: "Why one Docker host stops being enough and what Kubernetes does instead: desired state and reconciliation loops, the API server, etcd, scheduler and controllers, the kubelet, container runtime and kube-proxy on each node, and managed clusters."
Scope: the parts and the idea; `kubectl` is 2, objects 3. Links: `#/devops/docker-production-host`,
`#/devops/ops-vms-containers`, `#/devops/ops-images-layers`, `#/devops/ops-cloud-basics`,
`#/devops/ops-shared-responsibility`, `#/frameworks/ex-production`.
Intro: module opener (what it assumes: the Docker module, especially `docker-engine-first-run`,
`docker-registries-ci` and `docker-production-host`, plus `ex-production`; the shop API and Postgres as the running
example; the six groups; local kind cluster, production `shop-prod`).
2. `api-2` dies at 03:00 and nobody restarts its containers · 3. Desired state and reconciliation: a loop, not a script
· 4. The API server and etcd: everything goes through one front door · 5. Scheduler and controller manager · 6. The node:
kubelet, containerd via CRI, kube-proxy, CNI; dockershim gone, Docker-built images still run · 7. One `kubectl apply` end
to end: API → etcd → scheduler → kubelet → runtime (the flow is the lesson; no code) · 8. Managed control planes vs
running your own; where `shop-prod` sits on the shared-responsibility line.

**2. `k8s-local-cluster-kubectl`: "A Local Cluster & kubectl" (order 2, beginner, 15 min)**
Summary: "Get a cluster on your laptop and learn to talk to it: a three-node kind cluster, kubeconfig with clusters, users and contexts, switching namespaces safely, and the kubectl verbs get, describe, explain and api-resources."
Scope: tooling and reading; changing objects is 3. Links: `#/devops/docker-engine-first-run`,
`#/devops/k8s-cluster-architecture`.
2. "Which cluster am I talking to?" (Sam nearly deletes in prod) · 3. `kind create cluster` with `kind.yaml` **Code**
(`yaml` + `bash`) · 4. Nodes are containers: `kubectl get nodes -o wide` **Code** (`bash` + `text`) · 5. kubeconfig:
clusters, users, contexts **Code** (`yaml`, trimmed, certificate data shown as `…`) · 6. Contexts and namespaces
**Code** (`bash`) · 7. `get`, `-o wide`, `-o yaml`, `-w`, `describe` on a system Pod **Code** (`bash` + `text`) ·
8. `explain` and `api-resources`: the cluster documents itself.

**3. `k8s-objects-manifests`: "Objects, Manifests & kubectl apply" (order 3, beginner, 15 min)**
Summary: "Describe what you want in YAML and let the cluster converge: apiVersion, kind, metadata, spec and status, labels and selectors, annotations, the namespace for the shop, declarative apply versus imperative commands, diff and server-side apply."
Scope: object anatomy, shown on a Namespace and a ConfigMap (`shop-api-config`); workloads start at 4. Links:
`#/devops/ops-iac-basics` (declarative), `#/devops/ops-immutable-infra`.
2. Imperative commands in a README that drift · 3. Anatomy: `apiVersion`, `kind`, `metadata`, `spec`, `status` **Code**
(`yaml`: Namespace `shop` and ConfigMap `shop-api-config`) · 4. `kubectl apply -f k8s/` and what it records **Code**
(`bash` + `text`) · 5. Labels, selectors, annotations; recommended `app.kubernetes.io/*` labels · 6. Imperative vs
declarative; `--dry-run=client -o yaml` as a generator **Code** (`bash`) · 7. `kubectl diff` before apply **Code**
(`bash` + `text`) · 8. Server-side apply and field managers; owner references and garbage collection.

**4. `k8s-pods`: "Pods: The Smallest Unit" (order 4, beginner, 15 min)**
Summary: "Run the shop API image as a Pod: what a Pod adds around containers, shared network and volumes, loading a local image into kind, Pod phases and container states, restarts and CrashLoopBackOff, and why you rarely create Pods by hand."
Scope: the Pod; init containers and sidecars are 8, probes 18, debugging 24. Links:
`#/devops/ops-container-internals`, `#/devops/docker-container-lifecycle`, `#/frameworks/ex-configuration`.
2. Where does a container live in Kubernetes? · 3. A Pod manifest for `shop-api` **Code** (`yaml`) · 4. `kind load
docker-image` and `imagePullPolicy` **Code** (`bash`) · 5. One IP, shared `localhost`, shared volumes · 6. Phases and
container states **Code** (`text`: `kubectl get pods` before and after) · 7. No `DATABASE_URL` yet: exit 1,
`CrashLoopBackOff`, back-off; `kubectl logs` **Code** (`bash` + `text`) · 8. Delete the Pod and it is gone: why
controllers (forward link 5); `kubectl run --rm` for throwaway shells.

### Group "Workloads" (Task 3)

**5. `k8s-deployments`: "Deployments & ReplicaSets" (order 5, beginner, 15 min)**
Summary: "Keep the shop API running without watching it: a Deployment that owns a ReplicaSet that owns Pods, selectors and template labels, self-healing when a Pod dies, scaling replicas, and reading the ownership chain."
Scope: the controller chain and scaling; updates are 6. Links: `#/devops/k8s-pods`, `#/system-design/stateless`.
2. Two bare Pods and a node restart · 3. The canonical Deployment **Code** (`yaml`, the 25-line base) · 4. Deployment →
ReplicaSet → Pods; `pod-template-hash` **Code** (`bash` + `text`: `get deploy,rs,pods`) · 5. Selector must match the
template; immutable selector · 6. Delete a Pod: a replacement in seconds · 7. `kubectl scale` and why the manifest
should hold `replicas` (until 19) **Code** (`bash`) · 8. Placeholder `DATABASE_URL` via a temporary env so Pods run
(said: replaced in 14), and a quick `port-forward` to `/healthz` **Code** (`bash`).

**6. `k8s-rolling-updates`: "Rolling Updates & Rollbacks" (order 6, intermediate, 16 min)**
Summary: "Ship a new image with no downtime: how a rolling update swaps ReplicaSets, maxSurge and maxUnavailable, why readiness gates the rollout, watching and pausing it, the progress deadline, Recreate, and rolling back with rollout undo."
Scope: Deployment mechanics; strategy theory is `ops-rolling-blue-green` and `ops-canary`, probes 18. Links:
`#/devops/ops-rolling-blue-green`, `#/devops/ops-canary`, `#/devops/docker-registries-ci`.
2. Deploying `4a7d0e2` on the Compose hosts took a person an hour · 3. New template, new ReplicaSet · 4. `maxSurge`,
`maxUnavailable` with 4 replicas, step by step **Code** (`yaml`) · 5. `set image` and `rollout status` **Code** (`bash`
+ `text`) · 6. A bad image: new Pods never Ready, old ones keep serving, `ProgressDeadlineExceeded` (no auto rollback)
· 7. `rollout history`, `undo`, change-cause **Code** (`bash` + `text`) · 8. `Recreate`, `rollout restart`, and where
canaries need more (Argo Rollouts, Flagger named).

**7. `k8s-jobs-cronjobs`: "Jobs & CronJobs" (order 7, intermediate, 15 min)**
Summary: "Run work that finishes: a Job for the shop's database migration, completions, retries and deadlines, waiting for it before a rollout, cleaning up finished Jobs, and a CronJob that deletes expired carts every night."
Scope: run-to-completion workloads; migration design is `ops-rollbacks-migrations`. Links:
`#/devops/ops-rollbacks-migrations`, `#/devops/docker-compose-startup`, `#/devops/ops-twelve-factor`.
2. Migrations inside the API's startup, three replicas at once · 3. A Job `shop-migrate-3f9c2a1` **Code** (`yaml`) ·
4. `backoffLimit`, `activeDeadlineSeconds`, `restartPolicy: Never` · 5. Migrate, wait, then roll out **Code** (`bash`) ·
6. `ttlSecondsAfterFinished` and one Job per release · 7. CronJob `shop-cleanup` **Code** (`yaml`) · 8.
`concurrencyPolicy`, `timeZone`, missed runs, idempotency; `create job --from=cronjob/…` **Code** (`bash`).

**8. `k8s-init-sidecars-daemonsets`: "Init Containers, Sidecars & DaemonSets" (order 8, intermediate, 16 min)**
Summary: "Run helpers before, beside and under your app: init containers that wait for Postgres, native sidecars that start first and stop last, why migrations do not belong in init containers, and DaemonSets that put one log agent on every node."
Scope: helper patterns; logs pipeline theory is `ops-logs`, tracing `ops-tracing`. Links: `#/devops/ops-logs`,
`#/devops/ops-tracing`, `#/devops/docker-compose-startup`.
2. The API starts before Postgres in kind · 3. Init container `wait-for-db` **Code** (`yaml`) · 4. Init order, failures
and why not migrations here · 5. Sidecars: the old ordering problem · 6. Native sidecar `otel-collector`
(`restartPolicy: Always` in `initContainers`) **Code** (`yaml`) · 7. A DaemonSet `log-agent` per node, tolerating the
control plane **Code** (`yaml`) · 8. Which workload when: a table of Deployment, StatefulSet (forward 16), Job, CronJob,
DaemonSet **Code** (`text`).

### Group "Services & Networking" (Task 4)

**9. `k8s-services`: "Services & EndpointSlices" (order 9, beginner, 15 min)**
Summary: "Give the shop API one stable address: why Pod IPs change, a ClusterIP Service with port and targetPort, selectors and EndpointSlices, ready Pods only, how kube-proxy routes, NodePort and LoadBalancer, and port-forward for local testing."
Scope: Services; DNS names are 10, external HTTP 11. Links: `#/devops/docker-networks`,
`#/system-design/load-balancing`.
2. Pod IPs change on every restart · 3. Service `shop-api` **Code** (`yaml`) · 4. Selector → EndpointSlice **Code**
(`bash` + `text`) · 5. Only Ready Pods receive traffic · 6. kube-proxy: a virtual IP programmed on every node · 7.
NodePort and LoadBalancer; why kind uses `port-forward` **Code** (`bash`) · 8. A typo in the selector: no endpoints,
connection refused.

**10. `k8s-dns-discovery`: "Cluster DNS & Service Discovery" (order 10, intermediate, 15 min)**
Summary: "Find services by name inside the cluster: CoreDNS, the service.namespace.svc.cluster.local pattern, search domains and ndots, headless Services that return Pod IPs, and an ExternalName that points the shop at db-1 in production."
Scope: names; the concept is `#/system-design/service-discovery` (link, one sentence). Links: that,
`#/devops/ops-dns-ports`, `#/devops/docker-networks` (embedded DNS comparison).
2. `DATABASE_URL` needs a host name that works everywhere · 3. CoreDNS and the name pattern · 4. `resolv.conf`: search
list and `ndots:5` **Code** (`text`) · 5. Resolving from a throwaway Pod **Code** (`bash` + `text`) · 6. Cross-namespace
names · 7. Headless Services (forward 16) **Code** (`yaml`) · 8. ExternalName `db` → `db-1.internal` in prod **Code**
(`yaml`).

**11. `k8s-ingress-gateway`: "Ingress & the Gateway API" (order 11, intermediate, 16 min)**
Summary: "Let customers reach api.shop.example.com: why every LoadBalancer Service costs an address, Ingress rules and controllers, the Gateway API's GatewayClass, Gateway and HTTPRoute with split roles, TLS certificates, and weighted routes."
Scope: north-south HTTP; TLS concepts are `ops-proxies-tls`. Links: `#/devops/ops-proxies-tls`,
`#/devops/docker-exposure-firewall`, `#/devops/ops-canary`.
2. One load balancer per Service · 3. An Ingress for `api.shop.example.com` **Code** (`yaml`) · 4. Controllers do the
work; Ingress is frozen; the ingress-nginx retirement (per facts sheet wording) · 5. Gateway API roles: GatewayClass,
Gateway, HTTPRoute · 6. Gateway `shop-gateway` with an HTTPS listener **Code** (`yaml`) · 7. HTTPRoute `shop-api`
**Code** (`yaml`) · 8. TLS Secret `shop-tls` from cert-manager (named), and a weighted `backendRefs` split for a canary.

**12. `k8s-network-policies`: "Network Policies" (order 12, advanced, 16 min)**
Summary: "Stop every Pod from talking to every other Pod: the flat Pod network, a CNI that enforces policies, a default-deny for the shop namespace, allowing the gateway to the API and the API to Postgres, not forgetting DNS, and testing it."
Scope: L3/L4 policy; mesh mTLS named only. Links: `#/devops/docker-exposure-firewall`,
`#/devops/ops-shift-left-security`.
2. A compromised Pod can reach `db-0:5432` from any namespace · 3. Enforcement needs the CNI · 4. `default-deny`
**Code** (`yaml`) · 5. Additive allow-lists: `allow-gateway-to-api` **Code** (`yaml`) · 6. `allow-api-to-db` · 7. Egress
broke DNS: `allow-dns` **Code** (`yaml`) · 8. Test with a throwaway Pod and `nc -zv` **Code** (`bash` + `text`).

### Group "Configuration & Storage" (Task 5)

**13. `k8s-configmaps`: "ConfigMaps" (order 13, intermediate, 15 min)**
Summary: "Configure the shop API without rebuilding it: ConfigMaps from literals and env files, envFrom and single keys, mounting config as files, why env vars never update in a running Pod, and rolling out a config change on purpose."
Scope: non-secret config; Secrets are 14, generators 23. Links: `#/devops/ops-config-environments`,
`#/devops/ops-twelve-factor`, `#/frameworks/ex-configuration`.
2. `LOG_LEVEL=debug` needs a new image? · 3. `shop-api-config` from an env file **Code** (`bash` + `yaml`) · 4.
`envFrom` vs `configMapKeyRef` **Code** (`yaml`) · 5. Mounting as files · 6. Edit the ConfigMap: files change later, env
never · 7. `rollout restart` and hashed names (forward 23) **Code** (`bash`) · 8. `immutable: true`, size limit, what
does not belong in a ConfigMap.

**14. `k8s-secrets`: "Secrets" (order 14, intermediate, 16 min)**
Summary: "Hand the shop API its database URL and JWT secret: Secret types, base64 is not encryption, creating Secrets without committing them, mounting JWT_SECRET as a file, encryption at rest, who can read them, and syncing from a secret store."
Scope: Kubernetes mechanics; secret policy is `ops-secrets`, file-vs-env `docker-compose-config-secrets`. Links:
those two plus `#/devops/ops-shared-responsibility`.
2. `kubectl get secret -o yaml` and `base64 -d` **Code** (`bash` + `text`) · 3. `kubectl create secret generic
shop-api-secrets` **Code** (`bash`) · 4. `DATABASE_URL` via `secretKeyRef` **Code** (`yaml`) · 5. `jwt_secret` mounted
at `/run/secrets` **Code** (`yaml`) · 6. etcd encryption at rest; check your provider · 7. RBAC: `get` Secrets or create
Pods = read them (forward 21) · 8. Out of git: External Secrets Operator, Sealed Secrets, CSI driver (named);
`imagePullSecrets` for a private registry.

**15. `k8s-volumes-pvcs`: "Volumes, PersistentVolumes & StorageClasses" (order 15, intermediate, 16 min)**
Summary: "Keep data when Pods come and go: emptyDir for scratch space, PersistentVolumeClaims and the PersistentVolumes that satisfy them, StorageClasses and dynamic provisioning, access modes, reclaim policies, and why node-local storage pins a Pod."
Scope: storage objects; Postgres is 16. Links: `#/devops/docker-volumes-mounts`, `#/devops/ops-backups-dr`.
2. A restarted Pod with empty uploads · 3. `emptyDir` (and `medium: Memory`) **Code** (`yaml`) · 4. PVC → StorageClass
→ PV **Code** (`yaml`) · 5. Dynamic provisioning in kind: `standard` **Code** (`bash` + `text`) · 6. Access modes,
`ReadWriteOncePod` · 7. `reclaimPolicy` `Delete` vs `Retain`: deleting a PVC can delete data · 8.
`WaitForFirstConsumer`, zones, expansion; snapshots and CSI named.

**16. `k8s-statefulsets`: "StatefulSets: Running Postgres" (order 16, advanced, 16 min)**
Summary: "Run the shop's development Postgres in the cluster: stable names like db-0, a headless Service, volumeClaimTemplates for per-Pod storage, ordered rollout, what happens to PVCs on delete, and why production data stays in a managed database."
Scope: StatefulSet mechanics; the image is `docker-postgres`, replication theory `#/system-design/replication`. Links:
those plus `#/devops/ops-backups-dr`, `#/devops/k8s-volumes-pvcs`, `#/devops/k8s-dns-discovery`.
2. Postgres in a Deployment with two replicas: two databases fight over one volume · 3. Stable identity: `db-0`,
headless Service `db` · 4. The StatefulSet **Code** (`yaml`, part 1: metadata, `serviceName`, template with env from
`db-credentials`) · 5. `volumeClaimTemplates` and `PGDATA` **Code** (`yaml`, part 2) · 6. Ordered start, reverse-order
updates; `kubectl exec db-0 -- pg_isready` **Code** (`bash` + `text`) · 7. Delete and scale down: PVCs stay · 8. Replicas
are not replication: operators (named) vs `db-1` in production.

### Group "Scheduling & Reliability" (Task 6)

**17. `k8s-resources-qos`: "Requests, Limits & QoS" (order 17, intermediate, 16 min)**
Summary: "Tell the scheduler what the shop API needs: CPU and memory units, requests for placement, limits for enforcement, CPU throttling versus OOMKilled, QoS classes and eviction, and setting values from real usage."
Scope: per-container resources; namespace quotas are 22. Links: `#/devops/ops-container-internals`,
`#/devops/docker-runtime-hardening` (limits in Docker), `#/system-design/napkin-math`.
2. A noisy Pod starves the API on `shop-worker` · 3. Units: `250m`, `256Mi` · 4. Requests and scheduling **Code**
(`yaml`) · 5. Limits: throttled CPU vs killed memory **Code** (`text`: `describe` showing `OOMKilled`, 137) · 6. QoS
classes and node-pressure eviction **Code** (`text` table) · 7. The shop's choice (no CPU limit) and the alternatives
· 8. Sizing from `kubectl top` and metrics (illustrative numbers) **Code** (`bash` + `text`).

**18. `k8s-probes-lifecycle`: "Probes & Graceful Termination" (order 18, intermediate, 16 min)**
Summary: "Let Kubernetes know when the shop API is alive, ready and starting: liveness, readiness and startup probes on /healthz and /readyz, probe timing, the termination sequence, the endpoint race and preStop, and matching the grace period to the drain."
Scope: Kubernetes wiring; endpoint design is `ex-production`, signal mechanics `docker-pid1-healthcheck`. Links:
those plus `#/devops/k8s-rolling-updates`, `#/devops/ops-linux-processes`.
2. Docker never restarted an unhealthy container: Kubernetes does · 3. Three probes, three consequences · 4. The shop's
probes **Code** (`yaml`) · 5. Timing: period, timeout, failure threshold; a liveness probe that checks the database
restarts everything · 6. Termination: endpoints removed **while** `SIGTERM` arrives · 7. The shop's 5 s drain vs
`preStop` sleep for other apps **Code** (`yaml`) · 8. `terminationGracePeriodSeconds` 30 vs the 10 s hard timer;
`describe` events of a failing probe **Code** (`text`).

**19. `k8s-autoscaling`: "Horizontal Pod Autoscaling" (order 19, intermediate, 16 min)**
Summary: "Scale the shop API with traffic: metrics-server, a HorizontalPodAutoscaler on CPU, how utilization is measured against requests, the scaling formula with real numbers, stabilization windows, removing replicas from the manifest, and what scales nodes."
Scope: HPA; capacity theory is `#/system-design/vertical-horizontal`. Links: that, `#/system-design/stateless`,
`#/devops/ops-metrics-alerting`.
2. A sale at 12:00, three Pods at 95% CPU · 3. metrics-server and `kubectl top` (install via its manifest or Helm,
named) **Code** (`bash` + `text`) · 4. The HPA `shop-api` **Code** (`yaml`) · 5. The formula: 3 Pods at 140% of target →
6 · 6. Stabilization and `behavior` · 7. `replicas` in the manifest fights the HPA (prod overlay, forward 23) · 8. Custom
metrics (KEDA named), VPA and node autoscalers (named).

**20. `k8s-scheduling-disruptions`: "Scheduling, Spreading & Disruption Budgets" (order 20, advanced, 16 min)**
Summary: "Keep the shop API up when nodes fail or drain: how the scheduler picks a node, node selectors and affinity, spreading replicas across zones, taints and tolerations for dedicated nodes, PodDisruptionBudgets, and draining a node for maintenance."
Scope: placement and voluntary disruptions; availability arithmetic is `#/system-design/redundancy`. Links: that,
`#/devops/k8s-init-sidecars-daemonsets` (DaemonSets and taints).
2. All three replicas on `node-2`, which reboots · 3. Filter and score; `Pending` with `Insufficient cpu` **Code**
(`text`) · 4. `nodeSelector` and node affinity · 5. `topologySpreadConstraints` across zones **Code** (`yaml`) · 6.
Taints and tolerations: `node-3` for batch **Code** (`bash` + `yaml`) · 7. PDB `shop-api` **Code** (`yaml`) · 8.
`cordon`, `drain`, `uncordon`; a PDB that blocks drains forever **Code** (`bash` + `text`).

### Group "Security & Operations" (Task 7)

**21. `k8s-rbac-serviceaccounts`: "RBAC & ServiceAccounts" (order 21, advanced, 16 min)**
Summary: "Decide who can do what in the cluster: users from your identity provider, Roles and ClusterRoles, bindings scoped to the shop namespace, ServiceAccounts and their short-lived tokens, a least-privilege CI deployer, and checking access with auth can-i."
Scope: API authorization; app-level authz is `#/system-design/authorization`. Links: that,
`#/devops/ops-ci-security`, `#/devops/k8s-secrets`.
2. Every engineer has `cluster-admin` · 3. Authentication: no User objects, certs and OIDC · 4. Role and RoleBinding;
built-in `view`/`edit` **Code** (`yaml`) · 5. Dangerous verbs: `list` Secrets, `create` Pods, `escalate`/`bind` named ·
6. ServiceAccounts and projected tokens; `automountServiceAccountToken: false` for the shop **Code** (`yaml`) · 7.
`ci-deployer` with Role `shop-deployer`; OIDC federation over stored kubeconfigs **Code** (`yaml`) · 8. `kubectl auth can-i`
**Code** (`bash` + `text`).

**22. `k8s-pod-security-namespaces`: "Pod Security, Namespaces & Quotas" (order 22, advanced, 16 min)**
Summary: "Put guard rails around the shop namespace: Pod Security Admission and its privileged, baseline and restricted levels, a securityContext that passes restricted, the non-numeric user trap, namespaces as boundaries, and ResourceQuotas with LimitRange defaults."
Scope: admission and namespace limits; kernel features are `ops-container-internals`, Docker flags
`docker-runtime-hardening` (link, one sentence each). Links: those plus `#/devops/k8s-resources-qos`.
2. A Pod with `privileged: true` and `hostPath: /` is accepted · 3. PodSecurityPolicy is gone; Pod Security Admission
levels and modes **Code** (`yaml`: namespace labels) · 4. The shop's `securityContext` **Code** (`yaml`) · 5. `USER
node` and `runAsNonRoot`: `CreateContainerConfigError`, `runAsUser: 1000` **Code** (`text`) · 6. Read-only root and
`/tmp`; policy engines named · 7. Namespaces: what they scope and what they do not · 8. ResourceQuota and LimitRange
**Code** (`yaml`).

**23. `k8s-helm-kustomize`: "Packaging: Kustomize & Helm" (order 23, intermediate, 16 min)**
Summary: "Stop copying YAML between environments: a Kustomize base with dev and prod overlays, image digests and patches, generated ConfigMaps that roll Pods, Helm charts, values and releases for third-party software, rendering before applying, and GitOps in one sentence."
Scope: packaging; delivery pipelines are `ops-cd-environments`. Links: `#/devops/ops-cd-environments`,
`#/devops/ops-artifacts`, `#/devops/k8s-configmaps`.
2. `k8s/` copied to `k8s-prod/` and drifting · 3. Base and overlays layout **Code** (`text` tree) · 4. The prod overlay:
`images` by digest, replicas removed, a patch **Code** (`yaml`) · 5. `configMapGenerator` and hashed names; `kubectl
kustomize` then `apply -k` **Code** (`bash`) · 6. Helm: chart, values, release; one small template **Code** (`yaml`) ·
7. `helm upgrade --install`, `history`, `rollback`, `template` for metrics-server or the gateway controller **Code**
(`bash`) · 8. Which tool for what; GitOps (Argo CD, Flux) named.

**24. `k8s-debugging-observability`: "Debugging & Observing Workloads" (order 24, advanced, 16 min)**
Summary: "Find out why the shop API is not serving: reading Pod status and events, logs of crashed containers, ImagePullBackOff, CrashLoopBackOff, Pending and OOMKilled, Services without endpoints, ephemeral debug containers, and the metrics and logs to watch every day."
Scope: diagnosis and day-2 visibility; Docker's ladder is `docker-debugging` (link, do not re-teach), observability
theory `ops-logs`, `ops-metrics-alerting`. Links: those plus `#/devops/ops-slos-error-budgets`,
`#/devops/ops-incidents-postmortems`.
2. `api.shop.example.com` returns 503 after a deploy · 3. Status reasons table **Code** (`text`) · 4. `describe` and
Events **Code** (`bash` + `text`) · 5. `logs --previous` and `OOMKilled` · 6. No endpoints: selector and `targetPort`
**Code** (`bash` + `text`) · 7. Ephemeral debug containers and node debugging **Code** (`bash`) · 8. Every day: logs
shipped by the DaemonSet, metrics-server vs Prometheus and kube-state-metrics (named), alerts on SLOs; the module map.

## Tasks

Agents never run `npm run build` (it writes `dist/`). Each task builds with
`npx vite build --outDir node_modules/.cache/k8s-<task> --emptyOutDir`.

### Task 1: Wire the Kubernetes module (`implementer`, test-first; do first; blocks all others)

**Files:** `content/devops/_track.yaml`, `src/app/accent.ts`, `src/app/accent.test.ts`, `src/ui/Icon.tsx`,
`src/ui/Icon.test.tsx`, `src/styles/tokens.css`, `src/styles/tokens.test.ts`, `README.md`, `docs/authoring.md`. More
than 4 files, but each change is one to four lines and they pass or fail together, exactly as the Docker wiring
(`git show d6843a9 --stat`).

- [ ] **Failing tests first:**
  - `accent.test.ts`: the `MODULE_ICONS` `toEqual` gains `kubernetes: 'kubernetes'`.
  - `Icon.test.tsx`: add `'kubernetes'` to the brand `it.each` list.
  - `tokens.test.ts`: add `'kubernetes'` to `brands` in "brand logo colours"; add
    `it('Kubernetes is #326ce5 in light and #5b8def in dark')`.
- [ ] **Then make them pass:**
  - `Icon.tsx`: add `siKubernetes` to the `simple-icons` import (alphabetical) and `kubernetes: siKubernetes` to
    `brands` after `docker`.
  - `accent.ts`: `kubernetes: 'kubernetes'` after `docker` in `MODULE_ICONS`.
  - `tokens.css`: light `--brand-kubernetes: #326ce5;` after `--brand-docker`; dark `--brand-kubernetes: #5b8def;`
    after the dark `--brand-docker`; extend the comment ("Kubernetes: simple-icons blue in light, a lighter tint of the
    same hue in dark"). If the 3:1 test fails, adjust lightness in the same hue until it passes and report the value
    (and update the new test).
  - `content/devops/_track.yaml`: the module entry and description change in "Track file change".
- [ ] **Docs:** `README.md` DevOps bullet ends "…, plus hands-on Docker and Kubernetes modules". `docs/authoring.md`
  "DevOps example rules" gains one bullet: "The Kubernetes module (`content/devops/kubernetes/`, slugs `k8s-`) is
  hands-on on a local kind cluster and links the Docker and fundamentals lessons instead of repeating them; manifests
  in `yaml`, commands in `bash`, output in `text`; put JSONPath, Helm templates and cron schedules in backticks."
- [ ] **Test:** `npx vitest run src/styles src/ui src/app src/content-index`; `npx tsc -b --noEmit`; `npm run lint`;
  `npx vite build --outDir node_modules/.cache/k8s-1 --emptyOutDir` (the DevOps sidebar shows a seventh module
  "Kubernetes" with the helm-wheel logo, "coming soon").

### Tasks 2-7: Lessons (`lesson-writer`; all depend on Task 1; independent of each other, no shared files)

Each writer reads `CLAUDE.md`, `docs/authoring.md`, the DevOps plan's shared reference, the Docker plan's style sheet,
this plan's style sheet and facts sheet, its lessons' outlines, its **template**, and the lessons its Scope lines link
(to avoid repeating them). Each lesson: same slug, title, order, group, level, minutes, summary; `status: ready`; 9
steps; learn list of 4-6 items each pointing at the step that first teaches it; a `<Flow>` in every step; code only
where the outline says **Code**. Writers create only `content/devops/kubernetes/<slug>.mdx` for their own lessons
(scratch files under `node_modules/.cache/k8s-<task>/`); they never edit `_track.yaml`, docs, tests or another task's
lessons. Do not invent fields, flags or API versions; anything marked **[verify]** is described in prose or checked
against the official Kubernetes (or tool) docs, and listed in the report.

| Task | Lessons (`content/devops/kubernetes/…`) | Template | Advanced |
|---|---|---|---|
| 2 | `k8s-cluster-architecture`, `k8s-local-cluster-kubectl`, `k8s-objects-manifests`, `k8s-pods` | `devops/docker/docker-engine-first-run` | 0 |
| 3 | `k8s-deployments`, `k8s-rolling-updates`, `k8s-jobs-cronjobs`, `k8s-init-sidecars-daemonsets` | `devops/docker/docker-compose-startup` | 0 |
| 4 | `k8s-services`, `k8s-dns-discovery`, `k8s-ingress-gateway`, `k8s-network-policies` | `devops/docker/docker-networks` (and `docker-exposure-firewall` for 12) | 1 |
| 5 | `k8s-configmaps`, `k8s-secrets`, `k8s-volumes-pvcs`, `k8s-statefulsets` | `devops/docker/docker-compose-config-secrets` (and `docker-postgres` for 16) | 1 |
| 6 | `k8s-resources-qos`, `k8s-probes-lifecycle`, `k8s-autoscaling`, `k8s-scheduling-disruptions` | `devops/docker/docker-pid1-healthcheck` | 1 |
| 7 | `k8s-rbac-serviceaccounts`, `k8s-pod-security-namespaces`, `k8s-helm-kustomize`, `k8s-debugging-observability` | `devops/docker/docker-runtime-hardening` (and `docker-debugging` for 24) | 3 |

Links between tasks use the fixed slugs above, so a lesson may link one that another task is still writing.

**Test per task:**
- `npx vitest run src/content-index` (Flow on every step, code limits, StepMeta, learn steps, brace sets);
- `node scripts/check-flows.mjs <the task's files>` reports nothing;
- `npx vite build --outDir node_modules/.cache/k8s-<task> --emptyOutDir`;
- per file, the count of `<Flow` equals the count of `^## ` lines (outside fences);
- every `](#/…)` link points at an existing slug (`ls content/*/*/<slug>.mdx content/devops/*/<slug>.mdx`) or a slug in
  this plan;
- bare syntax in prose: `grep -nE '\{\{|\{\.|\$\{|\*/|<[a-z-]+>|~[0-9]' <files>` and check each hit is inside
  backticks, a code fence or a Flow prop (and never `{{` or `{.` inside a Flow prop);
- addresses and names: `grep -nE '[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+' <files>` hits only private ranges, 127.0.0.1,
  0.0.0.0 and the documentation ranges; hostnames end in `example.com`, `example.org`, `.internal` or
  `.svc.cluster.local`;
- `apiVersion` values match the facts sheet (`grep -n 'apiVersion' <files>`);
- samples: `bash -n` per `bash` block, every `yaml` block parses, and the optional `kubeconform` / `kubectl kustomize`
  checks from Decision "Checking samples".

### Task 8: Forward links (`lesson-writer`; depends on Tasks 2-7 being merged)

**Files:** `content/devops/docker/docker-production-host.mdx`, `content/devops/docker/docker-pid1-healthcheck.mdx`,
`content/devops/ops-infrastructure/ops-vms-containers.mdx`,
`content/system-design/architecture/service-discovery.mdx`. Prose only; no step, Flow, code or frontmatter change.

- `docker-production-host` line 286: after "That is an **orchestrator**: Kubernetes, Nomad or Docker Swarm.", add one
  sentence linking [Cluster Architecture: Control Plane & Nodes](#/devops/k8s-cluster-architecture) as where the
  Kubernetes module starts; line 321 ("That is the Docker module. …"): append "The [Kubernetes](#/devops/k8s-cluster-architecture)
  module runs the same image on a cluster." (Flow note "They are a different module, with a different cost." stays.)
- `docker-pid1-healthcheck` line 335: append a link to [Probes & Graceful Termination](#/devops/k8s-probes-lifecycle)
  and drop "(named only here)".
- `ops-vms-containers` line 322 ("Orchestrators then place containers across many VMs."): add one sentence linking
  [Cluster Architecture: Control Plane & Nodes](#/devops/k8s-cluster-architecture).
- `service-discovery` after line 381 (the Kubernetes paragraph): one sentence linking
  [Cluster DNS & Service Discovery](#/devops/k8s-dns-discovery) for the hands-on version. Its sample uses port 8080
  and `/healthz` for readiness on a different service (`inventory`); leave it unchanged.

**Test:** `npx vitest run src/content-index`; `git diff --stat` shows only these 4 files with a few lines each; each new
link's slug exists in `content/devops/kubernetes/`; `npx vite build --outDir node_modules/.cache/k8s-8 --emptyOutDir`.

**Waves (5 agents at most):** Task 1 first. Wave A: Tasks 2, 3, 4, 5. Before Wave B the orchestrator reads `k8s-pods`
(Task 2), `k8s-deployments` (Task 3) and `k8s-secrets` (Task 5): the canonical Deployment shown within limits, the
names from the style sheet, Flow conventions for the control plane, nodes and Pods, JSONPath and template escaping,
and the link-not-repeat discipline against `ex-production` and the Docker module. It passes fixes into the Wave B
prompts. Wave B: Tasks 6, 7. Then Task 8, then Verification and the `reviewer`.

## Verification (after all tasks, one `tester` agent)

```bash
npm test
npx tsc -b --noEmit
npm run lint
npm run check:flows
npx vite build --outDir node_modules/.cache/k8s-final --emptyOutDir   # agents never run npm run build
```

Plus: `ls content/devops/kubernetes/*.mdx | wc -l` gives 24; `grep -L "status: ready" content/devops/kubernetes/*.mdx`
prints nothing; `grep -l "level: advanced" content/devops/kubernetes/*.mdx | wc -l` gives 6 and `level: beginner`
gives 6; the `order` values are 1-24 with no gaps or repeats; every `group:` value is one of the six in `_track.yaml`;
per file `grep -c "<Flow"` equals its `^## ` count; `grep -rn "PodSecurityPolicy" content/devops/kubernetes` hits only
the "removed in 1.25" sentence; `grep -rnE "extensions/v1beta1|apps/v1beta|autoscaling/v2beta|batch/v1beta1|policy/v1beta1"
content/devops/kubernetes` prints nothing. The orchestrator (not an agent) may run `npm run build` once at the end.

Manual check in `npm run dev` (orchestrator): the DevOps track page lists seven modules, Kubernetes last, with the
Kubernetes wheel in the sidebar in light and dark (blue, readable on both papers). Its groups appear in the order
above. Open `k8s-cluster-architecture`, `k8s-deployments`, `k8s-rolling-updates`, `k8s-ingress-gateway`,
`k8s-network-policies`, `k8s-statefulsets`, `k8s-probes-lifecycle` and `k8s-debugging-observability`: every Flow
plays and steps; `bash` and `yaml` blocks highlight; `text` renders plain; no `{.status.phase}`, `{{ .Values… }}`,
`*/15 * * * *` or `<pod>` is swallowed or garbled in prose; long commands wrap with `\`. Follow the new links from
Task 8. Light and dark, 1280px and 390px.

## Risks

- **Kubernetes facts drift and old tutorials are everywhere.** Writers (and models) default to removed APIs
  (`extensions/v1beta1` Ingress, PodSecurityPolicy, `autoscaling/v2beta2`, `batch/v1beta1` CronJob, dockershim, legacy
  ServiceAccount token Secrets). The Verification greps catch the API versions; the reviewer checks each **[verify]**
  item (sidecar GA version, Endpoints deprecation, nftables/ipvs status, ingress-nginx retirement, Helm 4 flags,
  in-place resize, kind LoadBalancer and NetworkPolicy support, event retention, PVC retention GA, `PGDATA` note)
  against the facts sheet wording, and greps for version numbers (`1\.[0-9]{2}`, `v[0-9]`).
- **Overlap with Docker, Express and the fundamentals.** Probes and shutdown (`ex-production`,
  `docker-pid1-healthcheck`), secrets as files (`docker-compose-config-secrets`), the Postgres image (`docker-postgres`),
  hardening (`docker-runtime-hardening`), debugging (`docker-debugging`), rollout theory (`ops-rolling-blue-green`,
  `ops-canary`) and service discovery (`system-design/service-discovery`) are owned elsewhere. The reviewer reads
  `k8s-probes-lifecycle`, `k8s-secrets`, `k8s-statefulsets`, `k8s-pod-security-namespaces`, `k8s-rolling-updates` and
  `k8s-debugging-observability` against their Scope lines first.
- **Security advice with real consequences.** Base64 is not encryption, "create Pods = read Secrets", `list` on
  Secrets, NetworkPolicies silently ignored without an enforcing CNI, default-deny egress breaking DNS, PDBs only
  covering voluntary disruptions, `automountServiceAccountToken`, and the `runAsNonRoot` + non-numeric user trap must be
  stated exactly. The reviewer reads Tasks 4 (`k8s-network-policies`), 5 (`k8s-secrets`) and 7 with that lens.
- **YAML length.** Real manifests exceed 25 lines quickly. Writers show the canonical Deployment in parts and name the
  path of each fragment (`spec.template.spec.containers[0]`); the content test catches overlong blocks, but a fragment
  without its path confuses readers (reviewer check).
- **Running-example consistency.** Names (`shop-api`, `api`, `db`, `db-0`, `pgdata-db-0`, `shop-api-config`,
  `shop-api-secrets`, `kind-shop`, `shop-prod`, node names), the label `app: shop-api`, port names and
  `DATABASE_URL` variants must match across 24 lessons, the Docker module and the fundamentals. The reviewer greps for
  `app:`, `name: shop`, `DATABASE_URL`, `postgres:` and `registry.example.com` and checks each against the style sheet.
- **Untestable samples.** Writers likely have no cluster; manifests are checked by parsing and (optionally)
  `kubeconform`. If the orchestrator has Docker and kind, it should apply the canonical Deployment, Service, ConfigMap,
  Secret and the `db` StatefulSet to a throwaway kind cluster once and confirm the Pods become Ready.
- **Readiness on the database.** `ex-production`'s `/readyz` runs `SELECT 1`, so a Postgres outage empties the
  Service. `k8s-probes-lifecycle` keeps the shop's choice and names the trade-off in one sentence; it must not quietly
  redesign `/readyz`.
- **Brand colour.** Both values are hand-computed (about 4.0:1 light on `--paper`, about 4.8:1 dark on `--sheet`); the
  existing contrast test is the arbiter. A swap is a one-line `style(…)` follow-up.
- **MDX traps.** JSONPath, Helm and Go templates and cron schedules break the build or render wrongly in prose; inside
  a Flow string they render literally but look wrong (not caught by tests: per-task grep).
- **Stale Docker sentences.** Until Task 8 lands, `docker-production-host` calls Kubernetes "a different module" with
  no link; ship Tasks 2-8 together in one branch.
