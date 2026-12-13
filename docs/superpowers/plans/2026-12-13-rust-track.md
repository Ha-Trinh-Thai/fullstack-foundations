# Rust Track Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a ninth track, **Rust** (`content/rust/`, `order: 7`, right after Python), that covers the language's
fundamentals end to end: the toolchain and compiler, values and types, ownership, borrowing and lifetimes, structs,
enums and errors, collections, modules, generics and traits, closures and iterators, smart pointers, concurrency,
async, macros, unsafe, testing and tooling, and performance. It has 5 modules and 40 lessons, rising from beginner to
advanced; 12 of them (30%) are `level: advanced`. Like Python, there is **no running domain**: each lesson uses its
own small example. The track is wired like `python` (commit `a80ca5c`): a colour, an icon, a `<Flow>` on every step,
and `rust` code highlighting (`toml` is already registered).

**Out of scope:** re-teaching CS ideas the Generic CS track already has (stack and heap basics, hash tables, dynamic
arrays, Big-O, binary representation): Rust lessons link them and show only the Rust side. No changes to `Flow`, the
reader, the content index or components beyond the wiring in Task 1. No in-browser Rust (no demos, no playground
embeds). No third-party crates in code except where the style sheet allows them (tokio, thiserror, anyhow). No claims
about Rust releases after the facts sheet and no benchmark numbers.

**Tech stack:** MDX lessons with one `<Flow>` per step (`src/diagram/flow/Flow.tsx`), `_track.yaml` with module
`groups`, `src/content-index/lesson-limits.ts`, design tokens, `lucide-react` 1.81 icons, Shiki via
`src/mdx/rehype-code.ts`.

## Decisions

- **Track id `rust`; modules `rs-foundations`, `rs-ownership`, `rs-data-errors`, `rs-abstractions`, `rs-systems`.**
  The prefix keeps folder names apart from `generic-cs/foundations` and `py-foundations`.
- **Every slug starts with `rs-`.** The user's choice; slugs only need to be unique per track
  (`src/content-index/buildIndex.ts`), but the prefix keeps them globally unique and easy to grep, as `py-` did.
- **Order 7, after Python.** The user's choice. `frameworks` moves from 7 to 8 and `testing` from 8 to 9, exactly as
  `a80ca5c` shifted them for Python.
- **Code-track rules, like Python:** a `<Flow>` on every step (the `needsFlowOnEveryStep` regex gains `rust`). The
  code-block limits are already the same for every track. No demos: Rust does not run in the browser frame.
- **Highlighting: add `rust` to `CODE_LANGS`.** `toml` (for `Cargo.toml`) is already there from Python. A fixture
  test proves it, the way `python-lang.mdx` did.
- **Icon: `cog`** (lucide `Cog`, confirmed at `node_modules/lucide-react/dist/esm/icons/cog.mjs`). The Rust logo is a
  gear; no track uses it (`cpu`, `app-window`, `server`, `network`, `layers`, `flask-conical`, `braces`,
  `square-terminal`). lucide has no crab.
- **Colour (decided by the user): Rust takes the orange, Frontend moves to plum.** Rust gets Frontend's current
  values: light `--track-rust: #d0683a`, `--track-text-rust: #a44c24`; dark `--track-rust: #e08a5f`,
  `--track-text-rust: #e08a5f`. Frontend becomes plum: light `--track-frontend: #8e3f9a`,
  `--track-text-frontend: #7a3285`; dark both `#d68fe0` (contrast checked in the plan draft: ~5.6:1 / ~7.1:1 light,
  ~6.6:1 dark). Grep `src/` and `content/` for any other hard-coded use of the old frontend colour or tests asserting it.
- **Five modules, levels rising:** Foundations (8, all beginner), Ownership & Borrowing (7; 1 advanced), Structs,
  Enums & Errors (8; 1 advanced), Modules, Traits & Iterators (8; 3 advanced), Systems: Memory, Concurrency & Tooling
  (9; 7 advanced). 12/40 advanced.
- **Merges to stay at 40:** stack vs heap closes Foundations (it sets up ownership). Modules, crates and visibility are
  one lesson; workspaces, Clippy and rustfmt are one lesson; `Cow` and owned-vs-borrowed API design are a step of
  `rs-lifetimes-advanced`. Atomics are one step of `rs-shared-state`. `Pin` is one step of `rs-async-await`.
  Procedural macros are two steps of `rs-macros` (no proc-macro crate is built).
- **Rust 1.85+ and edition 2024 are the baseline.** 1.85 is the release that stabilised edition 2024. Every sample
  compiles on stable 1.85 or newer with `edition = "2024"` unless the prose labels it ("from Rust 1.88").
- **Neutral examples, one per lesson** (same as Python): each outline names its example; the style sheet fixes the
  naming and dependency rules.
- **Compiler errors are content.** Rust is learned through `rustc` errors, so steps show them in `text` blocks; writers
  write them in the exact shape `rustc` prints and keep only the lines that matter (error code, the `-->` location, the labels).
- **Template per task:** a shipped Python lesson that is close in shape (named in each task); all of them share the
  structure of `content/python/py-foundations/py-how-python-runs.mdx`.
- **Docs and CLAUDE.md are part of Task 1**, mirroring `a80ca5c`. As in the Python plan, the orchestrator confirms
  the `CLAUDE.md` edit with the user first (confirmed: yes).

## Decisions (answered by the user)

0. **No Rust toolchain on this machine, and the user chose not to install one.** Writers do not compile; they write
   code they are certain is valid stable Rust (edition 2024) and re-read each snippet for borrow, type and
   lifetime errors. Snippets meant to fail are marked `// error[E0xxx]` and their message is in a `text` block.

1. **CLAUDE.md:** yes, Task 1 updates it (track count/list, Flow-on-every-step list, example rule).
2. **Colour:** Rust uses the orange that Frontend has today; Frontend changes to plum (see Design decisions).
3. **Scope:** all 40 lessons.

## Shared reference for all writers

### Example style sheet (no running domain)

- **One example per lesson, the one named in its outline**, kept across all its steps. Do not use the site's shop
  (Mug/Cap/Tote, orders, carts). Small, real-looking values (`let splits = [312, 298, 305];`), and show the
  intermediate values the stage shows.
- **Naming:** `snake_case` functions, variables and modules, `PascalCase` types and traits, `UPPER_SNAKE` consts and
  statics, nouns from the domain (`readings`, `playlist`, `locker`). Never `foo`, `bar`, `baz` or one-letter names,
  except `i`/`n`/`x` in maths and counters, `T`/`U`/`K`/`V`/`E` for type parameters and `'a`/`'b` for lifetimes.
  Avoid `gen` as an identifier (reserved in edition 2024).
- **Version:** stable Rust 1.85+, `edition = "2024"` in every `Cargo.toml` shown. Label newer features in the prose
  ("from Rust 1.88"). Never show nightly-only features except `cargo +nightly miri test` (named in `rs-unsafe`).
- **Dependencies:** `std` only. Exceptions: `rs-async-await` (tokio, with `features = ["full"]`), `rs-error-design`
  (thiserror and anyhow, one step), `rs-toolchain-cargo` and `rs-modules-crates` (a `cargo add` line for a named crate,
  no code using it). Other crates (serde, rayon, criterion, syn, quote, crossbeam, clap) may be **named** in one
  clause, with no code and no claims about them.
- **No real network or files** except `rs-question-mark` (`std::fs::read_to_string` on a file the step creates).
  Simulate waits with `std::thread::sleep` or `tokio::time::sleep` and say so.
- **Style:** `rustfmt` default output (4-space indents, 100-column default, but keep lines 80 or fewer). Show output in
  a trailing comment (`// 7.2`) or the sentence after the block. Mark a line that does not compile with
  `// error[E0382]: borrow of moved value` (code plus a short paraphrase) and a line that panics with
  `// panics: index out of bounds`. Show compiler messages in a `text` block, trimmed, with the real error code (E0382, E0499, E0502, E0505, E0597, E0106…) and wording as rustc 1.85 prints it.
- **`fn main()` only when needed:** snippets may show a function or an `impl` alone; a complete program appears when
  the step is about running it.
- **Comparisons with Python, TypeScript or JavaScript:** at most one sentence, with a link.
- **Code fences:** `rust`, `toml` (`Cargo.toml`, `rustfmt.toml`, `rust-toolchain.toml`), `bash` (commands), `text`
  (output, compiler errors, folder trees).

### Version and tool facts (state them this way; leave out anything not listed)

| Topic | Facts to use |
|---|---|
| Releases | Rust 1.0: May 2015. A new stable release every six weeks; channels stable, beta, nightly. Editions 2015, 2018, 2021, 2024; an edition is chosen per crate and crates of different editions link together; `cargo fix --edition` migrates. Edition 2024 stabilised in **Rust 1.85** (February 2025). For anything newer than the features below, say "check the release notes on blog.rust-lang.org". |
| Features by version | 1.63 scoped threads `std::thread::scope`; 1.64 workspace inheritance (`[workspace.package]`, `[workspace.dependencies]`, `workspace = true`); 1.65 `let ... else` and generic associated types; 1.70 `OnceCell` and `OnceLock`; 1.74 the `[lints]` table in `Cargo.toml`; 1.75 `async fn` and `-> impl Trait` in traits; 1.80 `LazyCell` and `LazyLock`; 1.82 `&raw const` / `&raw mut` and `unsafe extern` blocks; 1.84 Cargo's MSRV-aware resolver ("3"); 1.85 edition 2024 and async closures (`async \|\| {}`); 1.86 trait upcasting (`&dyn Sub` to `&dyn Super`); 1.88 `let` chains in `if` and `while` (edition 2024 only) |
| Edition 2024 changes worth a sentence | resolver "3" is the default; `-> impl Trait` captures all in-scope lifetimes by default (`use<..>` to narrow); `extern` blocks must be `unsafe extern`; `#[no_mangle]` is written `#[unsafe(no_mangle)]`; `unsafe_op_in_unsafe_fn` warns, so unsafe operations inside an `unsafe fn` need their own `unsafe {}` block; taking a reference to a `static mut` is denied by default (`static_mut_refs`); `gen` is a reserved keyword |
| Toolchain | `rustup` installs `rustc`, `cargo`, the standard library, `clippy`, `rustfmt`, docs; `rustup update`, `rustup toolchain install nightly`, `rustup component add`; `rust-toolchain.toml` pins a toolchain per project. `cargo new name` (binary; `--lib` for a library), `cargo run`, `cargo check` (type and borrow checks, no code generation, so faster), `cargo build` (debug, `target/debug`), `cargo build --release` (`target/release`), `cargo add`, `cargo update`, `cargo doc --open`. `Cargo.lock` records exact versions; commit it for applications. Version requirements are caret by default (`"1.4"` means `>=1.4.0, <2.0.0`). crates.io is the registry; docs.rs hosts docs |
| How rustc compiles | source → tokens → AST → macro expansion and name resolution → HIR → type checking → THIR → **MIR** (borrow checking and MIR optimisations happen here) → LLVM IR → machine code by LLVM → linker. The crate is the unit of compilation; a crate is split into codegen units built in parallel; dev builds are incremental. Generics are **monomorphised** (one copy per concrete type). Profiles: `dev` `opt-level = 0`, `release` `opt-level = 3`. A Cranelift backend exists (name only). No garbage collector, no runtime beyond a small `std` start-up |
| Numbers | default integer `i32`, default float `f64`; `usize`/`isize` are pointer-sized and `usize` indexes; integer overflow **panics in debug builds and wraps (two's complement) in release builds** unless `overflow-checks = true`; `checked_add` → `Option`, `wrapping_add`, `saturating_add`, `overflowing_add`; `as` casts never panic and may truncate (`300_i32 as u8` is `44`) and float → int saturates (`-1.5_f64 as u8` is `0`); `0.1 + 0.2 != 0.3` for `f64`; `f64` is not `Eq` or `Ord` (NaN), so `sort()` does not compile on `Vec<f64>` (use `sort_by(f64::total_cmp)`); `char` is 4 bytes, a Unicode scalar value; `bool` is 1 byte; `()` has size 0 |
| Sizes and layout | `String` and `Vec<T>` are three words on the stack (pointer, capacity, length) with the buffer on the heap; `&str` and `&[T]` are two words (pointer, length); `&dyn Trait` and `Box<dyn Trait>` are two words (data pointer, vtable pointer); `Box<T>` for a sized `T` is one word; `Option<&T>` and `Option<Box<T>>` are the same size as the pointer (null-pointer optimisation, guaranteed). Vec's growth factor is unspecified: say "grows by reallocating, amortised O(1) push", never "doubles" |
| Strings | `String` and `&str` are always valid UTF-8; `s[0]` does not compile; byte-range slicing that cuts a character panics; `len()` is bytes (`"café".len()` is `5`, `.chars().count()` is `4`); `format!`, `push_str`, `+` takes `String + &str` and moves the left side |
| Collections | `HashMap` uses a HashDoS-resistant hasher by default (SipHash 1-3 today; not guaranteed) and its iteration order is arbitrary; the `entry` API (`*map.entry(k).or_insert(0) += 1`); `BTreeMap` iterates in key order; `HashSet`, `BTreeSet`, `VecDeque`, `BinaryHeap`; `get` returns `Option`, indexing panics on a missing index or key |
| Ownership | three rules: each value has one owner; one owner at a time; the value is dropped when the owner goes out of scope. `Drop` runs in reverse declaration order; values move by default, types that are `Copy` are copied bitwise (`Copy` requires `Clone` and no `Drop`); borrowing rule: any number of `&T` **or** exactly one `&mut T`; non-lexical lifetimes (since the 2018 edition) end a borrow at its last use |
| Lifetimes | three elision rules: each reference parameter gets its own lifetime; one input lifetime is given to all outputs; with `&self`/`&mut self`, its lifetime goes to the outputs. `'static` as a reference means "lives for the whole program" (string literals); as a bound (`T: 'static`) it means "holds no borrowed data shorter than that", and owned types like `String` satisfy it |
| Errors | `panic!` unwinds by default (`panic = "abort"` in a profile); `RUST_BACKTRACE=1`; `?` returns early and converts the error with `From::from`; `?` works on `Option` in functions returning `Option`; `main` may return `Result<(), Box<dyn std::error::Error>>`; the `Error` trait needs `Debug + Display`, `source()` chains causes |
| Traits | the orphan rule: implement a trait for a type only if the trait or the type is local; blanket impls (`impl<T: Display> ToString for T`); associated types vs generic parameters; `dyn` compatibility (formerly "object safety": no generic methods, no `Self` return without `where Self: Sized`); static dispatch through monomorphisation vs dynamic dispatch through a vtable |
| Closures and iterators | closures capture by shared reference, mutable reference or by value as little as needed; `move` forces by value; `Fn` ⊂ `FnMut` ⊂ `FnOnce` (every `Fn` is also `FnMut` and `FnOnce`); edition 2021 closures capture disjoint fields; iterators are lazy and do nothing until consumed; `iter()` yields `&T`, `iter_mut()` `&mut T`, `into_iter()` `T`; arrays iterate by value with `into_iter()` since edition 2021 |
| Smart pointers | `Box<T>` heap ownership, recursive types; `Rc<T>` single-thread reference counting, `Rc::clone` bumps the count, `Rc::strong_count`, `Weak` breaks cycles (`upgrade` → `Option`); `Cell<T>` (get/set by copy), `RefCell<T>` borrows checked at run time and **panics** on a conflicting borrow (`try_borrow_mut` returns `Result`); all interior mutability is built on `UnsafeCell`; `Arc<T>` atomic counts; `OnceCell`/`OnceLock`/`LazyLock` for set-once values; a cycle of `Rc` leaks (no cycle collector) and leaking is not unsafe |
| Concurrency | `thread::spawn` needs a `'static` closure (hence `move`), returns a `JoinHandle`, `join()` returns `Result` (`Err` if the thread panicked); `thread::scope` lets threads borrow locals; `std::sync::mpsc` is multi-producer single-consumer, `channel()` unbounded, `sync_channel(n)` bounded, the receiver iterates until all senders drop; `Mutex::lock()` returns a guard that unlocks on drop, and a panic while holding it **poisons** the mutex; `RwLock`; atomics (`AtomicUsize::fetch_add` with an `Ordering`; use `SeqCst` unless you can explain another); `Send` = safe to move to another thread, `Sync` = `&T` safe to share (`T: Sync` iff `&T: Send`); both are auto traits; `Rc` and `RefCell` are not `Sync`, `Rc` is not `Send`. Data races are compile errors; deadlocks and race conditions in logic are not |
| Async | `async fn` returns an `impl Future`; futures are **lazy** and do nothing until awaited or polled; the compiler turns an `async fn` into a state machine; the standard library has the `Future` trait but **no runtime**; tokio is the most used (`#[tokio::main]`, `tokio::spawn` (needs `Send + 'static`), `tokio::join!`, `tokio::select!`, `tokio::time::sleep`, `tokio::task::spawn_blocking`); a blocking call inside async blocks the worker thread; `Pin` exists because a future can borrow from itself, so it must not move once polled; `async fn` in traits since 1.75 |
| Macros | declarative `macro_rules!` with fragment specifiers (`expr`, `ident`, `ty`, `tt`, `literal`), repetition `$( ... ),*`, hygiene for local variables; `println!`, `vec!`, `format!`, `assert_eq!` are macros; procedural macros (derive, attribute, function-like) live in a crate with `proc-macro = true` and usually use syn and quote (names only); `cargo expand` is a third-party tool (name only) |
| Unsafe | `unsafe` unlocks five things: dereference a raw pointer, call an `unsafe fn` (including FFI), access or modify a mutable static, implement an `unsafe trait` (such as `Send`), access a union field. It does **not** turn off the borrow checker or type checks. Undefined behaviour examples: two live `&mut` to one value, a dangling pointer dereference, an invalid `bool`. Write a `// SAFETY:` comment on each block; Miri (`cargo +nightly miri test`) detects some UB |
| Testing and docs | `#[test]`; `#[cfg(test)] mod tests { use super::*; }`; `assert!`, `assert_eq!`, `assert_ne!`; `#[should_panic(expected = "…")]`; tests may return `Result<(), E>`; `#[ignore]`; integration tests in `tests/` see only the public API; doc tests in `///` examples run with `cargo test` for library crates; tests run in parallel threads by default; `cargo test name_filter`, `cargo test -- --nocapture`, `-- --test-threads=1`. `///` documents the next item, `//!` the enclosing module or crate; intra-doc links `[`Vec`]`; `cargo doc --open`. `#[bench]` is nightly only; criterion (name only) |
| Tooling | Clippy: `cargo clippy`, default lint groups (correctness, suspicious, style, complexity, perf), opt-in `pedantic`, `cargo clippy -- -D warnings` in CI, `#[allow(clippy::lint_name)]`, `[lints.clippy]` in `Cargo.toml`. rustfmt: `cargo fmt`, `cargo fmt --check`, `rustfmt.toml`. Workspaces: `[workspace] members = [...]`, one shared `Cargo.lock` and `target/`, `cargo run -p name`, `resolver = "3"`. Features: `[features]`, `default`, additive by design. `cargo build --timings` |
| Performance | "zero-cost abstractions": what you don't use you don't pay for, and what you use you couldn't hand-write better (Stroustrup's principle); iterator chains compile to the same loop as indexing and can drop bounds checks; monomorphisation trades code size and compile time for speed; release profile knobs `lto = true`, `codegen-units = 1`, `panic = "abort"`; `std::hint::black_box` in micro-benchmarks; profile before tuning (perf, cargo-flamegraph, criterion, named only); avoid needless `clone()` and allocations (`with_capacity`, borrowing). **No numbers.** |

### Flow and MDX rules

- One `<Flow label w={24} h nodes hops />` right after each step's `<StepMeta>`; `h` 8-12; 4-8 hops; at most 6-8
  nodes; at least 2.5 units between boxes a message travels between; message labels of 20 characters or fewer. Each
  `note` says **why** and agrees with the prose and the code.
- **What a Flow shows in this track: values, owners and borrows moving through the program and the compiler.** Node
  kinds: your code or the caller (`client`); a source file such as `main.rs` or `Cargo.toml` (`plain`, the file name as
  `sub`); `rustc`, the borrow checker, LLVM, cargo, a thread or the async runtime (`worker`); a **value** in memory
  (`plain`, its type as `sub`, for example `sub: 'String'`, and its location in the label or tag: `stack`, `heap`); a
  **binding, owner or reference** (`s`, `&s`, `&mut v`) or a trait (`interface`, dashed: it refers, it holds no data);
  the lesson's subject (the borrow checker, `Rc`, a `Mutex`, the vtable) is `pattern`; crates.io (`external`); the
  target folder or a file on disk (`db`); a channel (`queue`); a cache (`cache`).
- **Hops:** `request` = a call, an argument passed or a borrow taken (label it `area(&room)` or `&mut v`);
  `response` = a return value; `data` = **a move of ownership** or a value flowing down an iterator or channel (label
  it `move name` or the value); `event` = a drop, a join, a lock released, a future waking; `error` = a compile error
  (label it with the code, `E0382`) or a panic (`panic`); `{ at }` = work inside one node. **Tags** hold the current
  owner, borrow state, length and capacity, or count (`owner: a`, `&×2`, `&mut`, `len 3 cap 4`, `strong 2`,
  `locked`). Tones: `active` = the frame or thread running now, `hot` = mutably borrowed or locked, `good` = done or
  compiled, `down` = dropped, moved-from or rejected by the compiler.
- **Rust syntax in prose breaks MDX.** Always put these in backticks: anything with `<` or `>` (`Vec<i32>`,
  `Box<dyn Error>`, `->`, comparisons: bare `<T>` is parsed as JSX and crashes the build); anything with `{` or `}`
  (`{}` format strings, struct literals, blocks: a test checks brace sets); `*x` and `**` (emphasis); `|x| x + 1`
  closures and `||`; `#[derive(Debug)]` and other attributes; lifetimes `'a` (or the apostrophe pairs with the next
  one); `&mut`, `::` paths and macro names (`println!`) for consistency. Headings follow the same rule, or reword
  ("Generic functions"). Frontmatter `title` and `summary` avoid `<`, `>`, `{`, `*` and `'a`.
- **Inside code fences:** never start a line with `## `. Rust comments use `//`; attributes like `#[test]` at the
  start of a line inside a fence are fine. 2 blocks per step at most, 25 lines each, lines of 80 characters at most
  (`text` blocks are not measured).
- **Inside Flow props** (JS strings in single quotes): write a lifetime or apostrophe as `\'` (`label: '&\'a str'`),
  never use double quotes, and prefer short labels (`'&mut v'`, `'move list'`).
- **Links:** within the track `#/rust/<slug>`. Other tracks: `[Memory & Pointers](#/generic-cs/memory-and-pointers)`,
  `[Hash Tables](#/generic-cs/hash-tables)`, `[Dynamic Arrays](#/generic-cs/dynamic-arrays)`,
  `[Big-O Notation](#/generic-cs/big-o)`, `[Binary Representation](#/generic-cs/binary-representation)`,
  `[Closures & Scope](#/frontend/closures-scope)`, `[Promises & async/await](#/frontend/promises-async)`,
  `[Processes & Threads](#/backend/processes-threads)`, `[Concurrency Models](#/backend/concurrency-models)`,
  `[Generics](#/typescript/generics)`, `[How the Checker Thinks](#/typescript/how-ts-checks)`,
  `[Unit Tests with Vitest](#/testing/unit-tests)`, and Python: `#/python/py-memory-gc`, `#/python/py-threads-gil`,
  `#/python/py-asyncio`, `#/python/py-pattern-matching`, `#/python/py-protocols-abcs`, `#/python/py-decorators`.
  Writers check the title of any linked lesson in its frontmatter.
- **Frontmatter:** `title`, `order`, `group`, `summary`, `minutes`, `level`, `status: ready`, `learn` (4-6 items, each
  pointing at the step that first teaches it). Quote strings that contain `:` or `&`.

## Track file

`content/rust/_track.yaml`:

```yaml
title: Rust
description: "Rust from cargo and the compiler to async and unsafe: types, ownership, borrowing and lifetimes, enums and errors, traits and generics, iterators, smart pointers, concurrency, testing and performance."
color: rust
order: 7
modules:
  - id: rs-foundations
    title: "Foundations"
    groups: ["Toolchain & Compiler", "Values & Types", "Code & Memory"]
  - id: rs-ownership
    title: "Ownership & Borrowing"
    groups: ["Ownership", "Borrowing", "Lifetimes"]
  - id: rs-data-errors
    title: "Structs, Enums & Errors"
    groups: ["Structs & Enums", "Option, Result & Errors", "Collections"]
  - id: rs-abstractions
    title: "Modules, Traits & Iterators"
    groups: ["Modules & Generics", "Traits", "Closures, Iterators & Macros"]
  - id: rs-systems
    title: "Memory, Concurrency & Tooling"
    groups: ["Smart Pointers & Unsafe", "Concurrency", "Testing, Tooling & Performance"]
```

## Lessons

Every step has one `<StepMeta short kind />` and one `<Flow>`. Each lesson has 9 steps (7-10 allowed): step 1 is a
`problem`, step 9 the `recap`; the outline lists steps 2-8 in order. **Code** marks a step with a code block (never
more than 2 per step). Writers may adjust step titles; slugs, titles, orders, groups, levels and summaries stay fixed
because other lessons link to them. **Scope** is the boundary: what the lesson owns, and what it leaves to others.

### Module `rs-foundations` (8 lessons, all beginner)

#### Group "Toolchain & Compiler"

**F1. `rs-toolchain-cargo`: "Rust Toolchain & Cargo" (order 1, beginner, 13 min)**
Summary: "Install Rust with rustup, start a project with cargo new, and learn the everyday cargo commands, Cargo.toml, Cargo.lock, crates.io and editions."
Example: a `thermo` temperature-converter binary.
Scope: the tools and project layout only; how `rustc` works inside is F2; workspaces and Clippy are `rs-workspaces-tooling`.
1. The first project (problem) · 2. rustup and toolchains (stable/beta/nightly, components, `rust-toolchain.toml`) · 3. `cargo new` and the layout **Code** (`text` tree + `toml`) · 4. run, check, build, `--release` **Code** (`bash`) · 5. Dependencies: `cargo add`, caret versions, crates.io · 6. `Cargo.lock` and reproducible builds · 7. Editions (2015-2024, per crate) · 8. A fast loop: `cargo check` while editing, the `target/` folder · 9. Recap. Intro: the track opener (baseline 1.85 + edition 2024, own example per lesson, Flow controls).

**F2. `rs-how-rust-compiles`: "How Rust Compiles" (order 2, beginner, 14 min)**
Summary: "What cargo build does: from source to tokens, HIR and MIR, borrow checking, LLVM and a native binary, plus debug versus release builds and why the compiler is your first test."
Example: a `wordcount` binary.
Scope: the pipeline and its consequences (no runtime, no GC, monomorphisation named); no ownership rules yet (one sentence pointing to `rs-ownership-rules`).
2. Ahead-of-time compilation vs Python's interpreter (link `#/python/py-how-python-runs`) · 3. The pipeline: AST → HIR → MIR → LLVM IR → machine code · 4. Checks happen before any code runs (types, borrows on MIR) **Code** (`text` error) · 5. Crates, codegen units, incremental builds · 6. Debug vs release (`opt-level`, overflow checks) **Code** (`toml`) · 7. No garbage collector, no runtime: what the binary contains · 8. Reading a compiler error (code, location, help, `rustc --explain`) **Code** (`text`).

#### Group "Values & Types"

**F3. `rs-variables-mutability`: "Variables, Mutability & Shadowing" (order 3, beginner, 13 min)**
Summary: "Bind values with let, opt into change with mut, shadow a name with a new type, and know when to reach for const and static, with type inference filling in the rest."
Example: a step counter for a fitness tracker.
Scope: bindings only; types themselves are F4/F5; `static mut` is mentioned and deferred to `rs-unsafe`.
2. `let` is immutable by default **Code** · 3. `mut` and why the default is "no" · 4. Type inference and annotations · 5. Shadowing: a new binding, possibly a new type **Code** · 6. Shadowing vs `mut` · 7. `const` and `static` · 8. Unused and underscore names (`_x`, `_`), compiler warnings.

**F4. `rs-scalar-types`: "Integers, Floats, Booleans & Chars" (order 4, beginner, 14 min)**
Summary: "Rust's scalar types: sized integers and what happens on overflow, floats and their comparisons, bool, four-byte chars, and explicit conversions with as, From and TryFrom."
Example: a battery-level monitor (`u8` percentages, `f64` voltages). Links: [Binary Representation](#/generic-cs/binary-representation).
Scope: scalars and conversions; tuples/arrays are F5; strings are `rs-vec-string`.
2. Sized integers (`i8`..`i128`, `usize`) and literals (`1_000`, `0xff`, `b'A'`) · 3. Overflow: debug panic, release wrap **Code** · 4. `checked_`, `wrapping_`, `saturating_` **Code** · 5. Floats: `f64`, `0.1 + 0.2`, no `Eq`/`Ord`, `total_cmp` · 6. `bool` and `char` (4 bytes, Unicode scalar) · 7. Conversions: `as` truncates, `From`/`TryFrom` are checked **Code** · 8. No implicit numeric conversion (`i32 + i64` fails).

**F5. `rs-compound-types`: "Tuples, Arrays & the Unit Type" (order 5, beginner, 13 min)**
Summary: "Group values with tuples and fixed-size arrays: destructuring, indexing and the bounds check, the unit type, and how type annotations describe them."
Example: RGB colours and a week of daily temperatures.
Scope: tuples, arrays, `()`; slices are `rs-slices`, `Vec` is `rs-vec-string`, structs are `rs-structs`.
2. Tuples and `.0` access · 3. Destructuring with `let` **Code** · 4. Arrays `[T; N]`, the length is part of the type · 5. Indexing and the run-time bounds check (panic) **Code** · 6. `get` returns an `Option` (link `rs-option`) · 7. The unit type `()` and functions that return nothing · 8. Picking tuple, array, struct or `Vec`.

#### Group "Code & Memory"

**F6. `rs-functions-expressions`: "Functions & Expressions" (order 6, beginner, 13 min)**
Summary: "Rust is expression-oriented: functions with typed parameters, blocks that evaluate to values, the missing semicolon that returns, early return, and the never type."
Example: a running-pace calculator.
Scope: functions and expressions; `if`/loops as expressions are F7; closures are `rs-closures`.
2. `fn`, parameters must be typed, return types **Code** · 3. Statements vs expressions · 4. A block is an expression **Code** · 5. The tail expression and the stray semicolon (`text` E0308) **Code** · 6. Early `return` · 7. The never type `!` (`panic!`, `loop`) · 8. Small functions and doc comments (link `rs-testing-docs`).

**F7. `rs-control-flow`: "Control Flow" (order 7, beginner, 13 min)**
Summary: "Branch and loop in Rust: if as an expression, loop with break values, while, for over ranges and collections, labelled breaks, and a first look at if let."
Example: a traffic-light controller and a number-guessing loop.
Scope: `if`, `loop`, `while`, `for`, labels; full pattern matching is `rs-enums-match`; iterator adapters are `rs-iterators`.
2. `if` needs a `bool`, and returns a value **Code** · 3. `loop` and `break value` **Code** · 4. `while` · 5. `for` over ranges (`0..5`, `..=`) and collections · 6. Labelled loops `'outer:` **Code** · 7. A first `if let` and `while let` (link `rs-enums-match`) · 8. `for` vs indexing (bounds checks; link `rs-performance`).

**F8. `rs-stack-heap`: "Stack, Heap & Where Values Live" (order 8, beginner, 14 min)**
Summary: "Why Rust cares where data lives: stack frames, heap allocations behind String and Vec, sizes known at compile time, and the cleanup problem that ownership solves."
Example: a guest list of names. Links: [Memory & Pointers](#/generic-cs/memory-and-pointers).
Scope: layout and the motivation for ownership; the rules themselves are `rs-ownership-rules`; `Box` is named only.
2. The stack: frames, fixed sizes · 3. The heap: allocate, use, free · 4. `String` = pointer, capacity, length **Code** · 5. `std::mem::size_of` **Code** · 6. Who frees the heap? GC, manual `free`, or ownership · 7. Double free and use-after-free, the bugs Rust rules out · 8. Copying a pointer is not copying the data (sets up moves).

### Module `rs-ownership` (7 lessons)

#### Group "Ownership"

**O1. `rs-ownership-rules`: "Ownership & Drop" (order 1, beginner, 14 min)**
Summary: "The three ownership rules, scopes and drop, RAII cleanup with the Drop trait, and how ownership moves into and out of functions."
Example: a `LogFile` handle that announces when it closes.
Scope: the rules and `Drop`; `Copy`/`Clone` details are O2; borrowing is O3.
2. The three rules · 3. Scope ends, value dropped **Code** · 4. `impl Drop` and drop order **Code** · 5. RAII: files, locks, sockets · 6. Passing a value to a function moves it · 7. Returning gives ownership back **Code** · 8. `std::mem::drop` and early cleanup.

**O2. `rs-move-copy-clone`: "Move, Copy & Clone" (order 2, beginner, 14 min)**
Summary: "What let b = a really does: moves for heap-owning types, bitwise copies for Copy types, explicit deep copies with Clone, and partial moves out of structs."
Example: a playlist of song titles.
Scope: move semantics; references are O3.
2. A move invalidates the old name (`text` E0382) **Code** · 3. Why: two owners would free twice · 4. `Copy` types (integers, `bool`, `char`, tuples of `Copy`) · 5. `Clone` is explicit and may allocate **Code** · 6. `#[derive(Clone, Copy)]` and when `Copy` is not allowed · 7. Moves in loops and `match` (partial moves) **Code** · 8. Clone to silence the compiler? The cost, and borrowing as the real fix.

#### Group "Borrowing"

**O3. `rs-references-borrowing`: "References & Borrowing" (order 3, intermediate, 15 min)**
Summary: "Use a value without taking it: shared references, mutable references, the one-writer-or-many-readers rule, non-lexical lifetimes, and why dangling references cannot compile."
Example: a document editor (count words through `&`, append through `&mut`).
Scope: the borrowing rules; error-by-error fixes are O4; lifetime syntax is O6.
2. `&T`: borrow, do not own **Code** · 3. `&mut T`: change through a borrow **Code** · 4. Many readers or one writer · 5. Why: no data races, no invalidated iterators · 6. Non-lexical lifetimes (a borrow ends at its last use) · 7. Dangling references rejected (`text` E0106) · 8. Auto-deref and method calls (`doc.len()` on `&String`).

**O4. `rs-borrow-checker`: "Working with the Borrow Checker" (order 4, intermediate, 15 min)**
Summary: "Read and fix the borrow errors you will meet most: use after move, two mutable borrows, mutating while iterating, and borrowing a struct's fields, with the restructurings that make them go away."
Example: a to-do list app.
Scope: practical fixes; owned-vs-borrowed API design is `rs-lifetimes-advanced`; `RefCell` is named as the escape hatch (link `rs-interior-mutability`).
2. E0382 use after move **Code** (`text`) · 3. E0499 two `&mut` · 4. E0502 push while holding a reference **Code** · 5. Mutating while iterating: indices, `retain`, collect then apply · 6. Splitting borrows across struct fields · 7. Shorter scopes and temporaries · 8. When to clone, when to redesign, when to reach for `RefCell` or `Rc`.

**O5. `rs-slices`: "Slices & String Slices" (order 5, intermediate, 14 min)**
Summary: "Borrow part of a collection with slices: range syntax, &str versus String, slices as function parameters, UTF-8 boundaries, and how slices keep you from using stale indexes."
Example: parsing lines of a web server access log.
Scope: `&[T]` and `&str`; `String` methods are `rs-vec-string`.
2. A slice is pointer plus length **Code** · 3. Ranges `..`, `a..`, `..b`, `a..b` · 4. `&str` and string literals · 5. Take `&str` and `&[T]` parameters (deref coercion) **Code** · 6. UTF-8: slicing inside a character panics; `chars`, `char_indices` · 7. `split_whitespace`, `split_once` **Code** · 8. Slices tie the index to the data (the stale-index bug cannot compile).

#### Group "Lifetimes"

**O6. `rs-lifetimes`: "Lifetimes" (order 6, intermediate, 15 min)**
Summary: "Tell the compiler how references relate: lifetime parameters in function signatures, what 'a means and does not mean, the elision rules, and the errors lifetimes prevent."
Example: picking the longer of two quotes.
Scope: lifetimes on functions; structs holding references and `'static` bounds are O7.
2. The missing lifetime (`text` E0106) **Code** · 3. `'a` describes, it does not extend · 4. `fn longest<'a>(...) -> &'a str` **Code** · 5. Calling it with different scopes (the shorter one wins) · 6. The three elision rules · 7. Lifetimes are checked, then erased (no run-time cost) · 8. Returning a reference to a local: return an owned value instead.

**O7. `rs-lifetimes-advanced`: "Lifetimes in Structs, 'static & Owned vs Borrowed" (order 7, advanced, 16 min)**
Summary: "Structs that hold references, lifetimes on impl blocks, the two meanings of 'static, T: 'a bounds, and how to choose between owned, borrowed and Cow in an API."
Example: a config tokenizer that borrows from the input text.
Scope: lifetimes beyond functions, plus API ownership choices; variance gets one sentence.
2. `struct Token<'a>` **Code** · 3. `impl<'a>` and methods · 4. `'static` references vs `T: 'static` bounds · 5. `T: 'a` and why `thread::spawn` asks for `'static` (link `rs-threads-channels`) · 6. Owned or borrowed fields: trade-offs **Code** · 7. `Cow<'a, str>`: borrow when you can, own when you must · 8. Parameter guidelines: `&str` in, `String` out, `impl Into<String>` for constructors.

### Module `rs-data-errors` (8 lessons)

#### Group "Structs & Enums"

**D1. `rs-structs`: "Structs & Methods" (order 1, beginner, 14 min)**
Summary: "Model data with named, tuple and unit structs, attach behaviour with impl blocks, choose between self, &self and &mut self, and derive Debug and friends."
Example: a parcel locker.
Scope: structs and `impl`; traits in general are `rs-traits`; derive is introduced, explained in `rs-macros`.
2. Defining and building a struct; field init shorthand **Code** · 3. Update syntax `..other` (and the move it causes) · 4. Tuple and unit structs, the newtype idea · 5. `impl` and `&self`/`&mut self`/`self` **Code** · 6. Associated functions and `Self` (`Locker::new`) · 7. `#[derive(Debug)]`, `{:?}`, `{:#?}`, `dbg!` **Code** · 8. Fields are private outside the module (link `rs-modules-crates`).

**D2. `rs-enums-match`: "Enums & Pattern Matching" (order 2, beginner, 15 min)**
Summary: "Enums whose variants carry data, exhaustive match, destructuring patterns, guards and @ bindings, if let and let else, and making invalid states unrepresentable."
Example: commands sent to a smart-home hub. Links: `#/python/py-pattern-matching` (one sentence).
Scope: enums and patterns; `Option` and `Result` get their own lessons.
2. Enums with data in each variant **Code** · 3. `match` must be exhaustive (`text` E0004) · 4. Destructuring structs, tuples, nested enums **Code** · 5. Guards, `|`, ranges, `@` bindings · 6. `if let`, `let ... else`, `matches!` **Code** · 7. Enums in memory (tag plus the largest variant) · 8. Make invalid states unrepresentable (a state enum instead of booleans).

#### Group "Option, Result & Errors"

**D3. `rs-option`: "Option: No Null" (order 3, intermediate, 13 min)**
Summary: "How Rust says maybe: Option instead of null, matching on Some and None, the everyday combinators, ? on Option, and why Option of a reference costs nothing."
Example: looking up contacts in a phone book.
Scope: `Option`; `Result` is D4.
2. `Option<T>` is just an enum · 3. Matching and `if let` **Code** · 4. `unwrap_or`, `unwrap_or_else`, `map`, `and_then` **Code** · 5. `?` on `Option` · 6. `unwrap` and `expect`: when it is fine · 7. `ok_or` to turn it into a `Result` · 8. Null-pointer optimisation (`Option<&T>` is one word).

**D4. `rs-result-panics`: "Result & Panics" (order 4, intermediate, 14 min)**
Summary: "Recoverable and unrecoverable errors: Result and its combinators, panic and unwinding, unwrap and expect, and a rule of thumb for when to panic."
Example: parsing temperature readings from text.
Scope: `Result` and `panic!`; `?` and conversions are D5; custom error types are D6.
2. `Result<T, E>` and `parse` **Code** · 3. Matching on `Ok` and `Err` · 4. `map`, `map_err`, `unwrap_or_default` **Code** · 5. `panic!`, unwinding, `RUST_BACKTRACE=1` · 6. `unwrap` vs `expect("why")` · 7. When to panic: bugs and broken invariants vs expected failures · 8. Panics across threads and `panic = "abort"` (one step).

**D5. `rs-question-mark`: "The ? Operator & Error Conversion" (order 5, intermediate, 14 min)**
Summary: "Propagate errors with ?, see how From converts them on the way, return Box of dyn Error from main, and add context with map_err."
Example: loading a game settings file (created by the step) and parsing its values.
Scope: propagation; designing error enums is D6.
2. The `match`-and-return boilerplate **Code** · 3. `?` desugared · 4. `?` calls `From::from` · 5. `Box<dyn Error>` for applications **Code** · 6. `main` returning `Result` · 7. Adding context with `map_err` **Code** · 8. Where `?` does not work (in a function returning `()`), and mixing `Option` and `Result`.

**D6. `rs-error-design`: "Designing Error Types" (order 6, advanced, 15 min)**
Summary: "Build error types callers can act on: an error enum, Display and the Error trait, source chains, From impls for ?, and when thiserror or anyhow is the better tool."
Example: importing sensor readings from CSV text.
Scope: custom errors; thiserror/anyhow in one step only (allowed crates).
2. Strings as errors and why callers cannot match them · 3. An error enum **Code** · 4. `Display` and `impl Error` **Code** · 5. `source()` and error chains · 6. `From` impls so `?` converts · 7. thiserror for libraries, anyhow for applications **Code** · 8. Library vs application errors; never panic in a library for bad input.

#### Group "Collections"

**D7. `rs-vec-string`: "Vec & String" (order 7, intermediate, 15 min)**
Summary: "The two collections you use every day: growing a Vec, indexing versus get, capacity and reallocation, String versus str, building and iterating text, and UTF-8."
Example: a text-adventure inventory and its description line. Links: [Dynamic Arrays](#/generic-cs/dynamic-arrays).
Scope: `Vec<T>` and `String`; slices are `rs-slices`; iterator adapters are `rs-iterators`.
2. `Vec::new`, `vec![]`, `push`, `pop` **Code** · 3. Indexing panics, `get` returns `Option` · 4. Capacity and reallocation; `with_capacity` · 5. Borrowing rules on a `Vec` (a reference blocks `push`) · 6. `String`: `push_str`, `format!`, `+` **Code** · 7. Bytes, chars and why `s[0]` does not compile · 8. Common methods: `sort`, `dedup`, `retain`, `contains`, `join` **Code**.

**D8. `rs-hashmap`: "HashMap & Other Collections" (order 8, intermediate, 14 min)**
Summary: "Key-value storage with HashMap: inserting and looking up, ownership of keys, the entry API, iteration order, and when BTreeMap, HashSet or VecDeque fits better."
Example: word frequency in a poem. Links: [Hash Tables](#/generic-cs/hash-tables), [Big-O Notation](#/generic-cs/big-o).
Scope: maps and other std collections; custom `Hash` impls get one sentence (link `rs-traits-advanced`).
2. `insert`, `get` returns `Option<&V>` **Code** · 3. Keys are moved in · 4. The `entry` API for counting **Code** · 5. Iteration order is arbitrary; `BTreeMap` for sorted · 6. The default hasher and HashDoS · 7. `HashSet` and set operations **Code** · 8. Picking a collection: `Vec`, `VecDeque`, `HashMap`, `BTreeMap`, `BinaryHeap`.

### Module `rs-abstractions` (8 lessons)

#### Group "Modules & Generics"

**A1. `rs-modules-crates`: "Modules, Crates & Visibility" (order 1, intermediate, 15 min)**
Summary: "Organise code with modules and files, control access with pub and pub(crate), bring names in with use, split a package into library and binary crates, and depend on other crates."
Example: a `weather` package with a library crate and a CLI binary.
Scope: modules, paths, visibility, packages and dependencies; workspaces are `rs-workspaces-tooling`.
2. Package vs crate: `lib.rs` and `main.rs` **Code** (`text` tree) · 3. `mod` and files (`mod parse;` → `parse.rs`) · 4. Private by default, `pub`, `pub(crate)` **Code** · 5. Struct fields and enum variants visibility · 6. Paths and `use`: `crate::`, `super::`, `self::` **Code** · 7. Re-exports with `pub use` for a clean API · 8. External crates and features in `Cargo.toml` (one `cargo add` line, semver).

**A2. `rs-generics`: "Generics" (order 2, intermediate, 14 min)**
Summary: "Write code once for many types: generic functions, structs and enums, trait bounds as a preview, monomorphisation and its costs, and const generics."
Example: a min-max tracker over readings. Links: [Generics](#/typescript/generics) (one sentence: TS erases, Rust monomorphises).
Scope: generics; traits in depth are A3.
2. Two copies of `largest` (problem continues) · 3. `fn largest<T: PartialOrd>(...)` **Code** · 4. Generic structs and `impl<T>` **Code** · 5. `Option<T>` and `Result<T, E>` are generic enums · 6. Monomorphisation: zero run-time cost, more code · 7. Const generics `[T; N]` **Code** · 8. Turbofish `::<>` and inference.

#### Group "Traits"

**A3. `rs-traits`: "Traits" (order 3, intermediate, 15 min)**
Summary: "Define shared behaviour with traits: implementing them, default methods, trait bounds and where clauses, impl Trait in arguments and returns, deriving, and the orphan rule."
Example: summaries of articles and podcast episodes. Links: `#/python/py-protocols-abcs` (one sentence).
Scope: traits basics; associated types, operators, blanket impls are A4; `dyn` is A5.
2. `trait Summary` and `impl Summary for` **Code** · 3. Default methods · 4. Bounds and `where` **Code** · 5. `impl Trait` in argument and return position · 6. Deriving `Debug`, `Clone`, `PartialEq` · 7. The orphan rule and the newtype workaround · 8. Traits in std you already use (`Display` via `to_string`, `Iterator`).

**A4. `rs-traits-advanced`: "Standard Traits, Operators & Blanket Impls" (order 4, advanced, 16 min)**
Summary: "The traits that make types feel built in: Display, From and Into, Default, PartialEq, Eq, Hash and Ord, operator overloading, associated types, supertraits and blanket implementations."
Example: a 2D `Vector` type for a physics toy.
Scope: std traits and trait features; `dyn` is A5.
2. `impl Display` **Code** · 3. `From` gives you `Into` (blanket impl) · 4. `Default`, `PartialEq`/`Eq`, `Hash`, `PartialOrd`/`Ord` (why `f64` is only `Partial`) · 5. Operators: `impl Add for Vector` **Code** · 6. Associated types vs generic parameters (`Iterator::Item`) · 7. Supertraits · 8. Blanket impls and coherence **Code**.

**A5. `rs-trait-objects`: "Trait Objects & dyn" (order 5, advanced, 15 min)**
Summary: "Mix types behind one interface at run time: dyn Trait behind Box and &, fat pointers and vtables, static versus dynamic dispatch, dyn compatibility, and when an enum is simpler."
Example: audio effects in a pedalboard (echo, distortion, gain).
Scope: dynamic dispatch; generics recap is one sentence.
2. A `Vec` of different types does not compile · 3. `Vec<Box<dyn Effect>>` **Code** · 4. Fat pointers: data pointer plus vtable · 5. Static vs dynamic dispatch: trade-offs · 6. `dyn` compatibility rules (formerly object safety) **Code** · 7. Trait upcasting (from Rust 1.86) · 8. Enum or trait object? A closed set vs an open one **Code**.

#### Group "Closures, Iterators & Macros"

**A6. `rs-closures`: "Closures" (order 6, intermediate, 15 min)**
Summary: "Anonymous functions that capture their environment: capture by reference or by value, move closures, the Fn, FnMut and FnOnce traits, and passing and returning closures."
Example: event handlers for a music player's buttons. Links: [Closures & Scope](#/frontend/closures-scope).
Scope: closures; iterator adapters are A7.
2. Closure syntax and inference **Code** · 3. Capture modes: `&`, `&mut`, by value · 4. `move` closures **Code** · 5. `Fn`, `FnMut`, `FnOnce` · 6. Taking closures: `impl Fn` and generic bounds **Code** · 7. Returning closures: `impl Fn` vs `Box<dyn Fn>` · 8. Closures and threads (`move`; link `rs-threads-channels`).

**A7. `rs-iterators`: "Iterators" (order 7, intermediate, 15 min)**
Summary: "The Iterator trait and next, iter versus iter_mut versus into_iter, lazy adapters like map and filter, consumers like collect and sum, writing your own iterator, and why it is all zero-cost."
Example: marathon split times.
Scope: iterators; performance claims beyond "same loop" go to `rs-performance`.
2. `Iterator` and `next` **Code** · 3. `iter`, `iter_mut`, `into_iter` · 4. Adapters are lazy (nothing happens without a consumer) · 5. `map`, `filter`, `enumerate`, `zip`, `take` **Code** · 6. Consumers: `collect` (with a type), `sum`, `fold`, `find`, `any` · 7. A custom iterator **Code** · 8. Zero cost: the chain compiles to a loop; `collect::<Result<Vec<_>, _>>()`.

**A8. `rs-macros`: "Macros" (order 8, advanced, 15 min)**
Summary: "Code that writes code: why println! and vec! are macros, writing declarative macros with macro_rules!, repetitions and hygiene, and what derive, attribute and function-like procedural macros do."
Example: a `scores!` macro that builds a `HashMap` literal for a quiz.
Scope: declarative macros with code; procedural macros explained without building one.
2. Macros vs functions: variable arguments, run at compile time · 3. `macro_rules!` and a first rule **Code** · 4. Fragment specifiers `expr`, `ident`, `ty`, `tt` · 5. Repetition `$( ... ),*` **Code** · 6. Hygiene · 7. Procedural macros: derive, attribute, function-like (serde, tokio named) · 8. When not to write a macro; reading expansions (`cargo expand`, named).

### Module `rs-systems` (9 lessons)

#### Group "Smart Pointers & Unsafe"

**S1. `rs-smart-pointers`: "Box, Rc & Arc" (order 1, advanced, 15 min)**
Summary: "Heap ownership with Box and recursive types, shared ownership with Rc and its reference count, Weak for back-links, Arc across threads, and the Deref and Drop traits that make them smart."
Example: train cars in a linked list (`Box`) and a family tree with shared parents (`Rc`, `Weak`). Links: `#/python/py-memory-gc` (one sentence: no cycle collector).
Scope: owning pointers; `RefCell` is S2; `Arc<Mutex<T>>` is `rs-shared-state`.
2. `Box<T>` and recursive types (`text` E0072) **Code** · 3. `Deref` and auto-deref · 4. `Rc<T>` and `strong_count` **Code** · 5. `Rc` is read-only shared ownership · 6. Cycles leak; `Weak` and `upgrade` **Code** · 7. `Arc<T>` for threads (atomic counts) · 8. Picking: owner, `Box`, `Rc`, `Arc`, or a reference.

**S2. `rs-interior-mutability`: "Interior Mutability: Cell & RefCell" (order 2, advanced, 15 min)**
Summary: "Mutate through a shared reference when the compiler cannot see it is safe: Cell, RefCell and its run-time borrow checks, Rc of RefCell, OnceCell and LazyLock, and the panics to watch for."
Example: a message-sending mock that records what it sent, and a visit counter.
Scope: single-threaded interior mutability plus set-once types; `Mutex` is `rs-shared-state`.
2. The rule bent, not broken: `UnsafeCell` underneath · 3. `Cell<T>`: get and set by copy **Code** · 4. `RefCell<T>`: `borrow`, `borrow_mut` **Code** · 5. Run-time `BorrowMutError` panic; `try_borrow_mut` · 6. `Rc<RefCell<T>>` shared mutable state **Code** · 7. `OnceCell`, `OnceLock`, `LazyLock` · 8. Thread-safe counterparts (`Mutex`, atomics; link `rs-shared-state`).

**S3. `rs-unsafe`: "Unsafe Rust" (order 3, advanced, 15 min)**
Summary: "What unsafe allows and what it does not: raw pointers, unsafe functions and FFI, mutable statics, unsafe traits, safe abstractions over unsafe code, and checking it with Miri."
Example: reimplementing `split_at_mut` for an audio buffer, and calling C's `abs`.
Scope: the five unsafe abilities and safe wrappers; no inline assembly, no unions beyond a sentence.
2. The five superpowers; the borrow checker still runs · 3. Raw pointers `*const T`, `*mut T`, `&raw` **Code** · 4. `unsafe fn` and `// SAFETY:` comments (edition 2024 needs inner blocks) · 5. A safe abstraction: `split_at_mut` **Code** · 6. FFI: `unsafe extern "C"` (edition 2024) **Code** · 7. Mutable statics and unsafe traits (`unsafe impl Send`) · 8. Undefined behaviour examples and Miri.

#### Group "Concurrency"

**S4. `rs-threads-channels`: "Threads & Channels" (order 4, advanced, 15 min)**
Summary: "Run work in parallel with std threads: spawn and join, move closures and the 'static requirement, scoped threads that borrow, and message passing with mpsc channels."
Example: rendering image tiles on worker threads (work simulated). Links: [Processes & Threads](#/backend/processes-threads), `#/python/py-threads-gil` (one sentence: no GIL).
Scope: threads and channels; shared state is S5.
2. `thread::spawn` and `join` **Code** · 3. Why the closure must be `move` and `'static` (`text` E0373) · 4. `thread::scope` borrows locals **Code** · 5. Channels: `mpsc::channel`, `send`, `recv` **Code** · 6. Several producers (`tx.clone()`), the receiver as an iterator · 7. Bounded `sync_channel` and back-pressure · 8. A panic in a thread: `join` returns `Err`.

**S5. `rs-shared-state`: "Mutex, Arc, Atomics & Send/Sync" (order 5, advanced, 16 min)**
Summary: "Share state between threads safely: Arc of Mutex, lock guards and poisoning, RwLock, atomics, and the Send and Sync traits that turn data races into compile errors."
Example: concert ticket sales from several booking threads. Links: [Concurrency Models](#/backend/concurrency-models).
Scope: shared-memory concurrency; deadlocks get one step; no lock-free data structures.
2. `Rc` across threads fails (`text` E0277) · 3. `Arc<Mutex<T>>` **Code** · 4. Guards unlock on drop; keep the critical section short · 5. Poisoning and `RwLock` · 6. Atomics: `AtomicUsize::fetch_add` **Code** · 7. `Send` and `Sync`: the auto traits behind it all · 8. What Rust cannot prevent: deadlocks and logic races.

**S6. `rs-async-await`: "Async & Await" (order 6, advanced, 16 min)**
Summary: "Wait on many things with few threads: futures are lazy, async fn and await, why you need a runtime like tokio, spawning tasks, join and select, Pin in one paragraph, and never blocking the executor."
Example: fetching forecasts for five cities (waits simulated with `tokio::time::sleep`). Links: [Promises & async/await](#/frontend/promises-async), `#/python/py-asyncio`.
Scope: async basics with tokio; no streams, no custom executors.
2. Futures are lazy (nothing runs until `.await`) **Code** · 3. A runtime: `#[tokio::main]` and `Cargo.toml` **Code** (`toml` + `rust`) · 4. State machines under the hood; `Pin` in one paragraph · 5. `tokio::spawn` and `JoinHandle` (`Send + 'static`) · 6. `join!` and `select!` **Code** · 7. Blocking the executor; `spawn_blocking` · 8. Async or threads? (async closures from 1.85, async fn in traits from 1.75: one sentence).

#### Group "Testing, Tooling & Performance"

**S7. `rs-testing-docs`: "Testing & Documentation" (order 7, intermediate, 15 min)**
Summary: "Built-in testing with cargo test: unit tests in a tests module, assertions, should_panic, integration tests in tests/, doc comments whose examples run as tests, and cargo doc."
Example: a `roman` numeral converter library. Links: [Unit Tests with Vitest](#/testing/unit-tests).
Scope: testing and docs; Clippy and fmt are S8; benchmarks are S9.
2. `#[test]` and `#[cfg(test)] mod tests` **Code** · 3. `assert_eq!`, custom messages, tests returning `Result` · 4. `#[should_panic(expected = ...)]` and `#[ignore]` · 5. Integration tests in `tests/` **Code** (`text` tree + `rust`) · 6. Running a subset; `--nocapture`; parallel by default · 7. `///` with an example that is a doc test **Code** · 8. `cargo doc --open`, `//!`, intra-doc links, docs.rs.

**S8. `rs-workspaces-tooling`: "Workspaces, Clippy & rustfmt" (order 8, intermediate, 14 min)**
Summary: "Grow a project and keep it clean: Cargo workspaces with shared dependencies, features and profiles, Clippy lints, rustfmt, and a CI command list."
Example: a habit tracker split into `habits-core` (lib) and `habits-cli` (bin).
Scope: project tooling; modules and single-crate deps are `rs-modules-crates`.
2. One repo, several crates: `[workspace]` **Code** (`toml`) · 3. Shared `Cargo.lock` and `target/`, `cargo run -p` · 4. Workspace dependency inheritance (1.64) **Code** (`toml`) · 5. Features and profiles · 6. Clippy: groups, `-D warnings`, `[lints]` **Code** (`text` lint output) · 7. rustfmt and `cargo fmt --check` · 8. A CI checklist: fmt, clippy, test, `build --release`.

**S9. `rs-performance`: "Performance & Zero-Cost Abstractions" (order 9, advanced, 15 min)**
Summary: "What zero-cost abstraction means in practice: iterators versus loops, monomorphisation versus dyn, avoiding clones and allocations, release profile settings, and measuring before optimising."
Example: a prime sieve and a word-frequency report. Links: [Big-O Notation](#/generic-cs/big-o).
Scope: performance; closes the track with a one-paragraph map of the five modules.
2. Zero-cost: Stroustrup's principle · 3. Always measure in `--release`; `black_box` **Code** · 4. Iterators vs indexed loops (bounds checks) **Code** · 5. Generics vs `dyn`: inlining vs code size · 6. Allocations: `with_capacity`, borrowing over `clone` **Code** · 7. Release profile: `lto`, `codegen-units`, `panic = "abort"` · 8. Profiling tools (perf, cargo-flamegraph, criterion named) and where to go next.

## Tasks

Agents never run `npm run build`. Each task builds to `node_modules/.cache/rs-<task>`.

### Task 1: Wire the Rust track (`implementer`, test-first; do first)

**Files:** `content/rust/_track.yaml` (new), `content/frameworks/_track.yaml`, `content/testing/_track.yaml`,
`src/styles/tokens.css`, `src/styles/tokens.test.ts`, `src/ui/Icon.tsx`, `src/ui/Icon.test.tsx`,
`src/app/accent.ts`, `src/app/accent.test.ts`, `src/content-index/lesson-limits.ts`,
`src/content-index/content-lint.test.ts`, `src/mdx/rehype-code.ts`, `src/mdx/__fixtures__/rust-lang.mdx` (new),
`src/mdx/code-blocks.test.tsx`, `README.md`, `docs/authoring.md`, `CLAUDE.md`. This
mirrors commit `a80ca5c` line for line: read it with `git show a80ca5c` first. (More than 4 files, but every change is
one to three lines and they pass or fail together.)

- [ ] **Failing tests first:**
  - `tokens.test.ts`: the `tracks` list gains `'rust'`; add `describe('rust track colour')` expecting light `#d0683a`
    and dark `#e08a5f` for `--track-rust`, and assert frontend is now plum (light `#8e3f9a`, dark `#d68fe0`).
  - `Icon.test.tsx`: `<Icon name="cog" />` renders an `svg`.
  - `accent.test.ts`: `toBeGreaterThanOrEqual(8)` → `9`.
  - `content-lint.test.ts`: add `'rust/rs-ownership/x.mdx'` to the "allows 2 fences of 25 lines" `it.each`; in the
    Flow test add `rust/rs-foundations/x.mdx` flagged with `step 2 "Use state" has no <Flow>`, and add Rust to the
    test name.
  - `code-blocks.test.tsx`: "rust fences are highlighted for the Rust track", modelled on the Python test. Fixture
    `__fixtures__/rust-lang.mdx`: one `rust` fence (a struct with a lifetime, an `impl`, a `match` and a `println!`).
    Expect `pre.shiki[data-lang="rust"]` with more than 5 styled spans.
- [ ] **Then make them pass:**
  - `tokens.css`: light `--track-rust: #d0683a;` after `--track-python`, `--track-text-rust: #a44c24;` after
    `--track-text-python`; dark both `#e08a5f` in the same places. Frontend: light `--track-frontend: #8e3f9a`,
    `--track-text-frontend: #7a3285`; dark both `#d68fe0`.
  - `Icon.tsx`: import `Cog`, add `cog: Cog`.
  - `accent.ts`: `rust: 'cog'`.
  - `lesson-limits.ts`: regex `/^(frameworks|system-design|testing|typescript|python|rust)[\\/]|[\\/]design-patterns[\\/]/`;
    update its doc comment.
  - `rehype-code.ts`: `CODE_LANGS` gains `'rust'`. If the grammar fails under the JavaScript regex engine, stop and
    report (do not switch engines).
  - `content/rust/_track.yaml` as in "Track file"; `frameworks` `order: 8`; `testing` `order: 9`.
- [ ] **Docs:** `README.md` line 3 "eight tracks" → "nine tracks", and after the Python bullet:
  `- **Rust**: the language's fundamentals, from cargo and the compiler to ownership, traits, smart pointers, concurrency, async and unsafe`.
  `docs/authoring.md`: line 12 adds `rust`; line 377 "The Testing, TypeScript, Python and Rust tracks"; line 499 adds
  `rust`; line 524 "Python and Rust lessons use their own small example … (see "Python example rules" and "Rust example
  rules" below)"; the code-language table gains `| Rust | rust, toml, bash, text |`; line 549 adds "Rust samples
  compile as written on stable Rust 1.85+ with edition 2024"; line 551 "(Python, Rust: the lesson's own example)"; a
  new `## Rust example rules` section after "Python example rules" (5 bullets condensed from this plan's style sheet:
  one example per lesson, 1.85+/edition 2024, std only with the listed exceptions, compile every snippet and copy real
  compiler errors, generics and lifetimes in backticks); checklist line 644 adds Rust. `CLAUDE.md` (if confirmed): line
  4 "Nine tracks (…, TypeScript, Python, Rust, Frameworks & Libraries, Testing)"; line 34 adds Rust to the
  Flow-on-every-step list; line 37 "Python and Rust use a small, self-contained example per lesson".
- [ ] **Test:** `npx vitest run src/styles src/ui src/app src/content-index src/mdx`; `npx tsc -b --noEmit`;
  `npm run lint`; `npx vite build --outDir node_modules/.cache/rs-1 --emptyOutDir` (Rust shows five empty "coming
  soon" modules, between Python and Frameworks).

### Tasks 2-11: Lessons (`lesson-writer`; all depend on Task 1; independent of each other, no shared files)

Each writer reads `CLAUDE.md`, `docs/authoring.md`, this plan's shared reference (style sheet, facts sheet, Flow and
MDX rules), its lessons' outlines, and its **template** Python lesson. It writes each lesson to its outline: same slug,
title, order, group, level, minutes and summary; 9 steps; learn list of 4-6; a `<Flow>` in every step; code only
where the outline says **Code** (never more than 2 per step, 25 lines, 80 characters).

**Check every `rust` sample by reading (no toolchain here; see Decision 0).** Write only code you are sure compiles
on stable Rust 1.85, edition 2024: re-read each snippet for moves, borrows, lifetimes, missing `use`s, trait bounds and
types. Lines marked `// error[...]` must be ones rustc really rejects with that code. Prefer simple, well-known
patterns to clever ones. Do not invent API names; when unsure, rewrite the example with a std API you are certain of.

| Task | Files (`content/rust/…`) | Template | Advanced |
|---|---|---|---|
| 2 | `rs-foundations/rs-toolchain-cargo`, `rs-how-rust-compiles`, `rs-variables-mutability`, `rs-scalar-types` | `python/py-foundations/py-how-python-runs` | 0 |
| 3 | `rs-foundations/rs-compound-types`, `rs-functions-expressions`, `rs-control-flow`, `rs-stack-heap` | `python/py-foundations/py-control-flow` | 0 |
| 4 | `rs-ownership/rs-ownership-rules`, `rs-move-copy-clone`, `rs-references-borrowing`, `rs-borrow-checker` | `python/py-foundations/py-names-objects` | 0 |
| 5 | `rs-ownership/rs-slices`, `rs-lifetimes`, `rs-lifetimes-advanced`; `rs-data-errors/rs-structs` | `python/py-functions/py-scope-closures` | 1 |
| 6 | `rs-data-errors/rs-enums-match`, `rs-option`, `rs-result-panics`, `rs-question-mark` | `python/py-functions/py-pattern-matching` | 0 |
| 7 | `rs-data-errors/rs-error-design`, `rs-vec-string`, `rs-hashmap`; `rs-abstractions/rs-modules-crates` | `python/py-functions/py-exceptions` | 1 |
| 8 | `rs-abstractions/rs-generics`, `rs-traits`, `rs-traits-advanced`, `rs-trait-objects` | `python/py-objects/py-protocols-abcs` | 2 |
| 9 | `rs-abstractions/rs-closures`, `rs-iterators`, `rs-macros`; `rs-systems/rs-smart-pointers` | `python/py-iteration-types/py-iterators` | 2 |
| 10 | `rs-systems/rs-interior-mutability`, `rs-unsafe`, `rs-threads-channels`, `rs-shared-state` | `python/py-ecosystem/py-threads-gil` | 4 |
| 11 | `rs-systems/rs-async-await`, `rs-testing-docs`, `rs-workspaces-tooling`, `rs-performance` | `python/py-ecosystem/py-asyncio` | 2 |

Task 11's async lesson needs tokio from crates.io; if the network is unavailable, list its snippets as unchecked.

**Test per task:**
- `npx vitest run src/content-index` (Flow on every step, code limits, StepMeta, learn steps, brace sets);
- `node scripts/check-flows.mjs <the task's files>` reports nothing;
- `npx vite build --outDir node_modules/.cache/rs-<task> --emptyOutDir`;
- in each file the number of `<Flow` equals the number of `^## ` lines;
- every `](#/…)` link points at an existing slug (`ls content/*/*/<slug>.mdx`) or a slug in this plan;
- no bare generics or lifetimes in prose: `grep -nE "[A-Za-z]<[A-Za-z&']" <files>` and check each hit is inside
  backticks, a code fence or a Flow prop.

**Waves (5 agents at most):** Task 1 first. Wave A: Tasks 2-6. Wave B: Tasks 7-11. Before Wave B, the orchestrator
reads `rs-borrow-checker` (Task 4) and `rs-lifetimes-advanced` (Task 5): real compiler errors, Flows that show moves
and borrows as hops, MDX escaping of generics and `'a` in Flow props. It passes style fixes into the Wave B prompts.
Then Verification and the `reviewer`.

## Verification (after all tasks, one `tester` agent)

```bash
npm test
npx tsc -b --noEmit
npm run lint
npm run check:flows
npx vite build --outDir node_modules/.cache/rs-final --emptyOutDir   # never npm run build for agents
```

Plus: `ls content/rust/*/*.mdx | wc -l` gives 40; `grep -L "status: ready" content/rust/*/*.mdx` prints nothing;
`grep -l "level: advanced" content/rust/*/*.mdx | wc -l` gives 12; `grep -c "^group:" content/rust/*/*.mdx` gives 1 per
file.

Manual check in `npm run dev` (orchestrator): the home page shows nine cards in the order Generic CS, Frontend,
Backend, System Design, TypeScript, Python, Rust, Frameworks & Libraries, Testing; Rust has the cog icon and its
colour is clearly apart from System Design and Testing in both themes. The 5 modules show their groups in the order
above. Open `rs-toolchain-cargo`, `rs-borrow-checker`, `rs-lifetimes-advanced`, `rs-trait-objects` and
`rs-shared-state`: every Flow plays and steps; `rust`, `toml` and `bash` blocks highlight; `text` error blocks render
plain; no generic or lifetime is swallowed or garbled in prose. Light and dark, 1280px and 390px (nine-card grid).

## Risks

- **Technical accuracy.** Ownership, lifetimes, `Send`/`Sync`, `Pin` and unsafe are easy to state wrongly. Writers
  compile every snippet; the reviewer recompiles every `rust` block of Tasks 5, 8, 10 and 11 in a scratch crate, and
  checks lines marked `// error[...]` fail with that code.
- **Version claims.** The reviewer greps `content/rust` for `1\.[0-9]{2}`, `edition`, `nightly` and checks each hit
  against the facts sheet. Rust's release cadence makes "latest" claims stale fast: none are allowed.
- **Compiler message drift.** `rustc` wording changes between releases. `text` error blocks are trimmed to the code,
  the location and the key label, which change least.
- **Rust on the agents' machine.** If `cargo` is missing or offline, snippets go unchecked; writers list them and the
  orchestrator compiles them before review.
- **MDX traps specific to Rust.** `Vec<T>` in prose is parsed as JSX (build crash, caught); `'a` inside a Flow prop
  ends the JS string (build crash, caught); `*x` turns into italics and `'a ... 'b` may pair as quotes (not caught):
  the per-task grep and the manual check cover these.
- **Highlighting.** The Rust grammar under Shiki's JavaScript regex engine could fail; Task 1's fixture test fails
  early. Fallback: plain text.
- **Flows for abstract ideas.** Ownership and lifetimes tempt one pulsing node per step. The convention (owners and
  references dashed, values plain with type and location, moves as `data` hops, borrows as `request` hops, drops as
  `event`, compiler rejections as `error`) gives every step a sequence. The reviewer skims Task 4's Flows first.
- **Overlap.** `rs-stack-heap` vs Generic CS memory lessons, `rs-hashmap` vs hash tables, `rs-async-await` vs the JS
  and Python async lessons, `rs-testing-docs` vs the Testing track: each links and stays on the Rust side. Within the
  track, the **Scope** lines fix the boundaries (borrowing O3 vs O4, Option D3 vs Result D4 vs `?` D5, smart pointers
  S1 vs S2 vs S5).
- **Colour.** Plum is ~30° from System Design lavender; Frontend is now plum; check it in the browser. A swap is a
  one-line `style(…)` follow-up in `tokens.css` and `tokens.test.ts`.
- **CLAUDE.md edits** were confirmed by the user.
