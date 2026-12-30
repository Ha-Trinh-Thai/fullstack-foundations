# AI track: Agent Harness module (12 lessons)

**Goal.** A vendor-neutral module `agent-harness` (slugs `hns-`) between FastAPI and Claude that builds a small working
harness, `mini`, in Python: the program around a model that runs its tools, chooses its context, limits its actions,
survives a crash and checks its work.

**Gap.** Before this, "harness" was one step of `claude-code-basics`. `genai-agents` teaches the agent idea,
`claude-agentic-loop` a chat loop, the Claude Code lessons how to *use* one harness. None shows how one is built.

**Out of scope.** Changing neighbour lessons beyond one link; comparing products; benchmark scores; live model calls.

## Decisions

1. Python 3.12, `pydantic` for schemas, no framework. A model is a function `(system, messages, tools) -> Reply`.
2. The code in the appendix is the only source. It was run (22 tests). Quote it exactly; shorten only by leaving out whole
   functions or imports, and say so. `simple_loop.py` is the loop of lessons 2-3; `loop.py` is the final one, shown in parts.
3. Model replies come from `ScriptedModel` and are called scripted. Never present model behaviour as measured.
4. No claims about products, except lesson 12, from `node_modules/.cache/claude-docs/code/agent-sdk_overview.md` and LangChain docs.
5. One home per topic. Link, do not repeat: agent idea `genai-agents`; tool calling `genai-tool-calling`; injection
   `genai-safety-guardrails`; approval in a graph `lg-interrupts`; durable execution `lg-durable-execution`; evals in general
   `genai-evals`; long context `llm-long-context`; using a harness `claude-code-basics`, `claude-code-permissions`,
   `claude-code-hooks`, `claude-code-subagents`; tool wording `claude-defining-tools`; containers DevOps `docker-` lessons.

## The example

`mini` works on the `shop-ai` project. The bug: P2 says "within 30 days", but `can_return` uses `<`, so day 30 is refused.
Task, word for word: "A customer on day 30 cannot return an item. Fix it." Today is 2026-12-26. `test_last_day` fails
(delivered 2026-11-26), `test_day_16` and `test_too_late` pass. The scripted good run has 4 turns: `read_file`
`shop_ai/returns.py`; `edit_file` `< RETURN_DAYS` to `<= RETURN_DAYS`; `run_command` `python -m pytest -q` (exit code 0,
3 passed); final text "Day 30 now counts." Its scripted token counts are 1,200, 1,500, 1,700 and 1,900: 6,300 in total.

## Lessons

8 steps each unless noted: a `problem` step first, a `recap` last, Flow on every step, code only where listed. Titles below are the steps.

**Foundations**
1. `hns-what-it-is` "Model Plus Harness", beginner. The model only returns text / The harness acts / What it owns (tools, context,
   control, state, checks) / One task, start to finish (the 4 turns) / Same model, other harness (without tests to run it cannot
   notice an error) / Rule or request (prompt asks, code enforces) / Harness, framework, SDK (what each word means) / Recap.
2. `hns-loop` "The Core Loop", intermediate. A script is not enough / One message format (`messages.py`) / The loop (`simple_loop.py`) /
   A fake model (`scripted.py`) / Watch four turns / Every way it ends (end, length, turn limit, unknown stop) / Plug in a real model
   (`claude_model.py` in two blocks; say it needs a key and was not called; `to_api` merges tool results into one user message;
   this small adapter drops thinking blocks, link `claude-agentic-loop`) / Recap.
3. `hns-tools` "Tools & Dispatch", intermediate. The model only asks / A tool is data plus a function (`Tool`) / Check the arguments
   (`dispatch`) / Errors are results (the real messages, see below) / Edit by exact text (`edit_file`; "found 4 times") / Too much output
   (`clip`: keeps both ends, since errors come last) / Few tools or one shell / Recap.

**Context**
4. `hns-context` "Assembling the Context", intermediate. An empty start / Four sources (rules, project notes, environment, task) / Build it
   (`build_system`) / Facts that change go last (`first_message`; a date in the system prompt breaks a cached prefix) / Pointers, not pages
   (list files, let it read) / Project notes that help (`AGENTS.md`) / Notes are input too (a file from a stranger's repo can carry orders) / Recap.
5. `hns-compaction` "Keeping the Context Small", advanced. Turn 40 / Measure (`estimate`) / Clear old results (`clear_old_results`) / Summarize
   the middle (`compact`) / Do not split a pair (why `cut` moves back) / What a summary loses; the log keeps everything / Send a subagent (own
   messages, returns only the report; Flow, no code) / Recap. Run: 13 messages with six 4,000-character results give 6,241 estimated
   tokens, 3,256 after clearing (keep 3), 3,134 after compaction (keep 6, a one-line summary). Clearing every turn changes the prefix
   and costs cache hits, so clear in batches at a threshold.

**Control**
6. `hns-permissions` "The Permission Gate", intermediate. It can delete anything / Allow, ask, deny (`Rule`, `decide`: deny wins, no
   match asks) / Match words, not text (`matches`) / A path in disguise (`shop_ai/../tests/x.py` passed the first version of the gate;
   `normpath` fixes it; a link inside the project still needs the sandbox) / The refusal is a result (`make_gate`) / Nobody at the
   keyboard (`ask` returns False) / What a gate cannot see (allowed `pytest` runs code the agent just wrote, so next: sandbox) / Recap.
7. `hns-sandbox` "Sandboxing Tools", advanced. Allowed is not safe / Stay inside (`inside`) / A clean environment (`run_command` env; only
   PATH and HOME, so no API key) / No shell (`shlex.split`: `;` and `|` are plain arguments) / Time limits (kill the group:
   `sh -c "sleep 20 & sleep 20"` with 1 s) / What this does not stop (a program can still open any file and the network; needs an OS
   boundary: `docker run --rm --network none --read-only --tmpfs /tmp -v "$PWD/shop_ai:/work/shop_ai" -v "$PWD/tests:/work/tests:ro" -w /work <image> python -m pytest -q`, not run
   here) / Keep secrets outside (the harness holds the key, a tool uses it) / Recap.

**Long Runs**
8. `hns-sessions` "Session Log & Resume", advanced. The laptop closes / Write first, then go on (`Session.append`) / Load it back (`load`;
   a half-written last line) / A call without a result (`missing_results`) / Did it run? (`LOST`; reads are safe to repeat, a refund is
   not; link `lg-durable-execution`) / Resume (`run()` without a task) / Undo and fork (files are not in the log: use git commits; copy
   the log to branch) / Recap.
9. `hns-long-tasks` "Work Across Sessions", advanced. Ten changes, one window / A list on disk (`tasks.json`: `id`, `check`, `passes`) / One at a
   time (`next_task`) / The harness marks it done (`record`) / Leave notes (`progress.md`, a git commit per task) / Start every session
   the same way (read notes, run tests, take the next) / Where it still fails (weak checks, merge drift, a wrong list) / Recap.

**Quality**
10. `hns-checks` "Checks, Budgets & Loops", intermediate. "Done!" / Check before you stop (the end of `Harness.run`; `done_check`) / Feed the failure back
    (max 3 checks) / Going in circles (`RepeatGuard`: same call and same result 3 times; three runs of the tests with the same
    failure also count, so tune it) / Budgets (`Budget`) / Stop honestly (`Stopped` says why; a person gets the log) / The tests can be
    cheated (deny edits in `tests/`) / Recap.
11. `hns-evals` "Testing & Evaluating a Harness", advanced. Which part broke? / Test the code with a fake model (a pytest test over `run`) / Tasks
    with a grader / A fresh copy each time (`trial`) / Pass rate (`pass_rate`; scripted 6 of 8 = 0.75; a few trials say little: at a true
    rate of 0.75, 8 of 8 still happens about 10% of the time) / Change one thing (same model and tasks, one harness change) / Read
    the failures (sort logs: context, tool, gate, check, model) / Recap.
12. `hns-build-or-buy` "Build, Extend or Buy", intermediate. You built 400 lines / What is still missing (streaming, parallel calls, UI, OS sandbox,
    MCP, retries) / Three options (own loop, SDK or framework, finished harness) / Extend before you fork (hooks, tools, skills, MCP) /
    Who holds the data (logs, keys, where commands run) / Remove what is no longer needed (each part answers a weakness; re-test it when the
    model changes, by an ablation with lesson 11's evals) / A checklist / Recap. No `Next` link inside the module; point to `claude-code-basics`.

`order` is the number above; `group` the bold heading. Every lesson ends by linking the next.

Real tool messages: `No tool grep. Use: edit_file, read_file, run_command` · `Bad argument path: Field required` ·
`../../etc/passwd is outside the project.` · `nope does not exist.` · `old text found 4 times, expected 1. Read the file and copy more
lines.` · `Cannot start the command: [Errno 2] No such file or directory: 'nope'`.

## Corrections after review

The appendix has these fixes; the outlines above predate some of them.
- **Resume**: a log that ends in a final reply runs the check first and never sends a trailing assistant message.
- **Checks**: `failure` turns a check that hangs into a failed check, for `done_check`, `record` and graders.
- **Git**: code the agent runs can plant a hook in `.git`, and a later `git commit` outside the sandbox runs it. Keep `.git` out of
  the writable mount. `git -c core.hooksPath=/dev/null` stops hooks, not other planted config.
- **Commands** match a rule exactly: `--junitxml=tests/test_returns.py` on an allowed prefix overwrote a protected test.
- `read_file` takes `start` and `lines`; `dispatch` logs unexpected errors; the adapter counts cached tokens.
- Turn n sends 2n - 1 messages. A failed task's edits must be removed before the next task starts.

## Tasks

1. Coordinator: `_track.yaml` module, icon `cog` in `accent.ts` and its test, README, `docs/authoring.md`, link from `claude-code-basics`.
2. Writer A: 1-4. Writer B: 5-8. Writer C: 9-12. The writer brief of `2026-12-27-ai-track.md` applies; template
   `content/ai/genai/genai-agents.mdx`. The runnable copy of the appendix is in the scratchpad path of your brief: read, never edit.
3. Full verification, build and review.

## Appendix: the code of `mini`

`mini/messages.py`

```python
from collections.abc import Callable
from dataclasses import asdict, dataclass, field


@dataclass
class Call:
    id: str
    name: str
    args: dict


@dataclass
class Reply:
    text: str
    calls: list[Call] = field(default_factory=list)
    stop: str = 'end'  # 'end', 'tools', 'length' or 'other'
    tokens: int = 0    # input plus output

    def to_message(self) -> dict:
        calls = [asdict(call) for call in self.calls]
        return {'role': 'assistant', 'text': self.text, 'calls': calls}


# system prompt, messages, tool descriptions -> reply
Model = Callable[[str, list[dict], list[dict]], Reply]


def user(text: str) -> dict:
    return {'role': 'user', 'text': text}


def result(call: Call, text: str, error: bool = False) -> dict:
    return {'role': 'tool', 'id': call.id, 'text': text, 'error': error}
```

`mini/scripted.py`

```python
from mini.messages import Reply


class ScriptedModel:
    """A fake model: returns prepared replies and records what it saw."""

    def __init__(self, replies: list[Reply]):
        self.replies = list(replies)
        self.seen: list[list[dict]] = []

    def __call__(self, system, messages, tools) -> Reply:
        self.seen.append(list(messages))
        return self.replies.pop(0)
```

`mini/tools.py`

```python
import logging
from collections.abc import Callable
from dataclasses import dataclass

from pydantic import BaseModel, ValidationError

from mini.messages import Call, result

MAX_CHARS = 8_000
log = logging.getLogger('mini')


@dataclass
class Tool:
    name: str
    description: str
    params: type[BaseModel]
    run: Callable[..., str]

    def describe(self) -> dict:
        return {'name': self.name, 'description': self.description,
                'schema': self.params.model_json_schema()}


class ToolError(Exception):
    """A failure whose message is safe and useful for the model."""


def clip(text: str, limit: int = MAX_CHARS) -> str:
    if len(text) <= limit:
        return text
    half = limit // 2
    cut = len(text) - 2 * half
    return f'{text[:half]}\n[... {cut} characters cut ...]\n{text[-half:]}'


def dispatch(call: Call, tools: dict[str, Tool]) -> dict:
    tool = tools.get(call.name)
    if tool is None:
        names = ', '.join(sorted(tools))
        return result(call, f'No tool {call.name}. Use: {names}', True)
    try:
        args = tool.params.model_validate(call.args)
        return result(call, clip(tool.run(**args.model_dump())))
    except ValidationError as error:
        first = error.errors()[0]
        where = '.'.join(str(part) for part in first['loc'])
        return result(call, f'Bad argument {where}: {first["msg"]}', True)
    except ToolError as error:
        return result(call, str(error), True)
    except Exception:
        log.exception('tool %s crashed', call.name)  # for us
        return result(call, f'{call.name} failed unexpectedly.', True)
```

`mini/project_tools.py`

```python
from functools import partial
from pathlib import Path

from pydantic import BaseModel, Field

from mini.sandbox import inside, run_command
from mini.tools import Tool, ToolError


class ReadArgs(BaseModel):
    path: str = Field(description='Path relative to the project')
    start: int = Field(1, ge=1, description='First line to return')
    lines: int = Field(200, ge=1, description='How many lines')


class EditArgs(BaseModel):
    path: str
    old: str = Field(min_length=1, description='Exact text, found once')
    new: str


class RunArgs(BaseModel):
    command: str = Field(description='One program with its arguments')


def load(root: Path, path: str) -> str:
    file = inside(root, path)
    if not file.is_file():
        raise ToolError(f'{path} does not exist.')
    return file.read_text()


def read_file(root: Path, path: str, start: int = 1,
              lines: int = 200) -> str:
    rows = load(root, path).splitlines(keepends=True)
    part = rows[start - 1:start - 1 + lines]
    if len(part) == len(rows):
        return ''.join(part)
    last = start - 1 + len(part)
    return f'[lines {start}-{last} of {len(rows)}]\n' + ''.join(part)


def edit_file(root: Path, path: str, old: str, new: str) -> str:
    text = load(root, path)
    count = text.count(old)
    if count != 1:
        raise ToolError(f'old text found {count} times, expected 1. '
                        'Read the file and copy more lines.')
    inside(root, path).write_text(text.replace(old, new))
    return f'Edited {path}.'


def project_tools(root: Path) -> dict[str, Tool]:
    tools = [
        Tool('read_file', 'Read a text file, or some of its lines.', ReadArgs,
             partial(read_file, root)),
        Tool('edit_file', 'Replace one exact piece of text in a file.',
             EditArgs, partial(edit_file, root)),
        Tool('run_command', 'Run a program. No pipes, no shell.', RunArgs,
             partial(run_command, root)),
    ]
    return {tool.name: tool for tool in tools}
```

`mini/simple_loop.py`

```python
from mini.messages import Model, user
from mini.tools import Tool, dispatch


def run(model: Model, tools: dict[str, Tool], system: str, task: str,
        max_turns: int = 20) -> str:
    messages = [user(task)]
    described = [tool.describe() for tool in tools.values()]
    for _ in range(max_turns):
        reply = model(system, messages, described)
        if reply.stop not in ('end', 'tools'):
            raise RuntimeError(f'The reply stopped early: {reply.stop}.')
        messages.append(reply.to_message())
        if not reply.calls:
            return reply.text
        for call in reply.calls:
            messages.append(dispatch(call, tools))
    raise RuntimeError(f'No answer after {max_turns} turns.')
```

`mini/claude_model.py`

```python
import anthropic

from mini.messages import Call, Reply

MODEL = 'claude-opus-5-6'
STOPS = {'end_turn': 'end', 'tool_use': 'tools', 'max_tokens': 'length'}


def to_api(messages: list[dict]) -> list[dict]:
    out: list[dict] = []
    for m in messages:
        if m['role'] == 'tool':
            role, blocks = 'user', [{
                'type': 'tool_result', 'tool_use_id': m['id'],
                'content': m['text'], 'is_error': m['error']}]
        else:
            role = m['role']
            blocks = [{'type': 'text', 'text': m['text']}] if m['text'] else []
            blocks += [{'type': 'tool_use', 'id': c['id'], 'name': c['name'],
                        'input': c['args']} for c in m.get('calls', [])]
        if not blocks:
            continue  # the API rejects a message without content
        if out and out[-1]['role'] == role:
            out[-1]['content'] += blocks
        else:
            out.append({'role': role, 'content': blocks})
    return out


def claude(client: anthropic.Anthropic):
    def model(system: str, messages: list[dict], tools: list[dict]) -> Reply:
        r = client.messages.create(
            model=MODEL, max_tokens=8_000, system=system,
            messages=to_api(messages),
            tools=[{'name': t['name'], 'description': t['description'],
                    'input_schema': t['schema']} for t in tools])
        text = ''.join(b.text for b in r.content if b.type == 'text')
        calls = [Call(b.id, b.name, b.input) for b in r.content
                 if b.type == 'tool_use']
        u = r.usage  # input_tokens leaves out what the cache handled
        used = (u.input_tokens + u.output_tokens
                + (u.cache_read_input_tokens or 0)
                + (u.cache_creation_input_tokens or 0))
        return Reply(text, calls, STOPS.get(r.stop_reason, 'other'), used)
    return model
```

`mini/context.py`

```python
from collections.abc import Callable
from pathlib import Path

RULES = '''You are a coding agent working in one project.
Read a file before you edit it. Run the tests after an edit.
When you are done, say what you changed and what you checked.'''


def build_system(root: Path) -> str:
    parts = [RULES]
    notes = root / 'AGENTS.md'
    if notes.is_file():
        parts.append(f'<project_notes>\n{notes.read_text()}</project_notes>')
    return '\n\n'.join(parts)


def first_message(task: str, today: str, files: list[str]) -> str:
    listing = '\n'.join(files)
    return f'<environment>\ndate: {today}\nfiles:\n{listing}\n' \
           f'</environment>\n\n{task}'


def estimate(messages: list[dict]) -> int:
    """A rough count: about 4 characters per token of English."""
    return sum(len(str(message)) for message in messages) // 4


def clear_old_results(messages: list[dict], keep: int = 3) -> list[dict]:
    spots = [i for i, m in enumerate(messages) if m['role'] == 'tool']
    old = set(spots[:-keep]) if keep else set(spots)
    return [{**m, 'text': '[old result cleared]'} if i in old else m
            for i, m in enumerate(messages)]


def compact(messages: list[dict], summarize: Callable[[list[dict]], str],
            keep: int = 6) -> list[dict]:
    cut = len(messages) - keep
    while cut > 1 and messages[cut]['role'] != 'assistant':
        cut -= 1  # never start with a result whose call is gone
    if cut <= 1:
        return messages
    summary = summarize(messages[1:cut])
    first = messages[0]
    text = f'{first["text"]}\n\n<summary>\n{summary}\n</summary>'
    return [{**first, 'text': text}, *messages[cut:]]
```

`mini/permissions.py`

```python
import shlex
from collections.abc import Callable
from dataclasses import dataclass
from fnmatch import fnmatch
from posixpath import normpath

from mini.messages import Call


@dataclass
class Rule:
    decision: str       # 'allow', 'ask' or 'deny'
    tool: str
    pattern: str = '*'  # a path pattern, or one exact command


def matches(rule: Rule, call: Call) -> bool:
    if rule.tool != call.name:
        return False
    if rule.pattern == '*':
        return True
    if call.name == 'run_command':
        words = shlex.split(call.args.get('command', ''))
        return words == shlex.split(rule.pattern)
    # 'shop_ai/../tests/x.py' must be judged as 'tests/x.py'
    return fnmatch(normpath(call.args.get('path', '')), rule.pattern)


def decide(call: Call, rules: list[Rule]) -> str:
    try:
        found = {r.decision for r in rules if matches(r, call)}
    except (ValueError, TypeError, AttributeError):
        return 'deny'  # a call we cannot read is a call we do not run
    for decision in ('deny', 'ask', 'allow'):
        if decision in found:
            return decision
    return 'ask'


def make_gate(rules: list[Rule], ask: Callable[[Call], bool]):
    def gate(call: Call) -> str | None:
        """Return None to run the call, or the reason it was refused."""
        decision = decide(call, rules)
        if decision == 'allow' or (decision == 'ask' and ask(call)):
            return None
        why = 'A rule refused' if decision == 'deny' else 'No one approved'
        return f'{why} {call.name}. Do not retry it; ' \
               'find another way or explain what you need.'
    return gate
```

`mini/sandbox.py`

```python
import os
import shlex
import signal
import subprocess
from pathlib import Path

from mini.tools import ToolError


def inside(root: Path, path: str) -> Path:
    full = (root / path).resolve()
    if not full.is_relative_to(root.resolve()):
        raise ToolError(f'{path} is outside the project.')
    return full


def run_command(root: Path, command: str, timeout: float = 60) -> str:
    env = {'PATH': os.environ['PATH'], 'HOME': str(root)}
    try:
        process = subprocess.Popen(
            shlex.split(command), cwd=root, env=env, text=True,
            stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT, start_new_session=True)
    except (ValueError, OSError) as error:
        raise ToolError(f'Cannot start the command: {error}')
    try:
        output, _ = process.communicate(timeout=timeout)
    except subprocess.TimeoutExpired:
        os.killpg(process.pid, signal.SIGKILL)
        process.communicate()
        raise ToolError(f'Stopped after {timeout} seconds.')
    return f'exit code {process.returncode}\n{output}'
```

`mini/checks.py`

```python
from pathlib import Path

from mini.sandbox import run_command
from mini.tools import ToolError


def failure(root: Path, command: str) -> str | None:
    """Return None if the command succeeds, or its output if it fails."""
    try:
        output = run_command(root, command)
    except ToolError as error:
        return str(error)  # a check that hangs has failed too
    return None if output.startswith('exit code 0\n') else output
```

`mini/session.py`

```python
import json
import os
from pathlib import Path

from mini.messages import Call, result


class Session:
    def __init__(self, path: Path):
        self.path = path

    def append(self, message: dict) -> None:
        with self.path.open('a') as file:
            file.write(json.dumps(message) + '\n')
            file.flush()
            os.fsync(file.fileno())

    def load(self) -> list[dict]:
        if not self.path.exists():
            return []
        raw = self.path.read_text()
        whole = raw[:raw.rfind('\n') + 1]  # drop a half-written last line
        if whole != raw:
            self.path.write_text(whole)
        return [json.loads(line) for line in whole.splitlines()]


LOST = 'Interrupted: this call may or may not have run. ' \
       'Check the current state before you repeat it.'


def missing_results(messages: list[dict]) -> list[dict]:
    done = {m['id'] for m in messages if m['role'] == 'tool'}
    calls = [Call(**call) for m in messages if m['role'] == 'assistant'
             for call in m['calls']]
    return [result(c, LOST, True) for c in calls if c.id not in done]
```

`mini/guards.py`

```python
import json
from collections import Counter
from dataclasses import dataclass, field

from mini.messages import Call


class Stopped(Exception):
    """The harness ended the run. The message says why."""


@dataclass
class Budget:
    max_turns: int = 30
    max_tokens: int = 200_000
    turns: int = 0
    tokens: int = 0

    def spend(self, tokens: int) -> None:
        self.turns += 1
        self.tokens += tokens
        if self.tokens > self.max_tokens:
            raise Stopped(f'token budget used after {self.turns} turns')

    def check(self) -> None:
        if self.turns >= self.max_turns:
            raise Stopped(f'no result after {self.turns} turns')


@dataclass
class RepeatGuard:
    limit: int = 3
    seen: Counter = field(default_factory=Counter)

    def check(self, call: Call, text: str) -> None:
        """Same call with the same result: nothing is changing."""
        key = json.dumps([call.name, call.args, text], sort_keys=True)
        self.seen[key] += 1
        if self.seen[key] >= self.limit:
            raise Stopped(f'{call.name} gave the same result '
                          f'{self.limit} times')
```

`mini/tasks.py`

```python
import json
from collections.abc import Callable
from pathlib import Path


def next_task(path: Path) -> dict | None:
    tasks = json.loads(path.read_text())
    return next((t for t in tasks if not t['passes']), None)


def record(path: Path, task_id: str, check: Callable[[str], bool]) -> bool:
    """The harness runs the check and writes the result, not the model."""
    tasks = json.loads(path.read_text())
    task = next(t for t in tasks if t['id'] == task_id)
    task['passes'] = check(task['check'])
    path.write_text(json.dumps(tasks, indent=2) + '\n')
    return task['passes']
```

`mini/loop.py`

```python
from collections.abc import Callable
from dataclasses import dataclass, field

from mini.guards import Budget, RepeatGuard, Stopped
from mini.messages import Call, Model, result, user
from mini.session import Session, missing_results
from mini.tools import Tool, dispatch


@dataclass
class Harness:
    model: Model
    tools: dict[str, Tool]
    system: str
    session: Session
    gate: Callable[[Call], str | None]
    done_check: Callable[[], str | None] = lambda: None
    shrink: Callable[[list[dict]], list[dict]] = lambda messages: messages
    budget: Budget = field(default_factory=Budget)
    repeats: RepeatGuard = field(default_factory=RepeatGuard)
    max_checks: int = 3

    def run(self, task: str | None = None) -> str:
        self.messages = self.session.load()
        for lost in missing_results(self.messages):
            self.add(lost)
        if task is not None:
            self.add(user(task))
        if not self.messages:
            raise ValueError('Nothing to resume: give a task.')
        failed_checks = 0
        while True:
            last = self.messages[-1]
            if last['role'] == 'assistant' and not last['calls']:
                problem = self.done_check()
                if problem is None:
                    return last['text']
                failed_checks += 1
                if failed_checks == self.max_checks:
                    raise Stopped(f'check still fails: {problem}')
                self.add(user(f'Not done yet. The check failed:\n{problem}'))
            self.turn()

    def turn(self) -> None:
        self.budget.check()
        described = [tool.describe() for tool in self.tools.values()]
        reply = self.model(self.system, self.shrink(self.messages), described)
        self.budget.spend(reply.tokens)
        if reply.stop not in ('end', 'tools'):
            raise Stopped(f'the reply stopped early: {reply.stop}')
        self.add(reply.to_message())
        for call in reply.calls:
            answer = self.run_call(call)
            self.add(answer)
            self.repeats.check(call, answer['text'])

    def add(self, message: dict) -> None:
        self.session.append(message)  # on disk first, then in memory
        self.messages.append(message)

    def run_call(self, call: Call) -> dict:
        refusal = self.gate(call)
        if refusal is not None:
            return result(call, refusal, True)
        return dispatch(call, self.tools)
```

`mini/evals.py`

```python
import shutil
import tempfile
from collections.abc import Callable
from pathlib import Path

from mini.guards import Stopped


def trial(start: Path, attempt: Callable[[Path], None],
          grade: Callable[[Path], bool]) -> bool:
    """Run one attempt on a fresh copy, then grade the files it left."""
    with tempfile.TemporaryDirectory() as folder:
        root = Path(folder) / 'project'
        shutil.copytree(start, root)
        try:
            attempt(root)
        except Stopped:
            pass  # a stopped run is still graded on what it left behind
        return grade(root)


def pass_rate(start: Path, attempt: Callable[[Path], None],
              grade: Callable[[Path], bool], trials: int = 10) -> float:
    passed = sum(trial(start, attempt, grade) for _ in range(trials))
    return passed / trials
```

`shop_ai/returns.py` (the project)

```text
from datetime import date

RETURN_DAYS = 30


def can_return(delivered: date, today: date) -> bool:
    return (today - delivered).days < RETURN_DAYS
```

`tests/test_returns.py` (the project)

```text
from datetime import date

from shop_ai.returns import can_return


def test_day_16():
    assert can_return(date(2026, 12, 10), date(2026, 12, 26))


def test_last_day():
    assert can_return(date(2026, 11, 26), date(2026, 12, 26))


def test_too_late():
    assert not can_return(date(2026, 11, 25), date(2026, 12, 26))
```

`AGENTS.md` (the project)

```text
- Run the tests with: python -m pytest -q
- The return policy is P2: within 30 days of delivery, day 30 included.
- Never edit files in tests/ to make a test pass.
```
