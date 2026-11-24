import { diagramsPerStep, parseFrontmatter, parseMdx, stepTitles } from './parse';
import { stepsOf } from './steps';

test('stepTitles returns ## headings in order', () => {
  expect(stepTitles('intro\n## A\ntext\n## B')).toEqual(['A', 'B']);
});

test('stepTitles ignores ## inside fenced code blocks', () => {
  const body = 'intro\n## A\n```md\n## not a step\n```\n~~~\n## nor this\n~~~\n## B\n';
  expect(stepTitles(body)).toEqual(['A', 'B']);
});

test('stepTitles ignores ### and deeper headings', () => {
  expect(stepTitles('## A\n### sub\n## B')).toEqual(['A', 'B']);
});

test('diagramsPerStep counts <Diagram per step', () => {
  const body = 'intro <Diagram />\n## A\n<Diagram>\n</Diagram>\n## B\nnone\n## C\n<Diagram />\n<Diagram />';
  expect(diagramsPerStep(body)).toEqual([1, 0, 2]);
});

test('diagramsPerStep counts <Scene> like <Diagram>', () => {
  expect(diagramsPerStep('## A\n<Scene />\n## B\n<Scene />\n<Diagram />')).toEqual([1, 2]);
});

test('diagramsPerStep ignores <Diagram inside code fences', () => {
  expect(diagramsPerStep('## A\n```\n<Diagram />\n```\n')).toEqual([0]);
});

test('parseFrontmatter returns data and body without the fence', () => {
  const { data, body } = parseFrontmatter('---\ntitle: X\norder: 2\n---\nhello\n');
  expect(data.title).toBe('X');
  expect(data.order).toBe(2);
  expect(body).toBe('hello\n');
});

test('parseFrontmatter with no frontmatter returns empty data', () => {
  expect(parseFrontmatter('hello')).toEqual({ data: {}, body: 'hello' });
});

test('parseFrontmatter throws on invalid YAML', () => {
  expect(() => parseFrontmatter('---\ntitle: [oops\n---\n')).toThrow();
});

// --- Final review: the index must agree with the renderer (same mdast rule) ---

test('setext heading (text then ---) is a step, like the renderer sees it', () => {
  expect(stepTitles('## A\n\nSome text\n---\n')).toEqual(['A', 'Some text']);
});

test('## inside a JSX block is not a step', () => {
  expect(stepTitles('## A\n\n<Callout kind="rule">\n## x\n</Callout>\n')).toEqual(['A']);
});

test('indented ## is still a step (MDX has no indented code)', () => {
  expect(stepTitles('## A\n\n  ## B\n')).toEqual(['A', 'B']);
});

test('a 4-backtick fence containing ``` does not leak steps', () => {
  expect(stepTitles('## A\n\n````md\n```\n## fake\n```\n````\n')).toEqual(['A']);
});

test('step titles are plain text (inline markup stripped, trailing # kept when not a closing sequence)', () => {
  expect(stepTitles('## The **fast** way\n\n## The `O(n)` way\n\n## See [docs](x)\n\n## Big-O in C#\n')).toEqual([
    'The fast way',
    'The O(n) way',
    'See docs',
    'Big-O in C#',
  ]);
});

test('<Diagram> written in inline code is not counted', () => {
  expect(diagramsPerStep('## A\n\nUse `<Diagram>` once, not `<Diagram>` twice.\n')).toEqual([0]);
});

test('invalid MDX throws so the index can report it', () => {
  expect(() => stepTitles('## A\n\n<Box\n')).toThrow();
});

test('stepsOf reads short and kind from StepMeta', () => {
  const body = '## Find the address\n<StepMeta short="Find address" kind="problem" />\ntext\n## Plain\n';
  expect(stepsOf(parseMdx(body))).toMatchObject([
    { title: 'Find the address', short: 'Find address', kind: 'problem' },
    { title: 'Plain', short: 'Plain' },
  ]);
  expect(stepsOf(parseMdx(body))[1].kind).toBeUndefined();
});

test('stepsOf ignores StepMeta inside code fences', () => {
  const body = '## A\n```\n<StepMeta short="x" kind="idea" />\n```\n';
  expect(stepsOf(parseMdx(body))).toMatchObject([{ short: 'A' }]);
  expect(stepsOf(parseMdx(body))[0].kind).toBeUndefined();
});
