import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { lessonBody, lessonLimitProblems } from './lesson-limits';

const CONTENT = join(__dirname, '..', '..', 'content');

function mdxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return mdxFiles(path);
    return path.endsWith('.mdx') ? [path] : [];
  });
}

describe('lesson sources', () => {
  // `/practice` is a section of its own and would hide a track with the same id.
  it('has no track with the id practice', () => {
    const ids = readdirSync(CONTENT); // a track's id is its folder name
    expect(ids).toContain('system-design');
    expect(ids).not.toContain('practice');
  });

  // A Demo's js={`…`} is a template literal: `\n` inside it becomes a real line break before the
  // script runs, which breaks a quoted JS string ('a\nb'). Evaluate each prop the way MDX does,
  // then make sure the script parses.
  it('every Demo script parses as JavaScript', () => {
    const bad: string[] = [];
    for (const file of mdxFiles(CONTENT)) {
      const src = readFileSync(file, 'utf8');
      for (const m of src.matchAll(/\bjs=\{`((?:\\.|[^`\\])*)`\}/g)) {
        try {
          const script = new Function('return `' + m[1] + '`')() as string;
          new Function(script);
        } catch (e) {
          bad.push(`${file.slice(CONTENT.length + 1)}: ${(e as Error).message}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  // A `// comment` line right above `export` makes MDX read the whole block as page text, so the
  // export is never defined and the lesson crashes at runtime even though the build passes.
  // Only a `//` line at column 0 directly above `export` is checked.
  it('never put a // comment line directly above an export', () => {
    const offenders = mdxFiles(CONTENT).flatMap((file) => {
      const lines = readFileSync(file, 'utf8').split('\n');
      return lines.flatMap((line, i) =>
        i > 0 && line.startsWith('export ') && lines[i - 1].startsWith('//') ? [`${file.slice(CONTENT.length + 1)}:${i + 1}`] : [],
      );
    });
    expect(offenders).toEqual([]);
  });

  // The lesson checklist in docs/authoring.md: a ready lesson has 4-6 items and
  // 7-10 steps. Splitting a learn item during a fix has pushed lessons past the limit before.
  it('keeps ready lessons within 4-6 learn items and 7-10 steps', () => {
    const offenders = mdxFiles(CONTENT).flatMap((file) => {
      const text = readFileSync(file, 'utf8');
      const front = text.split(/^---$/m)[1] ?? '';
      if (!/^status: ready$/m.test(front)) return [];
      const learnBlock = front.split(/^learn:$/m)[1]?.split(/^[a-z]+:/m)[0] ?? '';
      const learn = (learnBlock.match(/^\s*- text:/gm) ?? []).length;
      const steps = (text.match(/^## /gm) ?? []).length;
      const name = file.slice(CONTENT.length + 1);
      const bad: string[] = [];
      if (learn < 4 || learn > 6) bad.push(`${name}: ${learn} learn items`);
      if (steps < 7 || steps > 10) bad.push(`${name}: ${steps} steps`);
      return bad;
    });
    expect(offenders).toEqual([]);
  });

  // In MDX body text a set like {A, C, E} is a JavaScript expression: letters crash the page and
  // numbers silently render only the last one. Sets belong in inline code or {'{A, C, E}'}.
  it('never writes brace sets as bare text in the lesson body', () => {
    const offenders = mdxFiles(CONTENT).flatMap((file) => {
      const name = file.slice(CONTENT.length + 1);
      const text = readFileSync(file, 'utf8');
      const original = text.split(/^---$/m).slice(2).join('---');
      const stripped = lessonBody(text);
      const body = stripped
        .replace(/```[\s\S]*?```/g, '')
        .replace(/`[^`\n]*`/g, '')
        .replace(/\{'[^'\n]*'\}/g, '')
        .replace(/\{"[^"\n]*"\}/g, '');
      // Over-stripping must never hide prose: every step heading has to survive the stripping.
      const headings = (t: string) => (t.replace(/```[\s\S]*?```/g, '').match(/^## /gm) ?? []).length;
      const bad: string[] = [];
      if (headings(stripped) !== headings(original)) bad.push(`${name}: stripping dropped step headings`);
      return bad.concat(
        body.split('\n').flatMap((line) =>
          /(^|[^=\w$({[])\{\s*[A-Za-z0-9]+\s*(,\s*[A-Za-z0-9]+\s*)+\}/.test(line) ? [`${name}: ${line.trim().slice(0, 60)}`] : [],
        ),
      );
    });
    expect(offenders).toEqual([]);
  });
});

const fence = (lines: number, lang = 'css') => ['```' + lang, ...Array.from({ length: lines }, (_, i) => `line ${i}`), '```'].join('\n');
const lesson = (body: string) => `---\ntitle: T\norder: 1\n---\n\n## Step\n\n<Flow label="f" nodes={[]} hops={[]} />\n\n${body}\n`;
const demo = (htmlLines = 1) =>
  `<Demo\n  height={120}\n  html={\`${Array.from({ length: htmlLines }, (_, i) => `<p>${i}</p>`).join('\n')}\`}\n  css={\`p { color: red; }\`}\n/>`;

describe('lessonLimitProblems', () => {
  it.each(['generic-cs/x/y.mdx', 'system-design/data/x.mdx', 'frontend/css/x.mdx', 'typescript/advanced-types/x.mdx', 'python/py-objects/x.mdx', 'rust/rs-ownership/x.mdx', 'go/go-data/x.mdx', 'ai/rag/x.mdx', 'devops/ops-build-ci/x.mdx'])(
    'allows 2 fences of 25 lines in one step: %s',
    (name) => {
      expect(lessonLimitProblems(name, lesson([fence(25, 'ts'), fence(25, 'ts')].join('\n\n')))).toEqual([]);
    },
  );

  it('allows 2 fences in each of 9 steps', () => {
    const step = (i: number) => `## Step ${i}\n\n<Flow label="f" nodes={[]} hops={[]} />\n\n${fence(3, 'ts')}\n\n${fence(3, 'ts')}\n`;
    const text = `---\ntitle: T\norder: 1\n---\n\n${Array.from({ length: 9 }, (_, i) => step(i + 1)).join('\n')}`;
    expect(lessonLimitProblems('system-design/x/y.mdx', text)).toEqual([]);
  });

  it('flags 3 fences in one step', () => {
    const body = [fence(1), fence(1), fence(1)].join('\n\n');
    expect(lessonLimitProblems('frontend/css/x.mdx', lesson(body)).join('\n')).toMatch(/step 1 "Step" has 3 code blocks \(max 2\)/);
  });

  it('flags a 26-line fence', () => {
    expect(lessonLimitProblems('generic-cs/x/y.mdx', lesson(fence(26, 'ts'))).join('\n')).toMatch(/26 lines \(max 25\)/);
  });

  it('allows a code line of 80 characters', () => {
    const block = ['```ts', 'x'.repeat(80), '```'].join('\n');
    expect(lessonLimitProblems('generic-cs/x/y.mdx', lesson(block))).toEqual([]);
  });

  it('flags a code line of 81 characters with its first characters', () => {
    const block = ['```ts', 'const a = 1;', `const long = '${'y'.repeat(65)}';`, '```'].join('\n');
    const out = lessonLimitProblems('generic-cs/x/y.mdx', lesson(block)).join('\n');
    expect(out).toMatch(/a code line is 81 characters \(max 80\): "const long = 'yyy/);
  });

  it('does not measure literal output blocks (http, text, console)', () => {
    const out = (lang: string) => ['```' + lang, 'o'.repeat(90), '```'].join('\n');
    const body = [out('http'), out('text')].join('\n\n');
    expect(lessonLimitProblems('generic-cs/x/y.mdx', lesson(body))).toEqual([]);
  });

  it('does not measure prose or Demo source lines', () => {
    const prose = 'word '.repeat(40);
    const demo = `<Demo js={\`console.log('${'z'.repeat(90)}')\`} />`;
    expect(lessonLimitProblems('generic-cs/x/y.mdx', lesson([prose, demo].join('\n\n')))).toEqual([]);
  });

  it('does not start a new step at a "## " line inside a fence', () => {
    const tricky = ['```md', '## Not a step', '```'].join('\n');
    const out = lessonLimitProblems('generic-cs/x/y.mdx', lesson([fence(1), fence(1), tricky].join('\n\n'))).join('\n');
    expect(out).toMatch(/step 1 "Step" has 3 code blocks/);
  });

  it('counts the intro as a segment', () => {
    const text = `---\ntitle: T\norder: 1\n---\n\n${[fence(1), fence(1), fence(1)].join('\n\n')}\n\n## Step\n`;
    expect(lessonLimitProblems('generic-cs/x/y.mdx', text).join('\n')).toMatch(/intro has 3 code blocks/);
  });

  it('ignores fences inside {/* */} comments and export blocks', () => {
    const body = ['{/*', fence(1), fence(1), '*/}', 'export const x = [', "  '```',", "  'no',", "  '```',", '];', '', fence(1, 'ts')].join('\n');
    expect(lessonLimitProblems('system-design/data/x.mdx', lesson(body))).toEqual([]);
  });

  it('counts export and import lines inside a fence as code lines', () => {
    const code = ['```ts', ...Array.from({ length: 24 }, (_, i) => `export const a${i} = {`), 'import x from "y";', '}', '```'].join('\n');
    expect(lessonLimitProblems('frontend/tooling/x.mdx', lesson(code)).join('\n')).toMatch(
      /26 lines/,
    );
    const two = ['```js', 'export function f() {', '```', '', fence(1), '', '```js', '}', '```'].join('\n');
    expect(lessonLimitProblems('system-design/x/y.mdx', lesson(two)).join('\n')).toMatch(/3 code blocks/);
  });

  it('does not count triple backticks inside Demo props as fences', () => {
    const d = '<Demo height={80} html={`<pre>```</pre><br/>`} css={`p {}`} js={`console.log("```")`} />';
    expect(lessonLimitProblems('generic-cs/x/y.mdx', lesson([d, fence(1, 'ts')].join('\n\n')))).toEqual([]);
  });

  it('allows 2 Demos per lesson and flags a 3rd', () => {
    expect(lessonLimitProblems('frontend/css/grid.mdx', lesson([demo(), demo()].join('\n\n')))).toEqual([]);
    expect(lessonLimitProblems('frontend/css/grid.mdx', lesson([demo(), demo(), demo()].join('\n\n'))).join('\n')).toMatch(
      /3 <Demo>/,
    );
  });

  it('does not count stage Demos toward the 2-per-lesson limit (one per step is enforced by the build)', () => {
    const stage = () => demo().replace('<Demo', '<Demo stage');
    expect(
      lessonLimitProblems('frontend/css/grid.mdx', lesson([stage(), stage(), stage(), stage(), demo(), demo()].join('\n\n'))),
    ).toEqual([]);
    expect(
      lessonLimitProblems('frontend/css/grid.mdx', lesson([stage(), demo(), demo(), demo()].join('\n\n'))).join('\n'),
    ).toMatch(/3 <Demo>/);
  });

  it('allows 3 knobs per Demo and flags a 4th', () => {
    const k = (n: number) =>
      `<Demo height={80} html={\`<p>x</p>\`} css={\`p {}\`} knobs={[${Array.from({ length: n }, (_, i) => `{ selector: 'p', property: 'p${i}', values: ['a', 'b'] }`).join(', ')}]} />`;
    expect(lessonLimitProblems('frontend/css/grid.mdx', lesson(k(3)))).toEqual([]);
    expect(lessonLimitProblems('frontend/css/grid.mdx', lesson(k(4))).join('\n')).toMatch(/4 knobs/);
  });

  it('needs a <Flow> on every step of a Frameworks, System Design, Testing, TypeScript, Python, Rust, Go, AI, DevOps or Design Patterns lesson', () => {
    const flow = '<Flow label="f" nodes={[]} hops={[]} />';
    const two = (a: string, b: string) => `---\ntitle: T\norder: 1\n---\n\n## One\n\n${a}\n\n## Use state\n\n${b}\n`;
    expect(lessonLimitProblems('frameworks/react/x.mdx', two(flow, flow))).toEqual([]);
    expect(lessonLimitProblems('frameworks/vue/x.mdx', two(flow, demo().replace('<Demo', '<Demo stage'))).join('\n')).toMatch(
      /step 2 "Use state" has no <Flow>/,
    );
    expect(lessonLimitProblems('backend/design-patterns/x.mdx', two(flow, '<Scene />')).join('\n')).toMatch(/step 2/);
    expect(lessonLimitProblems('system-design/data/x.mdx', two(flow, '<Scene />')).join('\n')).toMatch(/step 2/);
    expect(lessonLimitProblems('testing/manual-testing/x.mdx', two(flow, '<Scene />')).join('\n')).toMatch(/step 2 "Use state" has no <Flow>/);
    expect(lessonLimitProblems('typescript/ts-foundations/x.mdx', two(flow, '<Scene />')).join('\n')).toMatch(/step 2 "Use state" has no <Flow>/);
    expect(lessonLimitProblems('python/py-foundations/x.mdx', two(flow, '<Scene />')).join('\n')).toMatch(/step 2 "Use state" has no <Flow>/);
    expect(lessonLimitProblems('rust/rs-foundations/x.mdx', two(flow, '<Scene />')).join('\n')).toMatch(/step 2 "Use state" has no <Flow>/);
    expect(lessonLimitProblems('go/go-foundations/x.mdx', two(flow, '<Scene />')).join('\n')).toMatch(/step 2 "Use state" has no <Flow>/);
    expect(lessonLimitProblems('ai/rag/x.mdx', two(flow, '<Scene />')).join('\n')).toMatch(/step 2 "Use state" has no <Flow>/);
    expect(lessonLimitProblems('devops/ops-foundations/x.mdx', two(flow, '<Scene />')).join('\n')).toMatch(/step 2 "Use state" has no <Flow>/);
    expect(lessonLimitProblems('frontend/css/x.mdx', two('<Scene />', '<Scene />'))).toEqual([]);
  });

  it('flags a Demo html/css/js string longer than 20 lines', () => {
    expect(lessonLimitProblems('frontend/css/grid.mdx', lesson(demo(20)))).toEqual([]);
    expect(lessonLimitProblems('frontend/css/grid.mdx', lesson(demo(21))).join('\n')).toMatch(/html is 21 lines/);
  });
});

describe('code block and demo limits', () => {
  it('every lesson keeps within its track limits', () => {
    const offenders = mdxFiles(CONTENT).flatMap((file) => lessonLimitProblems(file.slice(CONTENT.length + 1), readFileSync(file, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
