# Python Track Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an eighth track, **Python** (`content/python/`, `order: 6`, right after TypeScript), that covers the
language end to end: how Python runs, core types, functions, classes and the data model, iteration, I/O, type
hints, tooling, concurrency and performance. It has 5 modules and 40 lessons, rising from beginner to advanced, and
13 of them (33%) are `level: advanced`. There is **no running domain**: each lesson uses its own small example from
the style sheet below. The track is wired like `typescript`: a colour, an icon, a `<Flow>` on every step, and
`python` and `toml` code highlighting.

**Out of scope:** re-teaching CS ideas the Generic CS track already has (hash tables, dynamic arrays, Big-O,
memory and pointers, recursion): Python lessons link them and show only the Python side. No changes to `Flow`, the
reader, the content index or components beyond the wiring in Task 1. No third-party libraries in examples except in
the lessons about them (pytest, uv/pip/build tools, mypy/pyright, Ruff). No claims about Python 3.15 or later, and no
benchmark numbers beyond the facts sheet.

**Tech stack:** MDX lessons with one `<Flow>` per step (`src/diagram/flow/Flow.tsx`), `_track.yaml` with module
`groups`, `src/content-index/lesson-limits.ts`, design tokens, `lucide-react` 1.81 icons, Shiki via
`src/mdx/rehype-code.ts`.

## Decisions

- **Track id `python`; modules `py-foundations`, `py-functions`, `py-objects`, `py-iteration-types`,
  `py-ecosystem`.** The prefix keeps folder names apart from `generic-cs/foundations` and the like.
- **Every slug starts with `py-`.** The index keys lessons by `track/slug` (`src/content-index/buildIndex.ts:171`), so
  slugs only need to be unique per track, but the prefix keeps them globally unique and easy to grep, like `ng-`,
  `vue-` and `nest-` in Frameworks. No file in `content/` starts with `py-` today (checked).
- **Order 6, after TypeScript.** The user's choice. `frameworks` moves to 7 and `testing` to 8, the same way commit
  `165f1cb` reordered TypeScript (`_track.yaml` files, `README.md`, `CLAUDE.md`).
- **Code-track rules, like TypeScript:** a `<Flow>` on every step (the `needsFlowOnEveryStep` regex gains `python`).
  The code-block limits are already the same for every track (2 per step, 25 lines, 80 characters), so they need no
  change. No demos are planned: Python does not run in the browser frame.
- **Highlighting: add `python` and `toml` to `CODE_LANGS`.** Python is the subject; `toml` is needed for
  `pyproject.toml`, uv and Ruff config. No test pins the list itself; `src/mdx/code-blocks.test.tsx` checks languages
  through fixtures, so Task 1 adds a fixture the same way the Vue and Angular work did.
- **Colour: olive, about 75° hue.** Light `--track-python: #5f7a14`, `--track-text-python: #4b6110` (about 6.2:1 on
  `--card` `#f8f0e6`). Dark `#b5cc5c` for both (about 8.8:1 on the dark `--card` `#26231e`). The seven tracks sit at
  about 18° (frontend), 43° (typescript), 110° (generic-cs), 150° (backend), 200° (frameworks), 260° (system-design)
  and 330° (testing). The gap between ochre and green (43°-110°) is 67° wide; olive at 75° sits about 32° from each.
  The other wide gaps are worse in practice: an indigo (about 230°) would sit next to frameworks blue and focus blue,
  and a plum (about 295°) next to system-design lavender in dark mode. Python's own blue is taken by Frameworks.
- **Icon: `square-terminal`** (lucide `SquareTerminal`, confirmed in `node_modules/lucide-react` 1.81). It suggests the
  REPL, and no track uses it (`cpu`, `app-window`, `server`, `network`, `layers`, `flask-conical`, `braces`). lucide has no
  snake; `Worm` exists too but reads as a joke.
- **Five modules, levels rising:** Foundations (8; 7 beginner), Functions, Errors & Modules (7; 1 advanced),
  Objects & Classes (9; 4 advanced), Iteration, I/O & Types (7; 2 advanced), Tools, Concurrency & Performance (9;
  6 advanced). That makes 13/40 advanced, close to TypeScript's share (11/30).
- **Merges to stay at 40:** bytes and encodings go into `py-files-bytes` (they matter at the file boundary). The REPL
  and bytecode go into `py-how-python-runs`. Exception groups are one step of `py-exceptions`, and the asyncio
  lessons use them. Enums share a lesson with dataclasses. `send` and coroutine roots are one step of `py-generators`.
  Idioms close the track in `py-pythonic-idioms`. The "what's new" material is spread over the lessons through the
  facts sheet instead of having its own lesson.
- **Neutral examples (user's decision).** There is no shared domain and no shop. To keep 40 lessons varied but
  consistent, every lesson outline names its **example domain**, and the style sheet fixes naming, version and
  dependency rules.
- **Python 3.12 is the baseline.** Every sample runs on 3.12, 3.13 and 3.14 unless the prose labels it "3.13+" or
  "3.14+". 3.12 is the oldest version with the type-parameter syntax and the f-string rules the lessons use.
- **Type hints on function signatures from the first lesson**, with built-in types only until `py-type-hints`. That
  is how current Python reads, and `py-how-python-runs` explains in one sentence that hints are optional and not
  enforced.
- **Only verifiable version facts.** Every version-specific claim a writer may state is in the facts sheet.
  Anything else stays version-free.
- **Template:** `content/typescript/ts-foundations/narrowing-control-flow.mdx` (a code-heavy lesson with a `<Flow>` on
  every step and code walked through after each block).
- **Docs and CLAUDE.md are part of Task 1**, because the user listed them in the wiring. As in the TypeScript plan,
  the orchestrator confirms the `CLAUDE.md` edit with the user first (Open question 1).

## Open questions

1. **CLAUDE.md edit.** The orchestrator asks the user to confirm before Task 1 edits `CLAUDE.md` (lines 4, 34 and 37).
   If the user says no, skip that file and do everything else.

## Shared reference for all writers

### Example style sheet (no running domain)

- **One domain per lesson, the one named in its outline**, kept across all its steps. Do not use the site's shop
  (Mug/Cap/Tote, orders, carts): Python lessons stand alone. Keep values small and real-looking (`lap_times = [92.4,
  88.1, 90.7]`), and show the intermediate values the stage shows.
- **Naming:** `snake_case` for functions and variables, `PascalCase` for classes, `UPPER_SNAKE` for constants, nouns
  from the domain (`readings`, `playlist`, `seat`). Never `foo`, `bar`, `spam`, `eggs` or one-letter names, except
  `i`/`n`/`x` in maths and loop counters, and `T`/`K`/`V` for type parameters.
- **Version:** Python 3.12+. Label 3.13+ or 3.14+ features in the prose ("from Python 3.13").
- **Dependencies:** standard library only. Exceptions: `py-pytest` (pytest; `unittest.mock` is stdlib),
  `py-venvs-packaging` and `py-pyproject-publishing` (pip, uv, build, hatchling, twine), `py-type-hints`,
  `py-typing-generics` and `py-typing-advanced` (mypy, pyright as commands only), `py-pythonic-idioms` (Ruff). Other
  libraries (NumPy, pydantic, httpx, aiohttp, Cython, PyO3, py-spy) may be **named** in one clause, with no code and
  no claims about them.
- **No real network or real files** in samples, except in `py-files-bytes` (local files under a temporary folder).
  Simulate waits with `time.sleep` or `asyncio.sleep`, and say so in the prose.
- **Style:** PEP 8, 4-space indents, lines of 72 characters or fewer where possible (80 maximum), f-strings for
  formatting (`print` with commas only before `py-strings-text`). Show output in a trailing comment (`# 9`) or in the
  sentence after the block. Mark a line that raises with `# raises KeyError` (a short paraphrase). Quote an exact
  error message only after running the code on 3.12+ and copying it, because messages change between versions.
- **No `if __name__ == "__main__":` boilerplate** unless the step is about it (`py-modules-imports`) or needs it
  (`py-multiprocessing`).
- **Comparisons with JavaScript or TypeScript:** at most one sentence, with a link (readers may know the other
  tracks).
- **Code fences:** `python`, `toml`, `bash` (commands), `text` (output, REPL sessions with `>>>`, folder trees,
  tracebacks), `json` when a step reads JSON. REPL transcripts always go in a `text` fence.

### Version and tool facts (state them this way; leave out any version not listed here)

| Topic | Facts to use |
|---|---|
| Releases | A new feature release every October (PEP 602), each supported for about five years. Python 2 reached end of life on 1 January 2020. The track targets 3.12-3.14. **State no 3.15 features**; for anything newer, say "check the What's New page on docs.python.org". |
| 3.6-3.9 features still taught | 3.6 f-strings (PEP 498), `__init_subclass__` and `__set_name__` (PEP 487); 3.7 dict insertion order guaranteed by the language, `dataclasses` (PEP 557), `asyncio.run`, `breakpoint()`, `from __future__ import annotations` (PEP 563); 3.8 walrus `:=` (PEP 572), positional-only `/` (PEP 570), f-string `=` specifier, `Protocol`, `TypedDict`, `Literal`, `Final` in `typing`, `functools.cached_property`, `asyncio.CancelledError` became a `BaseException`, macOS `multiprocessing` default start method `spawn`; 3.9 dict `\|` and `\|=` (PEP 584), `list[int]` built-in generics (PEP 585), `str.removeprefix`/`removesuffix` (PEP 616), `zoneinfo` (PEP 615), `functools.cache`, `asyncio.to_thread`, `typing.Annotated` (PEP 593) |
| 3.10 | `match`/`case` (PEPs 634-636); `X \| Y` unions (PEP 604); `ParamSpec` (PEP 612); `TypeGuard` (PEP 647); `zip(..., strict=True)` (PEP 618); `@dataclass(slots=True, kw_only=True)`; `itertools.pairwise`; parenthesized multiple context managers officially supported |
| 3.11 | CPython 3.11 is 10-60% faster than 3.10, about **1.25x on average** on the standard benchmark suite (the specializing adaptive interpreter, PEP 659); exception groups and `except*` (PEP 654); `add_note` (PEP 678); fine-grained error locations in tracebacks (PEP 657); `tomllib` (read-only TOML, PEP 680); `asyncio.TaskGroup`, `asyncio.timeout`; `typing.Self` (PEP 673), `LiteralString`, `Never`, `assert_never`, `reveal_type`, `Required`/`NotRequired` (PEP 655), `TypeVarTuple` (PEP 646), `dataclass_transform` (PEP 681); `enum.StrEnum`; `datetime.UTC`; `contextlib.chdir`; int-to-str conversion limited to 4300 digits by default (`sys.set_int_max_str_digits`) |
| 3.12 | type-parameter syntax `def first[T](xs: list[T]) -> T`, `class Stack[T]:` and the `type` statement (PEP 695); f-strings formalised in the grammar, so the same quotes and backslashes work inside `{}` (PEP 701); comprehensions inlined for speed (PEP 709); `typing.override` (PEP 698); immortal objects (PEP 683: `None`, `True`, small ints have a fixed reference count); `itertools.batched`; `Path.walk`; `distutils` removed (PEP 632) |
| 3.13 | a new interactive REPL (colour, multiline editing, paste mode); an **experimental free-threaded build** (PEP 703), installed as `python3.13t`, `sys._is_gil_enabled()`; an **experimental JIT** (PEP 744), off by default; `typing.TypeIs` (PEP 742), `ReadOnly` for TypedDict (PEP 705), type-parameter defaults (PEP 696), `warnings.deprecated` (PEP 702); `copy.replace()`; `asyncio.Queue.shutdown()`; many "dead batteries" modules removed (PEP 594, e.g. `cgi`, `telnetlib`) |
| 3.14 | template strings `t"..."` that build a `string.templatelib.Template`, not a `str` (PEP 750); annotations evaluated lazily (PEPs 649 and 749, module `annotationlib`); the **free-threaded build is officially supported** (PEP 779) but still a separate, optional build; multiple interpreters in the stdlib, `concurrent.interpreters` and `InterpreterPoolExecutor` (PEP 734); `compression.zstd` (PEP 784); `except A, B:` without parentheses when there is no `as` (PEP 758); a `SyntaxWarning` for `return`, `break` or `continue` leaving a `finally` block (PEP 765); `multiprocessing` default start method `forkserver` on POSIX except macOS (macOS and Windows keep `spawn`); `python -m asyncio ps PID` and `pstree PID` to inspect running tasks |
| CPython internals | source → tokens → AST → bytecode for a stack-based VM; `dis.dis(f)` shows it, and bytecode changes between versions (show `dis` output in a `text` block labelled "3.13 output; yours may differ"); imported modules are cached as `__pycache__/name.cpython-313.pyc`, the script you run directly is not; other implementations: PyPy (JIT), MicroPython, GraalPy |
| Runtime defaults (CPython details, say "in CPython") | small ints -5 to 256 are cached, so never compare numbers or strings with `is`; default recursion limit 1000 (`sys.getrecursionlimit()`); the GIL switch interval is 5 ms (`sys.getswitchinterval()` returns `0.005`); `sys.getrefcount(x)` reports one more than you expect (its own argument) and exact counts vary by version, so show changes, not absolute numbers; `sys.getsizeof` is shallow (a list's size excludes its items); memory is freed by reference counting plus a cyclic garbage collector (`gc`) |
| Numbers | `0.1 + 0.2` → `0.30000000000000004`; `round(2.5)` → `2` and `round(3.5)` → `4` (round half to even); `-7 // 2` → `-4`, `-7 % 2` → `1`; `bool` is a subclass of `int`; `Decimal('0.1')` (from a string, not a float) |
| Free threading | PEP 703 makes the GIL optional in a separate build. In 3.13 it is experimental, in 3.14 supported but not the default. Importing a C extension that is not marked as safe re-enables the GIL with a warning, unless `PYTHON_GIL=0` or `-X gil=0` is set. Single-threaded code runs somewhat slower on that build. **No numbers.** |
| Packaging | `pyproject.toml`: `[build-system]` (PEP 518), `[project]` metadata (PEP 621), build backends called by frontends (PEP 517: hatchling, setuptools, flit-core, pdm-backend), editable installs (PEP 660), `[dependency-groups]` (PEP 735), inline script metadata `# /// script` (PEP 723), the standard lock file `pylock.toml` (PEP 751, accepted in 2025; make no claims about tool support); `py.typed` marks a typed package (PEP 561); namespace packages without `__init__.py` (PEP 420); `python -m build` makes an sdist and a wheel; a pure-Python wheel is tagged `py3-none-any`; PyPI never accepts the same file name twice, so a version number cannot be re-uploaded; PEP 668 "externally-managed-environment" stops `pip install` into an OS-managed Python |
| pip and venv | `python -m venv .venv`; activate with `source .venv/bin/activate` (Windows `.venv\Scripts\activate`); activation mainly puts the venv's `bin` first on `PATH` (it also sets `VIRTUAL_ENV`, the prompt and `deactivate`), and `sys.prefix` differs from `sys.base_prefix` inside a venv; `python -m pip install`, `pip freeze > requirements.txt`, `pip install -r requirements.txt` |
| uv (Astral, written in Rust) | `uv init`, `uv add`, `uv remove`, `uv sync`, `uv lock` (writes `uv.lock`), `uv run`, `uv venv`, `uv pip install`, `uv python install 3.13`, `uv tool install` and `uvx`, `uv build`, `uv publish`; reads `.python-version`; `uv run script.py` honours PEP 723 metadata. Say "much faster than pip" without numbers |
| Linters and checkers | Ruff (Astral): `ruff check`, `ruff check --fix`, `ruff format`, config in `[tool.ruff]`; mypy (`mypy --strict`) and pyright; by default mypy does not check the body of a function that has no annotations; `# type: ignore[code]` |
| pytest | files `test_*.py` or `*_test.py`, functions `test_*`; plain `assert` with assertion rewriting; `pytest -q`, `-k expr`, `-x`, `--lf`; `@pytest.fixture` (yield for teardown, `scope=`), `conftest.py`; `@pytest.mark.parametrize`; `pytest.raises(ValueError, match=...)`; `pytest.approx`; built-in fixtures `tmp_path`, `monkeypatch`, `capsys`; `unittest.mock.patch` patches the name where it is **looked up**, `autospec=True`; coverage through the pytest-cov plugin (`--cov`); Hypothesis exists for property-based tests (name only) |
| asyncio | `asyncio.run(main())`; calling an `async def` returns a coroutine object that does nothing until awaited; `asyncio.create_task` (keep a reference: the loop holds only a weak one); `asyncio.gather(..., return_exceptions=True)`; `TaskGroup` cancels the other tasks when one fails and raises an `ExceptionGroup`; `asyncio.timeout(2)` and `wait_for`; `Semaphore`, `Queue` with `task_done()` and `join()`; `asyncio.to_thread`; debug mode `asyncio.run(main(), debug=True)` or `PYTHONASYNCIODEBUG=1` |
| Threads and processes | `threading.Thread`, `Lock`, `queue.Queue`; `concurrent.futures.ThreadPoolExecutor` and `ProcessPoolExecutor` (`submit`, `map`, `as_completed`); blocking I/O and many C extensions release the GIL; `counter += 1` is not atomic across threads; process arguments and results are pickled (a lambda cannot be pickled); `spawn` re-imports the main module, so the `__main__` guard is required; `fork` with threads running is unsafe |
| Files and text | `open()` without `encoding=` uses the locale's encoding, which is not always UTF-8 (notably on Windows), so always pass `encoding="utf-8"` in text mode; `'é'.encode('utf-8')` → `b'\xc3\xa9'`; `csv` files are opened with `newline=""`; `json.dumps(..., ensure_ascii=False)`; `os.replace` is atomic on the same filesystem; `sqlite3`'s connection used in `with` commits or rolls back but does **not** close |

### Flow and MDX rules

- One `<Flow label w={24} h nodes hops />` right after each step's `<StepMeta>`; `h` 8-12; 4-8 hops; at most 6-8
  nodes; at least 2.5 units between boxes a message travels between; message labels of 20 characters or fewer. Each
  `note` says **why** and agrees with the prose and the code.
- **What a Flow shows in this track: names, objects and calls moving through the interpreter.** Node kinds:
  your code or the caller (`client`); a source file such as `tip.py` (`plain`, the file name as `sub`); the
  interpreter, compiler, VM, a thread, a process or the event loop (`worker`); an **object** in memory (`plain`, with
  its type as `sub`, for example `sub: 'list'`); a **name** or binding, a protocol, an ABC or a type hint
  (`interface`, dashed: it refers to things, it holds no data); the lesson's subject (a decorator, a generator, a
  descriptor, the GIL) is `pattern`; a file on disk (`db`); a cache (`cache`); a queue (`queue`); a website or API
  (`server` or `external`).
- **Hops:** `request` = a call or an argument passed (label it `area(3, 4)`); `response` = a return value (label it
  with the value); `data` = a reference being bound, or a value yielded or flowing down a pipeline (label it with the
  value, for example `[1, 2]`); `event` = a signal such as a task waking up or `StopIteration`; `error` = an exception
  propagating (label it with the exception type, for example `KeyError`); `{ at }` = work inside one node. **Tags** hold
  the current value, length, type or reference count (`[1, 2, 3]`, `refs 2`, `int`). Tones: `active` = the frame or
  thread running now, `hot` = busy or holding a lock, `good` = done, `down` = failed or freed.
- **Python names in prose break Markdown.** Always put these in backticks: dunder names (`__init__` outside backticks
  renders as bold "init"), `*args` and `**kwargs` (emphasis), dict and set literals (`{'a': 1}`, `{1, 2}`: a bare
  brace set crashes MDX, and a test checks it), comparisons with `<` or `>`, and anything with `{` (f-strings). Use
  backticks in `##` headings too, or reword ("Star arguments"). Never start a prose line with `>>>` (it becomes a
  quote); REPL sessions go in a `text` fence. Frontmatter `summary` and `title` strings avoid dunder names and `*`.
- **Inside code fences:** never start a line with `## ` (the step counter reads it as a step), so Python comments use
  a single `# `. 2 blocks per step at most, 25 lines each at most, lines of 80 characters at most (`text` blocks are
  not measured).
- **Inside Flow props** (JS strings): write apostrophes as `\'`, never use double quotes, and keep Python string
  values out of labels where you can (`label: 'get(key)'` rather than a quoted key).
- **Links:** within the track `#/python/<slug>`. Other tracks:
  `[Memory & Pointers](#/generic-cs/memory-and-pointers)`, `[Hash Tables](#/generic-cs/hash-tables)`,
  `[Dynamic Arrays](#/generic-cs/dynamic-arrays)`, `[Big-O Notation](#/generic-cs/big-o)`,
  `[Recursion](#/generic-cs/recursion)`, `[Binary Representation](#/generic-cs/binary-representation)`,
  `[Memoization & Tabulation](#/generic-cs/memoization-tabulation)`, `[Closures & Scope](#/frontend/closures-scope)`,
  `[The Event Loop](#/frontend/event-loop)`, `[Promises & async/await](#/frontend/promises-async)`,
  `[Modules & Bundlers](#/frontend/modules-bundlers)`, `[Processes & Threads](#/backend/processes-threads)`,
  `[Concurrency Models](#/backend/concurrency-models)`, `[The Node.js Event Loop](#/backend/node-event-loop)`,
  `[Decorator & Proxy](#/backend/dp-decorator-proxy)`, `[How the Checker Thinks](#/typescript/how-ts-checks)`,
  `[Generics](#/typescript/generics)`, `[Variance & Assignability](#/typescript/variance-assignability)`,
  `[Classes & Structural Typing](#/typescript/classes-structural)`,
  `[Unit Tests with Vitest](#/testing/unit-tests)`, `[Test Doubles](#/testing/test-doubles)`,
  `[Coverage & Mutation Testing](#/testing/coverage-mutation)`. Writers check the title of any other linked lesson in
  its frontmatter.
- **Frontmatter:** `title`, `order`, `group`, `summary`, `minutes`, `level`, `status: ready`, `learn` (4-6 items, each
  pointing at the step that first teaches it). Quote strings that contain `:` or `&`.

## Track file

`content/python/_track.yaml`:

```yaml
title: Python
description: "Python from how the interpreter runs your code to asyncio and profiling: types, functions, classes, the data model, iteration, type hints, packaging and concurrency."
color: python
order: 6
modules:
  - id: py-foundations
    title: "Foundations"
    groups: ["How Python Runs", "Core Types & Flow", "Collections"]
  - id: py-functions
    title: "Functions, Errors & Modules"
    groups: ["Functions", "Program Structure"]
  - id: py-objects
    title: "Objects & Classes"
    groups: ["Classes", "Inheritance & Protocols", "Under the Hood"]
  - id: py-iteration-types
    title: "Iteration, I/O & Types"
    groups: ["Iteration", "Data & I/O", "Type Hints"]
  - id: py-ecosystem
    title: "Tools, Concurrency & Performance"
    groups: ["Projects & Tools", "Concurrency", "Performance & Style"]
```

## Lessons

Every step has one `<StepMeta short kind />` and one `<Flow>`. Step lines give **title** (kind): content.
**Code** marks a step with a code block (usually one, never more than 2). Writers may adjust step titles slightly.
Slugs, orders, groups, levels and summaries stay fixed, because other lessons link to them. Every lesson has 9 steps;
7-10 are allowed. **Example** is the lesson's domain (style sheet).

### Module `py-foundations` (8 lessons)

#### Group "How Python Runs"

**F1. `py-how-python-runs`: "How Python Runs" (order 1, beginner, 13 min)**
Summary: "What happens between typing python tip.py and seeing the answer: the interpreter, source compiled to bytecode, the virtual machine, cached .pyc files and the REPL."
Example: a tip calculator, `tip.py`.
Intro: the track opener. Python 3.12+ baseline; each lesson has its own small example; the Flow controls.
1. **Compiled or interpreted?** (problem): `python3 tip.py` prints `Tip: 7.20`. The answer is both.
2. **The interpreter** (idea): Python the language vs CPython the program (written in C); PyPy, MicroPython, GraalPy.
3. **Source to bytecode** (idea): tokens → AST → bytecode for a stack VM; `dis.dis(tip)`. **Code** (`python`, plus a `text` block of 3.13 output).
4. **The evaluation loop** (idea): one instruction at a time on a value stack; the 3.11 specializing interpreter.
5. **`__pycache__` and .pyc files** (technique): imported modules are cached per version; the main script is not.
6. **The REPL** (technique): `>>>`, `_`, `help()`, `python -i tip.py`; the 3.13 REPL. **Code** (`text` session).
7. **Dynamic and strong typing** (idea): names have no type, objects do; `'3' + 4` raises `TypeError`; a name can be rebound to another type. Type hints are optional and not enforced (link `py-type-hints`). **Code**.
8. **Errors wait until the line runs** (case): a typo in a branch that never ran ships; `SyntaxError` at compile time vs `NameError` at run time; why linters and tests matter (links `py-pythonic-idioms`, `py-pytest`).
9. **Recap** (recap).

**F2. `py-names-objects`: "Names, Objects & Mutability" (order 2, beginner, 14 min)**
Summary: "Every value is an object with an identity, a type and a value, and variables are names bound to objects: what that means for assignment, is versus ==, copies, and mutable versus immutable types."
Example: a music playlist. Links: [Memory & Pointers](#/generic-cs/memory-and-pointers).
1. **The playlist that changed twice** (problem): `backup = playlist; playlist.append(...)` changes both.
2. **Identity, type, value** (idea): `id()`, `type()`; functions and ints are objects too.
3. **Names are labels** (idea): assignment binds a name to an object and copies nothing. **Code**.
4. **`is` vs `==`** (technique): identity vs equality; `is None`; never `is` for numbers or strings (CPython caching).
5. **Mutable and immutable** (idea): list, dict, set vs int, str, tuple, frozenset; `+=` mutates a list but rebinds an int. **Code**.
6. **Passing to functions** (idea): the function gets the same object; rebinding the parameter changes nothing outside, mutating does.
7. **Copies** (technique): `list(a)`, `a[:]`, `copy.copy`, `copy.deepcopy`; a shallow copy of nested lists. **Code**.
8. **The shared row** (case): `[[0] * 3] * 3` repeats one inner list; fix with a comprehension (link `py-comprehensions`).
9. **Recap** (recap).

#### Group "Core Types & Flow"

**F3. `py-numbers-truthiness`: "Numbers, Booleans & None" (order 3, beginner, 13 min)**
Summary: "Python's numeric types and their surprises: ints without overflow, float rounding, Decimal for money, floor division with negatives, bool as an int, truthiness, and None."
Example: rainfall readings and splitting a restaurant bill. Links: [Binary Representation](#/generic-cs/binary-representation).
1. **0.1 + 0.2** (problem): it prints `0.30000000000000004`.
2. **int never overflows** (idea): arbitrary precision; `2 ** 100`; `1_000_000`.
3. **float is a binary double** (idea): why 0.1 is inexact; `math.isclose`; `round(2.5)` is `2`. **Code**.
4. **Decimal and Fraction** (technique): `Decimal('0.10')` from strings; money as `Decimal` or whole cents. **Code**.
5. **Division** (technique): `/` always gives a float, `//` floors (`-7 // 2` is `-4`), `%` follows the divisor, `divmod`.
6. **bool is an int** (idea): `True + True` is `2`; chained comparisons `0 < mm < 50`.
7. **Truthiness** (technique): the falsy values; `and`/`or` return an operand; `x or default`.
8. **None and the zero trap** (case): `if rainfall:` skips a real `0.0`; use `is None`; a function with no `return` gives `None`.
9. **Recap** (recap).

**F4. `py-strings-text`: "Strings & f-strings" (order 4, beginner, 14 min)**
Summary: "Text in Python: immutable Unicode strings, indexing and slicing, everyday methods, f-strings and format specs, and why join beats += in a loop."
Example: a train departure board.
1. **A board that won't line up** (problem): `str()` and `+` everywhere; ragged columns.
2. **A sequence of code points** (idea): `len`, indexes, negative indexes; `s[0] = 'X'` raises `TypeError`.
3. **Slicing** (technique): `s[start:stop:step]`, `s[::-1]`; out-of-range slices do not raise. **Code**.
4. **Everyday methods** (technique): `split`, `strip`, `join`, `replace`, `startswith`, `removeprefix`, `in`.
5. **f-strings** (technique): expressions, `!r`, the `=` specifier; same quotes inside since 3.12. **Code**.
6. **Format specs** (technique): `:>8`, `:<12`, `:.2f`, `:,`, `:%`; the aligned board. **Code**.
7. **Building strings** (idea): `''.join(parts)` vs `+=` in a loop; CPython sometimes optimises `+=`, but do not rely on it.
8. **Raw strings, escapes, triple quotes** (case): Windows paths and regex `r'\d+'`; 3.14 t-strings in one sentence (they build a template, not a `str`); bytes come later (link `py-files-bytes`).
9. **Recap** (recap).

**F5. `py-control-flow`: "Control Flow & Loops" (order 5, beginner, 13 min)**
Summary: "Decide and repeat: if, elif and else, conditional expressions, for over any iterable with range, enumerate and zip, while, break, continue and the loop else, and the walrus operator."
Example: a thermostat schedule.
1. **Indentation is syntax** (problem): one misindented line changes the meaning; `IndentationError`.
2. **if, elif, else** (technique): the conditional expression `a if cond else b`.
3. **for iterates over things** (idea): no index counter; `range(start, stop, step)` excludes stop. **Code**.
4. **enumerate and zip** (technique): index plus value; parallel lists; `strict=True`. **Code**.
5. **while** (technique): an unknown number of repeats; making sure it ends.
6. **break, continue and the loop else** (technique): `else` runs when no `break` happened, the search pattern. **Code**.
7. **The walrus operator** (technique): `:=` in a `while` that reads chunks.
8. **Changing a list while looping** (case): removing items skips the next one; loop over a copy or build a new list; a dict raises `RuntimeError`. `match` is covered in `py-pattern-matching`.
9. **Recap** (recap).

#### Group "Collections"

**F6. `py-lists-tuples`: "Lists, Tuples & Unpacking" (order 6, beginner, 14 min)**
Summary: "Python's sequences: lists that grow, tuples that don't, slicing and slice assignment, unpacking with a star, sorting with key, and what each operation costs."
Example: a running club's lap times. Links: [Dynamic Arrays](#/generic-cs/dynamic-arrays), [Big-O Notation](#/generic-cs/big-o).
1. **Lap times in a list** (problem): add, find the fastest, drop the slowest.
2. **A list is a dynamic array of references** (idea): `append` amortised O(1), `insert(0, x)` O(n).
3. **Everyday operations** (technique): `append`, `extend`, `pop`, `remove`, `index`; `in` is O(n). **Code**.
4. **Slices and slice assignment** (technique): copy, replace a range, `del laps[1:3]`.
5. **Tuples** (idea): immutable records; hashable when their items are; `(x,)`.
6. **Unpacking** (technique): `a, b = b, a`; `best, *rest = laps`; unpacking in `for`. **Code**.
7. **Sorting** (technique): `sorted` vs `.sort()` (returns `None`); `key=`, `reverse=`; a stable sort. **Code**.
8. **Picking the container** (case): a queue on a list vs `collections.deque` (link `py-stdlib-tour`); `x in big_list` in a loop vs a set.
9. **Recap** (recap).

**F7. `py-dicts-sets`: "Dicts & Sets" (order 7, beginner, 14 min)**
Summary: "Hash-based containers: dict lookups, insertion order, get and setdefault, merging with |, sets for membership and set algebra, and what makes a value hashable."
Example: bird sightings on a nature walk. Links: [Hash Tables](#/generic-cs/hash-tables).
1. **Counting sightings** (problem): a list of pairs, searched every time.
2. **A dict maps keys to values** (idea): average O(1) lookup through a hash; `KeyError`. **Code**.
3. **Safe access** (technique): `get`, `setdefault`, `in`; `Counter` and `defaultdict` previewed (link `py-stdlib-tour`).
4. **Iterating** (technique): `.items()`, `.keys()`, `.values()` views; insertion order guaranteed since 3.7.
5. **Merging** (technique): `|` and `|=`, `{**a, **b}`; later keys win. **Code**.
6. **Hashability** (idea): a list key raises `TypeError`; a tuple works if its items do; equal objects must hash equal (link `py-dunder-methods`).
7. **Sets** (technique): uniqueness, `&`, `|`, `-`, `^`; `set()` vs `{}`; `frozenset`. **Code**.
8. **De-duplicating in order** (case): `list(dict.fromkeys(birds))` vs `set`, which loses the order.
9. **Recap** (recap).

**F8. `py-comprehensions`: "Comprehensions" (order 8, intermediate, 13 min)**
Summary: "Build lists, dicts and sets in one expression: mapping and filtering, nested loops, generator expressions for large data, and when a plain loop reads better."
Example: student grades for a class.
1. **Four lines for one list** (problem): the append loop.
2. **List comprehensions** (technique): `[expr for x in xs if cond]` and how to read it. **Code**.
3. **Filter or choose?** (technique): a trailing `if` filters; `a if c else b` in front chooses.
4. **Dict and set comprehensions** (technique): name → grade; inverting a dict. **Code**.
5. **Nested loops** (technique): `[x for row in grid for x in row]`, the same order as nested `for`.
6. **Their own scope** (idea): the loop variable does not leak; 3.12 inlining is only about speed.
7. **Generator expressions** (technique): `sum(g * g for g in grades)` builds no list; lazy and single-use (link `py-generators`). **Code**.
8. **When a loop reads better** (case): side effects, several steps, three levels of nesting.
9. **Recap** (recap).

### Module `py-functions` (7 lessons)

#### Group "Functions"

**N1. `py-function-arguments`: "Functions & Arguments" (order 1, beginner, 14 min)**
Summary: "Define functions that are hard to call wrong: positional and keyword arguments, defaults, star arguments, keyword-only and positional-only parameters, and the mutable default trap."
Example: a unit converter (km, miles, °C, °F).
1. **A call nobody can read** (problem): `convert(12, 'km', 'mi', 2, True)`.
2. **def, return and None** (idea): no `return` gives `None`; docstrings. **Code**.
3. **Keyword arguments and defaults** (technique): calling by name; defaults are evaluated once, at `def` time.
4. **The mutable default** (case): `def log(entry, history=[])` keeps growing; the `None` sentinel. **Code**.
5. **Star arguments** (technique): `*args` as a tuple, `**kwargs` as a dict.
6. **Keyword-only and positional-only** (technique): `*` and `/` in the signature. **Code**.
7. **Unpacking into a call** (technique): `convert(*pair, **options)`.
8. **Designing the signature** (solution): `convert(12, src='km', dst='mi', digits=2)`.
9. **Recap** (recap).

**N2. `py-scope-closures`: "Scope & Closures" (order 2, intermediate, 14 min)**
Summary: "How Python finds a name (local, enclosing, global, built-in), why assigning makes a name local, global and nonlocal, closures that remember, and the late-binding loop trap."
Example: a game scoreboard. Links: [Closures & Scope](#/frontend/closures-scope) (one sentence: JS has block scope, Python does not).
1. **UnboundLocalError** (problem): `score += 1` inside a function.
2. **LEGB** (idea): the lookup order; `if` and `for` blocks create no scope. **Code**.
3. **Assignment decides** (idea): the compiler marks a name local for the whole function; hence the error.
4. **global and nonlocal** (technique): when they are needed and why `global` is a smell. **Code**.
5. **Closures** (technique): `make_counter()`; the inner function keeps its cells (`__closure__`). **Code**.
6. **Late binding** (case): `[lambda: i for i in range(3)]` all return 2; fix with `i=i` or `functools.partial`.
7. **Shadowing built-ins** (technique): `list = [...]` breaks `list()`; `sum`, `id`, `type`, `input`.
8. **Closure or class?** (solution): one piece of state → closure; several → class (link `py-classes`).
9. **Recap** (recap).

**N3. `py-first-class-functions`: "Functions as Values" (order 3, intermediate, 13 min)**
Summary: "Pass functions around: key functions for sorted, min and max, lambda and its limits, map and filter versus comprehensions, functools.partial, and the operator module."
Example: a library catalogue (title, author, year).
1. **Sort by what?** (problem): books by year, then title.
2. **Functions are objects** (idea): assign them, store them, pass them. **Code**.
3. **Key functions** (technique): `sorted(key=)`, `min`/`max(key=)`, tuple keys. **Code**.
4. **lambda** (technique): one expression, no statements; name it with `def` if reused.
5. **map and filter** (idea): lazy iterators; a comprehension usually reads better.
6. **functools.partial** (technique): pre-filled arguments; `reduce` in one sentence. **Code**.
7. **The operator module** (technique): `itemgetter`, `attrgetter`, `methodcaller`.
8. **A dispatch table** (case): a dict of command name → function replaces an `if`/`elif` chain.
9. **Recap** (recap).

**N4. `py-decorators`: "Decorators" (order 4, advanced, 15 min)**
Summary: "Wrap functions without editing them: what @ does, writing a decorator with functools.wraps, decorators that take arguments, stacking order, caching decorators, and class decorators."
Example: timing and retrying a (simulated) weather lookup. Links: [Decorator & Proxy](#/backend/dp-decorator-proxy), [Memoization & Tabulation](#/generic-cs/memoization-tabulation).
1. **Timing code pasted everywhere** (problem).
2. **@ is an assignment** (idea): `fetch = timed(fetch)`, run once at definition time. **Code**.
3. **A proper wrapper** (technique): star arguments, return the result, `functools.wraps` keeps `__name__` and `__wrapped__`. **Code**.
4. **Decorators with arguments** (technique): `@retry(times=3)` is a function that returns a decorator. **Code**.
5. **Stacking order** (idea): the decorator nearest `def` applies first, and the top one runs first.
6. **Built-in decorators** (technique): `functools.cache`, `lru_cache(maxsize=)` (hashable arguments only); `property`, `classmethod`, `staticmethod` previewed (link `py-classes`).
7. **Class decorators and callable objects** (technique): `@dataclass` is a class decorator; a class with `__call__` as a decorator.
8. **When decorators hurt** (case): hidden behaviour, import-time side effects; `lru_cache` on a method keeps `self` alive (link `py-memory-gc`); typing a decorator needs `ParamSpec` (link `py-typing-generics`).
9. **Recap** (recap).

#### Group "Program Structure"

**N5. `py-exceptions`: "Exceptions" (order 5, intermediate, 15 min)**
Summary: "Handle failure the Python way: try, except, else and finally, the exception hierarchy, raising and chaining with from, custom exceptions, EAFP, and exception groups."
Example: loading a sensor's config file (simulated with a string).
1. **Reading a traceback** (problem): bottom-up; the 3.11 `^^^^` markers. **Code** (`text`).
2. **try, except, else, finally** (technique): what runs when. **Code**.
3. **The hierarchy** (idea): `BaseException` vs `Exception`; catch the narrowest; why a bare `except:` also catches Ctrl-C.
4. **Raising and chaining** (technique): `raise ConfigError(...) from err`; `__cause__` vs `__context__`. **Code**.
5. **Custom exceptions** (technique): one base class per package, extra fields.
6. **EAFP vs LBYL** (idea): try the lookup vs check first; check-then-open races.
7. **Exception groups** (technique): `ExceptionGroup`, `except*`, `add_note` (3.11); they come from `TaskGroup` (link `py-asyncio-patterns`). **Code**.
8. **Swallowed errors** (case): `except Exception: pass` hides a typo; log and bare `raise`; a `return` in `finally` swallows the exception (3.14 warns).
9. **Recap** (recap).

**N6. `py-modules-imports`: "Modules, Packages & Imports" (order 6, intermediate, 15 min)**
Summary: "How import really works: modules as objects cached in sys.modules, the search path, packages, absolute and relative imports, the main-module check, and circular imports."
Example: a small `weather` package (`fetch`, `parse`, `report`). Links: [Modules & Bundlers](#/frontend/modules-bundlers).
1. **ModuleNotFoundError** (problem): it works from one folder and not from another.
2. **A module is an object** (idea): `import` runs the file once and caches it in `sys.modules`. **Code**.
3. **Where Python looks** (technique): `sys.path` (script folder, `PYTHONPATH`, site-packages); `python -m weather.report`.
4. **Packages** (technique): a folder with `__init__.py`; namespace packages without one; `__all__`. **Code** (`text` tree).
5. **Absolute and relative imports** (technique): `from .parse import read`, only inside a package.
6. **`__name__` and the main module** (technique): `if __name__ == "__main__":`, `__main__.py`. **Code**.
7. **Circular imports** (case): a partially initialised module and its `AttributeError`; move code or import inside a function.
8. **Keep imports cheap** (solution): no work at import time; no `from x import *`; a file named `random.py` shadows the stdlib.
9. **Recap** (recap).

**N7. `py-pattern-matching`: "Structural Pattern Matching" (order 7, intermediate, 14 min)**
Summary: "match and case beyond a switch: literal, capture and wildcard patterns, sequences and mappings, class patterns, guards, and the trap of matching on a bare name."
Example: events from a smart-home hub (dicts and small classes).
1. **if/elif over shapes** (problem): nested `isinstance` and `len` checks.
2. **match with literals** (technique): `case 'on':`, `|`, `_`. **Code**.
3. **Capture patterns** (idea): a bare name captures; `case OFF:` captures everything, `case Mode.OFF:` compares.
4. **Sequence patterns** (technique): `case ['dim', room, level]`, `[first, *rest]`; `str` never matches a sequence pattern. **Code**.
5. **Mapping patterns** (technique): `{'type': 'temp', 'value': v}`; extra keys are allowed; `**rest`.
6. **Class patterns** (technique): `case Motion(room=r)`; `__match_args__`, which dataclasses set (link `py-dataclasses-enums`). **Code**.
7. **Guards and as** (technique): `case {...} if v > 30`; `as` binds a sub-pattern.
8. **When not to match** (case): plain value dispatch → a dict; matching should not replace polymorphism.
9. **Recap** (recap).

### Module `py-objects` (9 lessons)

#### Group "Classes"

**O1. `py-classes`: "Classes & Instances" (order 1, beginner, 14 min)**
Summary: "Bundle data and behaviour: class and instance attributes, the initializer and self, methods, properties for validated attributes, and classmethod and staticmethod."
Example: a parking meter.
1. **Data in dicts, logic everywhere** (problem).
2. **A class and its instances** (idea): `__init__`, the instance namespace `__dict__`. **Code**.
3. **self and methods** (idea): `meter.add(2)` is `ParkingMeter.add(meter, 2)`; bound methods.
4. **Class vs instance attributes** (technique): a shared rate; the mutable class attribute trap. **Code**.
5. **Properties** (technique): `@property` with a setter that validates; no Java-style getters. **Code**.
6. **classmethod and staticmethod** (technique): an alternative constructor `from_receipt`.
7. **Privacy by convention** (idea): `_name`; name mangling for `__name`.
8. **The unreadable print** (case): `<__main__.ParkingMeter object at 0x…>`; add `__repr__` (link `py-dunder-methods`).
9. **Recap** (recap).

**O2. `py-dunder-methods`: "The Data Model: Special Methods" (order 2, intermediate, 15 min)**
Summary: "Make your objects work with Python's syntax: repr and str, equality and hashing, operators and NotImplemented, len, indexing and iteration, truthiness, and callables."
Example: a 2D `Vector` and a bookshelf `Shelf` container.
1. **len(shelf) fails** (problem).
2. **Syntax calls special methods** (idea): `len(x)` → `type(x).__len__(x)`, looked up on the type. **Code**.
3. **repr and str** (technique): one for developers, one for users; `!r`.
4. **Equality and hashing** (technique): defining `__eq__` sets `__hash__` to `None`; equal objects, equal hashes. **Code**.
5. **Operators** (technique): `__add__`, `__mul__`, `__rmul__`; return `NotImplemented`. **Code**.
6. **Containers** (technique): `__len__`, `__getitem__` (iteration and `in` come for free), `__contains__`, `__iter__`.
7. **Truthiness and ordering** (technique): `__bool__` falls back to `__len__`; `functools.total_ordering`.
8. **Objects you can call** (case): `__call__`, a configured price formatter.
9. **Recap** (recap).

**O3. `py-dataclasses-enums`: "Dataclasses, NamedTuple & Enum" (order 3, intermediate, 14 min)**
Summary: "Stop writing boilerplate: dataclasses with defaults, frozen, order and slots, field default factories, NamedTuple for light records, and Enum for fixed sets of values."
Example: a recipe app (`Ingredient`, a `Unit` enum).
1. **Fifteen lines of init, repr and eq** (problem).
2. **@dataclass** (technique): generated `__init__`, `__repr__`, `__eq__`. **Code**.
3. **Defaults** (technique): a mutable default is rejected → `field(default_factory=list)`; `kw_only=True`.
4. **frozen, order, slots** (technique): hashable immutable records; `slots=True`. **Code**.
5. **Validation** (technique): `__post_init__`; dataclasses never check types.
6. **NamedTuple** (technique): a tuple with names; unpacking; `_replace`; `dataclasses.replace` and `copy.replace` (3.13).
7. **Enum** (technique): `Enum`, `auto()`, `StrEnum` (3.11); members are singletons. **Code**.
8. **Which one?** (solution): dict, NamedTuple, dataclass or class; attrs and pydantic exist (names only).
9. **Recap** (recap).

#### Group "Inheritance & Protocols"

**O4. `py-inheritance-mro`: "Inheritance, super() & the MRO" (order 4, intermediate, 15 min)**
Summary: "Reuse and specialise classes: overriding, super() and cooperative calls, multiple inheritance and the method resolution order, mixins, and when composition is the better tool."
Example: notification senders (email, SMS, push).
1. **Three senders, one copied method** (problem).
2. **Subclass and override** (technique): `isinstance`, `issubclass`. **Code**.
3. **super()** (technique): calling the parent's `__init__`.
4. **Multiple inheritance** (idea): the diamond; C3 order; `Cls.__mro__`. **Code**.
5. **super() follows the MRO** (idea): the next class in the MRO, not the parent; cooperative `**kwargs`.
6. **Mixins** (technique): a small, stateless `JsonMixin`.
7. **Composition over inheritance** (solution): has-a vs is-a; a sender that holds a transport.
8. **The fragile base class** (case): a base change breaks a subclass; `@override` (3.12) lets checkers catch renames.
9. **Recap** (recap).

**O5. `py-protocols-abcs`: "Duck Typing, ABCs & Protocols" (order 5, advanced, 15 min)**
Summary: "Three ways to say an object can do something: duck typing at run time, abstract base classes with abc and collections.abc, and typing.Protocol for structural checks."
Example: report exporters (CSV, JSON, Markdown). Links: [How the Checker Thinks](#/typescript/how-ts-checks), [Classes & Structural Typing](#/typescript/classes-structural).
1. **Anything with a write method** (problem): a function that should accept a file, `io.StringIO` or a custom sink.
2. **Duck typing** (idea): no declaration; the error comes at call time.
3. **ABCs** (technique): `abc.ABC`, `@abstractmethod`; instantiating an incomplete subclass fails. **Code**.
4. **collections.abc** (technique): `Iterable`, `Sequence`, `Mapping`; inheriting `Mapping` gives the mixin methods.
5. **Virtual subclasses** (idea): `register` and `__subclasshook__`; why `isinstance(x, Iterable)` works without inheritance.
6. **typing.Protocol** (technique): structural, checked by type checkers; `@runtime_checkable` only checks names. **Code**.
7. **ABC or Protocol?** (solution): you own the implementations and share code → ABC; you accept other people's objects → Protocol.
8. **The protocol that lied** (case): a runtime check passes for a method with the wrong signature.
9. **Recap** (recap).

**O6. `py-context-managers`: "Context Managers & with" (order 6, intermediate, 14 min)**
Summary: "Guarantee cleanup with with: the enter and exit protocol, exceptions inside the block, contextlib.contextmanager, suppress and ExitStack, and async context managers."
Example: a photo-resizing batch job (files simulated, a timer, a lock).
1. **The file left open** (problem): an exception skips `close()`.
2. **with and its protocol** (idea): `__enter__`, `__exit__(exc_type, exc, tb)`; the `try`/`finally` it replaces. **Code**.
3. **A context manager class** (technique): a `Timer`. **Code**.
4. **Exceptions inside the block** (idea): `__exit__` returning `True` swallows them; normally it returns `None`.
5. **contextlib.contextmanager** (technique): a generator with one `yield` inside `try`/`finally`. **Code**.
6. **Helpers** (technique): `suppress`, `closing`, `chdir` (3.11), `ExitStack` for N files; several managers in parentheses.
7. **async with** (technique): `__aenter__`/`__aexit__`, `asynccontextmanager` (link `py-asyncio`).
8. **Locks and transactions** (case): `with lock:`; `sqlite3` commits or rolls back in `with` but does not close.
9. **Recap** (recap).

#### Group "Under the Hood"

**O7. `py-attribute-lookup`: "Attributes, Properties & Descriptors" (order 7, advanced, 16 min)**
Summary: "What obj.attr really does: the instance dict versus the class, data and non-data descriptors, how property and methods are built on them, getattr hooks, and slots."
Example: validated fields on a weather-station record.
1. **The same validation ten times** (problem): one property per field.
2. **The lookup order** (idea): data descriptors on the type → instance `__dict__` → non-data descriptors and class attributes → `__getattr__`. **Code**.
3. **Descriptors** (technique): `__get__`, `__set__`, `__set_name__`; a `Positive` field. **Code**.
4. **Data vs non-data** (idea): why an instance attribute hides a method but not a property.
5. **Methods are descriptors** (idea): a function's `__get__` makes the bound method.
6. **getattr hooks** (technique): `__getattr__` (only on a miss) vs `__getattribute__` (every access, recursion trap). **Code**.
7. **slots** (technique): `__slots__` removes the per-instance dict: less memory, no new attributes (link `py-memory-gc`).
8. **cached_property** (case): a non-data descriptor that writes into the instance dict, so it fails with slots.
9. **Recap** (recap).

**O8. `py-metaclasses`: "Class Creation & Metaclasses" (order 8, advanced, 15 min)**
Summary: "Classes are objects too: what the class statement executes, type as the default metaclass, the subclass and set-name hooks that cover most needs, and the rare cases that call for a metaclass."
Example: a plugin registry of file-format readers.
1. **Registering every plugin by hand** (problem).
2. **Classes are objects** (idea): `type(Reader)` is `type`; the class body runs like a function into a namespace.
3. **type() builds classes** (technique): `type('CsvReader', (Reader,), {...})`. **Code**.
4. **What the class statement does** (idea): bases, namespace, body, metaclass call, `__set_name__`, `__init_subclass__`, then decorators.
5. **`__init_subclass__`** (technique): a registry with class keywords. **Code**.
6. **Metaclasses** (technique): `class Meta(type)` with `__new__`; `__prepare__`; metaclass conflicts.
7. **Who uses them** (case): `Enum`, `ABCMeta`, ORMs; `dataclass_transform` tells checkers about such classes.
8. **Pick the lightest tool** (solution): class decorator → `__init_subclass__` → metaclass. **Code**.
9. **Recap** (recap).

**O9. `py-memory-gc`: "Memory: References & Garbage Collection" (order 9, advanced, 15 min)**
Summary: "How CPython frees memory: reference counting, the cycle collector, weak references for caches and back-links, the limits of getsizeof, and finding leaks with tracemalloc."
Example: a thumbnail cache and a comment tree with parent links. Links: [Memory & Pointers](#/generic-cs/memory-and-pointers).
1. **A cache that never shrinks** (problem).
2. **Reference counting** (idea): freed when the count reaches 0; `del` removes a name, not the object; show changes in `sys.getrefcount`, not absolute values. **Code**.
3. **Cycles** (idea): parent ↔ child never reach 0; the generational cycle collector; `gc.collect()`.
4. **Finalizers** (technique): `__del__` timing is not guaranteed; prefer `with` or `weakref.finalize`.
5. **Weak references** (technique): `weakref.ref`, `WeakValueDictionary` for the cache; a weak parent link. **Code**.
6. **How big is an object?** (technique): `sys.getsizeof` is shallow; a list holds references; slots save the dict.
7. **Finding leaks** (technique): `tracemalloc` snapshots compared. **Code**.
8. **Immortal objects and free threading** (idea): PEP 683 (3.12); the free-threaded build changes how counts are kept (one sentence, link `py-threads-gil`).
9. **Recap** (recap).

### Module `py-iteration-types` (7 lessons)

#### Group "Iteration"

**I1. `py-iterators`: "Iterators & the Iteration Protocol" (order 1, intermediate, 14 min)**
Summary: "What for really does: iterables versus iterators, iter and next, StopIteration, writing your own iterator, and why an iterator can only be used once."
Example: a rocket-launch countdown and a paged list of podcast episodes.
1. **The loop that ran once** (problem): a `map` object looped over twice; the second loop is empty.
2. **Iterable vs iterator** (idea): `__iter__` returns an iterator; an iterator has `__next__` and returns itself.
3. **What for does** (technique): `iter()`, `next()` until `StopIteration`. **Code**.
4. **Built-in iterators** (technique): `range` is reusable, `zip`, `map`, `enumerate` and files are one-shot.
5. **A custom iterator** (technique): a `Countdown` class. **Code**.
6. **Reusable iterables** (technique): `__iter__` returns a fresh iterator each time.
7. **Consumers** (technique): `list`, `sum`, short-circuiting `any`/`all`, `next(it, default)`, unpacking.
8. **Paged results** (case): an iterator that fetches page after page (a simulated fetch) and stops on an empty page; generators make this shorter.
9. **Recap** (recap).

**I2. `py-generators`: "Generators & Lazy Pipelines" (order 2, intermediate, 15 min)**
Summary: "Write iterators with yield: generator functions and their paused frames, lazy pipelines for data bigger than memory, yield from, the itertools building blocks, and send."
Example: a large log of taxi trips (rows generated in code).
1. **5 GB into a list** (problem).
2. **yield pauses a function** (idea): a generator object keeps its frame; it runs on `next`. **Code**.
3. **Generator functions vs expressions** (technique).
4. **Pipelines** (technique): read → parse → filter → sum, one row in memory at a time. **Code**.
5. **yield from** (technique): delegating to a sub-generator; flattening.
6. **itertools** (technique): `islice`, `chain`, `groupby` (sorted input), `batched` (3.12), `pairwise`. **Code**.
7. **One pass only** (idea): exhaustion; `tee` costs memory; `close()` runs `finally`.
8. **send** (case): a running average fed with `send`; generators were the roots of `async` (link `py-asyncio`).
9. **Recap** (recap).

#### Group "Data & I/O"

**I3. `py-files-bytes`: "Files, Bytes & Encodings" (order 3, intermediate, 15 min)**
Summary: "Read and write files safely: str versus bytes, UTF-8 and encoding errors, open modes, pathlib for paths, csv and json at the edges, and writes that can't leave half a file."
Example: a multilingual phrasebook in CSV, written to a temporary folder.
1. **Mojibake** (problem): `café` shows up as `cafÃ©`.
2. **str vs bytes** (idea): code points vs bytes; `encode` and `decode`. **Code**.
3. **Encodings** (idea): UTF-8 is variable length; `errors='replace'`; `utf-8-sig` for a BOM.
4. **open() modes** (technique): `r`, `w`, `a`, `x`, `b`; always `encoding="utf-8"` in text mode; `with`. **Code**.
5. **Big files** (technique): iterate lines; read binary in chunks.
6. **pathlib** (technique): `Path`, the `/` operator, `read_text`, `glob`, `stem`/`suffix`, `Path.walk` (3.12). **Code**.
7. **csv and json** (technique): `csv.DictReader` with `newline=""`; `json` with `ensure_ascii=False`.
8. **Safe writes** (case): write a temporary file, then `os.replace`; mode `x` never overwrites.
9. **Recap** (recap).

**I4. `py-stdlib-tour`: "Standard Library Highlights" (order 4, intermediate, 15 min)**
Summary: "The batteries you will use most: collections, functools, datetime with zoneinfo, logging, argparse and subprocess, and where to look for the rest."
Example: a command-line habit tracker.
1. **Re-inventing Counter** (problem).
2. **collections** (technique): `Counter`, `defaultdict`, `deque`. **Code**.
3. **functools** (technique): `cache`, `partial`, `reduce`, `singledispatch`.
4. **datetime and zoneinfo** (technique): aware vs naive, `datetime.now(UTC)`, `ZoneInfo('Europe/Paris')`, `timedelta`, ISO strings. **Code**.
5. **logging** (technique): `getLogger(__name__)`, levels, `basicConfig`; lazy `%s` arguments; why not `print`.
6. **argparse** (technique): a CLI with a positional argument and a flag. **Code**.
7. **subprocess** (technique): `subprocess.run([...], check=True, capture_output=True, text=True)`; no `shell=True` with user input.
8. **Where else to look** (solution): `random` vs `secrets`, `statistics`, `re`, `sqlite3`, `tomllib`, `shutil`, `tempfile`; then PyPI.
9. **Recap** (recap).

#### Group "Type Hints"

**I5. `py-type-hints`: "Type Hints & Type Checkers" (order 5, intermediate, 15 min)**
Summary: "Add types that Python ignores at run time and checkers enforce: annotations, built-in generics, unions with None, running mypy or pyright, and gradual typing."
Example: cinema seat booking. Links: [How the Checker Thinks](#/typescript/how-ts-checks) (one sentence: TS erases types, Python keeps hints as data and ignores them).
1. **The None that crashed** (problem): `find_seat()` sometimes returns `None`.
2. **Hints are not enforced** (idea): stored as annotations, ignored at run time, read by checkers; lazily evaluated in 3.14. **Code**.
3. **Basic annotations** (technique): parameters, returns, variables; `list[int]`, `dict[str, int]`, `tuple[int, ...]`.
4. **Unions and None** (technique): `Seat | None`; narrowing with `is None`. **Code**.
5. **Running a checker** (technique): `mypy --strict`, pyright; `reveal_type`. **Code** (`bash` plus `text` output).
6. **Gradual typing** (idea): `Any`; unannotated functions are skipped by mypy's default; stubs and `py.typed`.
7. **Callables, Literal, Final** (technique): `Callable[[int], str]` from `collections.abc`; `Literal['A', 'B']`; `Final`.
8. **Typing an existing module** (case): public functions first; `# type: ignore[code]` with a code, never bare.
9. **Recap** (recap).

**I6. `py-typing-generics`: "Generics & Type Parameters" (order 6, advanced, 16 min)**
Summary: "Write reusable typed code: the 3.12 type-parameter syntax and TypeVar, bounds and constraints, generic classes, the type statement, ParamSpec for decorators, and variance."
Example: a typed `Stack`, `first()` and an LRU `Cache`. Links: [Generics](#/typescript/generics), [Variance & Assignability](#/typescript/variance-assignability).
1. **first() returns Any** (problem).
2. **Type parameters** (idea): `def first[T](xs: list[T]) -> T` vs the older `TypeVar('T')`. **Code**.
3. **Bounds and constraints** (technique): `[T: Hashable]` vs `[N: (int, float)]`.
4. **Generic classes** (technique): `class Stack[T]:`. **Code**.
5. **Type aliases** (technique): `type Pair[T] = tuple[T, T]`, evaluated lazily.
6. **ParamSpec** (technique): `def timed[**P, R](f: Callable[P, R]) -> Callable[P, R]` (link `py-decorators`). **Code**.
7. **Variance** (idea): `list[int]` is not a `list[float]`, but a `Sequence[float]` accepts it; PEP 695 infers variance.
8. **Defaults and restraint** (case): type-parameter defaults (3.13); a type parameter should appear at least twice.
9. **Recap** (recap).

**I7. `py-typing-advanced`: "Advanced Typing: TypedDict, Overloads & Narrowing" (order 7, advanced, 16 min)**
Summary: "The typing tools for real data: TypedDict for JSON shapes, Literal and overload, TypeIs and TypeGuard for your own checks, exhaustive matches with assert_never, Self and override."
Example: JSON from a (simulated) weather API.
1. **dict[str, Any] everywhere** (problem).
2. **TypedDict** (technique): `NotRequired` (3.11), `ReadOnly` (3.13); still a plain dict at run time. **Code**.
3. **Literal and overload** (technique): the return type depends on a literal argument. **Code**.
4. **Custom narrowing** (technique): `TypeIs` (3.13) vs `TypeGuard`. **Code**.
5. **Exhaustiveness** (technique): `match` on a Literal or Enum plus `assert_never` (link `py-pattern-matching`).
6. **Self and override** (technique): `Self` (3.11), `@override` (3.12).
7. **Hints do not validate** (idea): JSON can still lie; validate at the edge (pydantic and msgspec named only).
8. **How far to go** (solution): typed boundaries, simple internals; `cast` rarely; `typing_extensions` for backports.
9. **Recap** (recap).

### Module `py-ecosystem` (9 lessons)

#### Group "Projects & Tools"

**E1. `py-venvs-packaging`: "Virtual Environments, pip & uv" (order 1, intermediate, 14 min)**
Summary: "Keep each project's dependencies apart: what a virtual environment is, pip and requirements files, the externally-managed error, and uv for fast environments, lock files and Python versions."
Example: a data notebook and a web scraper that need different versions of the same library.
1. **Works on my machine** (problem): global installs collide.
2. **What a venv is** (idea): its own site-packages and a link to an interpreter; activation mainly puts the venv's `bin` first on `PATH` (also `VIRTUAL_ENV`, prompt, `deactivate`). **Code** (`bash`).
3. **pip** (technique): `python -m pip install`, `freeze`, `-r requirements.txt`.
4. **externally-managed-environment** (case): PEP 668 on system Pythons; use a venv, or `uv tool`/pipx for tools.
5. **Pins and locks** (idea): direct vs transitive dependencies; a lock file for repeatable installs.
6. **uv** (technique): `uv init`, `uv add`, `uv run`, `uv lock`, `uv sync`. **Code** (`bash`).
7. **Python versions** (technique): several side by side; `uv python install 3.13`; `.python-version`.
8. **One-file scripts** (solution): PEP 723 metadata and `uv run script.py`. **Code**.
9. **Recap** (recap).

**E2. `py-pyproject-publishing`: "pyproject.toml, Builds & Publishing" (order 2, advanced, 15 min)**
Summary: "Turn code into an installable package: pyproject.toml metadata, build backends, the src layout, wheels and sdists, dependency groups, entry points, and publishing to PyPI."
Example: a small `slugkit` library that turns titles into URL slugs.
1. **Copying the module into every project** (problem).
2. **pyproject.toml** (idea): `[build-system]` and `[project]`. **Code** (`toml`).
3. **Frontends and backends** (idea): pip, uv and build call a backend (hatchling, setuptools, flit-core); `setup.py` is legacy.
4. **The src layout** (technique): it stops tests importing uninstalled code; editable installs. **Code** (`text` tree).
5. **Wheels and sdists** (technique): `python -m build` or `uv build`; `py3-none-any` vs platform wheels.
6. **Dependencies, extras, groups** (technique): `dependencies`, `optional-dependencies`, `[dependency-groups]`; `>=2,<3`. **Code** (`toml`).
7. **Entry points** (technique): `[project.scripts]` makes a `slugify` command.
8. **Publishing** (case): TestPyPI first, `uv publish` or twine, trusted publishing from CI; a version cannot be re-uploaded; semantic versions.
9. **Recap** (recap).

**E3. `py-pytest`: "Testing with pytest" (order 3, intermediate, 15 min)**
Summary: "Write the tests Python developers actually use: plain assert with rich failure output, parametrize, pytest.raises and approx, fixtures, tmp_path and monkeypatch, mocks, and coverage."
Example: a password-strength checker. Links: [Unit Tests with Vitest](#/testing/unit-tests), [Test Doubles](#/testing/test-doubles), [Coverage & Mutation Testing](#/testing/coverage-mutation).
1. **Checking by print** (problem).
2. **A first test** (technique): `test_strength.py`, `assert`; the rewritten failure message. **Code**.
3. **Running tests** (technique): discovery rules; `-q`, `-k`, `-x`, `--lf`.
4. **parametrize** (technique): a table of passwords and scores. **Code**.
5. **Errors and floats** (technique): `pytest.raises(match=)`, `pytest.approx`.
6. **Fixtures** (technique): `@pytest.fixture`, yield for teardown, scopes, `conftest.py`. **Code**.
7. **Built-in fixtures** (technique): `tmp_path`, `monkeypatch`, `capsys`.
8. **Mocks** (case): `unittest.mock.patch` where the name is looked up; `autospec=True`; coverage with pytest-cov.
9. **Recap** (recap).

#### Group "Concurrency"

**E4. `py-threads-gil`: "Threads & the GIL" (order 4, advanced, 16 min)**
Summary: "What threads can and cannot speed up in Python: the global interpreter lock, I/O-bound versus CPU-bound work, ThreadPoolExecutor, races and locks, and the free-threaded build."
Example: downloading (simulated with `time.sleep`) and hashing photo files. Links: [Processes & Threads](#/backend/processes-threads), [Concurrency Models](#/backend/concurrency-models).
1. **Four threads, no speed-up** (problem): a CPU-bound loop takes as long on 4 threads.
2. **The GIL** (idea): one thread runs bytecode at a time in the default build; the 5 ms switch interval.
3. **Waiting releases it** (idea): sleep, sockets and file reads release the GIL; so do many C extensions.
4. **ThreadPoolExecutor** (technique): `map`, `submit`, `as_completed` for 10 simulated downloads. **Code**.
5. **Races still happen** (case): `counter += 1` loses updates; `Lock`. **Code**.
6. **Handing work over** (technique): `queue.Queue` producer and consumer; daemon threads.
7. **The free-threaded build** (idea): PEP 703; experimental in 3.13, supported in 3.14, still optional; extensions must opt in.
8. **Choosing** (solution): many waits → threads or asyncio; CPU work → processes or native code.
9. **Recap** (recap).

**E5. `py-multiprocessing`: "Processes & concurrent.futures" (order 5, advanced, 15 min)**
Summary: "Use every core for CPU-bound work: ProcessPoolExecutor, what pickling costs, the spawn, fork and forkserver start methods, the main guard, sharing state, and when processes don't pay."
Example: counting primes in number ranges.
1. **One core at 100%** (problem).
2. **Processes, not threads** (idea): each has its own interpreter, GIL and memory.
3. **ProcessPoolExecutor** (technique): `executor.map(count_primes, ranges)`. **Code**.
4. **The main guard** (technique): `spawn` re-imports the module; without the guard the pool fails.
5. **Pickling** (idea): arguments and results are copied; lambdas cannot be pickled; `chunksize`.
6. **Start methods** (technique): `spawn`, `fork`, `forkserver` and their defaults (3.14 change); `get_context`. **Code**.
7. **Sharing state** (technique): `Queue`, `Manager`, `shared_memory`; prefer returning results.
8. **Is it worth it?** (case): start-up and copying overhead vs the work; measure; `InterpreterPoolExecutor` (3.14) in one sentence.
9. **Recap** (recap).

**E6. `py-asyncio`: "asyncio: Coroutines & the Event Loop" (order 6, advanced, 16 min)**
Summary: "Wait for many things at once on one thread: async def and await, coroutines versus tasks, the event loop, gather, and why one blocking call freezes everything."
Example: status checks of 20 websites (simulated with `asyncio.sleep`). Links: [The Event Loop](#/frontend/event-loop), [Promises & async/await](#/frontend/promises-async), [The Node.js Event Loop](#/backend/node-event-loop).
1. **Twenty checks, one at a time** (problem): 20 × 1 s.
2. **Coroutines** (idea): `async def` returns a coroutine object that does nothing until awaited; `asyncio.run`. **Code**.
3. **The event loop** (idea): it runs a task until it awaits, then the next; cooperative.
4. **Tasks** (technique): `create_task` runs coroutines concurrently; keep a reference. **Code**.
5. **gather** (technique): results in order; `return_exceptions=True`. **Code**.
6. **Blocking the loop** (case): `time.sleep` inside a coroutine freezes all 20; `asyncio.to_thread`; async libraries (named only).
7. **async for and async with** (technique): async iterators and context managers (link `py-context-managers`).
8. **asyncio or threads?** (idea): thousands of cheap waits, explicit switch points, and the cost of async spreading through the code.
9. **Recap** (recap).

**E7. `py-asyncio-patterns`: "asyncio in Practice: TaskGroups, Timeouts & Limits" (order 7, advanced, 16 min)**
Summary: "Structured concurrency in asyncio: TaskGroup and exception groups, timeouts, cancellation, limiting concurrency with a Semaphore, worker queues, and seeing what's running."
Example: a polite web crawler (pages simulated).
1. **The crawler that leaks tasks** (problem): one fetch fails, the rest keep running, and the error is lost.
2. **TaskGroup** (technique): siblings cancelled on failure; `ExceptionGroup` and `except*` (link `py-exceptions`). **Code**.
3. **Timeouts** (technique): `async with asyncio.timeout(2)`, `wait_for`. **Code**.
4. **Cancellation** (idea): `CancelledError` arrives at an `await`; it is a `BaseException`; clean up in `finally` and re-raise.
5. **Limiting concurrency** (technique): `asyncio.Semaphore(5)`. **Code**.
6. **Worker queues** (technique): `asyncio.Queue`, `task_done`, `join`; `shutdown()` (3.13).
7. **Seeing what runs** (technique): debug mode; `python -m asyncio ps PID` (3.14).
8. **The polite crawler** (case): TaskGroup + semaphore + timeout, put together.
9. **Recap** (recap).

#### Group "Performance & Style"

**E8. `py-performance`: "Profiling & Performance" (order 8, advanced, 15 min)**
Summary: "Make Python faster the reliable way: measure with timeit and cProfile, fix the algorithm and the container first, lean on built-ins and caching, and know when to go native."
Example: a slow word-frequency report. Links: [Big-O Notation](#/generic-cs/big-o).
1. **It takes 40 seconds** (problem).
2. **Measure first** (technique): `python -m timeit`, `time.perf_counter`. **Code** (`bash`).
3. **cProfile** (technique): `python -m cProfile -s cumulative report.py`; `ncalls`, `tottime`, `cumtime`. **Code** (`text`).
4. **Algorithm and container** (solution): `in` on a list → a set; O(n²) → O(n). **Code**.
5. **Built-ins run in C** (idea): `sum`, `sorted`, `str.join`, comprehensions; local names are faster than globals.
6. **Caching** (technique): `functools.cache`; computing once outside the loop.
7. **A faster CPython** (idea): 3.11's average 1.25x; the experimental JIT, off by default; no promises.
8. **Going native** (case): NumPy, Cython, Rust through PyO3, PyPy (named only); processes (link `py-multiprocessing`); memory (link `py-memory-gc`).
9. **Recap** (recap).

**E9. `py-pythonic-idioms`: "Pythonic Code: Idioms & Anti-Patterns" (order 9, intermediate, 14 min)**
Summary: "Write Python that reads like Python: PEP 8 and the Zen, loop and truthiness idioms, EAFP and with, the common anti-patterns, and the tools that keep code clean."
Example: refactoring a small grade-report script.
1. **It works but reads like Java** (problem).
2. **PEP 8 and the Zen** (idea): `import this`; naming, indents, line length; PEP 257 docstrings.
3. **Loop idioms** (technique): `enumerate`, `zip`, unpacking; no `range(len(xs))`. **Code**.
4. **Truthiness and None** (technique): `if items:`, `is None`, never `== True`.
5. **EAFP and with** (technique): `dict.get`, `try`/`except KeyError`, context managers.
6. **Anti-patterns** (case): mutable defaults, bare `except`, `type(x) == int`, `+=` on strings in a loop, star imports, before and after. **Code**.
7. **Tools** (technique): Ruff (`ruff check --fix`, `ruff format`), a type checker, pre-commit. **Code** (`toml`).
8. **Keeping up** (solution): the What's New pages, PEPs, the track's five modules in one paragraph each.
9. **Recap of the track** (recap).

## Tasks

Agents never run `npm run build`. Each task builds to `node_modules/.cache/py-<task>`.

### Task 1: Wire the Python track (`implementer`, test-first; do first)

**Files:** `content/python/_track.yaml` (new), `content/frameworks/_track.yaml`, `content/testing/_track.yaml`,
`src/styles/tokens.css`, `src/styles/tokens.test.ts`, `src/ui/Icon.tsx`, `src/ui/Icon.test.tsx`,
`src/app/accent.ts`, `src/app/accent.test.ts`, `src/content-index/lesson-limits.ts`,
`src/content-index/content-lint.test.ts`, `src/mdx/rehype-code.ts`, `src/mdx/__fixtures__/python-lang.mdx` (new),
`src/mdx/code-blocks.test.tsx`, `README.md`, `docs/authoring.md`, `CLAUDE.md` (only after the user confirms, Open
question 1). This mirrors commits `b7ea5d7` (TypeScript wiring) and `165f1cb` (track reorder): read both with
`git show` first. Every change is one to three lines, and they pass or fail together.

- [ ] **Failing tests first:**
  - `tokens.test.ts`: the `tracks` list gains `'python'`; add `describe('python track colour')` expecting light
    `#5f7a14` and dark `#b5cc5c` for `--track-python`.
  - `Icon.test.tsx`: `<Icon name="square-terminal" />` renders an `svg`.
  - `accent.test.ts`: raise `toBeGreaterThanOrEqual(7)` to `8`. (Each track folder already gets a generated test,
    which fails while `_track.yaml` exists without an icon or token.)
  - `content-lint.test.ts`: add `'python/py-objects/x.mdx'` to the `it.each` list of "allows 2 fences of 25 lines";
    in the Flow test add `python/py-foundations/x.mdx` with a step without `<Flow>` flagged
    (`step 2 "Use state" has no <Flow>`), and add Python to that test's name.
  - `code-blocks.test.tsx`: a test "python and toml fences are highlighted for the Python track", modelled on the Vue
    test. The fixture `__fixtures__/python-lang.mdx` holds a `python` fence (a decorated function with an f-string)
    and a `toml` fence (a `[project]` table). Expect `pre.shiki[data-lang="python"]` with more than 5 styled spans and
    `pre.shiki[data-lang="toml"]` with more than 2.
- [ ] **Then make them pass:**
  - `tokens.css`: light `--track-python: #5f7a14;` after `--track-typescript`, `--track-text-python: #4b6110;` after
    `--track-text-typescript`; dark both `#b5cc5c` in the same places.
  - `Icon.tsx`: import `SquareTerminal`, add `'square-terminal': SquareTerminal`.
  - `accent.ts`: `python: 'square-terminal'`.
  - `lesson-limits.ts`: the regex becomes
    `/^(frameworks|system-design|testing|typescript|python)[\\/]|[\\/]design-patterns[\\/]/`; update its doc comment.
  - `rehype-code.ts`: `CODE_LANGS` gains `'python', 'toml'`. If the Python grammar fails under the JavaScript regex
    engine, stop and report (do not switch engines); the fallback is plain text.
  - `content/python/_track.yaml` as in "Track file"; `frameworks` `order: 7`; `testing` `order: 8`.
- [ ] **Docs:** `README.md` line 3 "seven tracks" → "eight tracks", and a bullet after TypeScript:
  `- **Python**: the language end to end, from how the interpreter runs code to classes, type hints, packaging, asyncio and profiling`.
  `docs/authoring.md`: line 12 adds `python`; line 377 ("The Testing and TypeScript tracks, …") adds Python; lines
  498-500 add `python` and `toml` to the highlighted languages; line 524 adds "(Python lessons use their own small
  example instead of the shop: see the style sheet in `docs/superpowers/plans/2026-12-13-python-track.md`)"; line 547
  adds "Python samples run as written on Python 3.12+"; line 550 adds "(Python: the lesson's own example)"; the
  code-language table gains `| Python | python, toml, bash, text |`; checklist line 631 adds Python. `CLAUDE.md` (if
  confirmed): line 4 "Seven tracks (…, TypeScript, Frameworks & Libraries, Testing)" → "Eight tracks (…, TypeScript,
  Python, Frameworks & Libraries, Testing)"; line 34 adds Python to the Flow-on-every-step list; line 37 adds
  "; Python uses a small, self-contained example per lesson".
- [ ] **Test:** `npx vitest run src/styles src/ui src/app src/content-index src/mdx`; `npx tsc -b --noEmit`;
  `npm run lint`; `npx vite build --outDir node_modules/.cache/py-1 --emptyOutDir` (a track with five empty modules
  builds and shows "coming soon"; Python sits between TypeScript and Frameworks on the home page).

### Tasks 2-11: Lessons (`lesson-writer`; all depend on Task 1; independent of each other, no shared files)

Each writer reads `CLAUDE.md`, `docs/authoring.md`, this plan's shared reference (style sheet, facts sheet, Flow and
MDX rules) and the template `content/typescript/ts-foundations/narrowing-control-flow.mdx`. It writes each lesson to
its outline: same slug, title, order, group, level and summary; 9 steps as listed; a learn list of 4-6 items; a
`<Flow>` in every step; code blocks only where the outline says **Code** (never more than 2 per step, 25 lines each,
80 characters per line). Every `python` sample must run as written on Python 3.12+, apart from lines marked
`# raises …`. Writers run unsure snippets from a scratch folder outside the repo's source:
`mkdir -p node_modules/.cache/py-<task> && python3 -I node_modules/.cache/py-<task>/check.py` (check
`python3 --version` first; if it is older than 3.12 or missing, try `uv run --python 3.13 python -I <file>`, and
otherwise list the unchecked snippets in the hand-back for the reviewer). Never install packages into the repo.

| Task | Files (`content/python/…`) | Advanced |
|---|---|---|
| 2 | `py-foundations/py-how-python-runs`, `py-names-objects`, `py-numbers-truthiness`, `py-strings-text` | 0 |
| 3 | `py-foundations/py-control-flow`, `py-lists-tuples`, `py-dicts-sets`, `py-comprehensions` | 0 |
| 4 | `py-functions/py-function-arguments`, `py-scope-closures`, `py-first-class-functions`, `py-decorators` | 1 |
| 5 | `py-functions/py-exceptions`, `py-modules-imports`, `py-pattern-matching`; `py-objects/py-classes` | 0 |
| 6 | `py-objects/py-dunder-methods`, `py-dataclasses-enums`, `py-inheritance-mro`, `py-protocols-abcs` | 1 |
| 7 | `py-objects/py-context-managers`, `py-attribute-lookup`, `py-metaclasses`, `py-memory-gc` | 3 |
| 8 | `py-iteration-types/py-iterators`, `py-generators`, `py-files-bytes`, `py-stdlib-tour` | 0 |
| 9 | `py-iteration-types/py-type-hints`, `py-typing-generics`, `py-typing-advanced`; `py-ecosystem/py-pythonic-idioms` | 2 |
| 10 | `py-ecosystem/py-venvs-packaging`, `py-pyproject-publishing`, `py-pytest`, `py-performance` | 2 |
| 11 | `py-ecosystem/py-threads-gil`, `py-multiprocessing`, `py-asyncio`, `py-asyncio-patterns` | 4 |

Writers in Tasks 9-11 type-check typing snippets with `uvx mypy --strict <file>` or `uvx pyright <file>` when `uvx`
is available (it caches outside the repo); otherwise they list them as unchecked.

**Test per task:**
- `npx vitest run src/content-index` (Flow on every step, code limits, StepMeta, learn step numbers, brace sets);
- `node scripts/check-flows.mjs <the task's files>` reports nothing;
- `npx vite build --outDir node_modules/.cache/py-<task> --emptyOutDir`;
- in each file the number of `<Flow` equals the number of `^## ` lines;
- every `](#/…)` link points at an existing slug (`ls content/*/*/<slug>.mdx`) or at a slug in this plan;
- every dunder name in prose is in backticks: run `grep -n '__' <files>` and check each hit outside code fences
  and Flow props.

**Waves (5 agents at most):** Task 1 first. Wave A: Tasks 2-6. Wave B: Tasks 7-11. Before Wave B, the orchestrator
reads `py-decorators` (Task 4) and `py-protocols-abcs` (Task 6), the first advanced lessons: code that runs, Flows that
show names and objects moving, Markdown escaping of dunders. It passes any style fixes into the Wave B prompts. Then
Verification and the `reviewer`.

## Verification (after all tasks, one `tester` agent)

```bash
npm test
npx tsc -b --noEmit
npm run lint
npm run check:flows
npx vite build --outDir node_modules/.cache/py-final --emptyOutDir   # never npm run build for agents
```

Plus: `ls content/python/*/*.mdx | wc -l` gives 40; `grep -c "^group:" content/python/*/*.mdx` gives 1 for each file;
`grep -L "status: ready" content/python/*/*.mdx` prints nothing; `grep -l "level: advanced" content/python/*/*.mdx | wc -l`
gives 13.

Manual check in `npm run dev` (orchestrator): the home page shows eight track cards in the order Generic CS,
Frontend, Backend, System Design, TypeScript, Python, Frameworks & Libraries, Testing; Python is olive with the
square-terminal icon, clearly apart from TypeScript's ochre and Generic CS's green in both themes. The sidebar icon,
the track page, and the 5 modules with their groups in the order above. Open `py-how-python-runs`, `py-names-objects`,
`py-decorators`, `py-attribute-lookup` and `py-asyncio-patterns`: every Flow plays, loops and steps; `python`, `toml`
and `bash` blocks highlight; `text` blocks render plain; no dunder name renders as bold text. Light and dark themes,
1280px and 390px wide (the home grid with eight cards).

## Risks

- **Technical accuracy.** Wrong claims about the GIL, descriptors, the MRO, asyncio cancellation or memory would
  hurt most in Tasks 7 and 9-11. Writers run their snippets (Tasks 2-11). The reviewer copies every `python` block of
  Tasks 7, 9 and 11 into a scratch file and runs it with `python3 -I` (3.12+), and typing blocks through mypy or
  pyright if available.
- **Version claims.** 3.13 and 3.14 features, free threading, the JIT and uv move fast. The reviewer greps
  `content/python` for `3\.1[0-9]`, `PEP [0-9]+`, `free-thread`, `JIT` and `uv ` and checks each hit against the
  facts sheet. A 3.15 mention is an error.
- **Python on the agents' machine.** If `python3` is older than 3.12 or missing, snippets go unchecked. Writers list
  them in their hand-back; the orchestrator runs them before review.
- **Markdown traps specific to Python.** `__init__` turns into bold text and `*args` into italics outside backticks;
  `>>>` starts a quote; dict and set literals crash MDX. The brace test and the build catch the crashes, but **not**
  the bold dunders, so the per-task grep and the manual check cover them.
- **Highlighting.** The Python grammar under Shiki's JavaScript regex engine could fail or slow the build. Task 1's
  fixture test fails early if so; the fallback is plain text (lessons still build).
- **Flows for abstract ideas.** Names, objects, scopes and the GIL tempt writers to draw one pulsing node. The
  convention (names dashed, objects plain with their type, calls and returns as hops, tags for values and counts)
  gives every step a sequence. The reviewer skims Task 2's and Task 7's Flows for steps that carry no information.
- **Examples drifting into sameness, or back to the shop.** The outlines fix one domain per lesson. The reviewer
  greps `content/python` for `Mug`, `Cart`, `cents`, `foo`, `bar` and `spam`.
- **Overlap.** Generic CS (hash tables, dynamic arrays, memory), the JS runtime lessons, `backend/concurrency-models`
  (its GIL paragraph must agree with `py-threads-gil`) and the Testing track cover nearby ground. Each overlapping
  lesson links them and stays on the Python side.
- **Colour.** Olive sits 32° from TypeScript's ochre and 35° from Generic CS's green. The manual check decides; a swap
  is a one-line `style(…)` follow-up in `tokens.css` and `tokens.test.ts`.
- **Home layout with eight cards:** covered by the manual check; a bad wrap is a follow-up `style(…)` fix.
- **CLAUDE.md edits** need the user's confirmation (Open question 1).
