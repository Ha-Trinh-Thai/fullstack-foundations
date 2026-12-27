# AI track, part 3: LangChain and LangGraph

Shared design (settled): `2026-12-27-ai-track.md`. Lesson rules: `docs/authoring.md`.

**Goal.** 26 lessons: `content/ai/langchain/lc-*.mdx` (13) and `content/ai/langgraph/lg-*.mdx` (13). LangChain teaches the
parts and the ready-made agent; LangGraph the runtime below it, up to production. Both say when plain SDK code is enough.

**Out of scope.** TypeScript, Deep Agents, LangSmith as a product, `langchain-classic`, topics with another home.

**Decisions.** (1) `create_agent` in LangChain, the loop by hand in LangGraph. (2) `version='v2'` wherever a sample streams or
reads interrupts: the default is still v1, whose shapes vary. (3) One scripted fake model for all samples, since there is no
API key. (4) `help_chunks` is read-only through LangChain (F9). (5) A brake in every loop: default limits are about 10,000
steps. (6) Prefix checks are taught once, in `lc-short-term-memory`; others link. (7) The functional API gets one step.
**Open questions:** none.

## 1. Checked facts

`S` = `node_modules/.cache/ai-venv/lib/python3.12/site-packages`, `D` = `node_modules/.cache/ai-docs/docs/src/oss`. Read in
the named files; **the planner ran nothing**, so writers run every sample. RUN = inferred: confirm before stating it.

**F1 `create_agent`** (`S/langchain/agents/factory.py`)
- `from langchain.agents import create_agent, AgentState`. `create_agent(model, tools=None, *, system_prompt, middleware=(),
  response_format, state_schema, context_schema, checkpointer, store, name, …)`: a compiled graph with nodes `model` and
  `tools`. Ends when the `AIMessage` has no tool calls. Result: dict `messages` (+ `structured_response`). Sets
  `recursion_limit` 9,999. First middleware = outermost. `transformers=` is deprecated.
- `langgraph.prebuilt.create_react_agent` is deprecated in favour of it (`S/langgraph/prebuilt/chat_agent_executor.py`).

**F2 Models, messages** (`S/langchain/chat_models/base.py`, `S/langchain_anthropic/{chat_models,data/_profiles}.py`)
- `from langchain.chat_models import init_chat_model`; needs `langchain-anthropic`. Or `langchain_anthropic.ChatAnthropic`:
  `max_tokens` (None: the profile's maximum), `timeout`, `max_retries=2`, `reasoning_effort`, `thinking`.
- `from langchain.messages import HumanMessage, AIMessage, SystemMessage, ToolMessage, RemoveMessage`. `AIMessage` has
  `.text`, `.content_blocks` (text, reasoning, tool_call), `.tool_calls` (name, args, id), `.usage_metadata`.
- `claude-opus-5-6` profile: input 1,000,000, output 128,000, `structured_output` yes, `temperature` and `tool_choice` no.
- Provider errors also derive from `ModelRateLimitError`, `ModelInvalidRequestError`… (`S/langchain_core/exceptions.py`).

**F3 Claude's limits and structured output** (`2026-12-26-claude-track.md`; `chat_models.py`;
`S/langchain/agents/structured_output.py`)
- `temperature`/`top_p` other than 1, any `top_k`, `thinking` `disabled` or with a budget: local `ValueError`.
- `with_structured_output(schema, *, include_raw=False, method='function_calling')`: the default needs a forced tool. On
  current Claude models it is sent unforced with a warning, and a reply without the call raises `OutputParserException`.
  **Always pass `method='json_schema'`.** A refusal raises `ModelRefusalError`.
- `bind_tools(…, tool_choice='any')`: 400 from the API, unless thinking is set explicitly (then dropped with a warning).
- Agents: `response_format=Schema` picks `ProviderStrategy` from the profile: good. Explicit `ToolStrategy` forces a tool:
  400 here; it is for models without native support. Pydantic gives an instance, `TypedDict` a dict; dataclass: RUN.

**F4 Prefix checks** (`node_modules/.cache/claude-docs/platform/build-with-claude_preserved-thinking_prefix-checks.md`)
- On Opus 5.6, Sonnet 5.6 and Fable 5.2 a thinking block is bound to all that came before it. Change `system`, `tools` or an
  earlier message, send the block back: 400. Model, effort and cache markers may change.
- At risk mid-thread: prompts or tools that vary per call, `trim_messages`, `RemoveMessage`, `SummarizationMiddleware` (keeps
  recent turns, thinking included), handoffs over one history. Ways out: fix prompt and tools per thread and append new
  facts; a new thread with a summary; drop thinking from kept turns; compact or clear context on the API side.

**F5 Tools** (`S/langgraph/prebuilt/tool_node.py`, `D/langchain/tools.mdx`)
- `from langchain.tools import tool, ToolRuntime`. Reserved argument names: `config`, `runtime`. `ToolRuntime` has `.context`,
  `.state`, `.store`, `.stream_writer`, `.tool_call_id`; it replaces `InjectedState`, `InjectedStore`, `InjectedToolCallId`.
- **Only invalid arguments go back to the model by default; an exception inside a tool stops the run.** Fix:
  `ToolErrorMiddleware(on_error)` (text, or None to re-raise), or `ToolNode(tools, handle_tool_errors=True)`.
- `Command(update={…, 'messages': [ToolMessage(…, tool_call_id=…)]})`: the message is required.

**F6 Middleware** (`S/langchain/agents/middleware/types.py`, `__init__.py`; import from `langchain.agents.middleware`)
- Node hooks `before_agent`, `before_model`, `after_model`, `after_agent`: `(state, runtime) -> dict | None`. Wrap hooks
  `wrap_model_call`, `wrap_tool_call`: `(request, handler)`, with `request.override(…)`. Async twins start with `a`; a
  sync-only wrap hook under `ainvoke` raises `NotImplementedError`. `jump_to` needs `hook_config(can_jump_to=[…])`.
- `ModelCallLimitMiddleware(thread_limit, run_limit, exit_behavior='end')`; `ToolCallLimitMiddleware(…, exit_behavior='continue')`;
  `ToolRetryMiddleware(max_retries=2, tools=None, …)`; also Fallback, PII, ContextEditing, Summarization.
- `HumanInTheLoopMiddleware(interrupt_on={'request_refund': {'allowed_decisions': ['approve', 'reject']}})` needs a checkpointer.
  Resume `Command(resume={'decisions': [{'type': 'approve'}]})`, one decision per paused call.
- `from langchain_anthropic.middleware import AnthropicPromptCachingMiddleware` (`ttl='5m'`).

**F7 Streaming** (`S/langgraph/types.py`, `pregel/main.py`, `D/langchain/streaming.mdx`)
- `stream(input, config, stream_mode=…, version='v2')` yields dicts `type`, `ns`, `data`. Modes: `values`, `updates` (default of
  a compiled graph), `messages`, `custom`, `checkpoints`, `tasks`, `debug`. `messages` data = `(token, metadata)`:
  `token.text`, `token.tool_call_chunks`, `metadata['langgraph_node']`. `langgraph.config.get_stream_writer()`.
- `invoke(…, version='v2')` returns `GraphOutput` (`.value`, `.interrupts`); v1 a dict with `__interrupt__`.

**F8 Graphs** (`S/langgraph/graph/{state,message}.py`, `types.py`, `_internal/_config.py`; `D/langgraph/graph-api*.mdx`)
- `from langgraph.graph import StateGraph, START, END, MessagesState, add_messages`; `StateGraph(State, context_schema=None, *,
  input_schema, output_schema)`. Deprecated: `config_schema`, `input`, `output`, `MessageGraph`.
- `add_node(name?, fn, *, defer, retry_policy, cache_policy, error_handler, destinations, timeout)`.
- No reducer: last value; two parallel writes raise `InvalidUpdateError`. `[]` clears nothing; `Overwrite([])` does.
- `add_edge([a, b], c)` waits for all, and never fires if one never runs. Separate edges run `c` once per super-step in which
  a source ends. `defer=True` waits until nothing is pending. Fixed edges still run next to a `Command(goto=…)`.
- If one branch raises, no update of that super-step applies; with a checkpointer finished siblings are not run again.
- `from langgraph.types import Command, Send, interrupt, RetryPolicy, TimeoutPolicy, Overwrite`.
- Default limit **10,007** super-steps (old texts: 25); `GraphRecursionError` in `langgraph.errors`, `RemainingSteps` in
  `langgraph.managed`; `max_concurrency` is a top-level config key. `from langgraph.runtime import Runtime`.

**F9 Retrieval** (`S/langchain_text_splitters/`, `S/langchain_core/vectorstores/`, `S/langchain_postgres/v2/`)
- `RecursiveCharacterTextSplitter(chunk_size=4000, chunk_overlap=200)` counts **characters**.
- `langchain_core.documents.Document`; `langchain_core.vectorstores.InMemoryVectorStore` (its `filter` is a function);
  `store.as_retriever(search_type='similarity' | 'mmr' | 'similarity_score_threshold', search_kwargs={'k': 4})`.
- `from langchain_postgres import PGEngine, PGVectorStore`; `PGEngine.from_connection_string(url)` (RUN the prefix, likely
  `postgresql+psycopg://`); `PGVectorStore.create_sync(engine, embedding_service=…, table_name='help_chunks', id_column='id',
  metadata_columns=['doc', 'section', 'audience'])`; `similarity_search(q, k=4, filter={'audience': 'customer'})`.
- `add_documents` sends its own ids: rejected by `GENERATED ALWAYS AS IDENTITY`.

**F10 Persistence** (`D/langgraph/{checkpointers,persistence,use-time-travel}.mdx`; `S/langgraph/checkpoint/`, `store/base/`)
- `langgraph.checkpoint.memory.InMemorySaver`; `langgraph.checkpoint.postgres.PostgresSaver` (`with
  PostgresSaver.from_conn_string(uri) as saver: saver.setup()`; one docs page forgets the `with`); `….aio.AsyncPostgresSaver`.
- `invoke(input, config)`: new turn. `invoke(None, config)`: continue unfinished work. `Command(resume=x)`: answer a pause.
  `invoke(None, snapshot.config)`: replay; later nodes **run again**, side effects included. `update_state` on an old
  snapshot forks. `get_state_history` is newest first.
- `durability='exit' | 'async' | 'sync'`, default `'async'`. `LANGGRAPH_STRICT_MSGPACK=true` limits loadable types.
- `langgraph.store.memory.InMemoryStore`, `langgraph.store.postgres.PostgresStore`: `put(namespace, key, value, index=None, *, ttl)`,
  `get`, `delete`, `search(prefix, *, query, filter, limit=10)`. Search by meaning needs `index={'embed': …, 'dims': …}`.

**F11 Interrupts** (`D/langgraph/interrupts.mdx`): `interrupt(value, *, response_schema=None)`. **On resume the node runs again from
its first line.** Matched by order within a node; never under a bare `except`. A Pydantic schema validates the answer, a JSON
Schema dict does not. Several pauses: `Command(resume={interrupt_id: value})`. `NodeInterrupt` is deprecated.

**F12 Failure** (`D/langgraph/fault-tolerance.mdx`, `S/langgraph/_internal/_retry.py`, `func/`, `runtime.py`)
- `RetryPolicy(max_attempts=3, initial_interval=0.5, backoff_factor=2.0, …)`, first attempt included. The default retries
  connection errors, httpx/requests 5xx and **every exception not on a list** (`ValueError`, `TypeError`, `RuntimeError`…), so
  it also retries a model 400 (RUN with `ModelInvalidRequestError`).
- `timeout=` needs an **async** node. `error_handler(state, error: NodeError)` runs after the retries, may return `Command`.
- `from langgraph.func import task`: a finished task is not run again. `langgraph.runtime.RunControl().request_drain()`,
  passed as `control=`, stops at a super-step with `langgraph.errors.GraphDrained`.

**F13 Subgraphs** (`D/langgraph/use-subgraphs.mdx`): `compile(checkpointer=None)` starts fresh per call and can pause; `True`
remembers per thread, no parallel calls; `False` saves nothing.

**F14 Tests, traces, serving** (`S/langchain_core/language_models/fake_chat_models.py`;
`D/langgraph/{test,local-server,application-structure,backward-compatibility}.mdx`; `docs/src/langsmith/cli.mdx`)
- Fakes: `GenericFakeChatModel(messages=iter([…]))`, `FakeMessagesListChatModel`, `FakeListChatModel`. **None has `bind_tools`**,
  and `GenericFakeChatModel` drops tool calls when streaming.
- `langchain_core.callbacks.get_usage_metadata_callback`. Tracing: `LANGSMITH_TRACING=true`, `LANGSMITH_API_KEY`.
- `langgraph.json`: `dependencies`, `graphs`, `env`. `langgraph dev` (package `langgraph-cli[inmem]`): port 2024, in memory, not
  for production. Agent Server in production needs a licence key and brings its own checkpointer.
- A new graph version serves old threads at once: a renamed node breaks threads paused there; edges may change freely.

## 2. Shared code

Use these names unchanged; a lesson shows only the lines it teaches.

```python
# shop_ai/agent.py
@dataclass
class ShopContext:
    customer_id: int                  # from the login, never from the model

@tool
def get_order(order_id: int, runtime: ToolRuntime[ShopContext]) -> str:
    """Look up one order of the signed-in customer: status, dates, total."""
    order = find_order(order_id, runtime.context.customer_id)
    if order is None:
        return f'Order {order_id} was not found for this customer.'
    return json.dumps(order)

@tool
def search_policy(query: str) -> str:
    """Search the shop policy: delivery, returns, refunds, damaged items."""
    return '\n'.join(f'{c.section}: {c.content}' for c in retrieve(query))

@tool
def request_refund(order_id: int, amount_cents: int, reason: str,
                   runtime: ToolRuntime[ShopContext]) -> str:
    """Ask for a refund. It pays nothing until a colleague approves."""

def build_agent(model, checkpointer=None):
    return create_agent(model, [get_order, search_policy, request_refund],
        system_prompt=SYSTEM_PROMPT, context_schema=ShopContext,
        checkpointer=checkpointer)
```

- `SYSTEM_PROMPT = 'You answer customers of a small shop. Today is 2026-12-26. Use the tools for orders and policy. If the
  policy does not cover a question, say so and offer a person.'` The date is fixed when a thread starts.
- `db.py`: `find_order(order_id, customer_id) -> dict | None` (`id`, `status`, `shipped_on`, `delivered_on`, `total_cents`);
  `create_refund(order_id, amount_cents, key) -> str`, unique `key = 'refund:57'`: a second call returns the same `'rr_9'`.
- Call: `agent.invoke({'messages': [HumanMessage('Where is my order 42?')]}, config, context=ShopContext(1))`,
  `config = {'configurable': {'thread_id': 'ana-1'}}`.

```python
# tests/fakes.py: answers from a script
class ScriptedModel(GenericFakeChatModel):
    def bind_tools(self, tools, **kwargs):
        return self

def call(name, args, id='t1'):
    return AIMessage('', tool_calls=[{'name': name, 'args': args, 'id': id}])
```

To stream tool calls it also overrides `_stream` with `AIMessageChunk(tool_call_chunks=…)`. `profile={'structured_output': True}`
makes `create_agent` choose `ProviderStrategy`. Writers keep this file in the scratchpad; readers meet it in `lc-testing-tracing`.

```python
# shop_ai/graph.py
class ShopState(MessagesState):
    kind: str                                   # 'order' | 'policy' | 'refund' | 'other'
    order_id: int | None
    order: dict | None
    chunks: Annotated[list[str], operator.add]
    decision: str | None                        # 'approve' | 'reject'
```

Nodes: `classify` → `load_order` or `search_help` → `draft_answer`; refunds `load_order` → `approve_refund` → `pay_refund` →
`draft_answer`; `ask_person` for uncovered questions. Hand-built agent: `call_model`, `tools`. `classify` is a keyword function in
runnable samples. `build_graph()` returns the uncompiled graph.

## 3. Lesson outlines

Steps read `title: what it teaches | what the Flow shows | code (main call) or –`. The last step of each lesson is a recap.
Links are `#/ai/…` unless a track is named.

### LangChain · Core

**`lc-overview` · What LangChain Gives You** · 1 · beginner. *What the packages do, and when plain SDK code is better.*
Example: "Where is my order 42?" with the SDK, then with LangChain.
1. Plumbing: every app writes call, parse, run tool, repeat | app ↔ model ↔ tool, glue marked | –
2. Three layers: LangChain, LangGraph, LangSmith (separate product) | a call sinks through the stack | –
3. Packages: core, one per provider | import → provider package → API | `pip install langchain langchain-anthropic`
4. First call | text in, `AIMessage` out | `init_chat_model('anthropic:claude-opus-5-6').invoke`
5. First agent | model → `get_order` → model | `create_agent`
6. The same with the SDK: longer, nothing hidden | two paths, same result | the loop, short
7. Enough without it: one provider, one or two calls, no saved state | decision tree | – (table)
8. The price: deeper stack traces, fast change, old tutorials (`create_react_agent`) | old name → new name | –
9. Recap: use the lowest layer that does the job | layers light up | –
In: genai-agents, claude-first-request. Out: lc-models-messages, lc-agents, lg-overview.

**`lc-models-messages` · Chat Models and Messages** · 2 · beginner. *One interface to models, and the messages that travel through it.*
Example: Ana's order question, the reply's blocks and token counts.
1. Every provider has its own shapes | two providers, two reply shapes | –
2. One model object and its settings | name → integration → API | `init_chat_model(…, max_tokens=, timeout=)`
3. Four message types and who writes them | one turn as a list | `SystemMessage`, `HumanMessage`
4. A reply is more than text | message opens into blocks | `.text`, `.content_blocks`, `.tool_calls`
5. No memory: append the whole `AIMessage`, thinking included | list grows, second call | two `invoke` calls
6. Rejected settings: `temperature=0.2` fails locally; use effort and the prompt | request stopped at the door | the `ValueError`
7. Counting tokens over several calls | counters add up | `get_usage_metadata_callback`
8. Errors: the client already retries twice; stacked retries multiply | 3 × 3 calls | `except ModelRateLimitError`
9. Recap: the interface is shared, behaviour is not: run evals after a swap | model swapped, eval gate | –
In: llm-tokenization, claude-messages-turns. Out: lc-prompts-runnables, lc-short-term-memory, genai-evals.

**`lc-prompts-runnables` · Prompts and Runnables** · 3 · beginner. *Templates and the pipe: small fixed pipelines from equal parts.*
Example: "My mug arrived broken" → `damaged`, with P4 in the prompt.
1. Scattered strings: rules and user text mix | pieces from four places | –
2. A chat template: roles and named gaps | variables fill slots | `ChatPromptTemplate.from_messages`
3. A slot for history | a list slides in | `MessagesPlaceholder('history')`
4. Braces: JSON needs `{{ }}`; user text is a variable, which does not stop injection | stray brace fails | the error
5. One interface: `invoke`, `batch`, `stream`, async twins | same plug, three parts | – (table)
6. The pipe | dict → messages → AIMessage → str | `prompt | model | StrOutputParser()`
7. Side by side: order and policy at once | fork and join | `RunnableParallel`
8. Failure: retry, then another model | second path taken | `.with_retry(stop_after_attempt=3)`, `.with_fallbacks`
9. Recap: three function calls often read better; branches and loops want a graph | pipe vs function | the plain function
In: genai-prompting, python/py-generators. Out: lc-structured-output, lg-overview, genai-safety-guardrails.

**`lc-structured-output` · Structured Output** · 4 · intermediate. *Get a typed object, and handle the cases where you do not.*
Example: `Triage(kind, order_id, urgent)` from "My mug arrived broken" → `damaged`, `None`, `True`.
1. Prose is hard for code | parser fails on "Sure! It's damaged" | –
2. The schema is the contract; descriptions are prompts | class → JSON Schema | `class Triage(BaseModel)`
3. Native format | schema sent, tokens limited, object back | `with_structured_output(Triage, method='json_schema')`
4. Why not the default: it needs a forced tool, which current Claude models reject | two methods, one may miss | – (table)
5. Pydantic gives an instance, `TypedDict` a dict | two returns | both, short
6. Right shape, wrong value: check order 99 in the database; let fields be empty | shape gate, truth gate | check after parse
7. No object: refusal, cut-off, invalid | three exits | `include_raw=True`
8. In an agent: strategy comes from the profile; `ToolStrategy` is for other models | loop, then object | `create_agent(…, response_format=Triage)`
9. Recap: for one provider and one call the SDK's helper is as short | two equal paths | –
In: genai-structured-output, claude-structured-outputs. Out: lc-agents, fa-request-body, python/py-type-hints.

**`lc-tools` · Writing Tools** · 5 · intermediate. *Functions the model may choose, with identity and errors under your control.*
Example: `get_order(42)` for customer 1; 43 not found; `order_id='forty-two'`.
1. The model picks, your code runs | function → name, description, schema | –
2. `@tool`: hints become the schema, docstring the description | the three parts fill in | `get_order.args`
3. A description is a prompt: when to use it, units | vague vs exact choice | `request_refund`
4. Not the model's choice: the customer id | id joins from the login | `ToolRuntime[ShopContext]`
5. Results are read by a model: short, clear, "not found" as text | result → `ToolMessage` | order 43
6. Bad arguments go back to the model; an exception stops the run | two paths | both, run
7. Useful errors: known ones as text, the rest re-raised | a filter | `ToolErrorMiddleware`
8. Tools that write state | result splits into state and message | `Command(update=…)`
9. Recap: few tools, idempotent writes, approval for money | checklist lights up | –
In: genai-tool-calling, claude-defining-tools. Out: lc-agents, lc-middleware, lg-interrupts, backend/idempotency.

### LangChain · Agents

**`lc-agents` · Agents with create_agent** · 6 · intermediate. *The ready-made loop: what it runs, returns, and how it stops.*
Example: "Can I return the tote from order 57?" → order, policy → day 16 of 30: yes.
1. The loop, in one picture; the idea is linked | model ⇄ tools | –
2. Four parts: model, tools, prompt, context | parts → compiled graph | `build_agent`
3. Follow a run message by message | the list grows | `invoke`, print `messages`
4. It is a graph; two calls in one message run in parallel | both tools at once | scripted double call
5. Context: who asks, per run; not in the prompt | context beside messages | `context=ShopContext(1)`
6. It stops without tool calls; the default limit of 9,999 steps is no brake | runaway loop | –
7. Set a brake | stop at 6 | `ModelCallLimitMiddleware(run_limit=6)`
8. "No" is an answer: cap from order 31, day 57; Norway is not covered | two endings | –
9. Recap: with a known order id a query beats an agent | decision | –
In: genai-agents, claude-agentic-loop. Out: lc-short-term-memory, lc-middleware, lg-tool-agent, genai-choosing-an-approach.

**`lc-short-term-memory` · Short-Term Memory** · 7 · intermediate. *Keep a conversation across calls, and stop it growing for ever.*
Example: thread `ana-1`: order 57, then "Can I return it?".
1. "It" means nothing in a new call | empty list | –
2. A checkpointer saves messages under a thread id | save, load, append | `InMemorySaver()`, `thread_id`
3. The thread id opens a conversation: check it against the login | foreign id refused | the check
4. More than messages | tool writes `order_id`, next turn reads | `state_schema=ShopAgentState`
5. Beyond one process | restart, thread still there | `PostgresSaver`, `setup()`
6. Long threads resend everything | bar grows per turn | –
7. The trap: thinking is bound to what came before; trimming, new prompts or tools give a 400 on current Claude models | sealed block, changed prefix | –
8. Safe ways: append facts, clear on the API side, new thread with a summary; where `SummarizationMiddleware` fits | old thread → summary → new thread | seeded new thread
9. Recap: thread, store or database | three boxes | –
In: claude-long-conversations, claude-messages-turns. Out: lg-checkpointers, lg-memory-store, llm-long-context, claude-prompt-caching.

**`lc-streaming` · Streaming an Agent** · 8 · intermediate. *Words and progress as they happen, from a Python iterator.*
Example: order 42: "Looking up order 42…", then the words.
1. Silence during a two-call run feels broken | timeline with and without stream | –
2. Two clocks: tokens in a call, steps between calls | two lanes | –
3. Steps | a chunk per node | `stream_mode='updates', version='v2'`
4. The chunk: `type`, `ns`, `data`; v1 differs per mode | a dict opens | – (table)
5. Words: keep node `model`, skip empty text | a filter | `messages`: `(token, metadata)`
6. Tool calls arrive as partial JSON | pieces join | `tool_call_chunks`
7. Your own events | third lane | `runtime.stream_writer`
8. Several modes in one loop | lanes merge | `stream_mode=[…]`, `match`
9. Recap: an error can follow half an answer: mark it unfinished; servers use `astream` | cut-off stream | –
In: claude-streaming, python/py-generators. Out: lg-streaming, fa-streaming, python/py-asyncio-patterns.

**`lc-middleware` · Middleware** · 9 · advanced. *Change what happens around model and tool calls without rewriting the loop.*
Example: log, limit, and pause `request_refund` for order 57.
1. Logging, limits and approval copied into each tool | same code three times | –
2. Hooks: before and after nodes, around calls | loop with six points | – (table)
3. A node hook | message count logged | `@before_model`
4. A wrap hook: the handler runs zero, one or many times | an onion | `@wrap_tool_call`
5. Order: first is outermost; limit outside retry | two nestings compared | the list
6. Ready-made: limits, retry (reads only), errors, fallback, PII | each at its hook | – (table)
7. Approval | Ana, agent, Sam; pause, resume | `HumanInTheLoopMiddleware`, `Command(resume=…)`
8. Prompt or tools by context: choose at the start of a thread (prefix check) | stable vs changed prefix | –
9. Recap: async twins, caching middleware; a function is often enough | decision | –
In: backend/dp-chain-middleware, lc-agents. Out: lg-interrupts, genai-safety-guardrails, claude-prompt-caching, claude-tool-runner-approval.

### LangChain · Knowledge

**`lc-documents-retrievers` · Documents and Retrievers** · 10 · intermediate. *Documents, splitters, vector stores and retrievers as parts.*
Example: P1-P4, hand-made 3-dimensional vectors; the tote question finds P2.
1. The parts, and where each theory lives | file → chunk → store → retriever | –
2. `Document`: text plus metadata for filters and citations | a labelled card | `Document(page_content=, metadata=)`
3. The splitter counts characters; short sections need no split | a long guide is cut | `RecursiveCharacterTextSplitter(chunk_size=400, chunk_overlap=40)`
4. Embeddings: two methods around `embed.py` | document door, query door | `class ShopEmbeddings(Embeddings)`
5. A store in memory | points, nearest wins | `InMemoryVectorStore`
6. Our Postgres table, filtered by audience | query passes a filter | `PGVectorStore.create_sync`
7. Read here, write elsewhere: the identity column rejects its ids | blocked insert | –
8. A retriever: `k`, `mmr`, threshold; near is not the same as relevant | question in, documents out | `as_retriever`
9. Recap: for one table, `retrieve()` in plain SQL is fine | two equal paths | –
In: rag-chunking, vdb-pgvector, vdb-embeddings. Out: lc-rag-agent, rag-retrieval, vdb-metadata-filtering, backend/connection-pooling.

**`lc-rag-agent` · RAG in LangChain** · 11 · intermediate. *Always search first, or let the agent decide.*
Example: the tote question (order and P2); Norway (nothing found).
1. Two facts, two sources: a table and a text | both feed one answer | –
2. Search first: fixed path, one model call | retrieve → prompt → model | function with `retrieve`, `model.invoke`
3. Search as a tool: the agent writes the query, may repeat | loop | `search_policy`
4. Compare calls, latency, control, follow-ups | side by side | – (table)
5. Text for the model, documents for the page | result splits | `@tool(response_format='content_and_artifact')`
6. Cite only sections that were found; check in code | P9 rejected | the check
7. Nothing found: say so, offer a person | empty result | tool text for no hits
8. The audience filter lives in the tool, never in the prompt | staff note stays in the database | filter from context
9. Recap: retrieved text is data; start with search first | decision | –
In: rag-overview, rag-grounded-answers, lc-documents-retrievers. Out: rag-agentic, rag-security-permissions, rag-evaluation, claude-rag.

### LangChain · Beyond One Agent

**`lc-multi-agent` · More Than One Agent** · 12 · advanced. *Subagents, handoffs, routers, and why one agent is usually enough.*
Example: "Where is my order 42, and can I return the tote from order 57?"
1. The real problem is context: too many tools, too long a prompt | crowded window | –
2. First: one agent, fewer and better tools | tools removed, choice improves | – (checklist)
3. Subagents as tools: own prompt, own history | main → orders, policy | agent `invoke` inside `@tool`
4. The border: a full task goes in, the last message comes out, code passes the customer id | narrow gate | `context=runtime.context`
5. Two subagents at once | parallel lanes | –
6. Handoff: the next agent talks to Ana | `active_agent` switches | `Command` with `ToolMessage`
7. One shared history meets the prefix check: separate histories | sealed block, new prompt | –
8. Router: classify once, then one specialist | fork | structured output, then `if`
9. Recap: count the calls: one agent 2-3, main plus two subagents typically 6 | counters | – (table)
In: claude-workflows-agents, genai-agents. Out: lg-subgraphs-multi-agent, lc-testing-tracing, lc-short-term-memory.

**`lc-testing-tracing` · Testing and Tracing** · 13 · advanced. *Test your code without a model, and see what an agent did.*
Example: order 42 run, order 43 refusal, one trace.
1. Testable exactly: tools, routes, limits; not wording | a split | –
2. A tool on its own | order 43 → not found | test with a context (RUN the simplest way)
3. A model with a script; why it needs `bind_tools` | script feeds the loop | `ScriptedModel`
4. The loop: which calls, in which order | expected vs actual | asserts on `messages`
5. A runaway script proves the brake | stops at 6 | test of the limit
6. Real models: few, separate, scored: evals | fast suite, nightly suite | –
7. A trace: tree of calls with times and tokens | tree unfolds | –
8. Turning it on sends messages out of your system: mask, sample, check the contract | data crosses the border | `LANGSMITH_TRACING`
9. Recap: without a vendor, log name, time, tokens, thread | log lines | `@wrap_model_call`
In: testing/test-doubles, python/py-pytest, lc-agents. Out: genai-evals, lg-testing, claude-observability, genai-privacy-rights.

### LangGraph · Core

**`lg-overview` · Why a Graph?** · 1 · beginner. *State, nodes and edges, and the problems that justify them.*
Example: `classify` → `load_order` or `search_help` → `draft_answer`, order 42.
1. A refund waits two days for Sam; a script cannot | script dies in the wait | –
2. Draw it: boxes work, arrows decide | the support graph | –
3. State, node, edge | a dict travels | –
4. The smallest graph | START → node → END | `StateGraph`, `add_node`, `add_edge`, `compile`
5. Super-steps: run what is ready, merge, repeat | a clock ticks | –
6. What the boundary offers: save, pause, stream, retry | four hooks | –
7. `create_agent` is a graph; a node may call any SDK | layers | node with the `anthropic` client
8. Not needed: a straight line of calls; a job queue you already run | decision | – (table)
9. Recap and map of the module | the map | –
In: lc-overview, genai-choosing-an-approach. Out: lg-state-reducers, claude-workflows-agents, backend/background-jobs.

**`lg-state-reducers` · State and Reducers** · 2 · beginner. *What the graph remembers, and how updates merge.*
Example: two nodes add P2 and P3; `order` is replaced.
1. Two writers, one key | collision | –
2. State is a schema of raw facts; prompts are built in nodes | one fact, two prompts | `class ShopState(TypedDict)`
3. Nodes return changes and never mutate | a patch merges | a node
4. Default: last value wins | old value replaced | run it
5. A reducer combines | old + new | `Annotated[list[str], operator.add]`
6. Messages append, or replace by id | edit by id | `add_messages`, `MessagesState`
7. `[]` clears nothing | list stays, then empties | `Overwrite([])`
8. Input, output and private keys; private ones still show in `values` streams | a filter with a gap | `input_schema`, `output_schema`
9. Recap: context, connections and large files are not state | sorting table | –
In: lg-overview, python/py-type-hints. Out: lg-parallel-send, lg-nodes-edges, python/py-dataclasses-enums.

**`lg-nodes-edges` · Nodes, Edges and Loops** · 3 · intermediate. *Fixed paths, decisions, loops, and how to stop.*
Example: route `policy` or `order`; a draft is checked at most twice.
1. Three kinds of arrow: fixed, chosen, back | the three | –
2. Fixed paths | a line of nodes | `add_edge`, `add_sequence`
3. A function returns the next name | fork | `add_conditional_edges('classify', route)`
4. The router is testable; unknown kinds go to `ask_person` | default path | `route({...})`
5. Update and go in one return | one arrow carries data | `-> Command[Literal[…]]`
6. Do not mix it with a fixed edge: both run | two nodes start | run it
7. A loop with a counter in state | check, redraft, exit | conditional edge back
8. 10,007 steps is no brake | stop at 12 | `recursion_limit`, `GraphRecursionError`, `RemainingSteps`
9. Recap: who asks comes from runtime context | context beside state | `Runtime[ShopContext]`
In: lg-state-reducers. Out: lg-parallel-send, lg-tool-agent, claude-workflows-agents.

**`lg-parallel-send` · Parallel Work and Send** · 4 · intermediate. *Fan out, join, and start as many workers as the data needs.*
Example: orders 42, 57 and 31 for Ana, one worker each.
1. Three lookups in a row, 3 × 200 ms (example times) | two timelines | –
2. Fan-out with fixed edges | order and policy together | two `add_edge`
3. One key, no reducer | crash, then merge | `InvalidUpdateError`
4. Join: a list edge waits; separate edges may run the join twice | both, uneven branches | `add_edge([a, b], c)`
5. A skipped branch blocks a list edge | join never fires, then does | `defer=True`
6. Workers counted at run time, each with its own input | one node starts three | `Send('load_order', {'order_id': i})`
7. Order is not promised: carry the id and sort | results arrive 57, 42, 31 | the join
8. One fails: no update applies; finished siblings are kept with a checkpointer | red lane, kept lanes | –
9. Recap: limit the crowd; two awaits may need only `asyncio.gather` | gate of 2 | `max_concurrency`
In: lg-state-reducers, lg-nodes-edges, python/py-asyncio-patterns. Out: lg-durable-execution, lg-subgraphs-multi-agent, claude-errors-limits.

### LangGraph · Agents & State

**`lg-tool-agent` · Build the Agent Loop** · 5 · intermediate. *The loop behind `create_agent`: two nodes and one decision.*
Example: the tote from order 57, the same run as `lc-agents`.
1. Build it once to change it, and to read traces | black box opens | –
2. `call_model`: whole history in, one message out | messages → message | `model.bind_tools`
3. Tool calls or end | fork | `should_continue`
4. One result per call, with its id | pairs match | loop over `tool_calls`
5. Prebuilt: parallel, runtime, errors set on purpose | node swapped | `ToolNode(tools, handle_tool_errors=…)`, `tools_condition`
6. Wire and run | the full loop | the whole graph
7. Before the loop: load a known order in code | one model call saved | extra node
8. After it: refunds always pass `approve_refund` | guarded edge | –
9. Recap: `create_agent` with middleware first; a graph when the path around the loop is special | decision | –
In: lc-agents, genai-agents, claude-agentic-loop. Out: lg-interrupts, lg-checkpointers, lc-middleware.

**`lg-checkpointers` · Checkpoints and Threads** · 6 · intermediate. *Save every step: continue, inspect, go back.*
Example: thread `ana-1`; a crash after `load_order`.
1. The process dies between two nodes | work lost | –
2. A snapshot per super-step, under a thread | snapshots stack up | `compile(checkpointer=…)`
3. Look inside; newest first | a snapshot opens: `values`, `next` | `get_state`, `get_state_history`
4. Continue after an error; new input would start a new turn | resume at the failed node | `invoke(None, config)`
5. Four ways to call a thread | four doors | – (table)
6. Postgres: `setup()` at deploy, a pool in servers | two servers, one thread | `PostgresSaver`
7. Time travel: later nodes run again, side effects too | replay, then a fork | `update_state`
8. An edited past and thinking blocks (link): fork before the model's turn | sealed block | –
9. Recap: checkpoints hold customer data and grow: retention, strict loading | old threads removed | `delete_thread`
In: lc-short-term-memory, lg-nodes-edges. Out: lg-interrupts, lg-durable-execution, lg-memory-store, genai-privacy-rights, backend/connection-pooling.

**`lg-interrupts` · Human Approval with Interrupts** · 7 · advanced. *Stop, wait for a person for as long as it takes, go on safely.*
Example: 2000 cents for order 57; Sam approves two hours later.
1. The model may ask, not pay | request meets a gate | –
2. Pause: state is saved, the process is free | graph sleeps | `interrupt({…})` in `approve_refund`
3. What the caller stores for Sam | id and value | `result.interrupts`, `version='v2'`
4. Go on in the same thread | answer returns into the node | `Command(resume='approve')`
5. The node starts again from the top | counter reaches 2 | run it
6. So pause in one node, pay in the next, with a key | two nodes, one payment | `pay_refund`, `'refund:57'`
7. Check the answer, the approver, and the order again | three checks | `response_schema=Decision`
8. Reject goes back to Ana; Sam's edit is recorded | two exits | –
9. Several pauses at once | answers by id | `Command(resume={id: …})`
10. Recap: no bare `except`, no loops; a pause has no deadline, so add one | clock outside the graph | –
In: lg-checkpointers, lc-middleware, claude-tool-runner-approval. Out: lg-durable-execution, backend/idempotency, genai-safety-guardrails.

**`lg-memory-store` · Long-Term Memory** · 8 · advanced. *Facts that outlive a conversation, kept per customer.*
Example: Ana prefers e-mail updates; thread `ana-2` knows it.
1. A new thread knows nothing | two threads, no bridge | –
2. Thread, store or database: orders stay in the database | three scopes | – (table)
3. Namespace, key, value | a drawer per customer | `InMemoryStore().put(('customers', '1'), …)`
4. In a node, with the id from context | read before the answer | `runtime.store`
5. Write at once in a tool, or later in the background | two moments | tool `save_preference`
6. Keep the stable, useful and allowed; one record per fact | a sieve | –
7. Search by meaning (3-dimensional vectors) | nearest memory | `store.search(ns, query=…)`
8. Memory can be wrong or planted: show it, date it, never let it grant rights | false memory stopped | –
9. Recap: delete by key, customer or age; a database column is often enough | drawer emptied | `delete`, `ttl`, `PostgresStore`
In: lc-short-term-memory, lg-checkpointers. Out: genai-privacy-rights, vdb-embeddings, claude-server-tools-memory.

### LangGraph · Composition

**`lg-streaming` · Streaming a Graph** · 9 · intermediate. *Choose what a running graph reports.*
Example: the tote question: classify, two lookups in parallel, draft.
1. Beyond one agent: many nodes, branches, inner graphs | which part speaks? | –
2. Change or whole state | two lanes | `updates` vs `values`
3. Parallel nodes report in finishing order | lanes cross | run it
4. Words from `draft_answer` only, not `classify` | filter by node | `metadata['langgraph_node']`
5. Any SDK can stream | client → writer → caller | `get_stream_writer()`
6. Inner graphs | path labels | `subgraphs=True`, `ns`
7. A pause ends the stream | interrupt chunk, then stop | `chunk['interrupts']`
8. Private keys leak in `values`: send small events of your own | key slips out, then not | `output_keys`
9. Recap: `tasks`, `checkpoints`, `debug` are for developers | modes sorted by reader | –
In: lc-streaming, lg-parallel-send, lg-interrupts. Out: fa-streaming, lg-subgraphs-multi-agent, claude-streaming.

**`lg-subgraphs-multi-agent` · Subgraphs and Agent Teams** · 10 · advanced. *A graph inside a graph, and agents joined that way.*
Example: a `refunds` graph (load, approve, pay) inside the support graph.
1. Twenty nodes in one graph: nobody dares to change it | tangle | –
2. Shared keys: the compiled graph is a node | box opens | `add_node('refunds', refunds_graph)`
3. Different keys: translate in a node | adapter | call `invoke` inside
4. Its memory: fresh, per thread, none | three lifetimes | – (table)
5. A pause inside rises to the caller; the calling node runs again too | pause up, answer down | run with a counter
6. An agent as a node | agent inside the graph | `create_agent` result
7. Handoff to the parent graph; shared keys need a reducer | jump out of the box | `Command(goto=…, graph=Command.PARENT)`
8. Model as supervisor costs a call per decision; known rules belong in code | two routers | –
9. Recap: send tasks, not transcripts (prefix check) | separate histories | –
In: lc-multi-agent, lg-interrupts, lg-nodes-edges. Out: lg-durable-execution, lg-testing, claude-workflows-agents, backend/dp-adapter-facade.

### LangGraph · Production

**`lg-durable-execution` · Failures and Durable Runs** · 11 · advanced. *Retry, time out, resume, and never pay twice.*
Example: `pay_refund` for order 57 times out after the money went out.
1. A missing answer is not a no | payment made, reply lost | –
2. What is saved when: `exit`, `async` (default), `sync` | one crash, three results | `durability='sync'`
3. Resume starts the node again: at least once | second run | –
4. A key from the order, not a new random one | second call returns `rr_9` | `create_refund(key='refund:57')`
5. Retries: the default also repeats a model 400 | waits of 0.5 s and 1 s | `RetryPolicy(retry_on=…)`
6. Timeouts, for async nodes | slow call cut | `TimeoutPolicy(run_timeout=…, idle_timeout=…)`
7. After the last try: undo, or `ask_person` | error path | `error_handler`
8. Several effects in one node; the `@entrypoint` style in a sentence | finished task skipped | `@task`
9. Stop politely, resume elsewhere | SIGTERM, boundary, new server | `request_drain`
10. Recap: who fixes which error: system, model, person, developer | four lanes | –
In: lg-checkpointers, lg-interrupts, backend/idempotency. Out: lg-deployment, backend/dp-saga, backend/dp-retry-circuit-breaker.

**`lg-testing` · Testing Graphs** · 12 · intermediate. *Test nodes, routes, pauses and crashes without a model.*
Example: the refund path of order 57.
1. What breaks: routes, merges, resumes | three weak points | –
2. Nodes and routers are functions | call, compare | `route({'kind': 'refund'})`
3. A new graph and saver per test | shared saver leaks a thread | fixture with `build_graph()`
4. Which path ran | node names collected | `updates`
5. One node, or start in the middle | jump into the graph | `graph.nodes[…].invoke`, `update_state(as_node=…)`
6. Pause, approve, reject | two runs from one pause | `parametrize`
7. Crash once, resume: exactly one refund | counter stays at 1 | failing node
8. The model node: `ScriptedModel`; answer quality goes to evals | test vs eval | –
9. Recap: resume a thread saved by the last release; Postgres in CI | old state, new graph | –
In: lc-testing-tracing, python/py-pytest, lg-durable-execution. Out: genai-evals, testing/tests-in-ci, lg-deployment.

**`lg-deployment` · Running Graphs in Production** · 13 · advanced. *Two ways to serve a graph, and how to change it while threads are open.*
Example: the support graph in the shop's service; a new node `check_policy`.
1. Missing after the notebook: API, storage, workers, limits | gaps light up | –
2. In your own app: one graph, a pool, thread ids tied to logins | request → graph → Postgres | `ainvoke` (details: fa-serving-llm)
3. Long runs: accept, work, let the page ask or stream | reply first, work later | –
4. Two messages at once on one thread: one after the other | race, then a lock | `pg_advisory_xact_lock`
5. Agent Server for development | file → server on 2024 | `langgraph.json`
6. What it brings and needs (licence key in production) | two stacks | – (table)
7. Open threads meet new code: edges yes, renamed nodes no; add, keep both, remove | paused thread finds its node | `NotRequired`
8. A new rule for new threads only | fork by version | `flow_version`
9. Watch steps per run, cost per thread, age of open pauses | dashboard | –
10. Recap checklist: limit, durability, retention, keys, approval | list ticks off | –
In: lg-durable-execution, lg-checkpointers. Out: fa-serving-llm, fa-lifespan-settings, fa-deployment, backend/metrics-tracing, backend/migrations.

## 4. Tasks

Executor: `lesson-writer`. All eight are **independent** (no shared files); run them in two rounds of four. Files:
`content/ai/<module>/<slug>.mdx`. Read `docs/authoring.md`, sections 1 and 2, and the template (form and depth only: its code is
TypeScript).

| # | Lessons | Template |
|---|---|---|
| 1 | lc-overview, lc-models-messages, lc-prompts-runnables | `claude-agentic-loop` |
| 2 | lc-structured-output, lc-tools, lc-agents | `claude-structured-outputs` |
| 3 | lc-short-term-memory, lc-streaming, lc-middleware | `claude-streaming` |
| 4 | lc-documents-retrievers, lc-rag-agent, lc-multi-agent, lc-testing-tracing | `claude-rag` |
| 5 | lg-overview, lg-state-reducers, lg-nodes-edges | `claude-workflows-agents` |
| 6 | lg-parallel-send, lg-tool-agent, lg-checkpointers | `claude-agentic-loop` |
| 7 | lg-interrupts, lg-memory-store, lg-streaming | `claude-tool-runner-approval` |
| 8 | lg-subgraphs-multi-agent, lg-durable-execution, lg-testing, lg-deployment | `claude-observability` |

Proof per task: every sample was run (command in the shared design) or is reported as not run, with the reason; each RUN item
met is reported with its result; `npx vitest run src/content-index` and `npm run check:flows` show no error in its files.

## 5. Verification and risks

`npm test`, `npm run lint`, `npm run check:flows`, `npm run build` (parallel agents: `npx vite build --outDir <scratch>
--emptyOutDir`). In the browser, open one lesson per group in light, dark and phone width, and play every Flow.

1. **Old APIs look right.** Grep the lessons for `create_react_agent` (allowed once), `LLMChain`, `AgentExecutor`,
   `langchain.schema`, `InjectedState`, `set_entry_point`.
2. **Fakes hide real behaviour**: they accept forced tools, changed prompts and any `temperature`. Claims about Claude rest on
   F3 and F4, not on a green sample.
3. **Prefix checks** contradict many tutorials. Review every sample that changes messages, prompt or tools within a thread.
4. **Overlap** (streaming, testing, memory and checkpoints): the `lg-` lesson starts where the `lc-` one ends.
5. **Grep over a directory in `node_modules` finds nothing** (ignored path): pass file paths.
