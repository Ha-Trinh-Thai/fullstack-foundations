# Foundations

A personal course site for full-stack fundamentals, in two sections:

- **Foundations** (`/`) teaches: twelve tracks of step-by-step lessons.
- **Practice** (`/practice`) lets you try it: outage stories where you pick a fix, watch what it does on an
  animated diagram, and learn why. Twenty stories: *Sale Day* (System Design, twelve scenarios), and six
  scenarios each in *Release Day* (DevOps), *The Order Mix-up* (Backend), *Break-in* (Security), *The Slow
  Page* (Frontend), *The Haunted Component* (React), *The Type That Lied* (TypeScript), *The Green Build*
  (Testing), *The Helpful Bot* (AI), *The Wrong Numbers* (Analytics), *Nothing Found* (Search), *The Quiet
  Chat* (Real-time), *The Endless Table* (Data Tables), *One Page, Four Teams* (Micro-frontends), *The Short
  Link* (URL shortener), *The Empty Feed* (News feed), *The Lost Upload* (File uploads), *The Tricky Script*
  (JavaScript traps), *The Slow Answer* (Algorithms) and *The Tangled Tables* (SQL & data modelling).

The Foundations tracks:

- **Generic CS**: data structures and algorithms
- **Frontend**: browsers, CSS, the JavaScript runtime, tooling, and frontend design patterns
- **Backend**: HTTP, APIs, databases, auth, and the design patterns that shape one service
- **Testing**: manual testing and test design, then automated tests from unit to end-to-end, load and CI
- **DevOps**: shipping and running the shop API: culture and DORA metrics, Linux and networking, CI, release strategies, config and secrets, cloud, containers and IaC, observability, incidents and supply-chain security, plus hands-on Docker and Kubernetes modules
- **System Design**: scaling, data, reliability, and whole systems
- **TypeScript**: how the checker works, generics and advanced types, up to type-level programming and tooling at scale
- **Frameworks & Libraries**: React, Vue and Angular, building the same shop three times, Next.js and Nuxt turning the React and Vue shops into full-stack apps, then Express building the Backend shop API and NestJS rebuilding it
- **Python**: the language end to end, from how the interpreter runs code to classes, type hints, packaging, asyncio and profiling
- **Rust**: the language's fundamentals, from cargo and the compiler to ownership, traits, smart pointers, concurrency, async and unsafe
- **Go**: the language's fundamentals, from the go command and the compiler to interfaces, errors, generics, goroutines, channels, testing, net/http and profiling
- **AI**: how language models work and how to build with them: LLM and GenAI fundamentals, vector databases, RAG, LangChain, LangGraph, FastAPI and building an agent harness, then Claude end to end, from the Messages API to agents, MCP, Claude Code and a support assistant for the shop running in production

Each lesson is a short series of steps. A step pairs a little text with a diagram that animates
from one step to the next, plus callout cards. Your progress and theme are saved in the browser.

## Run it

Node 22.12+ is required (see `.nvmrc`).

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit and component tests
npm run build    # static site in dist/ (also validates all content)
npm run lint
```

## Write lessons

Lessons live in `content/<track>/<module>/<slug>.mdx`. See **[docs/authoring.md](docs/authoring.md)**.

Two lessons are fully written as examples:
- `content/generic-cs/foundations/big-o.mdx`
- `content/system-design/foundations/napkin-math.mdx`

Everything else is a stub, waiting to be written.

Practice stories are typed data in `src/practice/stories/`; see "Practice stories" in the same guide.

## How it fits together

- `src/content-index/`: a Vite plugin reads and validates `content/` and exposes it as
  `virtual:content-index`.
- `src/lesson/remark-steps.ts`: turns each `##` section into a step and lifts its diagram out of
  the text.
- `src/lesson/LessonPage.tsx`: the step reader. Its diagram stage stays on screen between steps,
  so elements that keep their `id` animate.
- `src/diagram/`: the SVG diagram primitives. `src/diagram/iso/` holds the isometric `Scene` kit
  (blocks, cubes, crowds, links with flowing dots); see Scenes in the authoring guide.
- `src/practice/`: the Practice section: stories, their pages, the scenario player and its saved progress.
  It loads separately from the lessons (`lazy.tsx`).
- `src/app/`: the router, layout, sidebar, and home and track pages.

Design and plan: `docs/superpowers/`.

Inspired by the format of *Algo Lab* and *System Design* by Dilum Sanjaya. All lesson content here
is original.
